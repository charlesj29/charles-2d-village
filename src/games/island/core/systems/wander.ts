// Villagers wander: stand a while, pick a random free tile in the village,
// walk there along an A* route that never leaves the village, repeat. They
// walk like the player (same movement and collision) and stop to face the
// player while talking. They keep out of each other's way: routes avoid the
// tiles other villagers stand on, step onto next or head for, and a villager
// that still bumps into another plans a way round instead of waiting. They go
// round the rabbits, the kid and the puppy the same way. Only the player can
// make them wait. Now and then a stroll goes to the notice board instead (a `ReadingSpot`): they
// stand facing it a while, mulling it over, then wander on.
import { toIndex, toPoint, type TilePoint } from '@/shared/engine/grid';
import { findPath } from '@/shared/engine/pathfinding';
import type { Rng } from '@/shared/engine/random';
import { hitboxAt, type Direction, type Player } from '../entities/player';
import { stepsInto, overlaps, type Villager } from '../entities/villager';
import type { World } from '../world/world';
import {
  bumpsIntoSmall,
  SQUEEZE_AFTER_SECONDS,
  SQUEEZE_SECONDS,
  tileUnder,
  type Spot,
} from './bodies';
import { movePlayer, type MovementSettings } from './movement';

export interface WanderSettings {
  readonly walkSpeedTilesPerSecond: number;
  readonly minRestSeconds: number;
  readonly maxRestSeconds: number;
  /** Give up on a route after being blocked this long. */
  readonly giveUpSeconds: number;
}

/**
 * A place strollers now and then walk to and stand facing a while (the notice board): where to
 * stand, which way to face, how often a stroll goes there, and how long they stay.
 */
export interface ReadingSpot {
  readonly fronts: readonly TilePoint[];
  readonly facing: Direction;
  readonly chance: number;
  readonly minSeconds: number;
  readonly maxSeconds: number;
  /** The bubble over a reader as they start (mulling it over), and for how long. */
  readonly bubbleSeconds: number;
}

/** Closer than this to a waypoint's centre counts as arrived. */
const ARRIVE_PX = 0.75;
const TRIES_PER_PICK = 8;

/** Wandering keeps to the village; an errand (the dock, home...) may use any open path. */
const canWalk = (villager: Villager, index: number): boolean =>
  villager.errand ? villager.roam.has(index) : villager.home.has(index);

/** Who else is about: the player (who may block) and the other villagers (who are avoided). */
export interface Crowd {
  /** Null while the player is indoors. */
  readonly player: Player | null;
  readonly villagers: readonly Villager[];
  /** Everyone else about on foot (rabbits, the kid, the puppy): gone round, like villagers. */
  readonly others?: readonly Spot[];
  /** Things standing still (the kid's snowman): always gone round, never squeezed past. */
  readonly solid?: readonly Spot[];
}

const tileIndexOf = (world: World, body: Player, tileSizePx: number): number =>
  toIndex(world, Math.floor(body.x / tileSizePx), Math.floor(body.y / tileSizePx));

/** Going somewhere, or kept from it: someone met head-on in a narrow gap can be squeezed past. */
const onTheMove = (other: Villager): boolean =>
  !other.atErrand &&
  !other.talking &&
  !other.chat &&
  (other.route.length > 0 || other.jammed > 0 || other.errand !== null);

/**
 * Somebody walking further off than this (tiles) is not in the way: they will be gone by then, and going
 * right round the village for them would be silly.
 */
const FAR_OFF_TILES = 5;

const farOff = (villager: Villager, other: Spot, tileSizePx: number): boolean =>
  Math.hypot(other.x - villager.x, other.y - villager.y) > FAR_OFF_TILES * tileSizePx;

/** On their way somewhere, or only stopped for a word or a look: worth waiting for. */
const soonGone = (other: Villager): boolean => !other.atErrand && !other.talking && !other.awaited;

/**
 * Tiles other villagers (and the player) stand on or are stepping onto right now: never walk through these.
 * `staying`: only those who won't be gone in a moment.
 */
