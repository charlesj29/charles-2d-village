// A tap on the island: who or what it is for, the mark it leaves, and keeping after somebody who walks
// on meanwhile (they stop and wait once you are nearly there).
import type { TilePoint } from '@/shared/engine/grid';
import type { IslandConfig } from '../config';
import type { Direction } from '../entities/player';
import type { Villager } from '../entities/villager';
import type { Spot } from '../systems/bodies';
import { findAt } from '../systems/shoreFinds';
import { aimAt, personBox, petBox, tileBox, type Box, type Tappable } from '../systems/tapAim';
import { markThing, type TapMark } from '../systems/tapMark';
import { objectBox, tileOf, usableNear, usableObjectAt, type AutoWalk } from '../systems/tapToWalk';
import type { World } from '../world/world';
import type { GameState } from './gameState';
import { ISLAND_MAP } from './mapTravel';
import { petsAbout } from './petting';

/** What a tap turned out to be for: somebody, something, or (no box) just a place. */
export interface TapAim {
  readonly tile: TilePoint;
  readonly box: Box | null;
  readonly who: Spot | null;
}

/** What is put up for a season rises about this much above its tiles. */
const STAND_RISE_PX = 12;

/** The finds on the sand round a tap. */
function findsNear(state: GameState, { x, y }: TilePoint, tileSizePx: number): Tappable[] {
  if (state.mapId !== ISLAND_MAP) return [];
  return [-1, 0, 1]
    .flatMap((dy) => [-1, 0, 1].map((dx) => ({ x: x + dx, y: y + dy })))
    .filter((tile) => findAt(state.shore, tile) !== null)
    .map((tile) => ({ tile, box: tileBox(tile, tileSizePx) }));
}

/**
 * Somebody right under the finger comes first, then whatever it is exactly on, then the nearest thing
 * to use within `slackPx` (map pixels; a fingertip is wider than a tile). `stands`: the tiles of what is put
 * up for a season.
 */
export function aimTap(
  state: GameState,
  ground: World,
  point: Spot,
  people: readonly Villager[],
  stands: readonly TilePoint[],
  slackPx: number,
  tileSizePx: number,
): TapAim {
  const tile = tileOf(point, tileSizePx);
  const bodies: Tappable[] = [
    ...people.map((who) => ({ who, box: personBox(who), tile: tileOf(who, tileSizePx) })),
    ...petsAbout(state).map(({ at }) => ({
      who: at,
      box: petBox(at),
      tile: tileOf(at, tileSizePx),
    })),
  ];
  const aimed = (thing: Tappable): TapAim => ({ ...thing, who: thing.who ?? null });
  const body = aimAt(point, bodies, 0);
  if (body) return aimed(body);
  const object = usableObjectAt(ground, tile, tileSizePx);
  if (object) return { tile, box: objectBox(object, tileSizePx), who: null };
  const things: Tappable[] = [
    ...bodies,
    ...usableNear(ground, point, tileSizePx),
    ...findsNear(state, tile, tileSizePx),
    ...stands.map((stand) => {
      const box = tileBox(stand, tileSizePx);
      return { tile: stand, box: { ...box, top: box.top - STAND_RISE_PX } };
    }),
  ];
  const near = aimAt(point, things, slackPx);
  return near ? aimed(near) : { tile, box: null, who: null };
}

/** The mark a tap leaves: round what it was for, on the ground where the way ends, or "no way there". */
export function markFor(
  aim: TapAim,
  walk: AutoWalk | null,
  point: Spot,
  player: Spot,
  tileSizePx: number,
): TapMark {
  if (!walk) return { kind: 'nowhere', x: point.x, y: point.y, age: 0 };
  if (aim.box) return markThing(aim.box, aim.who);
  const end = walk.route.at(-1) ?? tileOf(player, tileSizePx);
  return {
    kind: 'ground',
    x: (end.x + 0.5) * tileSizePx,
    y: (end.y + 0.5) * tileSizePx,
    age: 0,
  };
}

