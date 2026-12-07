import { toIndex, type TilePoint } from '@/shared/engine/grid';
import { OBJECT_REGISTRY } from '../../world/objects';
import { getDoorFrontTile, NO_OBJECT, type WorldObject } from '../../world/world';
import { createStepRng, type GenerationContext, type GenerationStep } from '../context';
import { addObject, objectLayerWithout } from '../objectLayer';
import {
  makesRoomForBrook,
  nearBuilt,
  streamRoutes,
  treesHiding,
  type StreamRoute,
} from '../streamRoute';
import { validateMap } from '../validate';
import { cutOffBesideStream } from '../validateStream';

/** Each tree round the spring counts this much (it rises at the edge of a wood)... */
const WOODS_WORTH = 1;
/** ...each tree felled on the way this much against... */
const FELLED_TREE_COST = 2;
/** ...each other thing cleared (a rock, a bush, flowers) this much... */
const CLEARED_COST = 0.5;
/** ...and each tile of brook this much against (water finds the short way down to the lake). */
const LENGTH_COST = 0.1;
/** ...and each tile of it within `BUILT_REACH` of something built this much against (it runs in the open). */
const NEAR_BUILT_COST = 0.5;
const BUILT_REACH = 2;
/** A little chance between routes that score alike (a fraction of a point). */
const JITTER = 0.1;
/**
 * Rows in front of the spring and the footbridge cleared of trees (their crowns would hide
 * them: the spring's pool reaches up into the row above, so it needs more).
 */
const SPRING_OPEN_ROWS = 2;
const BRIDGE_OPEN_ROWS = 1;
/** Nooks the brook would close off that a felled tree may open again (per route). */
const MOST_OPENINGS = 3;
const SIDES: readonly TilePoint[] = [
  { x: 0, y: -1 },
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
];

/** Trees standing within `reach` tiles of a spring (by its left tile; worked out once per spot). */
function woodsAround(context: GenerationContext, reach: number): (spring: TilePoint) => number {
  const trees = context.objects.filter((o) => OBJECT_REGISTRY[o.kind].category === 'tree');
  const known = new Map<number, number>();
  return (spring) => {
    const key = toIndex(context.size, spring.x, spring.y);
    const found = known.get(key);
    if (found !== undefined) return found;
    const count = trees.filter(
      (o) =>
        o.x <= spring.x + 1 + reach &&
        o.x + OBJECT_REGISTRY[o.kind].footprint.width > spring.x - reach &&
        Math.abs(o.y - spring.y) <= reach,
    ).length;
    known.set(key, count);
    return count;
  };
}

/** The objects a route clears (on its tiles and the spring's, and trees hiding the spring or bridge). */
function clearedBy(context: GenerationContext, route: StreamRoute): Set<number> {
  const { size, occupancy } = context;
  const ids = new Set<number>();
  const tiles = [...route.tiles, route.spring, { x: route.spring.x + 1, y: route.spring.y }];
  for (const tile of tiles) {
    const id = occupancy[toIndex(size, tile.x, tile.y)] ?? NO_OBJECT;
    if (id !== NO_OBJECT) ids.add(id);
  }
  for (const id of treesHiding(context, route.spring, 2, SPRING_OPEN_ROWS)) ids.add(id);
  for (const id of treesHiding(context, route.bridge, 1, BRIDGE_OPEN_ROWS)) ids.add(id);
  return ids;
}

function score(
  context: GenerationContext,
  route: StreamRoute,
  built: Uint8Array,
  woods: (spring: TilePoint) => number,
): number {
  const nearBuiltTiles = route.tiles.filter((t) => built[toIndex(context.size, t.x, t.y)] === 1);
  const cleared = [...clearedBy(context, route)].map((id) => context.objects[id]);
  const felled = cleared.filter((o) => o && OBJECT_REGISTRY[o.kind].category === 'tree').length;
  return (
    WOODS_WORTH * woods(route.spring) -
    FELLED_TREE_COST * felled -
    CLEARED_COST * (cleared.length - felled) -
    LENGTH_COST * route.tiles.length -
    NEAR_BUILT_COST * nearBuiltTiles.length
  );
}