function occupiedTiles(
  villager: Villager,
  crowd: Crowd,
  world: World,
  tileSizePx: number,
  staying = false,
): Set<number> {
  const occupied = new Set<number>();
  if (crowd.player) occupied.add(tileIndexOf(world, crowd.player, tileSizePx));
  for (const thing of crowd.solid ?? []) occupied.add(tileUnder(thing, world, tileSizePx));
  if (villager.squeezing <= 0) {
    for (const other of crowd.others ?? []) occupied.add(tileUnder(other, world, tileSizePx));
  }
  for (const other of crowd.villagers) {
    if (other === villager || (staying && soonGone(other))) continue;
    // Two who ended up on one tile: the one who was here first goes on first, or neither ever would.
    const together =
      tileIndexOf(world, other, tileSizePx) === tileIndexOf(world, villager, tileSizePx);
    if (together && villager.id < other.id) continue;
    if (onTheMove(other) && (villager.squeezing > 0 || farOff(villager, other, tileSizePx)))
      continue;
    // Someone on a bench keeps their feet in: there is room to walk past, on the way somewhere.
    if (other.sitting && other.errand?.bench && villager.errand) continue;
    occupied.add(tileIndexOf(world, other, tileSizePx));
    const next = other.route[0];
    if (next) occupied.add(toIndex(world, next.x, next.y));
  }
  return occupied;
}

/** Where the other villagers are heading: not picked as a new destination (no two share one). */
function heldGoals(villager: Villager, crowd: Crowd, world: World): Set<number> {
  const goals = new Set<number>();
  for (const other of crowd.villagers) {
    const goal = other.route.at(-1);
    if (other !== villager && goal) goals.add(toIndex(world, goal.x, goal.y));
  }
  return goals;
}

/**
 * A way round this many steps longer than the way on is no way round (right round the village,
 * because someone came the other way down a lane): they wait for them instead, and squeeze past
 * before long. Only if that doesn't help (somebody standing there) do they go the long way.
 */
const LONG_WAY_ROUND_STEPS = 14;
const isLongWayRound = (route: readonly number[] | null, straight: readonly number[]): boolean =>
  !route || route.length > straight.length + LONG_WAY_ROUND_STEPS;

/**
 * A route inside the home area round blocked and occupied tiles: to `goal` if
 * given (it may be occupied for a moment, someone passing through; and better wait for someone than
 * go a very long way round them), otherwise to a random free tile nobody else is heading for. Empty
 * if there is none.
 */
function planRoute(
  villager: Villager,
  world: World,
  crowd: Crowd,
  rng: Rng,
  tileSizePx: number,
  goal?: TilePoint,
): TilePoint[] {
  const start = tileIndexOf(world, villager, tileSizePx);
  const occupied = occupiedTiles(villager, crowd, world, tileSizePx);
  const target = goal ? toIndex(world, goal.x, goal.y) : -1;
  const costRound =
    (people: ReadonlySet<number>) =>
    (index: number): number => {
      if (!canWalk(villager, index) || world.blocked[index] !== 0) return Infinity;
      return people.has(index) && index !== target ? Infinity : 1;
    };
  const stepCost = costRound(occupied);
  const staying = (): Set<number> => occupiedTiles(villager, crowd, world, tileSizePx, true);
  const taken = heldGoals(villager, crowd, world);
  const candidates = goal
    ? [target]
    : Array.from({ length: TRIES_PER_PICK }, () => rng.pick(villager.homeTiles)).filter(
        (index) => !taken.has(index) && !occupied.has(index),
      );
  for (const candidate of candidates) {
    if (candidate === start || !Number.isFinite(stepCost(candidate))) continue;
    const route = findPath(world, start, candidate, stepCost);
    const waiting = goal ? findPath(world, start, candidate, costRound(staying())) : null;
    const best = waiting && isLongWayRound(route, waiting) ? waiting : route;
    if (best) return best.slice(1).map((index) => toPoint(world, index));
  }
  return [];
}

/** A route to a free place in front of the reading spot (empty if none is free or reachable). */
function routeToRead(
  villager: Villager,
  world: World,
  crowd: Crowd,
  rng: Rng,
  tileSizePx: number,
  reading: ReadingSpot,
): TilePoint[] {
  const taken = heldGoals(villager, crowd, world);
  const occupied = occupiedTiles(villager, crowd, world, tileSizePx);
  for (const front of reading.fronts) {
    const index = toIndex(world, front.x, front.y);
    if (taken.has(index) || occupied.has(index)) continue;
    const route = planRoute(villager, world, crowd, rng, tileSizePx, front);
    if (route.length > 0) return route;
  }
  return [];
}

