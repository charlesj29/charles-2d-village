// Where the lumberjack's day happens: beside his chopping block, before the woodshed,
// on his stump, at a fallen log on the forest's edge, and at the bakery's door (the
// firewood). Pure: worked out once from the world.
import { CARDINAL_DIRECTIONS, toIndex, toPoint, type TilePoint } from '@/shared/engine/grid';
import type { Direction } from '../entities/player';
import type { Errand } from '../entities/villager';
import { OBJECT_REGISTRY } from '../world/objects';
import { TileId } from '../world/tiles';
import { getDoorFrontTile, NO_OBJECT, type World, type WorldObject } from '../world/world';
import type { Spot } from './routine';

export interface WoodcutterSpots {
  /** Beside the chopping block, facing it. */
  readonly chop: Spot;
  /** Before the woodshed, facing it. */
  readonly stack: Spot;
  /** On the stump in his yard (null if there is no room before it). */
  readonly lunch: Errand | null;
  /** At the forest's edge, facing open ground (where the fallen log lies). */
  readonly forest: Spot;
  /** Beside the bakery's door (else before the market stall, else his own door). */
  readonly firewood: Spot;
}

/** How far (steps from his door) he looks for a place at the forest's edge. */
const FOREST_STEPS = 16;
/** Each step further from his door costs as much as this many trees round the spot. */
const STEP_COST = 0.15;
/** Tiles round a spot whose trees make it more of a forest. */
const FOREST_AROUND = 2;
/** The woodshed's tile, from the cabin's top-left (see paintWoodcutter.ts). */
const SHED_TILE = 4;

const spotAt = (tile: TilePoint, facing: Direction): Spot => ({ tile, facing });

export function woodcutterSpots(world: World, roam: ReadonlySet<number>): WoodcutterSpots | null {
  const find = (kind: string): WorldObject | undefined =>
    world.objects.find((o) => o.kind === kind);
  const cabin = find('woodcutter_cabin');
  if (!cabin) return null;
  const open = (x: number, y: number): boolean =>
    x >= 0 && y >= 0 && x < world.width && y < world.height && roam.has(toIndex(world, x, y));
  const door = getDoorFrontTile(cabin);
  const orDoor = (x: number, y: number, facing: Direction): Spot =>
    open(x, y) ? spotAt({ x, y }, facing) : spotAt(door, 'down');
  const block = find('chopping_block');
  const chop = block ? orDoor(block.x + 1, block.y, 'left') : spotAt(door, 'down');
  const stump = find('stump_seat');
  const lunch: Errand | null =
    stump && open(stump.x, stump.y + 1)
      ? { goal: { x: stump.x, y: stump.y + 1 }, facing: 'down', bench: stump, goInside: false }
      : null;
  return {
    chop,
    stack: orDoor(cabin.x + SHED_TILE, door.y, 'up'),
    lunch,
    forest: forestEdge(world, roam, cabin, door) ?? chop,
    firewood: firewoodDoor(world, open) ?? spotAt(door, 'down'),
  };
}

function isTree(world: World, x: number, y: number): boolean {
  if (x < 0 || y < 0 || x >= world.width || y >= world.height) return false;
  const id = world.occupancy[toIndex(world, x, y)] ?? NO_OBJECT;
  return id !== NO_OBJECT && (world.objects[id]?.kind.startsWith('tree_') ?? false);
}

/** The nearest spot among trees, off the paths and out of his yard, with open ground to one side. */
function forestEdge(
  world: World,
  roam: ReadonlySet<number>,
  cabin: WorldObject,
  door: TilePoint,
): Spot | null {
  const { footprint } = OBJECT_REGISTRY[cabin.kind];
  const inYard = (x: number, y: number): boolean =>
    x >= cabin.x - 1 &&
    x <= cabin.x + footprint.width &&
    y >= cabin.y - 2 &&
    y <= cabin.y + footprint.height + 2;
  const free = (x: number, y: number): boolean =>
    x >= 0 &&
    y >= 0 &&
    x < world.width &&
    y < world.height &&
    roam.has(toIndex(world, x, y)) &&
    world.terrain[toIndex(world, x, y)] !== TileId.Path;
  const start = toIndex(world, door.x, door.y);
  const steps = new Map<number, number>([[start, 0]]);
  const queue = [start];
  let best: { spot: Spot; score: number } | null = null;
  for (let at = queue.shift(); at !== undefined; at = queue.shift()) {
    const { x, y } = toPoint(world, at);
    const step = steps.get(at) ?? 0;
    let beside = 0;
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) if (isTree(world, x + dx, y + dy)) beside++;
    const side: Direction | null = free(x + 1, y) ? 'right' : free(x - 1, y) ? 'left' : null;
    if (beside > 0 && side && free(x, y) && !inYard(x, y)) {
      let around = 0;
      for (let dy = -FOREST_AROUND; dy <= FOREST_AROUND; dy++) {
        for (let dx = -FOREST_AROUND; dx <= FOREST_AROUND; dx++)
          if (isTree(world, x + dx, y + dy)) around++;
      }
      const score = around - STEP_COST * step;
      if (!best || score > best.score) best = { spot: spotAt({ x, y }, side), score };
    }
    if (step >= FOREST_STEPS) continue;
    for (const d of CARDINAL_DIRECTIONS) {
      const nx = x + d.x;
      const ny = y + d.y;
      if (nx < 0 || ny < 0 || nx >= world.width || ny >= world.height) continue;
      const i = toIndex(world, nx, ny);
      if (steps.has(i) || !roam.has(i)) continue;
      steps.set(i, step + 1);
      queue.push(i);
    }
  }
  return best?.spot ?? null;
}

/**
 * Beside the bakery's door (never on its step: the baker may want to go in), or else the market
 * stall's front.
 */
function firewoodDoor(world: World, open: (x: number, y: number) => boolean): Spot | null {
  const bakery = world.objects.find((o) => o.kind === 'house_bakery');
  if (bakery) {
    const front = getDoorFrontTile(bakery);
    for (const side of [1, -1]) {
      if (open(front.x + side, front.y)) return spotAt({ x: front.x + side, y: front.y }, 'up');
    }
  }
  const stall = world.objects.find((o) => o.kind === 'market_stall');
  if (!stall) return null;
  const { footprint } = OBJECT_REGISTRY[stall.kind];
  const below = stall.y + footprint.height;
  for (let i = footprint.width - 1; i >= 0; i--) {
    if (open(stall.x + i, below)) return spotAt({ x: stall.x + i, y: below }, 'up');
  }
  return null;
}