/** The island with the brook laid along the route (what was in the way cleared first). */
function withStream(context: GenerationContext, route: StreamRoute): GenerationContext {
  const cleared = clearedBy(context, route);
  const layer = objectLayerWithout(context, (o) => cleared.has(o.id) && makesRoomForBrook(o));
  for (const tile of route.tiles) {
    const bridge = tile.x === route.bridge.x && tile.y === route.bridge.y;
    addObject(layer, bridge ? 'footbridge' : 'brook', tile.x, tile.y);
  }
  addObject(layer, 'brook_inlet', route.inlet.x, route.inlet.y);
  addObject(layer, 'brook_spring', route.spring.x, route.spring.y);
  return { ...context, objects: layer.objects, occupancy: layer.occupancy };
}

/** Every way the brook could run, best first. */
export function rankStreamRoutes(context: GenerationContext): StreamRoute[] {
  const rng = createStepRng(context, 'carveStream');
  const built = nearBuilt(context, BUILT_REACH);
  const woods = woodsAround(context, context.config.stream.woodsReachTiles);
  return streamRoutes(context, context.config.stream)
    .map((route) => ({
      route,
      score: score(context, route, built, woods) + rng.next() * JITTER,
    }))
    .sort((a, b) => b.score - a.score)
    .map(({ route }) => route);
}

/**
 * A nook the trees had closed in on three sides and the brook closes on the fourth: you could only
 * reach it across the water. A tree (or a bush or rock) round it is felled to open it to the rest.
 * Null if a nook stays closed (the route won't do).
 */
function openNooks(context: GenerationContext, spawn: TilePoint): GenerationContext | null {
  const area = (o: WorldObject | undefined): number => {
    const footprint = o ? OBJECT_REGISTRY[o.kind].footprint : { width: 0, height: 0 };
    return footprint.width * footprint.height;
  };
  let island = context;
  for (let round = 0; round < MOST_OPENINGS; round++) {
    const nook = cutOffBesideStream({ ...island, spawn });
    if (!nook) return island;
    const { size, occupancy, objects } = island;
    const around = SIDES.map((side) => occupancy[toIndex(size, nook.x + side.x, nook.y + side.y)])
      .map((id) => (id === undefined || id === NO_OBJECT ? undefined : objects[id]))
      .filter(
        (o) => o !== undefined && makesRoomForBrook(o) && OBJECT_REGISTRY[o.kind].blocksMovement,
      )
      // (The smallest first: a bush or a sapling rather than a great tree.)
      .sort((a, b) => area(a) - area(b));
    const opened = around
      .map((o) => {
        const layer = objectLayerWithout(island, (other) => other.id === o?.id);
        return { ...island, objects: layer.objects, occupancy: layer.occupancy };
      })
      .find((trial) => {
        const still = cutOffBesideStream({ ...trial, spawn });
        return !still || still.x !== nook.x || still.y !== nook.y;
      });
    if (!opened) return null;
    island = opened;
  }
  return cutOffBesideStream({ ...island, spawn }) ? null : island;
}

/**
 * A brook from a spring at the edge of a wood down to the lake, crossed by a trail at a plank
 * footbridge (see streamRoute.ts for where it may run). The best route that keeps the island whole
 * (every place still reachable, see validateStream.ts) wins; an island with none has no brook.
 * Laid last (before the spawn), so nothing else moves.
 */
export const carveStream: GenerationStep = (context) => {
  const settings = context.config.stream;
  if (!settings.enabled || !context.cabin) return context;
  const ranked = rankStreamRoutes(context);
  // (Judged as the finished island will be, from the cottage door.)
  const spawn = getDoorFrontTile(context.cabin);
  const issues = (island: GenerationContext): string[] =>
    validateMap({ ...island, spawn }, island.config.validation).map((found) => found.code);
  const before = new Set(issues(context));
  for (const route of ranked) {
    // (The quick test first: most routes that won't do close off a nook.)
    const next = openNooks(withStream(context, route), spawn);
    if (next && issues(next).every((code) => before.has(code))) return next;
  }
  return context;
};
