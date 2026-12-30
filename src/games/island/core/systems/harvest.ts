// The autumn harvest table. One dry autumn afternoon the village carries a long table out onto the
// grass, everyone brings something for it, and they sit down together till the evening, with a place
// left for you. Here: which day (not the merchant's), where it stands (open grass, out of everyone's
// way), and who sits where. Pure; the table going up and down is in game/harvestDay.ts.
import { floodFill, isInBounds, toIndex, type TilePoint } from '@/shared/engine/grid';
import type { IslandConfig } from '../config';
import type { Errand, Villager, VillagerRole } from '../entities/villager';
import { OBJECT_REGISTRY } from '../world/objects';
import { TileId } from '../world/tiles';
import { NO_OBJECT, type World } from '../world/world';
import { campfireEvening } from './campfire';
import { merchantDay, type MerchantDaySettings } from './merchant';
import { seasonNow, type Season } from './seasons';

export interface HarvestPlace {
  /** The table's tiles, left to right, and the benches' behind and before it. */
  readonly table: readonly TilePoint[];
  readonly benches: readonly TilePoint[];
  /** The villagers' places, in the order of `HARVESTERS`. */
  readonly seats: readonly Errand[];
  /** Yours: in the middle, behind the table. */
  readonly yours: TilePoint;
  /** Either end of the table, where it is put up from. */
  readonly ends: readonly [Errand, Errand];
}

/** Who comes, in the order of their places. */
export const HARVESTERS: readonly VillagerRole[] = [
  'keeper',
  'owl',
  'baker',
  'lumberjack',
  'postman',
  'rancher',
];
export const TABLE_TILES = 5;
const MIDDLE = Math.floor(TABLE_TILES / 2);
/** Rows: the bench behind, the table, the bench before it. */
const ROWS = 3;
/** Where each sits: how far along, and in which row (facing the table). */
const SEATS: readonly (readonly [along: number, row: 0 | 2])[] = [
  [1, 0],
  [3, 0],
  [4, 0],
  [0, 2],
  [4, 2],
  [0, 0],
];
/** A tree this close below it would hide it behind its crown. */
const CLEAR_BELOW = 3;

export type HarvestDaySettings = MerchantDaySettings & Pick<IslandConfig, 'harvest'>;

/** From when till when the table is out: they get up sooner with a campfire to walk to. */
export function harvestHours(
  day: number,
  settings: Pick<IslandConfig, 'harvest' | 'campfire'>,
): readonly [from: number, to: number] {
  const { hours, toBeforeCampfire } = settings.harvest;
  return [hours[0], campfireEvening(day, settings.campfire) ? toBeforeCampfire : hours[1]];
}

/**
 * Is this the harvest day? The second day of autumn (the harvest festival's), or the first when the
 * merchant is in the village on the second. (Never the last: winter is coming in by then.)
 */
export function harvestDay(day: number, start: Season, settings: HarvestDaySettings): boolean {
  if (day < 0) return false;
  const length = Math.max(1, settings.seasons.lengthDays);
  const first = day - (day % length);
  const fullAutumn = (d: number): boolean => {
    const now = seasonNow(d, settings.harvest.hours[1], start, settings.seasons);
    return now.season === 'autumn' && now.blend === 0;
  };
  const days = [first + 1, first].filter((d) => d < first + length && fullAutumn(d));
  return day === (days.find((d) => !merchantDay(d, start, settings)) ?? days[0]);
}

/**
 * The table's place: the nearest to the well with open grass all round it, none of it in
 * `keepClear`. Null where there is no room.
 */
export function harvestPlace(
  world: World,
  roam: ReadonlySet<number>,
  well: TilePoint,
  keepClear: ReadonlySet<number>,
  withinTiles: number,
): HarvestPlace | null {
  const reached = floodFill(world, [toIndex(world, well.x, well.y)], (i) => roam.has(i));
  const free = (x: number, y: number): boolean => {
    if (!isInBounds(world, x, y)) return false;
    const i = toIndex(world, x, y);
    return (
      reached[i] === 1 &&
      world.blocked[i] === 0 &&
      world.terrain[i] === TileId.Grass &&
      !keepClear.has(i)
    );
  };
  const noTree = (x: number, y: number): boolean => {
    if (!isInBounds(world, x, y)) return true;
    const id = world.occupancy[toIndex(world, x, y)] ?? NO_OBJECT;
    const object = id === NO_OBJECT ? undefined : world.objects[id];
    return !object || OBJECT_REGISTRY[object.kind].category !== 'tree';
  };
  let best: { x: number; y: number; away: number } | null = null;
  for (let y = well.y - withinTiles; y <= well.y + withinTiles; y++) {
    for (let x = well.x - withinTiles; x <= well.x + withinTiles; x++) {
      const away = Math.hypot(x + MIDDLE - well.x, y + 1 - well.y);
      if (away > withinTiles || (best && away >= best.away)) continue;
      if (!every(x - 1, y - 1, TABLE_TILES + 2, ROWS + 2, free)) continue;
      if (!every(x - 1, y + ROWS + 1, TABLE_TILES + 2, CLEAR_BELOW, noTree)) continue;
      best = { x, y, away };
    }
  }
  return best && layOut(best.x, best.y);
}

/** Everything's place, from the top-left tile. */
function layOut(x: number, y: number): HarvestPlace {
  const row = (dy: number): TilePoint[] =>
    Array.from({ length: TABLE_TILES }, (_, dx) => ({ x: x + dx, y: y + dy }));
  const end = (dx: number, facing: 'left' | 'right'): Errand => ({
    goal: { x: x + dx, y: y + 1 },
    facing,
    bench: null,
    goInside: false,
  });
  return {
    table: row(1),
    benches: [...row(0), ...row(2)],
    seats: SEATS.map(([along, dy]) => {
      const facing = dy === 0 ? 'down' : 'up';
      return {
        goal: { x: x + along, y: y + dy },
        facing,
        bench: null,
        goInside: false,
        sitFacing: facing,
      };
    }),
    yours: { x: x + MIDDLE, y },
    ends: [end(-1, 'right'), end(TABLE_TILES, 'left')],
  };
}

function every(
  left: number,
  top: number,
  width: number,
  height: number,
  test: (x: number, y: number) => boolean,
): boolean {
  for (let y = top; y < top + height; y++) {
    for (let x = left; x < left + width; x++) if (!test(x, y)) return false;
  }
  return true;
}

/** All the ground it takes up. */
export const harvestTiles = ({ table, benches }: HarvestPlace): TilePoint[] => [
  ...table,
  ...benches,
];

/** The table, or a bench at it, is on this tile. */
export const atHarvestTable = (place: HarvestPlace, tile: TilePoint): boolean =>
  harvestTiles(place).some((t) => t.x === tile.x && t.y === tile.y);

/** Sat down at the table. */
export const isAtHarvest = (villager: Villager): boolean =>
  villager.activity === 'harvest' && villager.atErrand && villager.sitting !== null;
