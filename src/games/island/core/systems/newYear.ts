// New Year by the lake: while the calendar says New Year (New Year's Eve or Day), the evenings that
// would be spent round the well are spent on the lakeshore instead, by the dock, watching fireworks
// go up over the water. (Campfire and festival evenings stay as they are.) Pure: where everyone
// stands, where the fireworks burst, and which evenings it is.
import { toIndex, type TilePoint } from '@/shared/engine/grid';
import type { IslandConfig } from '../config';
import type { Direction } from '../entities/player';
import { TileId } from '../world/tiles';
import type { World } from '../world/world';
import { campfireEvening } from './campfire';
import { duringTimes } from './dayNight';
import { festivalEvening } from './festival';
import type { RoutinePlaces, Spot } from './routine';

export interface NewYearPlaces {
  /** On the lakeshore by the dock, facing the water: where the gathering stands (nearest first). */
  readonly shore: readonly Spot[];
  /** Open lake the fireworks burst over (open water below each, for its reflection). */
  readonly sky: readonly TilePoint[];
}

/** The shore spots are this near the foot of the dock (tiles); at least this many, at most that. */
const SHORE_REACH = 9;
const SHORE_SPOTS = { min: 6, max: 12 } as const;
/**
 * The fireworks go up over the lake this near the dock's foot, from a tile with open lake this many
 * rows below it and this many tiles to each side of those rows (where the reflection falls).
 */
const SKY_REACH = 10;
export const NEW_YEAR_WATER = { below: 3, side: 2 } as const;
const SKY_SPOTS = 12;

const isLake = (world: World, x: number, y: number): boolean => {
  if (x < 0 || y < 0 || x >= world.width || y >= world.height) return false;
  const tile = world.terrain[toIndex(world, x, y)];
  return tile === TileId.LakeWater || tile === TileId.LakeShallow;
};

/** Facing the water, looking out over the lake (up first: the fireworks rise up the screen). */
const LOOKS: readonly (readonly [Direction, number, number])[] = [
  ['up', 0, -1],
  ['left', -1, 0],
  ['right', 1, 0],
  ['down', 0, 1],
];

/**
 * Where the village watches New Year from, and where the fireworks go up; null where the lake has
 * no shore by the dock for everyone (they gather round the well as usual then).
 */
export function newYearPlaces(
  world: World,
  roam: ReadonlySet<number>,
  places: RoutinePlaces,
  /** Places to keep off (the night owl's, anyone's left out on the shore). */
  keepOff: readonly TilePoint[] = [],
): NewYearPlaces | null {
  const foot = places.dockWait?.tile ?? places.dock?.tile;
  if (!foot) return null;
  const taken = new Set<number>(places.dockTiles);
  for (const t of [places.dock?.tile, places.dockWait?.tile, ...keepOff]) {
    if (t) taken.add(toIndex(world, t.x, t.y));
  }
  const near = (x: number, y: number, reach: number): boolean =>
    Math.max(Math.abs(x - foot.x), Math.abs(y - foot.y)) <= reach;
  const distance = (t: TilePoint): number => Math.hypot(t.x - foot.x, t.y - foot.y);

  const candidates: Spot[] = [];
  for (let y = foot.y - SHORE_REACH; y <= foot.y + SHORE_REACH; y++) {
    for (let x = foot.x - SHORE_REACH; x <= foot.x + SHORE_REACH; x++) {
      if (x < 0 || y < 0 || x >= world.width || y >= world.height || !near(x, y, SHORE_REACH)) {
        continue;
      }
      const i = toIndex(world, x, y);
      if (!roam.has(i) || taken.has(i) || world.terrain[i] === TileId.Dock) continue;
      const look = LOOKS.find(([, dx, dy]) => isLake(world, x + dx, y + dy));
      if (look) candidates.push({ tile: { x, y }, facing: look[0] });
    }
  }
  candidates.sort((a, b) => distance(a.tile) - distance(b.tile));
  // Nearest first, but never one that would shut another in once everyone stands at theirs (a
  // spot only reached past someone else's on a narrow strip of shore).
  const shore: Spot[] = [];
  for (const spot of candidates) {
    if (shore.length >= SHORE_SPOTS.max) break;
    if (allReachable(world, roam, foot, [...shore, spot], places.dockTiles)) shore.push(spot);
  }
  if (shore.length < SHORE_SPOTS.min) return null;

  const sky: TilePoint[] = [];
  for (let y = foot.y - SKY_REACH; y <= foot.y + SKY_REACH; y++) {
    for (let x = foot.x - SKY_REACH; x <= foot.x + SKY_REACH; x++) {
      if (!near(x, y, SKY_REACH) || !isLake(world, x, y)) continue;
      // Open water where the reflection falls: the rows below, and to either side.
      let open = true;
      for (let dy = 0; dy <= NEW_YEAR_WATER.below && open; dy++) {
        for (let dx = -NEW_YEAR_WATER.side; dx <= NEW_YEAR_WATER.side && open; dx++) {
          open = isLake(world, x + dx, y + dy);
        }
      }
      if (open) sky.push({ x, y });
    }
  }
  sky.sort((a, b) => distance(a) - distance(b));
  if (sky.length === 0) return null;
  return { shore, sky: sky.slice(0, SKY_SPOTS) };
}