/** Arrived in front of the reading spot: turn to it and stay a while, mulling it over. */
function startReading(villager: Villager, rng: Rng, reading: ReadingSpot): void {
  villager.facing = reading.facing;
  villager.restTime = rng.range(reading.minSeconds, reading.maxSeconds);
  villager.bubble = { kind: 'dots', seconds: reading.bubbleSeconds };
}

const standsAt = (villager: Villager, tile: TilePoint, tileSizePx: number): boolean =>
  Math.floor(villager.x / tileSizePx) === tile.x && Math.floor(villager.y / tileSizePx) === tile.y;

/** A route to the villager's errand, or to `goal` on the way (empty if there's no way right now). */
export function planErrandRoute(
  villager: Villager,
  world: World,
  crowd: Crowd,
  rng: Rng,
  tileSizePx: number,
  goal?: TilePoint,
): TilePoint[] {
  const target = goal ?? villager.errand?.goal;
  if (!target) return [];
  const route = planRoute(villager, world, crowd, rng, tileSizePx, target);
  if (route.length > 0 || !crowd.others?.length) return route;
  // An animal across the only way in: set off all the same (it moves on, or they squeeze past).
  const people = { player: crowd.player, villagers: crowd.villagers, solid: crowd.solid };
  return planRoute(villager, world, people, rng, tileSizePx, target);
}

/** A short pause before trying again when the way is blocked by another villager. */
const REPLAN_PAUSE_SECONDS = 0.4;
/** Gone round somebody this often on one walk: squeeze past instead (or the two do it for ever). */
const DETOURS_BEFORE_SQUEEZING = 3;

function rest(villager: Villager, rng: Rng, settings: WanderSettings): void {
  villager.route = [];
  villager.stuckTime = 0;
  villager.restTime = rng.range(settings.minRestSeconds, settings.maxRestSeconds);
}

/** The next waypoint is the tile beside them, in the same row (routes go one tile at a time). */
const isSideways = (villager: Villager, target: Spot, tileSizePx: number): boolean =>
  Math.abs(target.x - villager.x) > tileSizePx / 2;

/**
 * One axis at a time (4-way, like the player): line up on x, then walk along y. On to a tile beside them
 * the other way about: up from a seat they step out first, not along over the knees of whoever sits next.
 */
function stepTowards(
  villager: Villager,
  target: Spot,
  tileSizePx: number,
): { dx: number; dy: number; facing: Direction } {
  const offX = target.x - villager.x;
  const offY = target.y - villager.y;
  if (isSideways(villager, target, tileSizePx) && offY !== 0) {
    return { dx: 0, dy: Math.sign(offY), facing: offY > 0 ? 'down' : 'up' };
  }
  if (Math.abs(offX) > ARRIVE_PX / 2) {
    return { dx: Math.sign(offX), dy: 0, facing: offX > 0 ? 'right' : 'left' };
  }
  return { dx: 0, dy: Math.sign(offY), facing: offY > 0 ? 'down' : 'up' };
}

/** Kept from going on for a while: squeeze past, for a moment (nobody is stuck for ever). */
export function jam(villager: Villager, seconds: number): void {
  villager.jammed += seconds;
  if (villager.jammed < SQUEEZE_AFTER_SECONDS) return;
  villager.jammed = 0;
  villager.squeezing = SQUEEZE_SECONDS;
}

/**
 * Plans round the other villagers to the same goal. If there's no way yet (or only a very long one),
 * keeps the goal and pauses briefly; only after a long while picks another.
 */
