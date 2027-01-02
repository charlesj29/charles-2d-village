// Walking there for you: a tap on the favour's note sets you off to whoever it is for (or to where you
// can get what they'd like), and keeps at it: after them as they walk on, in and out at doors, round
// whoever is in the way. Any step of your own, a tap elsewhere or a message ends it. And handing it over
// however they sit or stand: by the fire, at a table, behind a fence.
import { toIndex, toPoint, type TilePoint } from '@/shared/engine/grid';
import type { IslandConfig } from '../config';
import type { Direction } from '../entities/player';
import type { Villager } from '../entities/villager';
import type { Spot } from '../systems/bodies';
import type { FavourWalk } from '../systems/favours';
import { personBox, tileBox } from '../systems/tapAim';
import { markThing } from '../systems/tapMark';
import { objectBox, tileOf, walkTo, type AutoWalk } from '../systems/tapToWalk';
import type { World } from '../world/world';
import { broughtFor } from './favourRound';
import { favourGoal, type FavourGoal } from './favourWay';
import { peopleHere, playerTile, type GameState } from './gameState';

const MOST_TRIES = 10;
const TRY_AGAIN_SECONDS = 0.4;
/** How long you wait as near as you can get (at the pasture's fence), before giving it up. */
const WAIT_SECONDS = 60;
/** From how far you can hand something over (tiles): over a fence or a table. And right beside them. */
const ARMS_LENGTH_TILES = 2.6;
const BESIDE_TILES = 1.6;
/** How far off to the side of where you face they may be (tiles). */
const ASIDE_TILES = 0.9;

export const startingWalk = (): FavourWalk => ({ goal: '', tries: 0, pause: 0, waited: 0 });

/** Which goal it is: people stay the same as they walk, and so does whichever shell is nearest. */
function nameOf(state: GameState, goal: FavourGoal): string {
  const place =
    goal.kind === 'thing' && goal.object ? `${goal.object.kind} ${String(goal.tile.x)}` : '';
  return `${state.mapId} ${state.favours.active?.step ?? ''} ${goal.kind} ${place}`;
}

export function endFavourWalk(state: GameState): void {
  if (!state.favours.walk) return;
  state.favours.walk = null;
  state.autoWalk = null;
}

const tilesAway = (from: Spot, to: Spot, tileSizePx: number): number =>
  Math.hypot(to.x - from.x, to.y - from.y) / tileSizePx;

const FACING: Readonly<Record<Direction, Spot>> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

function facingTo(from: Spot, to: Spot): Direction {
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 'right' : 'left';
  return dy > 0 ? 'down' : 'up';
}

/** Whoever you face that you have something for, within arm's length. */
export function handingTo(state: GameState, config: IslandConfig): Villager | null {
  const { player } = state;
  const { tileSizePx } = config.map;
  const ahead = FACING[player.facing];
  const who = peopleHere(state).find((v) => broughtFor(state, v.role));
  if (!who) return null;
  const [dx, dy] = [(who.x - player.x) / tileSizePx, (who.y - player.y) / tileSizePx];
  const forward = dx * ahead.x + dy * ahead.y;
  const aside = Math.abs(dx * ahead.y) + Math.abs(dy * ahead.x);
  return forward > 0 && forward <= ARMS_LENGTH_TILES && aside <= ASIDE_TILES ? who : null;
}

/**
 * One step on the way; `planTo` is the way a tap on that tile would take.
 */
