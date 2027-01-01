// Old Tom's bees: which flowers each one works, and where it is at any moment (out of the hive, over
// to a flower, a while there, on to the next, home again, a rest inside). They have no effect on the
// game, so nothing is simulated: the drawing asks where one is now. Pure functions of time.
import { hashCoords } from '@/shared/engine/random';
import type { IslandConfig } from '../config';
import { OBJECT_REGISTRY } from '../world/objects';
import type { World, WorldObject } from '../world/world';
import { dayPhase } from './dayNight';
import type { Season } from './seasons';

type OrchardSettings = IslandConfig['orchard'];

/** A point in the air: the ground under it (map pixels) and how high above that. */
export interface AirPoint {
  readonly x: number;
  readonly groundY: number;
  readonly lift: number;
}

export interface Bee {
  readonly hive: AirPoint;
  /** What it visits on its trip, in order. */
  readonly stops: readonly AirPoint[];
  /** Where in its round it starts (0..1), and its own size of wobble. */
  readonly phase: number;
}

/** The hive's little doorway, above its foot. */
const DOORWAY_LIFT_PX = 5;
/** On a flower's head, above the middle of its tile. */
const FLOWER_LIFT_PX = 5;
/** Up among an apple tree's blossom, above its foot, and how far to the sides. */
const CROWN_LIFT_PX = { min: 14, max: 26 } as const;
const CROWN_SIDE_PX = 9;
/** Each trip takes in this many flowers. */
const STOPS = 2;
/** The share of a leg spent at the flower it has reached. */
const LINGER = 0.45;
/** How far it bobs and weaves on the way, and while it works a flower. */
const WEAVE_PX = 6;
const HOVER_PX = 2;
const ARC_PX = 8;
/** Never quite in step with each other. */
const PHASE_STEP = 0.618;
const TAU = Math.PI * 2;

/** The bees are out by day in spring and summer, and stay in when it rains. */
export function beesOut(season: Season, time: number, raining: boolean): boolean {
  if (raining || (season !== 'spring' && season !== 'summer')) return false;
  const phase = dayPhase(time);
  return phase === 'morning' || phase === 'afternoon';
}

/**
 * Whether one bee is out on its trips now: it changes its mind only inside the hive, so rain or
 * evening sends each one home first, and nobody vanishes in the air. (`was` null: the first look.)
 */
export function beeKeepsOut(was: boolean | null, out: boolean, inHive: boolean): boolean {
  return was === null || inHive ? out : was;
}

const doorway = (hive: WorldObject, tile: number): AirPoint => ({
  x: (hive.x + 0.5) * tile,
  groundY: (hive.y + 1) * tile,
  lift: DOORWAY_LIFT_PX,
});

/** Where a bee works this flower or tree. */
function bloomOf(object: WorldObject, seed: number, tile: number): AirPoint {
  const x = (object.x + 0.5) * tile;
  if (object.kind !== 'tree_apple') {
    return { x, groundY: (object.y + 0.5) * tile, lift: FLOWER_LIFT_PX };
  }
  const { min, max } = CROWN_LIFT_PX;
  const side = (seed % (2 * CROWN_SIDE_PX + 1)) - CROWN_SIDE_PX;
  // (Just in front of its tree, or the crown would hide it.)
  return { x: x + side, groundY: (object.y + 1) * tile + 1, lift: min + (seed % (max - min)) };
}

/** Every hive's bees, each with its own flowers nearby (the orchard's trees among them). */
export function createBees(world: World, settings: OrchardSettings, tile: number): Bee[] {
  const hives = world.objects.filter((o) => o.kind === 'beehive');
  const blooms = world.objects.filter(
    (o) => o.kind === 'tree_apple' || OBJECT_REGISTRY[o.kind].category === 'flower',
  );
  return hives.flatMap((hive, h) => {
    const near = blooms.filter(
      (o) => Math.hypot(o.x - hive.x, o.y - hive.y) <= settings.beeRangeTiles,
    );
    if (near.length === 0) return [];
    return Array.from({ length: settings.beesPerHive }, (_, i): Bee => {
      const stops = Array.from({ length: STOPS }, (__, n) => {
        const seed = hashCoords(hive.x + i, hive.y, 0xbee + n) >>> 0;
        const object = near[seed % near.length] ?? hive;
        return bloomOf(object, seed >>> 8, tile);
      });
      return {
        hive: doorway(hive, tile),
        stops,
        phase: ((h * settings.beesPerHive + i) * PHASE_STEP) % 1,
      };
    });
  });
}

const smooth = (t: number): number => t * t * (3 - 2 * t);

/** Where a bee is at `seconds`, or null while it is inside the hive. */
export function beePose(bee: Bee, seconds: number, settings: OrchardSettings): AirPoint | null {
  const { beeTripSeconds: trip, beeRestSeconds: rest } = settings;
  const round = trip + rest;
  const t = (((seconds + bee.phase * round) % round) + round) % round;
  if (t >= trip) return null;
  // Hive, flower, flower, hive: one leg between each two.
  const path = [bee.hive, ...bee.stops, bee.hive];
  const legs = path.length - 1;
  const along = (t / trip) * legs;
  const leg = Math.min(legs - 1, Math.floor(along));
  const from = path[leg] ?? bee.hive;
  const to = path[leg + 1] ?? bee.hive;
  // (No lingering at the doorway: the last leg goes straight in.)
  const linger = leg === legs - 1 ? 0 : LINGER;
  const u = Math.min(1, (along - leg) / (1 - linger));
  const k = smooth(u);
  const away = Math.sin(Math.PI * u);
  const own = bee.phase * TAU;
  // Working a flower: a small loop round its head, growing from nothing so it never jumps.
  const working =
    linger > 0 ? Math.sin(Math.PI * Math.max(0, (along - leg - 1 + linger) / linger)) : 0;
  const loop = working * HOVER_PX;
  const weave = away * WEAVE_PX * Math.sin(TAU * 1.5 * u + own);
  const x = from.x + (to.x - from.x) * k + weave + loop * Math.sin(seconds * 5 + own);
  return {
    x,
    groundY: from.groundY + (to.groundY - from.groundY) * k,
    lift:
      from.lift +
      (to.lift - from.lift) * k +
      away * (ARC_PX + 2 * Math.sin(TAU * 4 * u)) +
      loop * Math.cos(seconds * 4 + own),
  };
}
