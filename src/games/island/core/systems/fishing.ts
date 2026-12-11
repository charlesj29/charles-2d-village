// Fishing off the dock: standing on its planks facing open water, Space casts the line. The float
// sits a while, then a fish bites (the float dips): Space while it bites reels it in, a little
// late and it lets go and the wait starts again. Space before a bite, or walking off, winds the
// line in empty. What bites depends on the season and on day or night (and through the winter ice,
// a few that only come up there). In winter the shallows are ice: only the open water takes a
// line. In the rain they bite sooner. Pure: randomness from the rng handed in.
import { isInBounds, toIndex, type TilePoint } from '@/shared/engine/grid';
import type { Rng } from '@/shared/engine/random';
import { FISH, FISH_IDS, type FishId } from '../content/fish';
import { TileId } from '../world/tiles';
import type { World } from '../world/world';
import type { DayPhase } from './dayNight';
import type { Season } from './seasons';

export interface FishingSettings {
  /** How long until something bites (seconds, a random time between the two). */
  readonly biteAfterSeconds: readonly [min: number, max: number];
  /** How long a bite lasts: strike within this or it lets go. */
  readonly biteWindowSeconds: number;
  /** In the rain they bite better: the wait is this share of it. */
  readonly rainWaitFactor: number;
}

/** A line in the water. */
export interface Fishing {
  phase: 'waiting' | 'bite';
  /** Seconds left in this phase. */
  seconds: number;
  /** Since the line went in. */
  age: number;
}

/** Can a line go in here: from the dock's planks into open water (or thawed shallows)? */
export function fishableWater(
  world: World,
  stand: TilePoint,
  water: TilePoint,
  shallowsFrozen: boolean,
): boolean {
  if (!isInBounds(world, stand.x, stand.y) || !isInBounds(world, water.x, water.y)) return false;
  if (world.terrain[toIndex(world, stand.x, stand.y)] !== TileId.Dock) return false;
  const tile = world.terrain[toIndex(world, water.x, water.y)];
  return tile === TileId.LakeWater || (tile === TileId.LakeShallow && !shallowsFrozen);
}

const waitForBite = (rng: Rng, settings: FishingSettings, raining: boolean): number =>
  rng.range(settings.biteAfterSeconds[0], settings.biteAfterSeconds[1]) *
  (raining ? settings.rainWaitFactor : 1);

export function castLine(rng: Rng, settings: FishingSettings, raining = false): Fishing {
  return { phase: 'waiting', seconds: waitForBite(rng, settings, raining), age: 0 };
}

/** Time passes on the line: a bite comes, and goes again if not struck in time. */
export function stepFishing(
  fishing: Fishing,
  rng: Rng,
  stepSeconds: number,
  settings: FishingSettings,
  raining = false,
): 'bite' | 'missed' | null {
  fishing.age += stepSeconds;
  fishing.seconds -= stepSeconds;
  if (fishing.seconds > 0) return null;
  if (fishing.phase === 'waiting') {
    fishing.phase = 'bite';
    fishing.seconds = settings.biteWindowSeconds;
    return 'bite';
  }
  fishing.phase = 'waiting';
  fishing.seconds = waitForBite(rng, settings, raining);
  return 'missed';
}

/** Evening and night count as night for what bites. */
export const isNightForFish = (phase: DayPhase): boolean =>
  phase === 'evening' || phase === 'night';

/** What can bite now (`throughIce`: the line is down a hole in the frozen lake). */
export function bitingNow(season: Season, night: boolean, throughIce = false): FishId[] {
  return FISH_IDS.filter((id) => {
    const fish = FISH[id];
    if (fish.throughIce && !throughIce) return false;
    const inSeason = !fish.seasons || fish.seasons.includes(season);
    const atTime = fish.time === 'any' || (fish.time === 'night') === night;
    return inSeason && atTime;
  });
}

/** What comes up on the line: one of what bites now, the commoner ones more often. */
export function chooseCatch(rng: Rng, season: Season, night: boolean, throughIce = false): FishId {
  const candidates = bitingNow(season, night, throughIce);
  const total = candidates.reduce((sum, id) => sum + FISH[id].weight, 0);
  let roll = rng.next() * total;
  for (const id of candidates) {
    roll -= FISH[id].weight;
    if (roll < 0) return id;
  }
  return candidates[candidates.length - 1] ?? 'roach';
}

/** The best thing caught so far (by what the angler thinks of it), if anything. */
export function bestCatch(caught: ReadonlyMap<FishId, number>): FishId | null {
  let best: FishId | null = null;
  for (const id of caught.keys()) {
    if (best === null || FISH[id].prize > FISH[best].prize) best = id;
  }
  return best;
}
