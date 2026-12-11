// Geese flying south in autumn. Now and then by day, when it's dry, a V of geese crosses the sky
// heading south, over where the player is (the island is far bigger than the view: anywhere else
// they'd never be seen), calling now and then. Which stretches of the day bring a flock comes
// from a hash of the island and the time (no dice shared with anything else, so the rest of the
// island's day is as it always was). The core moves the flock on and counts its calls; the render
// draws the V and the sound plays a call each time the count goes up. Pure.
import { hashCoords } from '@/shared/engine/random';
import type { IslandConfig } from '../config';

export type GeeseSettings = IslandConfig['geese'];

export interface GeeseFlight {
  /** Where the leader set off from (map px), and which way they fly (a unit vector). */
  readonly fromX: number;
  readonly fromY: number;
  readonly dirX: number;
  readonly dirY: number;
  /** How many in the V (the leader, then a goose on each side by turns). */
  readonly size: number;
  /** How far they fly before they're gone (px). */
  readonly lengthPx: number;
  /** Seconds since they set off. */
  elapsed: number;
}

export interface Geese {
  flight: GeeseFlight | null;
  /** The stretch of the day last looked at (null: not yet). */
  slot: number | null;
  /** Calls so far (the sound plays one each time this goes up), the last one how loud (0..1). */
  calls: number;
  callLoudness: number;
}

/** What the sky is like for geese just now. */
export interface GeeseSky {
  readonly day: number;
  /** The clock (0..1), and the time the scene shows (the same unless day or night is held). */
  readonly time: number;
  readonly shownTime: number;
  /** How far into autumn (0..1). */
  readonly autumn: number;
  readonly raining: boolean;
  /** Where the player is (map px), or null when they're not out on the island to see them. */
  readonly player: { readonly x: number; readonly y: number } | null;
  readonly seed: number;
}

export interface Point {
  readonly x: number;
  readonly y: number;
}

const GEESE_SALT = 0x6ee5e;
const UINT32 = 0x1_0000_0000;
/** A gentle sway across their way (px), each goose in its own time, so the V is alive. */
const SWAY_PX = 0.7;
const SWAY_PER_SECOND = 1.3;
/** The calls are softer far off (as far as this share of the way), never quieter than this. */
const CALL_FADE_SHARE = 0.6;
const QUIETEST_CALL = 0.25;

export function createGeese(): Geese {
  return { flight: null, slot: null, calls: 0, callLoudness: 0 };
}

/** A number in 0..1 from the island, the stretch of the day and which question is asked. */
function dice(seed: number, slot: number, question: number): number {
  return hashCoords(slot, question, seed ^ GEESE_SALT) / UINT32;
}

function within(time: number, [from, to]: readonly [number, number]): boolean {
  return time >= from && time < to;
}

/** A flock setting off now: from out of sight to the north, over the player, on south. */
function setOff(sky: GeeseSky, at: Point, slot: number, settings: GeeseSettings): GeeseFlight {
  // South is down the map; they lean a little east or west.
  const turn = (dice(sky.seed, slot, 2) * 2 - 1) * settings.turnRadians;
  const dirX = Math.sin(turn);
  const dirY = Math.cos(turn);
  // Not straight over their head: a little to one side or the other.
  const aside = (dice(sky.seed, slot, 3) * 2 - 1) * settings.passWithinPx;
  const { min, max } = settings.flockSize;
  const size = min + Math.floor(dice(sky.seed, slot, 4) * (max - min + 1));
  return {
    fromX: at.x - dirX * settings.approachPx - dirY * aside,
    fromY: at.y - dirY * settings.approachPx + dirX * aside,
    dirX,
    dirY,
    size: Math.min(max, size),
    lengthPx: settings.approachPx * 2,
    elapsed: 0,
  };
}

/** Where the leader is (map px) after `elapsed` seconds. */
function leaderAt(flight: GeeseFlight, elapsed: number, settings: GeeseSettings): Point {
  const along = elapsed * settings.speedPx;
  return { x: flight.fromX + flight.dirX * along, y: flight.fromY + flight.dirY * along };
}

/** One fixed step: the flock flies on (and calls), or a new one may set off. */
export function updateGeese(
  geese: Geese,
  sky: GeeseSky,
  stepSeconds: number,
  settings: GeeseSettings,
): void {
  const { flight } = geese;
  if (flight) {
    const before = flight.elapsed;
    flight.elapsed += stepSeconds;
    const every = settings.callEverySeconds;
    if (Math.floor(before / every) !== Math.floor(flight.elapsed / every) && sky.player) {
      const leader = leaderAt(flight, flight.elapsed, settings);
      const away = Math.hypot(leader.x - sky.player.x, leader.y - sky.player.y);
      geese.calls += 1;
      geese.callLoudness = Math.max(QUIETEST_CALL, 1 - (away / flight.lengthPx) * CALL_FADE_SHARE);
    }
    if (flight.elapsed * settings.speedPx >= flight.lengthPx) geese.flight = null;
  }
  const slot = sky.day * settings.slotsPerDay + Math.floor(sky.time * settings.slotsPerDay);
  if (slot === geese.slot) return;
  // (Arriving partway through a stretch of the day: the next one may bring a flock.)
  const arriving = geese.slot === null;
  geese.slot = slot;
  if (arriving || geese.flight || !sky.player || sky.raining) return;
  if (sky.autumn < settings.fromAutumn || !within(sky.shownTime, settings.hours)) return;
  if (dice(sky.seed, slot, 1) >= settings.chance) return;
  geese.flight = setOff(sky, sky.player, slot, settings);
}

/**
 * Where each goose of the flock is (map px) after `elapsed` seconds (the render passes its own,
 * between steps): the leader ahead, the others trailing back in a V, by turns left and right.
 */
export function geesePlaces(
  flight: GeeseFlight,
  elapsed: number,
  settings: GeeseSettings,
): Point[] {
  const leader = leaderAt(flight, elapsed, settings);
  // Across their way: to their right is (-dirY, dirX) as seen from above, y growing downwards.
  const acrossX = -flight.dirY;
  const acrossY = flight.dirX;
  return Array.from({ length: flight.size }, (_, i) => {
    const rank = Math.ceil(i / 2);
    const side = i % 2 === 1 ? -1 : 1;
    const back = rank * settings.spacingBackPx;
    const sway = Math.sin(elapsed * SWAY_PER_SECOND * Math.PI * 2 + i * 1.7) * SWAY_PX;
    const out = rank * settings.spacingSidePx * side + sway;
    return {
      x: leader.x - flight.dirX * back + acrossX * out,
      y: leader.y - flight.dirY * back + acrossY * out,
    };
  });
}