/** How far round the dock's foot (tiles) the way to each spot is looked for. */
const WALK_REACH = SHORE_REACH + 4;
const NEIGHBOURS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;

/**
 * Can every spot still be walked up to from the dock's foot while the others are stood on? (Each
 * needs an open tile beside it that the way from the foot reaches, round the people standing.)
 */
function allReachable(
  world: World,
  roam: ReadonlySet<number>,
  foot: TilePoint,
  spots: readonly Spot[],
  dockTiles: ReadonlySet<number>,
): boolean {
  const stood = new Set(spots.map((s) => toIndex(world, s.tile.x, s.tile.y)));
  const open = (x: number, y: number): boolean => {
    if (Math.max(Math.abs(x - foot.x), Math.abs(y - foot.y)) > WALK_REACH) return false;
    if (x < 0 || y < 0 || x >= world.width || y >= world.height) return false;
    const i = toIndex(world, x, y);
    return roam.has(i) && !stood.has(i) && !dockTiles.has(i);
  };
  const reached = new Set<number>([toIndex(world, foot.x, foot.y)]);
  const queue: TilePoint[] = [foot];
  for (let next = queue.pop(); next; next = queue.pop()) {
    for (const [dx, dy] of NEIGHBOURS) {
      const x = next.x + dx;
      const y = next.y + dy;
      if (!open(x, y)) continue;
      const i = toIndex(world, x, y);
      if (!reached.has(i)) {
        reached.add(i);
        queue.push({ x, y });
      }
    }
  }
  const inside = (x: number, y: number): boolean =>
    x >= 0 && y >= 0 && x < world.width && y < world.height;
  return spots.every(({ tile }) =>
    NEIGHBOURS.some(([dx, dy]) => {
      const x = tile.x + dx;
      const y = tile.y + dy;
      return inside(x, y) && reached.has(toIndex(world, x, y));
    }),
  );
}

/**
 * Is tonight New Year by the lake? While the calendar says New Year, on the evenings the village
 * would otherwise spend round the well.
 */
export function newYearEvening(
  newYear: boolean,
  day: number,
  settings: Pick<IslandConfig, 'campfire' | 'festival'>,
): boolean {
  return (
    newYear && !campfireEvening(day, settings.campfire) && !festivalEvening(day, settings.festival)
  );
}

/** The festive tune plays on a dry New Year evening while it lasts, for whoever is near the shore. */
export function newYearMusicPlays(
  tonight: boolean,
  raining: boolean,
  time: number,
  near: TilePoint | null,
  shore: TilePoint | null,
  settings: IslandConfig['newYear'],
): boolean {
  if (!tonight || raining || !near || !shore || !duringTimes(time, settings.music)) return false;
  return Math.hypot(near.x - shore.x, near.y - shore.y) <= settings.musicRangeTiles;
}

/** Are the fireworks going up over the lake now (a dry New Year evening, in the show's hours)? */
export function newYearFireworks(
  tonight: boolean,
  raining: boolean,
  time: number,
  settings: IslandConfig['newYear'],
): boolean {
  return tonight && !raining && duringTimes(time, settings.show);
}
