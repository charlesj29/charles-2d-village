import { CARDINAL_DIRECTIONS, forEachNeighbor, isInBounds, toIndex } from '@/shared/engine/grid';
import { routinePlaces, roamTiles, type RoutinePlaces } from '../../systems/routine';
import { computeBlockedMask } from '../../world/collision';
import { OBJECT_REGISTRY, type ObjectKind } from '../../world/objects';
import { squareShape, squareTiles, villageSquare, type VillageSquare } from '../../world/square';
import { TileId } from '../../world/tiles';
import { villageTiles } from '../../world/village';
import { getDoorFrontTile, type World, type WorldObject } from '../../world/world';
import type { GenerationContext, GenerationStep } from '../context';
import { addObject, objectLayerWithout } from '../objectLayer';
import { makesWay, reachedFromCabin, staysConnected } from '../quietSpots';
import { validateMap } from '../validate';
import { canClear, objectAt, reachesInto } from '../villageWay';

/** What may stand on the paving (it is laid under them; round anything else it stops). */
const FURNISHINGS: ReadonlySet<ObjectKind> = new Set<ObjectKind>([
  'well',
  'string_lights',
  'bench',
  'market_stall',
  'lamp_post',
  'barrel',
  'crate',
]);
/** A house's lot: its roof above, the garden before it, a tile either side. */
const ROOF_ROWS = 2;
const GARDEN_ROWS = 2;

/** Where the beds go, from the square's middle, in pairs: across the top, then below. */
const BED_SPOTS = [
  [-3, -2],
  [2, -2],
  [-3, 3],
  [2, 3],
  [-3, 2],
  [2, 2],
] as const;
/** And the pots: at the corners, then along the sides and below. Never crowding a bed. */
const POT_SPOTS = [
  [-4, 2],
  [4, 2],
  [-4, -2],
  [4, -2],
  [-4, 3],
  [4, 3],
  [-3, 3],
  [3, 3],
  [-5, 1],
  [5, 1],
  [-5, -1],
  [5, -1],
  [-5, 0],
  [5, 0],
] as const;

/** The island as it stands, as the game would see it (to ask where everyone would go). */
function asWorld(context: GenerationContext, spawn: World['spawn']): World | null {
  const { size, seed, terrain, objects, occupancy, cabin, village } = context;
  if (!cabin) return null;
  return {
    seed,
    generationSeed: seed,
    width: size.width,
    height: size.height,
    terrain,
    objects,
    occupancy,
    blocked: computeBlockedMask(size, terrain, objects),
    cabin,
    spawn,
    village,
  };
}

const inLot = (o: WorldObject, x: number, y: number): boolean => {
  const { category, footprint } = OBJECT_REGISTRY[o.kind];
  return (
    category === 'building' &&
    x >= o.x - 1 &&
    x <= o.x + footprint.width &&
    y >= o.y - ROOF_ROWS &&
    y < o.y + footprint.height + GARDEN_ROWS
  );
};

/** The paving: free ground inside the village, joined up with the old plaza in the middle. */
function pave(context: GenerationContext, square: VillageSquare): GenerationContext {
  const { size, terrain, objects, village } = context;
  if (!village) return context;
  const inside = new Set(villageTiles(village, size));
  const may = new Set<number>();
  for (const { x, y } of squareShape(square)) {
    if (!isInBounds(size, x, y)) continue;
    const i = toIndex(size, x, y);
    const ground = terrain[i] === TileId.Grass || terrain[i] === TileId.Path;
    if (!ground || !inside.has(i) || objects.some((o) => inLot(o, x, y))) continue;
    const object = objectAt(context, x, y);
    if (object && !FURNISHINGS.has(object.kind) && !canClear(context, x, y)) continue;
    may.add(i);
  }
  const paved = new Set([toIndex(size, square.well.x, square.well.y)]);
  for (const i of paved) {
    forEachNeighbor(size, i, CARDINAL_DIRECTIONS, (n) => {
      if (may.has(n)) paved.add(n);
    });
  }
  const laid = terrain.slice();
  for (const i of paved) laid[i] = TileId.Path;
  const layer = objectLayerWithout(context, (o) => {
    if (FURNISHINGS.has(o.kind)) return false;
    const { width, height } = OBJECT_REGISTRY[o.kind].footprint;
    for (let dy = 0; dy < height; dy++) {
      for (let dx = 0; dx < width; dx++) {
        if (paved.has(toIndex(size, o.x + dx, o.y + dy))) return true;
      }
    }
    return false;
  });
  return { ...context, terrain: laid, objects: layer.objects, occupancy: layer.occupancy };
}

