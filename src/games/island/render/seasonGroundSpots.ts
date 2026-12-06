// Where the seasons' ground things lie (see `paintSeasonGround.ts`): cracks in some of the lake's
// frozen shallows (with lake either side; moved away from the shore above or below, so a crack
// never cuts into the beach's edge),
// and fallen petals or leaves round the foot of each blossoming or autumn tree that stands on dry
// land. Placed once per world, the same every visit. Pure.
import { hashCoords } from '@/shared/engine/random';
import { FALLEN_LEVELS, ICE_CRACK_KEYS, leavesKey, petalsKey } from '../assets/paintSeasonGround';
import { autumnLeafTone, isBlossomTree } from '../assets/seasonColours';
import { OBJECT_REGISTRY } from '../core/world/objects';
import { getTileDefinition, TileId } from '../core/world/tiles';
import type { World, WorldObject } from '../core/world/world';
import type { SpriteInstance } from './objectSprites';
import { SEASON_GROUND_Z, worldYFromMapPx } from './worldSpace';

/** One frozen tile in this many gets a crack. */
const CRACK_EVERY = 2;
/**
 * A shore above or below: the crack moves this far away from it (map px), clear of the shore's
 * edge (which reaches up to 7 px into the tile).
 */
const CRACK_FROM_SHORE_PX = 4;
/** Fallen things lie centred this far above the trunk's foot (map px). */
const FALLEN_ABOVE_FOOT_PX = 1;

export interface SeasonGround {
  /** Cracks, by sprite key. */
  readonly cracks: ReadonlyMap<string, readonly SpriteInstance[]>;
  /** Fallen petals (spring) and leaves (autumn), by sprite key, every amount. */
  readonly petals: ReadonlyMap<string, readonly SpriteInstance[]>;
  readonly leaves: ReadonlyMap<string, readonly SpriteInstance[]>;
}

const isLake = (id: number): boolean => id === TileId.LakeShallow || id === TileId.LakeWater;

function add(map: Map<string, SpriteInstance[]>, key: string, instance: SpriteInstance): void {
  const list = map.get(key) ?? [];
  list.push(instance);
  map.set(key, list);
}

function crackSpots(world: World, tile: number): Map<string, SpriteInstance[]> {
  const cracks = new Map<string, SpriteInstance[]>();
  for (let y = 1; y < world.height - 1; y++) {
    for (let x = 1; x < world.width - 1; x++) {
      if (world.terrain[y * world.width + x] !== TileId.LakeShallow) continue;
      const lake = (dx: number, dy: number): boolean =>
        isLake(world.terrain[(y + dy) * world.width + x + dx] ?? 0);
      // (A crack runs across: it needs lake either side, and room above or below it.)
      if (!lake(-1, 0) || !lake(1, 0) || (!lake(0, -1) && !lake(0, 1))) continue;
      const rank = hashCoords(x, y, 0x1ce);
      if (rank % CRACK_EVERY !== 0) continue;
      const away = !lake(0, -1) ? CRACK_FROM_SHORE_PX : !lake(0, 1) ? -CRACK_FROM_SHORE_PX : 0;
      const key = ICE_CRACK_KEYS[(rank >>> 3) % ICE_CRACK_KEYS.length] ?? ICE_CRACK_KEYS[0];
      add(cracks, key, {
        x: (x + 0.5) * tile,
        // (Odd height: half a pixel down, so it lands on whole pixels.)
        y: worldYFromMapPx((y + 0.5) * tile + away) - 0.5,
        z: SEASON_GROUND_Z,
      });
    }
  }
  return cracks;
}

/** Dry land all round the trunk's foot (its row and the one below, a tile either side). */
function onDryLand(world: World, footRow: number, column: number): boolean {
  for (const row of [footRow, footRow + 1]) {
    for (let x = column - 1; x <= column + 1; x++) {
      if (x < 0 || row < 0 || x >= world.width || row >= world.height) return false;
      if (getTileDefinition(world.terrain[row * world.width + x] ?? 0).waterBody !== null) {
        return false;
      }
    }
  }
  return true;
}

export function placeSeasonGround(
  world: World,
  tile: number,
  spriteKeyFor: (object: WorldObject) => string,
): SeasonGround {
  const petals = new Map<string, SpriteInstance[]>();
  const leaves = new Map<string, SpriteInstance[]>();
  for (const object of world.objects) {
    if (OBJECT_REGISTRY[object.kind].category !== 'tree') continue;
    const key = spriteKeyFor(object);
    const blossom = isBlossomTree(key);
    const tone = autumnLeafTone(key);
    if (!blossom && !tone) continue;
    const { footprint } = OBJECT_REGISTRY[object.kind];
    const footRow = object.y + footprint.height - 1;
    const column = object.x + Math.floor(footprint.width / 2);
    if (!onDryLand(world, footRow, column)) continue;
    // (Each lies a pixel or two to one side of its trunk, so a wood's don't line up.)
    const shift = (hashCoords(object.x, object.y, 0xfa11) % 5) - 2;
    const at: SpriteInstance = {
      x: (object.x + footprint.width / 2) * tile + shift,
      y: worldYFromMapPx((object.y + footprint.height) * tile - FALLEN_ABOVE_FOOT_PX),
      z: SEASON_GROUND_Z,
    };
    for (let level = 1; level <= FALLEN_LEVELS; level++) {
      if (blossom) add(petals, petalsKey(level), at);
      if (tone) add(leaves, leavesKey(tone, level), at);
    }
  }
  return { cracks: crackSpots(world, tile), petals, leaves };
}

/** How much has fallen as a season deepens (0: none yet, up to `FALLEN_LEVELS`). */
const FALLEN_FROM = [0.2, 0.5, 0.8] as const;
export function fallenLevel(amount: number): number {
  return FALLEN_FROM.reduce((n, from) => (amount >= from ? n + 1 : n), 0);
}

/** The lake's cracks show once it has frozen well. */
export const CRACKS_FROM = 0.6;

/** The amount a sprite key of fallen things stands for (`petals_2` → 2). */
export const levelOfKey = (key: string): number => Number(/_(\d+)$/.exec(key)?.[1] ?? 0);
