// Tap (or click) to walk: a tapped tile becomes a route for the player, plus
// what to do on arrival. Tapping a sign, a villager or a studio piece walks up
// to it and interacts; tapping a building with an interior walks to its door
// and steps in. Pure: the render layer turns the tap into a tile.
import { findPath, type StepCost } from '@/shared/engine/pathfinding';
import { isInBounds, toIndex, toPoint, type TilePoint } from '@/shared/engine/grid';
import type { Direction, Player } from '../entities/player';
import type { Spot } from './bodies';
import { OBJECT_REGISTRY } from '../world/objects';
import { NO_OBJECT, type World, type WorldObject } from '../world/world';
import type { MovementIntent } from './controls';
import type { Box, Tappable } from './tapAim';

/** The most any sprite rises above its footprint (see `risesTiles`). */
const MOST_RISEN_TILES = Math.max(
  0,
  ...Object.values(OBJECT_REGISTRY).map((definition) => definition.risesTiles ?? 0),
);

/** What happens once the route is walked. */
export type Arrival = 'stop' | 'interact' | 'enter';

export interface AutoWalk {
  /** Tiles still to walk through (their centres), nearest first. */
  route: TilePoint[];
  /** Turn this way on arrival (towards the thing tapped). */
  readonly facing: Direction | null;
  readonly arrival: Arrival;
  /** Seconds left to keep stepping into a door before giving up. */
  pushSeconds: number;
  /** Seconds spent not getting any closer (someone in the way). */
  stuckSeconds: number;
  /** The short way onto the next tile's line was held up: the other way first. */
  longWayFirst?: boolean;
  /** Where the player was at the last step, to notice being stuck. */
  lastX: number;
  lastY: number;
  /** Somebody who may be walking: the way is planned again as they go (`aimedAt`: the tile it leads to). */
  readonly after?: { readonly who: Spot; readonly aimedAt: TilePoint };
  /** The tile that was tapped for it, and how often it has been planned again round somebody in the way. */
  readonly tapped?: TilePoint;
  readonly rounds?: number;
  /** Whoever it went round: still in mind when the way is planned again to somebody who walks on. */
  readonly wentRound?: readonly Spot[];
  /** At a walk however far it is (the quick tour: nobody runs ahead of the keeper). */
  readonly strolls?: boolean;
}

interface Goal {
  readonly tile: TilePoint;
  readonly facing: Direction | null;
}

/**
 * Within this of a tile's middle (or lined up with it this closely), snap onto it (map pixels).
 * More than one step even when running, so a step can never overshoot back and forth across the
 * spot (the player rocked on the spot when it was smaller than a step).
 */
const SNAP_PX = 2.5;
/** Long walks run. */
const RUN_FROM_TILES = 7;
/** How long to keep stepping into a door, and to wait when blocked. */
const DOOR_PUSH_SECONDS = 0.5;
const GIVE_UP_SECONDS = 0.8;

const NEIGHBOURS: readonly (TilePoint & { readonly facing: Direction })[] = [
  { x: 0, y: 1, facing: 'up' }, // stand below, face up
  { x: 0, y: -1, facing: 'down' },
  { x: -1, y: 0, facing: 'right' },
  { x: 1, y: 0, facing: 'left' },
];

export function tileOf(player: Spot, tileSizePx: number): TilePoint {
  return { x: Math.floor(player.x / tileSizePx), y: Math.floor(player.y / tileSizePx) };
}

function isOpen(world: World, x: number, y: number): boolean {
  return isInBounds(world, x, y) && world.blocked[toIndex(world, x, y)] === 0;
}

/** Open tiles next to `tiles` (outside them), each with the way to face them. */
function standingSpots(world: World, tiles: readonly TilePoint[], belowOnly: boolean): Goal[] {
  const inside = new Set(tiles.map((t) => toIndex(world, t.x, t.y)));
  return tiles.flatMap((t) =>
    NEIGHBOURS.filter((n) => !belowOnly || n.facing === 'up').flatMap((n) => {
      const x = t.x + n.x;
      const y = t.y + n.y;
      return isOpen(world, x, y) && !inside.has(toIndex(world, x, y))
        ? [{ tile: { x, y }, facing: n.facing }]
        : [];
    }),
  );
}