export function stepFavourWalk(
  state: GameState,
  ground: World,
  planTo: (tile: TilePoint) => AutoWalk | null,
  stepSeconds: number,
  config: IslandConfig,
): void {
  const { walk } = state.favours;
  // (Through a door: it goes on at the other side.)
  if (!walk || state.transition) return;
  const goal = favourGoal(state, config);
  const busy =
    state.dialog ?? state.panel ?? state.player.sitting ?? state.fishing.line ?? state.sleep;
  if (!goal || busy || state.overlayOpen || state.quickTour) {
    endFavourWalk(state);
    return;
  }
  const { tileSizePx } = config.map;
  const name = nameOf(state, goal);
  if (walk.goal !== name) Object.assign(walk, { goal: name, tries: 0, pause: 0, waited: 0 });
  else if (state.autoWalk) return;
  const here = playerTile(state, tileSizePx);
  if (goal.kind === 'dock' && here.x === goal.tile.x && here.y === goal.tile.y) {
    endFavourWalk(state);
    return;
  }
  walk.pause -= stepSeconds;
  if (walk.pause > 0) return;
  walk.pause = TRY_AGAIN_SECONDS;
  if (goal.kind === 'thing' && somebodyBefore(state, goal.tile, tileSizePx)) {
    walk.waited += TRY_AGAIN_SECONDS;
    if (walk.waited > WAIT_SECONDS) endFavourWalk(state);
    return;
  }
  state.autoWalk = setOut(state, goal, planTo, tileSizePx);
  if (state.autoWalk) walk.tries += 1;
  else if (goal.kind === 'person') {
    walk.waited += TRY_AGAIN_SECONDS;
    state.autoWalk = asNearAsCanBe(state, ground, goal.tile, tileSizePx);
  } else walk.tries += 1;
  if (walk.tries > MOST_TRIES || walk.waited > WAIT_SECONDS) endFavourWalk(state);
}

/** Somebody is on the doorstep just now: you'd end up talking to them instead. */
const somebodyBefore = (state: GameState, { x, y }: TilePoint, tileSizePx: number): boolean =>
  peopleHere(state)
    .map((who) => tileOf(who, tileSizePx))
    .some((tile) => tile.x === x && (tile.y === y || tile.y === y + 1));

/** You've come to a door or a tree, but somebody stepped in front of it: wait for them, don't talk to them. */
export const inTheWay = (state: GameState, config: IslandConfig): boolean =>
  state.favours.walk !== null &&
  state.interactTarget?.kind === 'villager' &&
  favourGoal(state, config)?.kind === 'thing';

/** You've walked up to them, as near as there is room: turn to them. True if it can be handed over now. */
export function reachedThem(state: GameState, config: IslandConfig): boolean {
  const { walk } = state.favours;
  const goal = walk && !state.autoWalk ? favourGoal(state, config) : null;
  if (!walk || goal?.kind !== 'person') return false;
  const away = tilesAway(state.player, goal.who, config.map.tileSizePx);
  if (away > (walk.waited > 0 ? ARMS_LENGTH_TILES : BESIDE_TILES)) return false;
  state.player.facing = facingTo(state.player, goal.who);
  return handingTo(state, config) !== null;
}

function setOut(
  state: GameState,
  goal: FavourGoal,
  planTo: (tile: TilePoint) => AutoWalk | null,
  tileSizePx: number,
): AutoWalk | null {
  const { tile } = goal;
  if (goal.kind === 'dock') {
    const way = walkTo(state.world, state.player, goal, 'stop', tileSizePx);
    return way && { ...way, strolls: false, tapped: tile };
  }
  const way = planTo(tile);
  if (!way) return null;
  if (goal.kind === 'person') {
    state.tapMark = markThing(personBox(goal.who), goal.who);
    return { ...way, tapped: tile, after: { who: goal.who, aimedAt: tile } };
  }
  if (goal.kind === 'thing') {
    state.tapMark = markThing(
      goal.object ? objectBox(goal.object, tileSizePx) : tileBox(tile, tileSizePx),
    );
  }
  return { ...way, tapped: tile };
}

/** No way up to them (they are in the pasture, say): to the nearest spot there is a way to. */
function asNearAsCanBe(
  state: GameState,
  ground: World,
  to: TilePoint,
  tileSizePx: number,
): AutoWalk | null {
  const here = playerTile(state, tileSizePx);
  const away = (tile: TilePoint): number => Math.hypot(tile.x - to.x, tile.y - to.y);
  const reached = new Set([toIndex(ground, here.x, here.y)]);
  let best = here;
  for (const index of reached) {
    const tile = toPoint(ground, index);
    if (away(tile) < away(best)) best = tile;
    for (const { x: dx, y: dy } of Object.values(FACING)) {
      const [x, y] = [tile.x + dx, tile.y + dy];
      const inside = x >= 0 && y >= 0 && x < ground.width && y < ground.height;
      if (inside && ground.blocked[toIndex(ground, x, y)] === 0) reached.add(toIndex(ground, x, y));
    }
  }
  if (best.x === here.x && best.y === here.y) return null;
  const goal = { tile: best, facing: facingTo(best, to) };
  const way = walkTo(ground, state.player, goal, 'stop', tileSizePx);
  return way && { ...way, strolls: false, tapped: best };
}
