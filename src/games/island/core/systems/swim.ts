// A swim in the sea: in from the sand, wading deeper with every step, once round, and out again. The water is
// not on anybody's map of where to walk: whoever swims follows a fixed way through it, so they
// always come out where they went in. Pure.
import type { TilePoint } from '@/shared/engine/grid';
import type { IslandConfig } from '../config';
import type { Direction } from '../entities/player';
import type { Errand, Villager } from '../entities/villager';

type Settings = IslandConfig['daysOut'];

export interface SwimWater {
  /** Where they go in, looking out to sea. */
  readonly shore: Errand;
  /** The way through the water and back to the shore (tile units, the middles of tiles). */
  readonly way: readonly TilePoint[];
}

export interface Swimmer {
  /** How far along the way (tiles). */
  swum: number;
  /** 0 on the sand .. 1 up to the chest. */
  depth: number;
}

/** Open water this far out, and this far to either side. */
const OUT_TILES = 5;
const ASIDE_TILES = 2;
/** Up to the chest this far out (tiles). */
const DEEP_AT = 1.8;

/** The water straight out from this tile, if there is enough of it. */
export function swimFrom(
  shore: TilePoint,
  dx: number,
  dy: number,
  facing: Direction,
  sea: (x: number, y: number) => boolean,
): SwimWater | null {
  for (let out = 1; out <= OUT_TILES; out++) {
    // (The first row needs only be wet where they go in.)
    const wide = out === 1 ? 0 : ASIDE_TILES;
    for (let side = -wide; side <= wide; side++) {
      if (!sea(shore.x + dx * out - dy * side, shore.y + dy * out + dx * side)) return null;
    }
  }
  const at = (out: number, side: number): TilePoint => ({
    x: shore.x + dx * out - dy * side,
    y: shore.y + dy * out + dx * side,
  });
  return {
    shore: { goal: shore, facing, bench: null, goInside: false },
    way: [
      at(0, 0),
      at(2, 0),
      at(3, 1),
      at(4, 1),
      at(4.4, 0),
      at(4, -1),
      at(3, -1),
      at(2, 0),
      at(0, 0),
    ],
  };
}

/** One step through the water. True once they are back on the sand. */
export function stepSwimmer(
  villager: Villager,
  swimmer: Swimmer,
  { way, shore }: SwimWater,
  stepSeconds: number,
  settings: Settings,
  tileSizePx: number,
): boolean {
  villager.previousX = villager.x;
  villager.previousY = villager.y;
  // (Spoken to from the beach: they tread water.)
  villager.moving = !villager.talking;
  if (villager.talking) return false;
  swimmer.swum += settings.swimTilesPerSecond * stepSeconds;
  let left = swimmer.swum;
  for (let i = 1; i < way.length; i++) {
    const from = way[i - 1];
    const to = way[i];
    if (!from || !to) break;
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    if (left > length) {
      left -= length;
      continue;
    }
    const k = left / length;
    const x = from.x + (to.x - from.x) * k;
    const y = from.y + (to.y - from.y) * k;
    villager.x = (x + 0.5) * tileSizePx;
    villager.y = (y + 0.5) * tileSizePx;
    const [dx, dy] = [to.x - from.x, to.y - from.y];
    villager.facing =
      Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
    const out = Math.hypot(x - shore.goal.x, y - shore.goal.y);
    // (Dry to the middle of the first tile of water.)
    swimmer.depth = Math.min(1, Math.max(0, (out - 0.5) / (DEEP_AT - 0.5)));
    return false;
  }
  villager.x = (shore.goal.x + 0.5) * tileSizePx;
  villager.y = (shore.goal.y + 0.5) * tileSizePx;
  villager.moving = false;
  villager.facing = shore.facing;
  swimmer.depth = 0;
  return true;
}