function footprintTiles(object: WorldObject): TilePoint[] {
  const { footprint } = OBJECT_REGISTRY[object.kind];
  return Array.from({ length: footprint.width * footprint.height }, (_, i) => ({
    x: object.x + (i % footprint.width),
    y: object.y + Math.floor(i / footprint.width),
  }));
}

/** Where to go for a tapped object, and what to do there. */
function objectGoals(
  world: World,
  object: WorldObject,
  canEnter: boolean,
): { goals: Goal[]; arrival: Arrival } {
  const definition = OBJECT_REGISTRY[object.kind];
  if (definition.door) {
    const front = { x: object.x + definition.door.x, y: object.y + definition.door.y + 1 };
    const arrival: Arrival = canEnter ? 'enter' : definition.interaction ? 'interact' : 'stop';
    return { goals: [{ tile: front, facing: 'up' }], arrival };
  }
  const talks = Boolean(definition.interaction ?? definition.signpost);
  const spots = standingSpots(world, footprintTiles(object), Boolean(definition.wallMounted));
  return { goals: spots, arrival: talks ? 'interact' : 'stop' };
}

/** The shortest walkable route from the player to any of the goals. */
function shortestRoute(
  world: World,
  from: TilePoint,
  goals: readonly Goal[],
): { route: TilePoint[]; goal: Goal } | null {
  const cost: StepCost = (index) => (world.blocked[index] === 0 ? 1 : Infinity);
  const start = toIndex(world, from.x, from.y);
  let best: { route: TilePoint[]; goal: Goal } | null = null;
  for (const goal of goals) {
    const path =
      goal.tile.x === from.x && goal.tile.y === from.y
        ? [start]
        : findPath(world, start, toIndex(world, goal.tile.x, goal.tile.y), cost);
    if (path && (!best || path.length - 1 < best.route.length)) {
      best = { route: path.slice(1).map((i) => toPoint(world, i)), goal };
    }
  }
  return best;
}

/** What stands on a tile: a villager, a solid object, or nothing. */
type Thing =
  | { readonly kind: 'villager'; readonly tile: TilePoint }
  | { readonly kind: 'object'; readonly object: WorldObject }
  /** Something put up for a season that you can use (the cocoa stand, the merchant's stall). */
  | { readonly kind: 'stand'; readonly tile: TilePoint }
  | null;

function thingAt(
  world: World,
  villagers: readonly Spot[],
  tile: TilePoint,
  tileSizePx: number,
): Thing {
  if (!isInBounds(world, tile.x, tile.y)) return null;
  const villager = villagers.some((v) => {
    const at = tileOf(v, tileSizePx);
    return at.x === tile.x && at.y === tile.y;
  });
  if (villager) return { kind: 'villager', tile };
  const id = world.occupancy[toIndex(world, tile.x, tile.y)] ?? NO_OBJECT;
  const object = id === NO_OBJECT ? undefined : world.objects[id];
  return object && OBJECT_REGISTRY[object.kind].blocksMovement ? { kind: 'object', object } : null;
}

/** The things to read or use near a point (not buildings), for a tap that just misses them. */
export function usableNear(world: World, point: Spot, tileSizePx: number): Tappable[] {
  const at = tileOf(point, tileSizePx);
  const near = new Set<WorldObject>();
  for (let y = at.y - NEAR_TILES; y <= at.y + NEAR_TILES; y++) {
    for (let x = at.x - NEAR_TILES; x <= at.x + NEAR_TILES; x++) {
      const thing = thingAt(world, [], { x, y }, tileSizePx);
      if (thing?.kind === 'object' && isSmallInteractive(thing)) near.add(thing.object);
    }
  }
  return [...near].map((object) => {
    const box = objectBox(object, tileSizePx);
    // (Each of a wide thing's tiles may open something of its own: the one under the finger.)
    const { footprint } = OBJECT_REGISTRY[object.kind];
    const tile = {
      x: Math.min(object.x + footprint.width - 1, Math.max(object.x, at.x)),
      y: Math.min(object.y + footprint.height - 1, Math.max(object.y, at.y)),
    };
    return { box, tile };
  });
}