function detour(
  villager: Villager,
  world: World,
  crowd: Crowd,
  rng: Rng,
  settings: WanderSettings,
  tileSizePx: number,
): void {
  const goal = villager.route.at(-1);
  const occupied = occupiedTiles(villager, crowd, world, tileSizePx);
  const taken = (tile: TilePoint): boolean => occupied.has(toIndex(world, tile.x, tile.y));
  const route = goal ? planRoute(villager, world, crowd, rng, tileSizePx, goal) : [];
  const [first] = route;
  const behind = first !== undefined && taken(first);
  // (Right beside the goal, with someone standing on it, the way there is no way round.)
  const beside = behind && route.length === 1;
  const long = route.length > villager.route.length + LONG_WAY_ROUND_STEPS;
  // (Right behind someone who will be gone in a moment: wait for them.)
  if ((behind && !beside) || (villager.squeezing <= 0 && long)) {
    villager.pauseTime = REPLAN_PAUSE_SECONDS;
    jam(villager, REPLAN_PAUSE_SECONDS);
    return;
  }
  if (first && !beside) {
    villager.detours += 1;
    villager.route = route;
    if (villager.detours >= DETOURS_BEFORE_SQUEEZING) {
      villager.detours = 0;
      villager.squeezing = SQUEEZE_SECONDS;
      // (Straight on, past them: the way round is what they keep meeting on.)
      const straight = goal ? planRoute(villager, world, crowd, rng, tileSizePx, goal) : [];
      if (straight.length > 0) villager.route = straight;
    }
    villager.stuckTime = 0;
    return;
  }
  villager.pauseTime = REPLAN_PAUSE_SECONDS;
  villager.stuckTime += REPLAN_PAUSE_SECONDS;
  jam(villager, REPLAN_PAUSE_SECONDS);
  if (villager.stuckTime > settings.giveUpSeconds) rest(villager, rng, settings);
}

/** Half way between two tiles they would be out of reach from the tile beside them. */
export const inTileMiddle = ({ x, y }: Spot, tileSizePx: number): boolean =>
  [x, y].every((at) => Math.abs(((at / tileSizePx) % 1) - 0.5) * tileSizePx < ARRIVE_PX / 2);

const wayTo = (from: Spot, to: Spot): Direction => {
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 'right' : 'left';
  return dy > 0 ? 'down' : 'up';
};

/** Stopped for a word on the way: on to the middle of the tile first, in nobody's way and within reach. */
function takeLastSteps(
  villager: Villager,
  world: World,
  crowd: Crowd,
  stepSeconds: number,
  settings: WanderSettings,
  tileSizePx: number,
): void {
  const [next] = villager.route;
  if (!next || inTileMiddle(villager, tileSizePx)) return;
  if (occupiedTiles(villager, crowd, world, tileSizePx).has(toIndex(world, next.x, next.y))) return;
  const target = { x: (next.x + 0.5) * tileSizePx, y: (next.y + 0.5) * tileSizePx };
  const [dx, dy] = [target.x - villager.x, target.y - villager.y];
  const far = Math.hypot(dx, dy);
  // (Between two neighbouring tiles that are both open: nothing to bump into.)
  if (far > tileSizePx) return;
  const step = Math.min(far, settings.walkSpeedTilesPerSecond * tileSizePx * stepSeconds);
  villager.x += (dx / far) * step;
  villager.y += (dy / far) * step;
  villager.moving = true;
}

