// Things to pick up on the beach: each day a few shells, a starfish or a piece of sea glass wash up
// on open sand near the sea (spaced out along it, clear of the dock). Walk up and pick one up; what
// you've found goes on the journal's Shore page (kept between visits). The day's finds come from
// the island's seed and the day, so they're the same for everyone that day; a new day brings new
// ones and takes the old away. Pure: words in content/shore.ts.
import { toIndex, type TilePoint } from '@/shared/engine/grid';
import { createRng, hashCoords, type Rng } from '@/shared/engine/random';
import type { IslandConfig } from '../config';
import { SHORE_FIND_IDS, SHORE_FINDS, type ShoreFindId } from '../content/shore';
import { isSeaTile, TileId } from '../world/tiles';
import { NO_OBJECT, type World } from '../world/world';

type ShoreSettings = IslandConfig['shore'];

/** Open sand a find can wash up on. */
export interface ShoreSpot extends TilePoint {
  /** The sea is right beside it (the water's edge). */
  readonly bySea: boolean;
}

export interface ShoreFind extends TilePoint {
  readonly kind: ShoreFindId;
  taken: boolean;
}

export interface Shore {
  readonly spots: readonly ShoreSpot[];
  /** The island's seed: with the day, it decides what washes up where. */
  readonly seed: number;
  /** The day the finds on the sand are for (-1: none laid yet). */
  day: number;
  finds: ShoreFind[];
  /** What you've picked up, and how many of each (every island shares it, like the fish). */
  readonly found: Map<ShoreFindId, number>;
}

const SHORE_SALT = 0x5e11;
const SIDES: readonly (readonly [number, number])[] = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];

function within(
  world: World,
  x: number,
  y: number,
  tiles: number,
  is: (id: number) => boolean,
): boolean {
  for (let dy = -tiles; dy <= tiles; dy++) {
    for (let dx = -tiles; dx <= tiles; dx++) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= world.width || ny >= world.height) continue;
      if (is(world.terrain[toIndex(world, nx, ny)] ?? TileId.Sand)) return true;
    }
  }
  return false;
}

/** The island's open sand within reach of the sea and clear of the dock (each once, row by row). */
export function shoreSpots(world: World, settings: ShoreSettings): ShoreSpot[] {
  const spots: ShoreSpot[] = [];
  for (let y = 0; y < world.height; y++) {
    for (let x = 0; x < world.width; x++) {
      const i = toIndex(world, x, y);
      if (world.terrain[i] !== TileId.Sand || world.blocked[i] !== 0) continue;
      if (world.occupancy[i] !== NO_OBJECT) continue;
      if (!within(world, x, y, settings.seaReachTiles, isSeaTile)) continue;
      if (within(world, x, y, settings.dockClearanceTiles, (id) => id === TileId.Dock)) continue;
      const bySea = SIDES.some(([dx, dy]) => {
        const nx = x + dx;
        const ny = y + dy;
        const inside = nx >= 0 && ny >= 0 && nx < world.width && ny < world.height;
        return inside && isSeaTile(world.terrain[toIndex(world, nx, ny)] ?? TileId.Sand);
      });
      spots.push({ x, y, bySea });
    }
  }
  return spots;
}

export function createShore(world: World, settings: ShoreSettings): Shore {
  return {
    spots: shoreSpots(world, settings),
    seed: world.generationSeed,
    day: -1,
    finds: [],
    found: new Map(),
  };
}

/** Every spot once, in the day's order. */
function shuffled<T>(rng: Rng, items: readonly T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = rng.int(0, i);
    [out[i], out[j]] = [out[j] as T, out[i] as T];
  }
  return out;
}

function pickKind(rng: Rng, bySea: boolean): ShoreFindId {
  const kinds = SHORE_FIND_IDS.filter((id) => bySea || !SHORE_FINDS[id].bySea);
  const total = kinds.reduce((sum, id) => sum + SHORE_FINDS[id].weight, 0);
  let roll = rng.next() * total;
  for (const id of kinds) {
    roll -= SHORE_FINDS[id].weight;
    if (roll < 0) return id;
  }
  return kinds[kinds.length - 1] ?? 'cockle';
}

/** The day's finds: up to `findsPerDay`, at least `spacingTiles` apart. */
export function finds(
  spots: readonly ShoreSpot[],
  day: number,
  seed: number,
  settings: ShoreSettings,
): ShoreFind[] {
  const rng = createRng(hashCoords(day, seed, SHORE_SALT));
  const order = shuffled(rng, spots);
  const laid: ShoreFind[] = [];
  for (const spot of order) {
    if (laid.length >= settings.findsPerDay) break;
    const crowded = laid.some(
      (f) => Math.max(Math.abs(f.x - spot.x), Math.abs(f.y - spot.y)) < settings.spacingTiles,
    );
    if (!crowded)
      laid.push({ x: spot.x, y: spot.y, kind: pickKind(rng, spot.bySea), taken: false });
  }
  return laid;
}

/** A new day: the sea takes the old finds back and leaves new ones. */
export function updateShore(shore: Shore, day: number, settings: ShoreSettings): void {
  if (shore.day === day) return;
  shore.day = day;
  shore.finds = finds(shore.spots, day, shore.seed, settings);
}

/** The find lying on this tile, if there is one still. */
export function findAt(shore: Shore, tile: TilePoint): ShoreFind | null {
  return shore.finds.find((f) => !f.taken && f.x === tile.x && f.y === tile.y) ?? null;
}

/** Into your pocket. Returns how many kinds you have now if it's a new one, else null. */
export function pickUp(shore: Shore, find: ShoreFind): number | null {
  find.taken = true;
  const before = shore.found.get(find.kind) ?? 0;
  shore.found.set(find.kind, before + 1);
  return before === 0 ? shore.found.size : null;
}