/** How far round a tap to look (a fingertip is never further off than this). */
const NEAR_TILES = 2;
/** Small things rise about this much above the ground they stand on. */
const RISE_PX = 8;
const DOOR_RISE_PX = 6;

/** What you see of a thing you tapped: a building's door, or the whole of anything else. */
export function objectBox(object: WorldObject, tileSizePx: number): Box {
  const { footprint, door } = OBJECT_REGISTRY[object.kind];
  const left = (object.x + (door?.x ?? 0)) * tileSizePx;
  const top = (object.y + (door?.y ?? 0)) * tileSizePx;
  const [width, height] = door ? [1, 1] : [footprint.width, footprint.height];
  return {
    left,
    top: top - (door ? DOOR_RISE_PX : RISE_PX),
    right: left + width * tileSizePx,
    bottom: top + height * tileSizePx,
  };
}

/** The thing with a use (a building's door too) that a tap on `tile` is exactly on, if any. */
export function usableObjectAt(
  world: World,
  tile: TilePoint,
  tileSizePx: number,
): WorldObject | null {
  const thing = tappedThing(world, [], tile, tileSizePx, []);
  if (thing?.kind !== 'object') return null;
  const definition = OBJECT_REGISTRY[thing.object.kind];
  const isUsable = definition.door ?? definition.interaction ?? definition.signpost;
  return isUsable ? thing.object : null;
}

/** People and small things you can talk to or read (not buildings). */
function isSmallInteractive(thing: Thing): boolean {
  if (!thing) return false;
  if (thing.kind !== 'object') return true;
  const definition = OBJECT_REGISTRY[thing.object.kind];
  return !definition.door && Boolean(definition.interaction ?? definition.signpost);
}

/**
 * What a tap on `tile` means. Sprites rise about a tile above where they
 * stand, so a tap just above a villager, a sign or the mailbox counts for them
 * (they are drawn in front of whatever is behind).
 */
function tappedThing(
  world: World,
  villagers: readonly Spot[],
  tile: TilePoint,
  tileSizePx: number,
  stands: readonly TilePoint[],
): Thing {
  const here = thingAt(world, villagers, tile, tileSizePx);
  if (isSmallInteractive(here)) return here;
  const stand = stands.find((s) => s.x === tile.x && (s.y === tile.y || s.y === tile.y + 1));
  if (stand) return { kind: 'stand', tile: stand };
  const below = thingAt(world, villagers, { x: tile.x, y: tile.y + 1 }, tileSizePx);
  if (isSmallInteractive(below)) return below;
  return here ?? risingOver(world, villagers, tile, tileSizePx);
}

/** The tall thing whose sprite rises over an empty tile (the lighthouse's tower), if any. */
function risingOver(
  world: World,
  villagers: readonly Spot[],
  tile: TilePoint,
  tileSizePx: number,
): Thing {
  for (let dy = 1; dy <= MOST_RISEN_TILES; dy++) {
    const thing = thingAt(world, villagers, { x: tile.x, y: tile.y + dy }, tileSizePx);
    if (thing?.kind !== 'object') continue;
    const rises = OBJECT_REGISTRY[thing.object.kind].risesTiles ?? 0;
    // (Only from its top row: a tap above the lower rows of a building is a tap on its roof.)
    if (thing.object.y === tile.y + dy && rises >= dy) return thing;
  }
  return null;
}

function withStands(world: World, stands: readonly TilePoint[]): World {
  if (stands.length === 0) return world;
  const blocked = world.blocked.slice();
  for (const { x, y } of stands) blocked[toIndex(world, x, y)] = 1;
  return { ...world, blocked };
}

