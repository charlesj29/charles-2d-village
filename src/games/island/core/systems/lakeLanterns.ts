// Lanterns on the lake. On the last evening of summer the village goes down to the lakeshore by the
// dock instead of round the well (where it sees the New Year in, too), and one after another they
// set little paper lanterns on the water: each is lowered from their hands, drifts out to a place of
// its own on the open lake, and burns there till its candle goes out. Pure: which evening it is,
// where lanterns can go, who sets the next one and where each is after so long on the water.
import { toIndex, type TilePoint } from '@/shared/engine/grid';
import { hashCoords } from '@/shared/engine/random';
import type { IslandConfig } from '../config';
import type { Direction } from '../entities/player';
import { isLakeTile } from '../world/tiles';
import { NO_OBJECT, type World } from '../world/world';
import { campfireEvening } from './campfire';
import { duringTimes } from './dayNight';
import { festivalEvening } from './festival';
import type { NewYearPlaces } from './newYear';
import { seasonNow, type Season } from './seasons';
import { centreOf, pathTo, waterRoutes, type PixelPoint } from './waterPaths';

export type LakeLanternSettings = IslandConfig['lakeLanterns'];

/** How many colours of paper there are (see assets/paintLakeLantern.ts). */
export const LANTERN_PAPERS = 3;

/** Where they can float: the lake but for what stands in it, and a place for each. */
export interface LanternWater {
  readonly water: ReadonlySet<number>;
  /** Their places out on the open water, spread apart, the furthest from the shore first. */
  readonly moorings: readonly number[];
}

export interface LakeLantern {
  readonly id: number;
  /** Its way over the water: from in front of whoever set it, to its place (map px). */
  readonly way: readonly PixelPoint[];
  readonly lengthPx: number;
  readonly paper: number;
  /** Seconds until its candle goes out. */
  readonly burnSeconds: number;
  /** Who set it, and which way they faced (it starts in their hands). */
  readonly from: PixelPoint;
  readonly facing: Direction;
  /** Seconds since it was let go. */
  age: number;
}

export interface LakeLanterns {
  readonly places: LanternWater;
  afloat: LakeLantern[];
  /** How many each villager has set tonight. */
  readonly set: Map<number, number>;
  /** Lanterns set tonight, and seconds until the next. */
  count: number;
  wait: number;
}

/** Someone at their place on the shore, with their hands free. */
export interface LanternSetter {
  readonly id: number;
  /** The middle of their feet (map px). */
  readonly x: number;
  readonly y: number;
  readonly tile: TilePoint;
  readonly facing: Direction;
}

const SALT = 0x1a27;
/** Tiles between two lanterns' places, at least. */
const APART = 1.9;
/** A step each way (map y grows downwards). */
const STEPS: Readonly<Record<Direction, readonly [number, number]>> = {
  up: [0, -1],
  down: [0, 1],
  left: [-1, 0],
  right: [1, 0],
};
const AROUND = [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx) => [dx, dy] as const));

/**
 * Is this evening the lanterns'? The one of the season that would be spent round the well (its last:
 * the campfire and the festival come before).
 */
export function lanternEvening(
  day: number,
  seasonStart: Season,
  settings: Pick<IslandConfig, 'campfire' | 'festival' | 'seasons' | 'lakeLanterns'>,
): boolean {
  return (
    !campfireEvening(day, settings.campfire) &&
    !festivalEvening(day, settings.festival) &&
    seasonNow(day, 0, seasonStart, settings.seasons).season === settings.lakeLanterns.season
  );
}

