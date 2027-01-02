// The cat's day: a nap in a sunny spot at midday, sitting by the dock watching while the
// night owl fishes (in hope of a fish), and on campfire nights asleep by the fire. Outside
// those it pads round the village as before (and walks home if it has wandered off). It
// goes there the way the pasture animals answer Old Tom (see `Call`). Pure.
import { floodFill, isInBounds, toIndex, type TilePoint } from '@/shared/engine/grid';
import { hashCoords } from '@/shared/engine/random';
import type { IslandConfig } from '../config';
import type { Villager } from '../entities/villager';
import { OBJECT_REGISTRY } from '../world/objects';
import { TileId } from '../world/tiles';
import type { World, WorldObject } from '../world/world';
import type { Animal } from './animals';
import { campfireEvening } from './campfire';
import type { Call } from './pastureChores';

type Facing = Animal['facing'];

export interface CatPlaces {
  /** Sunny spots in the village to nap in (open grass, nothing tall just south of it to shade it). */
  readonly naps: readonly TilePoint[];
  /** On the shore by the dock, watching it. */
  readonly dock: { readonly tile: TilePoint; readonly facing: Facing } | null;
  /** Beside the campfire (not on a seat or where the sitters stand). */
  readonly campfire: { readonly tile: TilePoint; readonly facing: Facing } | null;
}

const NAPS = 4;
const NAP_SEED = 0xca7;
/** Midday: nap time (times of day). */
const NAP_TIME = [0.45, 0.62] as const;
/** The campfire night lasts from the gathering until morning. */
const FIRE_NIGHT = [0.7, 0.24] as const;

const towards = (from: TilePoint, to: TilePoint): Facing =>
  Math.abs(to.x - from.x) >= Math.abs(to.y - from.y)
    ? to.x >= from.x
      ? 'right'
      : 'left'
    : to.y >= from.y
      ? 'down'
      : 'up';

export function catPlaces(
  world: World,
  home: ReadonlySet<number>,
  doorSteps: readonly TilePoint[],
  campfireStands: readonly TilePoint[],
  dockWatch: { readonly tile: TilePoint; readonly facing: Facing } | null,
  /** Where villagers stand for their errands: no nap within a tile of these. */
  keepClear: readonly TilePoint[] = [],
  /** Those of the campfire's stands that villagers walk to of an evening (the others are for you). */
  sitters: readonly TilePoint[] = campfireStands,
): CatPlaces {
  const blockedAt = (x: number, y: number): boolean =>
    x < 0 ||
    y < 0 ||
    x >= world.width ||
    y >= world.height ||
    world.blocked[toIndex(world, x, y)] !== 0;
  const naps = [...home]
    .filter((i) => {
      const x = i % world.width;
      const y = Math.floor(i / world.width);
      if (world.terrain[i] !== TileId.Grass || blockedAt(x, y)) return false;
      // In the open: nothing standing just below it to throw shade on it.
      if (blockedAt(x, y + 1) || blockedAt(x - 1, y + 1) || blockedAt(x + 1, y + 1)) return false;
      const clear = keepClear.every((k) => Math.max(Math.abs(k.x - x), Math.abs(k.y - y)) > 1);
      return clear && doorSteps.every((d) => Math.abs(d.x - x) + Math.abs(d.y - y) > 2);
    })
    .sort(
      (a, b) =>
        hashCoords(a % world.width, Math.floor(a / world.width), NAP_SEED) -
        hashCoords(b % world.width, Math.floor(b / world.width), NAP_SEED),
    )
    .slice(0, NAPS)
    .map((i) => ({ x: i % world.width, y: Math.floor(i / world.width) }));
  const fire = world.objects.find((o) => o.kind === 'campfire');
  return {
    naps,
    dock: dockWatch,
    campfire: fire ? fireside(world, fire, campfireStands, sitters) : null,
  };
}

/**
 * A free tile right beside the fire ring, not a seat or where a sitter stands. Lying there it is in
 * nobody's way: everybody still gets to their seat round it, and as few as can be step past its nose.
 */
function fireside(
  world: World,
  fire: WorldObject,
  stands: readonly TilePoint[],
  sitters: readonly TilePoint[],
): { tile: TilePoint; facing: Facing } | null {
  const { width, height } = OBJECT_REGISTRY[fire.kind].footprint;
  const free = (x: number, y: number): boolean =>
    isInBounds(world, x, y) &&
    world.blocked[toIndex(world, x, y)] === 0 &&
    !stands.some((s) => s.x === x && s.y === y);
  // How many of the sitters are cut off from the village with the cat on this tile, or have it at their feet.
  const inTheWay = (cat: TilePoint): number => {
    const spot = toIndex(world, cat.x, cat.y);
    const reached = floodFill(
      world,
      [toIndex(world, world.spawn.x, world.spawn.y)],
      (i) => i !== spot && world.blocked[i] === 0,
    );
    const cutOff = stands.filter((s) => reached[toIndex(world, s.x, s.y)] !== 1).length;
    const atFeet = sitters.filter(
      (s) => Math.abs(s.x - cat.x) + Math.abs(s.y - cat.y) === 1,
    ).length;
    return cutOff * (stands.length + 1) + atFeet;
  };
  let best: TilePoint | null = null;
  let least = Infinity;
  const middle = { x: fire.x + width / 2 - 0.5, y: fire.y + height / 2 - 0.5 };
  for (let y = fire.y - 1; y <= fire.y + height; y++) {
    for (let x = fire.x - 1; x <= fire.x + width; x++) {
      const inside = x >= fire.x && x < fire.x + width && y >= fire.y && y < fire.y + height;
      if (inside || !free(x, y)) continue;
      const trouble = inTheWay({ x, y });
      if (trouble < least) [best, least] = [{ x, y }, trouble];
    }
  }
  return best && { tile: best, facing: towards(best, middle) };
}

/**
 * Where the cat goes now (null: its usual ways). `outside`: it has wandered out of the village
 * (to the dock, or the fire), so once nothing keeps it there it walks home.
 */
export function catCall(
  cat: Animal,
  places: CatPlaces,
  time: number,
  day: number,
  raining: boolean,
  angler: Villager | null,
  outside: boolean,
  campfire: IslandConfig['campfire'],
  tileSizePx: number,
): Call | null {
  if (raining) return null;
  const centre = (t: TilePoint): { x: number; y: number } => ({
    x: (t.x + 0.5) * tileSizePx,
    y: (t.y + 0.5) * tileSizePx,
  });
  // The campfire's night started yesterday, after midnight.
  const fireNight =
    (time >= FIRE_NIGHT[0] && campfireEvening(day, campfire)) ||
    (time < FIRE_NIGHT[1] && day > 0 && campfireEvening(day - 1, campfire));
  if (fireNight && places.campfire) {
    return { spot: centre(places.campfire.tile), facing: places.campfire.facing, pose: 'sleep' };
  }
  const fishing =
    angler !== null && !angler.hidden && angler.activity === 'fish' && angler.atErrand;
  if (fishing && places.dock) {
    return { spot: centre(places.dock.tile), facing: places.dock.facing };
  }
  const nap = places.naps[day % Math.max(1, places.naps.length)];
  if (time >= NAP_TIME[0] && time < NAP_TIME[1] && nap) {
    return { spot: centre(nap), facing: cat.facing === 'left' ? 'left' : 'right', pose: 'sleep' };
  }
  // (Its sheltered spot is home enough: from there it wanders off again.)
  if (outside) return { spot: cat.shelter, facing: 'down' };
  return null;
}