/** The spots nobody stands on (behind the counter, say); all of them if there is somebody on each. */
function withRoom(goals: Goal[], villagers: readonly Spot[], tileSizePx: number): Goal[] {
  const free = goals.filter(
    ({ tile }) =>
      !villagers.some((v) => {
        const at = tileOf(v, tileSizePx);
        return at.x === tile.x && at.y === tile.y;
      }),
  );
  return free.length > 0 ? free : goals;
}

/** Turns a tap on `tile` into a walk, or null if there's nowhere to go. */
export function planTap(
  world: World,
  player: Spot,
  /** Everybody you can walk up to: villagers, and the cat and the puppy. */
  villagers: readonly Spot[],
  tile: TilePoint,
  tileSizePx: number,
  /** Where things stand that are put up for a season, to walk up to and use. */
  stands: readonly TilePoint[] = [],
  /** A door you can walk in at just now. (At any other, the bakery's at night say: up to it, to read why.) */
  canEnter: (building: WorldObject) => boolean = ({ kind }) =>
    OBJECT_REGISTRY[kind].interior !== undefined,
  /** One big thing put up for a day, to walk up to from any side (the harvest table and its benches). */
  table: readonly TilePoint[] = [],
  /** Tiles to keep off: somebody stands there. */
  avoid: readonly TilePoint[] = [],
): AutoWalk | null {
  if (!isInBounds(world, tile.x, tile.y)) return null;
  const from = tileOf(player, tileSizePx);
  // (What is put up for a season isn't in the world's own ground: round it, like everything else.)
  const ground = withStands(world, [...stands, ...table, ...avoid]);
  let goals: Goal[];
  let arrival: Arrival = 'stop';
  const thing = tappedThing(world, villagers, tile, tileSizePx, stands);
  // (What's on it, and whoever sits behind it, rise a tile above it.)
  const onTable = table.some((t) => t.x === tile.x && (t.y === tile.y || t.y === tile.y + 1));
  if (onTable && thing?.kind !== 'villager') {
    goals = withRoom(standingSpots(ground, table, false), villagers, tileSizePx);
    arrival = 'interact';
  } else if (thing?.kind === 'villager' || thing?.kind === 'stand') {
    goals = standingSpots(ground, [thing.tile], false);
    if (thing.kind === 'stand') goals = withRoom(goals, villagers, tileSizePx);
    arrival = 'interact';
  } else if (thing?.kind === 'object') {
    ({ goals, arrival } = objectGoals(ground, thing.object, canEnter(thing.object)));
  } else if (isOpen(ground, tile.x, tile.y)) {
    goals = [{ tile, facing: null }];
  } else {
    goals = standingSpots(ground, [tile], false); // water, a wall: go as close as possible
  }
  const best = shortestRoute(ground, from, goals);
  return best && setOut(best, arrival, player);
}

const setOut = (
  best: { readonly route: TilePoint[]; readonly goal: Goal },
  arrival: Arrival,
  from: Spot,
): AutoWalk => ({
  route: best.route,
  facing: best.goal.facing,
  arrival,
  pushSeconds: DOOR_PUSH_SECONDS,
  stuckSeconds: 0,
  lastX: from.x,
  lastY: from.y,
});

/** A stroll to one tile (the quick tour), round `avoid`; null if there is no way. */
export function walkTo(
  world: World,
  from: Spot,
  goal: { readonly tile: TilePoint; readonly facing: Direction },
  arrival: Arrival,
  tileSizePx: number,
  avoid: readonly TilePoint[] = [],
): AutoWalk | null {
  const best = shortestRoute(withStands(world, avoid), tileOf(from, tileSizePx), [goal]);
  return best && { ...setOut(best, arrival, from), strolls: true };
}

/** Held up this long (seconds), the last little nudge onto the line may be what it is caught on. */
const NUDGE_OFF_AFTER = 0.2;

/**
 * One axis at a time (4-way), the shorter way first: planned from beside the middle of a tile, a walk
 * gets onto its line before it follows it (or it would cut the corner, into whatever stands there).
 * Lined up, it snaps onto the line, so it never rocks across it; not when it is `stuck`: then it goes
 * on beside it (the nudge had it bump into a cat lying there). And `longWayFirst` when the short way is
 * where somebody stands.
 */