/** Where lanterns can float on this lake, or null without a shore to set them from (or room). */
export function lanternWater(
  world: World,
  shore: NewYearPlaces | null,
  settings: LakeLanternSettings,
): LanternWater | null {
  const first = shore?.shore[0]?.tile;
  if (!first) return null;
  const isWater = (x: number, y: number): boolean => {
    if (x < 0 || y < 0 || x >= world.width || y >= world.height) return false;
    const i = toIndex(world, x, y);
    const tile = world.terrain[i];
    // (Round a lily pad, or whatever else stands in the lake.)
    return isLakeTile(tile ?? 0) && world.occupancy[i] === NO_OBJECT;
  };
  const water = new Set<number>();
  for (let y = 0; y < world.height; y++) {
    for (let x = 0; x < world.width; x++) if (isWater(x, y)) water.add(toIndex(world, x, y));
  }
  // Their places: water all round (off the bank, and clear of the dock), within sight of the shore.
  const open = [...water]
    .filter((i) => {
      const x = i % world.width;
      const y = Math.floor(i / world.width);
      const away = Math.hypot(x - first.x, y - first.y);
      return away <= settings.reachTiles && AROUND.every(([dx, dy]) => isWater(x + dx, y + dy));
    })
    .sort((a, b) => mix(a, world) - mix(b, world));
  const reached = waterRoutes(world, water, open[0] ?? -1);
  const moorings: number[] = [];
  const awayFrom = (a: number, x: number, y: number): number =>
    Math.hypot((a % world.width) - x, Math.floor(a / world.width) - y);
  for (const i of open) {
    if (moorings.length >= settings.most) break;
    const x = i % world.width;
    const y = Math.floor(i / world.width);
    if (reached.has(i) && moorings.every((m) => awayFrom(m, x, y) >= APART)) moorings.push(i);
  }
  if (moorings.length === 0) return null;
  moorings.sort((a, b) => awayFrom(b, first.x, first.y) - awayFrom(a, first.x, first.y));
  return { water, moorings };
}

const mix = (i: number, world: World): number => hashCoords(i, 1, world.generationSeed ^ SALT);

export function createLakeLanterns(places: LanternWater | null): LakeLanterns | null {
  return places && { places, afloat: [], set: new Map(), count: 0, wait: 0 };
}

/** May they be set on the water now: the hours for it, and dry? */
export const settingLanterns = (
  tonight: boolean,
  raining: boolean,
  time: number,
  settings: LakeLanternSettings,
): boolean => tonight && !raining && duringTimes(time, settings.setting);

/**
 * One fixed step: the lanterns drift and burn down (the rain puts them out); and while `setting`,
 * every so often whoever has set the fewest sets another.
 */
export function updateLakeLanterns(
  lanterns: LakeLanterns,
  now: {
    readonly setting: boolean;
    readonly raining: boolean;
    /** The island's time of day: well into the night every one has gone out. */
    readonly time: number;
    readonly setters: readonly LanternSetter[];
  },
  world: World,
  stepSeconds: number,
  settings: LakeLanternSettings,
  tileSizePx: number,
): void {
  if (!duringTimes(now.time, settings.hours)) {
    // (Slept through to the morning, say: none left.)
    lanterns.afloat = [];
    lanterns.set.clear();
    lanterns.count = 0;
    lanterns.wait = 0;
    return;
  }
  for (const lantern of lanterns.afloat) {
    lantern.age += stepSeconds;
    if (now.raining) lantern.age = Math.max(lantern.age, lantern.burnSeconds);
  }
  lanterns.afloat = lanterns.afloat.filter((l) => l.age < l.burnSeconds + settings.fadeSeconds);
  if (!now.setting) return;
  lanterns.wait -= stepSeconds;
  if (lanterns.wait > 0) return;
  const next = nextSetter(lanterns, now.setters, settings);
  if (!next) return;
  const lantern = letGo(lanterns, next, world, settings, tileSizePx);
  // (No way out onto the lake from where they stand: the others set theirs.)
  lanterns.set.set(next.id, lantern ? setBy(lanterns, next.id) + 1 : settings.perVillager);
  if (!lantern) return;
  lanterns.afloat.push(lantern);
  lanterns.count += 1;
  lanterns.wait = settings.everySeconds;
}

const setBy = (lanterns: LakeLanterns, id: number): number => lanterns.set.get(id) ?? 0;