/** Every place round the square someone has business at, as tile indexes: kept free. */
function placesInUse(context: GenerationContext, places: RoutinePlaces): Set<number> {
  const { market, stall, well, farm, post, festival } = places;
  const goals = [
    ...(market ? [market.counter.goal, ...market.line.map((e) => e.goal)] : []),
    ...(stall ? [stall.tile] : []),
    ...(well ? [well.tile] : []),
    ...(farm ? [farm.stall.tile] : []),
    ...(post?.lunch ? [post.lunch.goal] : []),
    ...(festival.watch ? [festival.watch.goal] : []),
  ];
  return new Set(goals.map((t) => toIndex(context.size, t.x, t.y)));
}

/** Nobody's day is the worse for it: the market queue, the dance floor, the lanterns' poles. */
function asGood(before: RoutinePlaces, after: RoutinePlaces): boolean {
  const counts = (p: RoutinePlaces): number[] => [
    p.market?.line.length ?? 0,
    p.festival.floor.length,
    p.festival.poles.length,
    p.festival.watch ? 1 : 0,
  ];
  const now = counts(after);
  return counts(before).every((count, i) => (now[i] ?? 0) >= count);
}

/**
 * Free to stand something on: grass or the square's own paving (never a path leading in), with the
 * way open above and below it.
 */
function hasRoom(
  context: GenerationContext,
  kind: ObjectKind,
  x: number,
  y: number,
  inUse: ReadonlySet<number>,
): boolean {
  const { size, terrain, objects, village } = context;
  if (!village) return false;
  const { width } = OBJECT_REGISTRY[kind].footprint;
  const paving = squareTiles({ ...size, terrain, objects });
  const open = (tx: number, ty: number): boolean => {
    const object = objectAt(context, tx, ty);
    return isInBounds(size, tx, ty) && !(object && OBJECT_REGISTRY[object.kind].blocksMovement);
  };
  for (let dx = 0; dx < width; dx++) {
    const i = isInBounds(size, x + dx, y) ? toIndex(size, x + dx, y) : -1;
    if ((terrain[i] !== TileId.Grass && !paving.has(i)) || inUse.has(i)) return false;
    const object = objectAt(context, x + dx, y);
    if (object && !makesWay(object)) return false;
    if (objects.some((o) => inLot(o, x + dx, y))) return false;
  }
  const besideBed = (tx: number): boolean => objectAt(context, tx, y)?.kind === 'flower_bed';
  if (besideBed(x - 1) || besideBed(x + width)) return false;
  for (let dx = 0; dx < width; dx++) {
    if (!open(x + dx, y - 1) || !open(x + dx, y + 1)) return false;
  }
  return true;
}

/**
 * The village square: cobbles round the well (a rounded patch, as far as the houses' gardens allow)
 * and, round its edge, flower beds in pairs and a few big pots, where they leave everyone's places and
 * ways free. Comes late and takes no randomness, so nothing else moves; a village with only a tiny
 * plaza stays as it is.
 */
export const layVillageSquare: GenerationStep = (context) => {
  const { cabin, config } = context;
  const square = villageSquare(context.objects);
  if (!cabin || !context.village || !square) return context;
  const spawn = getDoorFrontTile(cabin);
  const issues = (island: GenerationContext): string[] =>
    validateMap({ ...island, spawn }, config.validation).map((found) => found.code);
  const before = new Set(issues(context));
  const placesOn = (island: GenerationContext): RoutinePlaces | null => {
    const world = asWorld(island, spawn);
    return world && routinePlaces(world, roamTiles(world));
  };
  let island = pave(context, square);
  const places = placesOn(island);
  if (!places) return context;
  const inUse = placesInUse(island, places);
  // (The paths as they came in, before the paving: the ways people walk.)
  context.terrain.forEach((tile, i) => {
    if (tile === TileId.Path) inUse.add(i);
  });
  const reached = reachedFromCabin(island);
  const closed = new Set<number>();

  const place = (kind: ObjectKind, spots: readonly (readonly [number, number])[], most: number) => {
    let placed = 0;
    for (const [dx, dy] of spots) {
      if (placed >= most) break;
      const x = square.middle.x + dx;
      const y = square.middle.y + dy;
      if (!hasRoom(island, kind, x, y, inUse)) continue;
      const { width } = OBJECT_REGISTRY[kind].footprint;
      const own = Array.from({ length: width }, (_, i) => toIndex(context.size, x + i, y));
      if (!staysConnected(island, reached, new Set([...closed, ...own]))) continue;
      const layer = objectLayerWithout(island, (o) => reachesInto(o, x, y, x + width - 1, y));
      addObject(layer, kind, x, y);
      const next = { ...island, objects: layer.objects, occupancy: layer.occupancy };
      const after = placesOn(next);
      if (!after || !asGood(places, after)) continue;
      island = next;
      for (const i of own) closed.add(i);
      placed++;
    }
  };
  place('flower_bed', BED_SPOTS, config.village.squareBeds);
  place('big_pot', POT_SPOTS, config.village.squarePots);
  return issues(island).every((code) => before.has(code)) ? island : context;
};
