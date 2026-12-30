import { isInBounds, toIndex, type TilePoint } from '@/shared/engine/grid';
import { OBJECT_REGISTRY } from '../../world/objects';
import { villageTiles } from '../../world/village';
import { getDoorFrontTile, type WorldObject } from '../../world/world';
import type { Margin } from '../buildingSite';
import type { GenerationContext, GenerationStep } from '../context';
import { addObject, objectLayerWithout } from '../objectLayer';
import { clearsForGlade, makesWay, reachedFromCabin, staysConnected } from '../quietSpots';
import { validateMap } from '../validate';
import { canClear, isGrassAt, objectAt, reachesInto } from '../villageWay';
import { distanceFromFarm, WINDMILL_MARGIN } from './placeWindmill';

/** An orchard's plan: its size, and where in it the trees and the hives stand (tiles). */
interface Plan {
  readonly width: number;
  readonly height: number;
  readonly trees: readonly TilePoint[];
  readonly hives: readonly TilePoint[];
}

/**
 * Two rows of trees with a grassy walk between them (a crown is two tiles wide and reaches two
 * tiles up from its trunk), and the hives side by side where one more tree would stand. The biggest
 * that fits is planted; a narrower one where the farm is hemmed in.
 */
const PLANS: readonly Plan[] = [
  {
    width: 9,
    height: 8,
    trees: [
      { x: 1, y: 2 },
      { x: 4, y: 2 },
      { x: 7, y: 2 },
      { x: 1, y: 6 },
      { x: 4, y: 6 },
    ],
    hives: [
      { x: 6, y: 6 },
      { x: 7, y: 6 },
      { x: 8, y: 6 },
    ],
  },
  {
    width: 6,
    height: 8,
    trees: [
      { x: 1, y: 2 },
      { x: 4, y: 2 },
      { x: 1, y: 6 },
    ],
    hives: [
      { x: 3, y: 6 },
      { x: 4, y: 6 },
    ],
  },
];

/** A wild tree this many rows below would hide the front row's trunks and the hives. */
const IN_FRONT = 2;

/** The same plan the other way round, the hives on the left. */
const mirrored = (plan: Plan): Plan => {
  const flip = ({ x, y }: TilePoint): TilePoint => ({ x: plan.width - 1 - x, y });
  return { ...plan, trees: plan.trees.map(flip), hives: plan.hives.map(flip) };
};

const moved = (tiles: readonly TilePoint[], by: TilePoint): TilePoint[] =>
  tiles.map(({ x, y }) => ({ x: x + by.x, y: y + by.y }));

/** Clear round every building (the windmill keeps the walkway it was given: see `placeWindmill`). */
const HOUSE_MARGIN: Margin = { left: 1, right: 1, top: 1, bottom: 1 };

/** Tiles to leave alone: the village's own, and those round every building (its doorstep too). */
function keptClear(context: GenerationContext): Set<number> {
  const { size, village, objects } = context;
  const kept = new Set(village ? villageTiles(village, size) : []);
  for (const object of objects) {
    const { category, footprint } = OBJECT_REGISTRY[object.kind];
    if (category !== 'building') continue;
    const margin = object.kind === 'windmill' ? WINDMILL_MARGIN : HOUSE_MARGIN;
    for (let y = object.y - margin.top; y < object.y + footprint.height + margin.bottom; y++) {
      for (let x = object.x - margin.left; x < object.x + footprint.width + margin.right; x++) {
        if (isInBounds(size, x, y)) kept.add(toIndex(size, x, y));
      }
    }
  }
  return kept;
}

/** What planting it here would cost (its way from the farm, the wild trees to fell), or null: no room. */
function costAt(
  context: GenerationContext,
  plan: Plan,
  at: TilePoint,
  fromFarm: Int32Array,
  kept: ReadonlySet<number>,
): number | null {
  const { farmReachTiles, farmCost } = context.config.orchard;
  let nearest = Infinity;
  const felled = new Set<number>();
  for (let y = at.y; y < at.y + plan.height; y++) {
    for (let x = at.x; x < at.x + plan.width; x++) {
      if (!isGrassAt(context, x, y) || !canClear(context, x, y)) return null;
      const index = toIndex(context.size, x, y);
      if (kept.has(index)) return null;
      const object = objectAt(context, x, y);
      if (object?.kind === 'tree_blossom') return null;
      if (object && !makesWay(object)) felled.add(context.occupancy[index] ?? 0);
      const steps = fromFarm[index] ?? -1;
      if (steps >= 0) nearest = Math.min(nearest, steps);
    }
  }
  return nearest > farmReachTiles ? null : farmCost * nearest + felled.size;
}

const isWildTree = (o: WorldObject): boolean =>
  OBJECT_REGISTRY[o.kind].category === 'tree' && o.kind !== 'tree_blossom';

function withOrchard(context: GenerationContext, plan: Plan, at: TilePoint): GenerationContext {
  const trees = moved(plan.trees, at);
  const hives = moved(plan.hives, at);
  const [right, bottom] = [at.x + plan.width - 1, at.y + plan.height - 1];
  // (Flowers and tufts stay in the grass between the trees; whatever crowds or hides them goes.)
  const layer = objectLayerWithout(
    context,
    (o) =>
      [...trees, ...hives].some(({ x, y }) => reachesInto(o, x, y, x, y)) ||
      (clearsForGlade(o) && !makesWay(o) && reachesInto(o, at.x, at.y, right, bottom)) ||
      (isWildTree(o) && reachesInto(o, at.x, bottom + 1, right, bottom + IN_FRONT)),
  );
  for (const { x, y } of trees) addObject(layer, 'tree_apple', x, y);
  for (const { x, y } of hives) addObject(layer, 'beehive', x, y);
  return { ...context, objects: layer.objects, occupancy: layer.occupancy };
}

/**
 * Old Tom's orchard: a few apple trees in rows and the beehives beside them, on open grass by the
 * farmyard. Off the paths, the village and the doorsteps, nobody cut off. An island without the room
 * (or without a farm) has none. Comes late and takes no randomness, so nothing else moves.
 */
export const plantOrchard: GenerationStep = (context) => {
  const { cabin, config, size } = context;
  const fromFarm = distanceFromFarm(context);
  if (!cabin || !fromFarm) return context;
  const kept = keptClear(context);
  const reached = reachedFromCabin(context);
  const spawn = getDoorFrontTile(cabin);
  const issues = (island: GenerationContext): string[] =>
    validateMap({ ...island, spawn }, config.validation).map((found) => found.code);
  const before = new Set(issues(context));

  for (const plan of PLANS) {
    const sites: { plan: Plan; at: TilePoint; cost: number }[] = [];
    for (let y = 0; y + plan.height <= size.height; y++) {
      for (let x = 0; x + plan.width <= size.width; x++) {
        const cost = costAt(context, plan, { x, y }, fromFarm, kept);
        if (cost === null) continue;
        sites.push({ plan, at: { x, y }, cost }, { plan: mirrored(plan), at: { x, y }, cost });
      }
    }
    sites.sort((a, b) => a.cost - b.cost);
    for (const { plan: way, at } of sites) {
      const closed = moved([...way.trees, ...way.hives], at).map((t) => toIndex(size, t.x, t.y));
      if (!staysConnected(context, reached, new Set(closed))) continue;
      const planted = withOrchard(context, way, at);
      if (issues(planted).every((code) => before.has(code))) return planted;
    }
  }
  return context;
};