/** The paper of the lantern in a villager's hands: another colour each time. */
export const nextPaper = (lanterns: LakeLanterns, id: number): number =>
  (id + setBy(lanterns, id)) % LANTERN_PAPERS;

/** Has this villager another lantern to set tonight? */
export const hasLanternLeft = (
  lanterns: LakeLanterns,
  id: number,
  settings: LakeLanternSettings,
): boolean =>
  lanterns.count < lanterns.places.moorings.length && setBy(lanterns, id) < settings.perVillager;

function nextSetter(
  lanterns: LakeLanterns,
  setters: readonly LanternSetter[],
  settings: LakeLanternSettings,
): LanternSetter | null {
  let next: LanternSetter | null = null;
  let fewest = Infinity;
  for (const setter of setters) {
    const set = setBy(lanterns, setter.id);
    if (hasLanternLeft(lanterns, setter.id, settings) && set < fewest) {
      next = setter;
      fewest = set;
    }
  }
  return next;
}

/** A lantern from this villager's hands to the next place out on the lake (null: no way there). */
function letGo(
  lanterns: LakeLanterns,
  setter: LanternSetter,
  world: World,
  settings: LakeLanternSettings,
  tileSizePx: number,
): LakeLantern | null {
  const { water, moorings } = lanterns.places;
  const id = lanterns.count;
  const mooring = moorings[id];
  if (mooring === undefined) return null;
  const [dx, dy] = STEPS[setter.facing];
  const start = toIndex(world, setter.tile.x + dx, setter.tile.y + dy);
  const from = centreOf(world, start, tileSizePx);
  const routes = waterRoutes(world, water, start);
  const way = [from, ...pathTo(world, water, routes, from, mooring, tileSizePx)];
  if (way.length < 2) return null;
  let lengthPx = 0;
  for (let i = 1; i < way.length; i++) lengthPx += between(way[i - 1], way[i]);
  const h = hashCoords(id, 2, world.generationSeed ^ SALT);
  const { min, max } = settings.burnSeconds;
  return {
    id,
    way,
    lengthPx,
    paper: nextPaper(lanterns, setter.id),
    burnSeconds: min + (max - min) * ((h % 1000) / 1000),
    from: { x: setter.x, y: setter.y },
    facing: setter.facing,
    age: 0,
  };
}

const between = (a: PixelPoint | undefined, b: PixelPoint | undefined): number =>
  a && b ? Math.hypot(b.x - a.x, b.y - a.y) : 0;

export interface LanternPose {
  /** On the water (map px): the middle of its float. */
  readonly x: number;
  readonly y: number;
  /** 0 in the hands .. 1 on the water. */
  readonly down: number;
  /** How brightly it burns, 1 .. 0 (gone). */
  readonly light: number;
}

const easeOut = (t: number): number => 1 - (1 - t) * (1 - t);

/** Where a lantern is, `age` seconds after it was let go: slower and slower out to its place. */
export function lanternPose(
  lantern: LakeLantern,
  age: number,
  settings: LakeLanternSettings,
): LanternPose {
  const down = Math.min(1, Math.max(0, age / settings.lowerSeconds));
  const drifted = Math.min(1, Math.max(0, (age - settings.lowerSeconds) / settings.driftSeconds));
  const { x, y } = along(lantern.way, easeOut(drifted) * lantern.lengthPx);
  const over = (age - lantern.burnSeconds) / settings.fadeSeconds;
  return { x, y, down, light: 1 - Math.min(1, Math.max(0, over)) };
}

function along(way: readonly PixelPoint[], px: number): PixelPoint {
  let left = px;
  for (let i = 1; i < way.length; i++) {
    const a = way[i - 1];
    const b = way[i];
    const length = between(a, b);
    if (!a || !b || length === 0) continue;
    if (left <= length) {
      return { x: a.x + ((b.x - a.x) * left) / length, y: a.y + ((b.y - a.y) * left) / length };
    }
    left -= length;
  }
  return way[way.length - 1] ?? { x: 0, y: 0 };
}