function towards(
  player: Player,
  target: TilePoint,
  stuck: boolean,
  longWayFirst: boolean,
): MovementIntent {
  const offX = target.x - player.x;
  const offY = target.y - player.y;
  const [awayX, awayY] = [Math.abs(offX), Math.abs(offY)];
  const alongX: MovementIntent = {
    dx: Math.sign(offX),
    dy: 0,
    run: false,
    facing: offX > 0 ? 'right' : 'left',
  };
  const alongY: MovementIntent = {
    dx: 0,
    dy: Math.sign(offY),
    run: false,
    facing: offY > 0 ? 'down' : 'up',
  };
  if (awayX > SNAP_PX && awayY > SNAP_PX) {
    return awayX <= awayY !== longWayFirst ? alongX : alongY;
  }
  if (awayX > SNAP_PX) {
    if (!stuck) player.y = target.y;
    return alongX;
  }
  if (!stuck) player.x = target.x;
  return alongY;
}

const STILL: MovementIntent = { dx: 0, dy: 0, run: false, facing: undefined };

export type WalkStep =
  /** Keep moving with this intent. */
  | { readonly kind: 'move'; readonly intent: MovementIntent }
  /** Arrived: face the thing and interact with it now. */
  | { readonly kind: 'interact' }
  /** Done (arrived, or gave up). */
  | { readonly kind: 'done' };

/** How far (px) the walk still goes: to the next tile's middle, then from middle to middle. */
export function walkLeftPx(walk: AutoWalk, player: Player, tileSizePx: number): number {
  let left = 0;
  let from = { x: player.x, y: player.y };
  for (const tile of walk.route) {
    const centre = { x: (tile.x + 0.5) * tileSizePx, y: (tile.y + 0.5) * tileSizePx };
    left += Math.hypot(centre.x - from.x, centre.y - from.y);
    from = centre;
  }
  return left;
}

/**
 * Follows the walk for one fixed step: heads for the next tile centre (snapping
 * onto it when close), turns on arrival and then stops, asks to interact, or
 * keeps stepping into the door until the door takes over.
 */
export function followWalk(
  walk: AutoWalk,
  player: Player,
  stepSeconds: number,
  tileSizePx: number,
): WalkStep {
  const [next] = walk.route;
  if (next) {
    const centre = { x: (next.x + 0.5) * tileSizePx, y: (next.y + 0.5) * tileSizePx };
    if (Math.hypot(centre.x - player.x, centre.y - player.y) <= SNAP_PX) {
      player.x = centre.x;
      player.y = centre.y;
      walk.route.shift();
      walk.stuckSeconds = 0;
      walk.longWayFirst = false;
      return followWalk(walk, player, 0, tileSizePx);
    }
    // Moved less than half a pixel since the last step: something is in the way.
    const moved = Math.hypot(player.x - walk.lastX, player.y - walk.lastY);
    walk.lastX = player.x;
    walk.lastY = player.y;
    walk.stuckSeconds = moved < 0.5 && stepSeconds > 0 ? walk.stuckSeconds + stepSeconds : 0;
    if (walk.stuckSeconds > GIVE_UP_SECONDS) return { kind: 'done' };
    const stuck = walk.stuckSeconds > NUDGE_OFF_AFTER;
    // (Kept to until the next tile: back to the short way, it would be held up by them again.)
    if (stuck) walk.longWayFirst = true;
    const intent = towards(player, centre, stuck, walk.longWayFirst === true);
    const run = !walk.strolls && walk.route.length >= RUN_FROM_TILES;
    return { kind: 'move', intent: { ...intent, run } };
  }
  if (walk.facing) player.facing = walk.facing;
  if (walk.arrival === 'interact') return { kind: 'interact' };
  if (walk.arrival === 'enter' && walk.pushSeconds > 0) {
    walk.pushSeconds -= stepSeconds;
    return { kind: 'move', intent: { ...STILL, dy: -1, facing: 'up' } };
  }
  return { kind: 'done' };
}
