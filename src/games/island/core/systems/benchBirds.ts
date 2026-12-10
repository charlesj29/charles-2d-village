// Sparrows come to keep you company on a bench. Sit a while by day (dry) and one flutters down in
// front of the bench, then another; they peck about and hop around, and now and then one hops up
// onto the seat beside you. Stand up (or let the rain or the night come) and off they fly. Pure:
// positions and timers advance by the fixed step; the dice are their own.
import type { Rng } from '@/shared/engine/random';
import type { IslandConfig } from '../config';
import type { BirdColor } from './birds';

type BenchBirdSettings = IslandConfig['benchBirds'];

interface Point {
  readonly x: number;
  readonly y: number;
}

/** Where the player sits now, and the places round it a sparrow may come to. */
export interface BenchPlace {
  /** Which seat (its object's index): another seat is another visit. */
  readonly id: number;
  /** Ground in front of the bench (map px, where a bird's feet are). */
  readonly ground: readonly Point[];
  /** Places on the seat beside the player (the feet row, as a sitter's), free just now. */
  readonly seat: readonly Point[];
}

export interface PerchFlight {
  readonly from: Point & { readonly lift: number };
  readonly to: Point & { readonly lift: number };
  readonly kind: 'hop' | 'fly';
  readonly seconds: number;
  /** How high it arcs on the way (map px). */
  readonly arc: number;
  t: number;
}

export interface PerchBird {
  readonly id: number;
  readonly color: BirdColor;
  /** Map pixels: the spot it stands over (its depth); drawn `lift` higher (up on the seat). */
  x: number;
  y: number;
  lift: number;
  previousX: number;
  previousY: number;
  previousLift: number;
  facing: 'left' | 'right';
  flight: PerchFlight | null;
  idle: 'peck' | 'look';
  /** Seconds until it hops again. */
  timer: number;
  onSeat: boolean;
  leaving: boolean;
}

export interface BenchBirds {
  /** The seat they came to (null: none, or flying off). */
  place: number | null;
  /** Seconds sat there so far, how many have come, how many will. */
  sat: number;
  arrived: number;
  coming: number;
  birds: PerchBird[];
  nextId: number;
}

/** Up on the seat a bird stands this high over the sitters' feet row (map px). */
export const SEAT_PERCH_PX = 9;
/** Flying in or off: from this far to the side and this high up (map px). */
const FLY_SIDE_PX = 70;
const FLY_HIGH_PX = 55;
/** A hop: a little arc; a hop up onto the seat, a bigger one. */
const HOP = { seconds: 0.22, arc: 2, reachPx: 10 } as const;
const HOP_UP = { seconds: 0.35, arc: 5 } as const;
/** Mostly brown sparrows, the odd blue tit. */
const BLUE_CHANCE = 0.3;

export function createBenchBirds(): BenchBirds {
  return { place: null, sat: 0, arrived: 0, coming: 0, birds: [], nextId: 0 };
}

const pick = <T>(rng: Rng, list: readonly T[]): T | undefined =>
  list[Math.floor(rng.next() * list.length)];

function startFlight(
  bird: PerchBird,
  to: Point & { lift: number },
  kind: PerchFlight['kind'],
  seconds: number,
  arc: number,
): void {
  bird.flight = { from: { x: bird.x, y: bird.y, lift: bird.lift }, to, kind, seconds, arc, t: 0 };
  if (to.x !== bird.x) bird.facing = to.x > bird.x ? 'right' : 'left';
}

/** One flutters down to a free spot on the ground before the bench. */
function arrive(flock: BenchBirds, place: BenchPlace, rng: Rng, settings: BenchBirdSettings): void {
  const spot = pick(rng, freeGround(flock, place));
  if (!spot) return;
  const side = rng.chance(0.5) ? -1 : 1;
  const bird: PerchBird = {
    id: flock.nextId++,
    color: rng.chance(BLUE_CHANCE) ? 'blue' : 'brown',
    x: spot.x + side * FLY_SIDE_PX,
    y: spot.y,
    lift: FLY_HIGH_PX,
    previousX: spot.x + side * FLY_SIDE_PX,
    previousY: spot.y,
    previousLift: FLY_HIGH_PX,
    facing: side < 0 ? 'right' : 'left',
    flight: null,
    idle: 'peck',
    timer: rng.range(settings.hopSeconds.min, settings.hopSeconds.max),
    onSeat: false,
    leaving: false,
  };
  startFlight(bird, { ...spot, lift: 0 }, 'fly', settings.flySeconds, 0);
  flock.birds.push(bird);
}

