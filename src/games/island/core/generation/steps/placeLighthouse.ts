import {
  CARDINAL_DIRECTIONS,
  EIGHT_DIRECTIONS,
  forEachNeighbor,
  isInBounds,
  toIndex,
  type TilePoint,
} from '@/shared/engine/grid';
import { LIGHTHOUSE_DOOR, LIGHTHOUSE_FOOTPRINT } from '../../world/lighthouse';
import { OBJECT_REGISTRY } from '../../world/objects';
import { TileId } from '../../world/tiles';
import { getDoorFrontTile, NO_OBJECT, type WorldObject } from '../../world/world';
import { createStepRng, type GenerationContext, type GenerationStep } from '../context';
import {
  lighthouseArea,
  lighthouseSpots,
  makesWayForLighthouse,
  type LighthouseSpot,
} from '../lighthouseSpots';
import { addObject, objectLayerWithout } from '../objectLayer';
import { makesWay } from '../quietSpots';
import { validateMap } from '../validate';

/** Spots tried in each round of the search (the rest are hardly worse, just slower to check). */
const MOST_TRIES = 12;

/** The way from its door to the nearest trail (tiles to turn into path), or null if too far. */
function trailToDoor(
  context: GenerationContext,
  spot: LighthouseSpot,
  longest: number,
): TilePoint[] | null {
  const { size, terrain, objects, occupancy, reserved } = context;
  const front = { x: spot.x + LIGHTHOUSE_DOOR.x, y: spot.y + LIGHTHOUSE_FOOTPRINT.height };
  const start = toIndex(size, front.x, front.y);
  if (terrain[start] !== TileId.Sand && terrain[start] !== TileId.Grass) return [];
  const area = lighthouseArea(spot);
  // Rocky ledges keep a tile clear of trails all round (see placeLedges).
  const besideLedge = (x: number, y: number): boolean =>
    EIGHT_DIRECTIONS.some(
      (d) =>
        isInBounds(size, x + d.x, y + d.y) &&
        terrain[toIndex(size, x + d.x, y + d.y)] === TileId.Cliff,
    );
  if (besideLedge(front.x, front.y)) return [];
  const open = (x: number, y: number): boolean => {
    const i = toIndex(size, x, y);
    const object = objects[occupancy[i] ?? NO_OBJECT];
    const inArea =
      x >= area.x && y >= area.y && x < area.x + area.width && y < area.y + area.height;
    // (Trails are reserved, so trees keep off them: that's where it ends.)
    if (terrain[i] === TileId.Path) return !object || !OBJECT_REGISTRY[object.kind].blocksMovement;
    return (
      !inArea &&
      !besideLedge(x, y) &&
      reserved[i] !== 1 &&
      (terrain[i] === TileId.Sand || terrain[i] === TileId.Grass) &&
      (!object || (makesWay(object) && makesWayForLighthouse(object)))
    );
  };
  // Breadth first from the door, so the first trail tile met is the nearest.
  const cameFrom = new Map<number, number>([[start, -1]]);
  const steps = new Map<number, number>([[start, 0]]);
  const queue = [start];
  // (A for-of over the queue also visits what is pushed while it runs.)
  for (const at of queue) {
    if (terrain[at] === TileId.Path) {
      const way: TilePoint[] = [];
      for (let i = cameFrom.get(at) ?? -1; i >= 0; i = cameFrom.get(i) ?? -1) {
        way.push({ x: i % size.width, y: Math.floor(i / size.width) });
      }
      return way.length <= longest ? way : null;
    }
    const step = (steps.get(at) ?? 0) + 1;
    if (step > longest) continue;
    forEachNeighbor(size, at, CARDINAL_DIRECTIONS, (next) => {
      if (cameFrom.has(next) || !open(next % size.width, Math.floor(next / size.width))) return;
      cameFrom.set(next, at);
      steps.set(next, step);
      queue.push(next);
    });
  }
  return null;
}

/** The island with the lighthouse on a spot: nature cleared, a trail to its door if one is near. */
function withLighthouse(context: GenerationContext, spot: LighthouseSpot): GenerationContext {
  const trail = trailToDoor(context, spot, context.config.lighthouse.trailTiles) ?? [];
  const area = lighthouseArea(spot);
  const onTrail = new Set(trail.map((t) => toIndex(context.size, t.x, t.y)));
  const touches = (o: WorldObject): boolean => {
    const { footprint } = OBJECT_REGISTRY[o.kind];
    const overArea =
      o.x + footprint.width > area.x &&
      o.y + footprint.height > area.y &&
      o.x < area.x + area.width &&
      o.y < area.y + area.height;
    return overArea || onTrail.has(toIndex(context.size, o.x, o.y));
  };
  const layer = objectLayerWithout(context, (o) => makesWayForLighthouse(o) && touches(o));
  addObject(layer, 'lighthouse', spot.x, spot.y);
  const terrain = context.terrain.slice();
  for (const i of onTrail) terrain[i] = TileId.Path;
  return { ...context, terrain, objects: layer.objects, occupancy: layer.occupancy };
}

/**
 * The lighthouse: on the shore, the sea all round it, its door facing inland, a short trail to the
 * door from the nearest one. Every island has one: if no sandy point far from everything fits,
 * grass will do, then closer in. A spot is only taken if the island stays whole (nobody cut off,
 * see validate.ts). Placed last (before the spawn), so nothing else moves.
 */
export const placeLighthouse: GenerationStep = (context) => {
  if (!context.cabin) return context;
  const { minGapTiles, choices } = context.config.lighthouse;
  // (Judged as the finished island will be, from the cottage door.)
  const spawn = getDoorFrontTile(context.cabin);
  const issues = (island: GenerationContext): string[] =>
    validateMap({ ...island, spawn }, island.config.validation).map((found) => found.code);
  const before = new Set(issues(context));
  const rng = createStepRng(context, 'placeLighthouse');
  const rounds: readonly (readonly [gap: number, grassToo: boolean])[] = [
    [minGapTiles, false],
    [minGapTiles, true],
    [Math.ceil(minGapTiles / 2), true],
    [0, true],
  ];
  for (const [gap, grassToo] of rounds) {
    const spots = lighthouseSpots(context, gap, grassToo);
    if (spots.length === 0) continue;
    const first = rng.pick(spots.slice(0, choices));
    const tries = [first, ...spots.filter((s) => s !== first)].slice(0, MOST_TRIES);
    for (const spot of tries) {
      const next = withLighthouse(context, spot);
      if (issues(next).every((code) => before.has(code))) return next;
    }
  }
  return context;
};