export function updateVillager(
  villager: Villager,
  world: World,
  crowd: Crowd,
  rng: Rng,
  stepSeconds: number,
  settings: WanderSettings,
  movement: MovementSettings,
  tileSizePx: number,
  reading?: ReadingSpot,
): void {
  villager.previousX = villager.x;
  villager.previousY = villager.y;
  villager.moving = false;
  villager.squeezing = Math.max(0, villager.squeezing - stepSeconds);
  if (villager.talking) return;
  if (villager.chat) {
    takeLastSteps(villager, world, crowd, stepSeconds, settings, tileSizePx);
    return;
  }
  if (villager.awaited && inTileMiddle(villager, tileSizePx)) {
    if (crowd.player) villager.facing = wayTo(villager, crowd.player);
    return;
  }
  if (villager.pauseTime > 0) {
    villager.pauseTime -= stepSeconds;
    return;
  }

  if (villager.route.length === 0) {
    // On an errand the routine decides what happens next (no wandering off).
    if (villager.errand) return;
    villager.restTime -= stepSeconds;
    if (villager.restTime <= 0) {
      const toRead =
        reading && rng.next() < reading.chance
          ? routeToRead(villager, world, crowd, rng, tileSizePx, reading)
          : [];
      villager.route =
        toRead.length > 0 ? toRead : planRoute(villager, world, crowd, rng, tileSizePx);
      if (villager.route.length === 0) {
        // Shut in by animals: set off all the same (they move on, or are squeezed past).
        const people = { player: crowd.player, villagers: crowd.villagers };
        villager.route = planRoute(villager, world, people, rng, tileSizePx);
      }
      if (villager.route.length === 0) rest(villager, rng, settings);
    }
    return;
  }

  const [next] = villager.route;
  if (!next) return;
  // Someone else has since claimed the next tile: go round them.
  if (occupiedTiles(villager, crowd, world, tileSizePx).has(toIndex(world, next.x, next.y))) {
    detour(villager, world, crowd, rng, settings, tileSizePx);
    return;
  }
  const target = { x: (next.x + 0.5) * tileSizePx, y: (next.y + 0.5) * tileSizePx };
  if (Math.hypot(target.x - villager.x, target.y - villager.y) <= ARRIVE_PX) {
    villager.x = target.x;
    villager.y = target.y;
    villager.route.shift();
    if (villager.route.length === 0) {
      villager.detours = 0;
      if (villager.errand) villager.stuckTime = 0;
      else {
        rest(villager, rng, settings);
        if (reading?.fronts.some((front) => standsAt(villager, front, tileSizePx))) {
          startReading(villager, rng, reading);
        }
      }
    }
    return;
  }

  // Closer to the line (or the waypoint) than one step: onto it exactly, never back and forth past it.
  const stepPx = settings.walkSpeedTilesPerSecond * villager.speedFactor * tileSizePx * stepSeconds;
  if (Math.abs(target.x - villager.x) <= stepPx) villager.x = target.x;
  if (villager.x === target.x && Math.abs(target.y - villager.y) <= stepPx) {
    villager.y = target.y;
    villager.moving = true;
    return;
  }
  if (isSideways(villager, target, tileSizePx) && Math.abs(target.y - villager.y) <= stepPx) {
    villager.y = target.y;
  }
  const step = stepTowards(villager, target, tileSizePx);
  villager.facing = step.facing;
  const speed = {
    ...movement,
    walkSpeedTilesPerSecond: settings.walkSpeedTilesPerSecond * villager.speedFactor,
  };
  // Squeezing past someone met head-on (and never stuck half way): they don't block.
  const here = hitboxAt(villager.x, villager.y, movement);
  const inTheWay = crowd.villagers.filter(
    (v) =>
      v !== villager &&
      !(villager.squeezing > 0 && onTheMove(v)) &&
      !overlaps(here, hitboxAt(v.x, v.y, movement)),
  );
  movePlayer(villager, { ...step, run: false }, world, stepSeconds, speed, tileSizePx);
  if (
    stepsInto(villager, inTheWay, movement) ||
    (villager.squeezing <= 0 && bumpsIntoSmall(villager, crowd.others ?? [], movement)) ||
    bumpsIntoSmall(villager, crowd.solid ?? [], movement)
  ) {
    // Another villager (or an animal, the kid): step back and plan a way round them.
    villager.x = villager.previousX;
    villager.y = villager.previousY;
    villager.moving = false;
    jam(villager, stepSeconds);
    detour(villager, world, crowd, rng, settings, tileSizePx);
    return;
  }
  if (crowd.player && stepsInto(villager, [crowd.player], movement)) {
    // The player is in the way: step back and wait; give up if it lasts.
    villager.x = villager.previousX;
    villager.y = villager.previousY;
    villager.moving = false;
    villager.stuckTime += stepSeconds;
    if (villager.stuckTime > settings.giveUpSeconds) rest(villager, rng, settings);
    return;
  }
  villager.stuckTime = 0;
  villager.jammed = Math.max(0, villager.jammed - stepSeconds / 2);
}

const OPPOSITE: Readonly<Record<Direction, Direction>> = {
  up: 'down',
  down: 'up',
  left: 'right',
  right: 'left',
};

/** Starts a conversation: the villager stops and turns to face the player. */
export function startTalking(villager: Villager, player: Player): void {
  villager.talking = true;
  villager.moving = false;
  villager.facing = OPPOSITE[player.facing];
}