/** Ground spots no bird stands on (or is landing on). */
function freeGround(flock: BenchBirds, place: BenchPlace): Point[] {
  const taken = flock.birds.map((b) => b.flight?.to ?? b);
  return place.ground.filter(
    (g) => !taken.some((t) => Math.abs(t.x - g.x) + Math.abs(t.y - g.y) < 4),
  );
}

/** Off they go, up and away to the side. */
function flyOff(bird: PerchBird, settings: BenchBirdSettings): void {
  if (bird.leaving) return;
  bird.leaving = true;
  const side = bird.facing === 'right' ? 1 : -1;
  const away = { x: bird.x + side * FLY_SIDE_PX, y: bird.y, lift: FLY_HIGH_PX };
  startFlight(bird, away, 'fly', settings.flySeconds, 0);
  bird.onSeat = false;
}

/** Its next move: down off the seat, up onto it beside you, or a hop to another spot. */
function hop(
  flock: BenchBirds,
  bird: PerchBird,
  place: BenchPlace,
  rng: Rng,
  s: BenchBirdSettings,
): void {
  bird.idle = rng.chance(0.6) ? 'peck' : 'look';
  const ground = freeGround(flock, place);
  if (bird.onSeat) {
    const down = pick(rng, ground);
    if (down) {
      startFlight(bird, { ...down, lift: 0 }, 'hop', HOP_UP.seconds, HOP_UP.arc);
      bird.onSeat = false;
    }
    bird.timer = rng.range(s.hopSeconds.min, s.hopSeconds.max);
    return;
  }
  const seatTaken = flock.birds.some((b) => b.onSeat);
  const seat = seatTaken ? undefined : pick(rng, place.seat);
  if (seat && rng.chance(s.seatChance)) {
    startFlight(bird, { ...seat, lift: SEAT_PERCH_PX }, 'hop', HOP_UP.seconds, HOP_UP.arc);
    bird.onSeat = true;
    bird.timer = rng.range(s.seatSeconds.min, s.seatSeconds.max);
    return;
  }
  const near = ground.filter((g) => Math.hypot(g.x - bird.x, g.y - bird.y) <= HOP.reachPx);
  const to = pick(rng, near);
  if (to) startFlight(bird, { ...to, lift: 0 }, 'hop', HOP.seconds, HOP.arc);
  else if (rng.chance(0.5)) bird.facing = bird.facing === 'left' ? 'right' : 'left';
  bird.timer = rng.range(s.hopSeconds.min, s.hopSeconds.max);
}

/** Moves a bird along its flight; true once it has landed (or got away). */
function fly(bird: PerchBird, stepSeconds: number): boolean {
  const flight = bird.flight;
  if (!flight) return false;
  flight.t = Math.min(1, flight.t + stepSeconds / flight.seconds);
  const k = flight.t;
  bird.x = flight.from.x + (flight.to.x - flight.from.x) * k;
  bird.y = flight.from.y + (flight.to.y - flight.from.y) * k;
  bird.lift =
    flight.from.lift + (flight.to.lift - flight.from.lift) * k + Math.sin(Math.PI * k) * flight.arc;
  if (k < 1) return false;
  bird.flight = null;
  return true;
}

/** One fixed step: `place` is where the player sits for them (null: nowhere they'd come). */
export function updateBenchBirds(
  flock: BenchBirds,
  place: BenchPlace | null,
  rng: Rng,
  stepSeconds: number,
  settings: BenchBirdSettings,
): void {
  for (const bird of flock.birds) {
    bird.previousX = bird.x;
    bird.previousY = bird.y;
    bird.previousLift = bird.lift;
  }
  if (!place || place.id !== flock.place) {
    // Stood up (or another seat): they go, and a new visit starts afresh.
    for (const bird of flock.birds) flyOff(bird, settings);
    flock.place = place?.id ?? null;
    flock.sat = 0;
    flock.arrived = 0;
    flock.coming = place ? Math.round(rng.range(settings.count.min, settings.count.max)) : 0;
  }
  if (place) {
    flock.sat += stepSeconds;
    const due = settings.firstAfterSeconds + flock.arrived * settings.everySeconds;
    if (flock.arrived < flock.coming && flock.sat >= due) {
      flock.arrived += 1;
      arrive(flock, place, rng, settings);
    }
  }
  for (const bird of flock.birds) {
    if (bird.flight) {
      fly(bird, stepSeconds);
      continue;
    }
    if (bird.leaving || !place) continue;
    bird.timer -= stepSeconds;
    if (bird.timer <= 0) hop(flock, bird, place, rng, settings);
  }
  // Those that flew off are gone.
  flock.birds = flock.birds.filter((bird) => !(bird.leaving && bird.flight === null));
}
