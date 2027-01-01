// Under the trees: how deep in the forest every tile lies, and where the forest floor's own plants
// (ferns, mushrooms, woodland flowers) grow. The ground gets mossier and darker the deeper in it is
// (`render/tilemapMaterial`). Worked out from where the trees stand, the same every visit, so the map file
// knows nothing of it. Pure.
import { CARDINAL_DIRECTIONS, forEachNeighbor, isInBounds, toIndex } from '@/shared/engine/grid';
import { hashCoords } from '@/shared/engine/random';
import type { IslandConfig } from '../config';
import { OBJECT_REGISTRY, type ObjectKind } from '../world/objects';
import { TileId } from '../world/tiles';
import { villageTiles } from '../world/village';
import type { World } from '../world/world';

export type WoodlandSettings = IslandConfig['woodland'];

/** Planted one by one, in the open: no forest. */
const PLANTED: ReadonlySet<ObjectKind> = new Set<ObjectKind>(['tree_blossom', 'tree_apple']);
/** What lies flat on the ground: the forest's plants grow over it. */
const FLAT = new Set(['flower', 'grass']);
const TUFT_SEED = 0x7d21;

const smooth = (from: number, to: number, value: number): number => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

type Ground = Pick<World, 'width' | 'height' | 'objects' | 'village'>;

/** How deep in the forest each tile lies: 0 in the open, 1 in the thick of it. */
export function forestDepth(world: Ground, settings: WoodlandSettings): Float32Array {
  const shade = new Float32Array(world.width * world.height);
  const reach = Math.ceil(settings.crownTiles * 2);
  for (const { kind, x, y } of world.objects) {
    const { category, footprint } = OBJECT_REGISTRY[kind];
    if (category !== 'tree' || PLANTED.has(kind)) continue;
    const [middleX, middleY] = [x + (footprint.width - 1) / 2, y + (footprint.height - 1) / 2];
    const weight = footprint.width * footprint.height;
    for (let ty = Math.floor(middleY) - reach; ty <= Math.ceil(middleY) + reach; ty++) {
      for (let tx = Math.floor(middleX) - reach; tx <= Math.ceil(middleX) + reach; tx++) {
        if (!isInBounds(world, tx, ty)) continue;
        const away = Math.hypot(tx - middleX, ty - middleY) / settings.crownTiles;
        const i = toIndex(world, tx, ty);
        shade[i] = (shade[i] ?? 0) + weight * Math.exp(-away * away);
      }
    }
  }
  const { from, to } = settings.shade;
  const depth = shade.map((amount) => smooth(from, to, amount));
  // (The village's own trees shade a lawn, not a forest.)
  if (world.village) for (const tile of villageTiles(world.village, world)) depth[tile] = 0;
  return depth;
}

export interface WoodlandTile {
  readonly x: number;
  readonly y: number;
  /** 0..1: how deep in the forest. */
  readonly depth: number;
}

/** The open tiles of the forest floor: grass, clear of whatever stands there and of what the days need. */
export function forestFloor(
  world: World,
  depth: Float32Array,
  keepOff: ReadonlySet<number>,
  settings: WoodlandSettings,
): WoodlandTile[] {
  const taken = new Set<number>(keepOff);
  for (const { kind, x, y } of world.objects) {
    const { category, footprint } = OBJECT_REGISTRY[kind];
    if (FLAT.has(category)) continue;
    // (Nothing crowds a wall, a door or a fence.)
    const round = category === 'building' || category === 'structure' ? 1 : 0;
    for (let ty = y - round; ty < y + footprint.height + round; ty++) {
      for (let tx = x - round; tx < x + footprint.width + round; tx++) {
        if (isInBounds(world, tx, ty)) taken.add(toIndex(world, tx, ty));
      }
    }
  }
  const floor: WoodlandTile[] = [];
  depth.forEach((here, tile) => {
    if (here < settings.plantsFrom || taken.has(tile) || world.terrain[tile] !== TileId.Grass)
      return;
    // Off the paths' edges, so nothing leans over the way.
    let byPath = false;
    forEachNeighbor(world, tile, CARDINAL_DIRECTIONS, (next) => {
      byPath ||= world.terrain[next] === TileId.Path;
    });
    const [x, y] = [tile % world.width, Math.floor(tile / world.width)];
    const bare = hashCoords(x, y, TUFT_SEED) % 100 >= settings.grownOutOf100;
    if (!byPath && !bare) floor.push({ x, y, depth: here });
  });
  return floor;
}

/** The tiles a flower meadow keeps off: it is a forest from here on. */
export function forestTiles(depth: Float32Array, settings: WoodlandSettings): Set<number> {
  const tiles = new Set<number>();
  depth.forEach((here, tile) => {
    if (here >= settings.plantsFrom) tiles.add(tile);
  });
  return tiles;
}