/** Held up for this long (seconds), the way is planned again round whoever is there, a few times at most. */
const GO_ROUND_AFTER = 0.25;
const MOST_ROUNDS = 4;
/** Only those this near are in the way (tiles). */
const IN_THE_WAY_TILES = 2.5;

const sameTile = (a: TilePoint, b: TilePoint): boolean => a.x === b.x && a.y === b.y;

const tileBehind = ({ x, y }: TilePoint, facing: Direction): TilePoint => ({
  x: x + (facing === 'left' ? 1 : facing === 'right' ? -1 : 0),
  y: y + (facing === 'up' ? 1 : facing === 'down' ? -1 : 0),
});

/** Somebody stands in the way of a tapped walk: round them, if there is a way. */
export function goRound(
  state: GameState,
  others: readonly Spot[],
  planTo: (tile: TilePoint, avoid: readonly TilePoint[], from: Spot) => AutoWalk | null,
  tileSizePx: number,
): void {
  const { autoWalk: walk, player } = state;
  const rounds = walk?.rounds ?? 0;
  if (!walk?.tapped || walk.stuckSeconds < GO_ROUND_AFTER || rounds >= MOST_ROUNDS) return;
  const target = walk.after?.aimedAt ?? walk.tapped;
  const here = tileOf(player, tileSizePx);
  const wentRound = others
    .filter(({ x, y }) => Math.hypot(x - player.x, y - player.y) < IN_THE_WAY_TILES * tileSizePx)
    .filter((other) => other !== walk.after?.who);
  const avoid = wentRound.map((other) => tileOf(other, tileSizePx));
  // (So close that there is no room to turn: a step back first.)
  const back = avoid.some((tile) => sameTile(tile, here)) ? tileBehind(here, player.facing) : null;
  const middle = back && { x: (back.x + 0.5) * tileSizePx, y: (back.y + 0.5) * tileSizePx };
  const way = planTo(target, avoid, middle ?? player);
  if (!way) return;
  state.autoWalk = {
    ...way,
    route: back ? [back, ...way.route] : way.route,
    tapped: walk.tapped,
    rounds: rounds + 1,
    wentRound,
    after: walk.after,
  };
}

/**
 * On the way to somebody: plans the way again when they have moved on (`planTo`), and gives up if
 * they have gone in. A villager waits once the player is near.
 */
export function keepAfter(
  state: GameState,
  people: readonly Villager[],
  planTo: (tile: TilePoint, avoid?: readonly TilePoint[]) => AutoWalk | null,
  config: IslandConfig,
): void {
  const { tileSizePx } = config.map;
  const who = state.autoWalk?.after?.who;
  const villager = people.find((v) => v === who) ?? null;
  const near =
    villager !== null &&
    Math.hypot(villager.x - state.player.x, villager.y - state.player.y) <=
      config.touch.waitTiles * tileSizePx;
  const waiting = near ? villager : null;
  if (state.awaiting !== waiting) {
    if (state.awaiting) state.awaiting.awaited = false;
    if (waiting) waiting.awaited = true;
    state.awaiting = waiting;
  }
  const walk = state.autoWalk;
  if (!walk?.after || !who) return;
  if (!villager && !petsAbout(state).some(({ at }) => at === who)) {
    state.autoWalk = null;
    return;
  }
  const tile = tileOf(who, tileSizePx);
  const { aimedAt } = walk.after;
  if (tile.x === aimedAt.x && tile.y === aimedAt.y) return;
  // (Round whoever it has gone round already, or it would walk into them again.)
  const avoid = (walk.wentRound ?? []).map((other) => tileOf(other, tileSizePx));
  const next = (avoid.length > 0 ? planTo(tile, avoid) : null) ?? planTo(tile);
  if (next) {
    state.autoWalk = {
      ...next,
      stuckSeconds: walk.stuckSeconds,
      tapped: walk.tapped,
      rounds: walk.rounds,
      wentRound: walk.wentRound,
      after: { who, aimedAt: tile },
    };
  }
}
