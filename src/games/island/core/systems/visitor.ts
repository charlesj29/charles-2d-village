// A visitor off the boat. Every few boat days a traveller steps ashore as the boat moors in the
// morning, and goes round the island's sights: the notice board, the workspace, the windmill, the
// lighthouse, the well, a rest on the plaza bench. They stop a while at each. Late in the afternoon
// they go back to the shore by the dock to wait, and leave on the boat's evening run. Pure: where
// they go (the game hands their errands in, see `routine.ts`), and when the boat runs.
import { toIndex, type TilePoint } from '@/shared/engine/grid';
import type { Rng } from '@/shared/engine/random';
import type { IslandConfig } from '../config';
import type { Errand, Villager } from '../entities/villager';
import { OBJECT_REGISTRY } from '../world/objects';
import type { World, WorldObject } from '../world/world';
import { boatAt, boatDay, type BoatPlaces } from './boat';
import { spotsAround, type RoutinePlaces } from './routine';
import { standUp } from './seat';

type VisitorSettings = IslandConfig['visitor'];
type BoatSettings = IslandConfig['boat'];

/** Where the visitor goes: the shore where they land (and wait to leave), and the sights. */
export interface VisitorPlan {
  readonly landing: Errand;
  readonly sights: readonly Errand[];
}

/** How their tour is going: the sight they're at (or making for), and for how long. */
export interface VisitorTour {
  sight: number;
  /** Seconds looking at it, and how long they'll stay. */
  looked: number;
  lookFor: number;
  /** Seconds trying to get there (they give up and go on after a while). */
  away: number;
}

/** The sights worth a look, in no order (the tour goes round them nearest first). */
const SIGHTS: readonly string[] = ['notice_board', 'studio', 'windmill', 'lighthouse', 'well'];
/** A good place to look from: this many tiles in front of a sight (nearest that's open). */
const VIEW_TILES = [2, 1, 3] as const;

/** Is today a visitor day (a boat day, every `everyBoats`th)? */
export function visitorDay(day: number, boat: BoatSettings, settings: VisitorSettings): boolean {
  if (!boatDay(day, boat) || settings.everyBoats <= 0 || boat.everyDays <= 0) return false;
  return Math.floor(day / boat.everyDays) % settings.everyBoats === settings.offsetBoats;
}

/** Where the boat is now: on its morning run, or (`evening`: a visitor to take home) its evening's. */
export function boatToday(
  time: number,
  places: BoatPlaces,
  boat: BoatSettings,
  settings: VisitorSettings,
  evening: boolean,
): ReturnType<typeof boatAt> {
  return boatAt(time, places, boat) ?? (evening ? boatAt(time, places, settings.evening) : null);
}

export function createVisitorTour(): VisitorTour {
  return { sight: 0, looked: 0, lookFor: 0, away: 0 };
}

const errandAt = (
  tile: TilePoint,
  facing: Errand['facing'],
  bench: WorldObject | null = null,
): Errand => ({
  goal: tile,
  facing,
  bench,
  goInside: false,
});

/**
 * In front of a sight, looking at it (a few tiles off if there's room), or null if no way near.
 * Never on a tile in `avoid` (someone's place: the visitor would stand in their way).
 */
function viewOf(
  object: WorldObject,
  world: World,
  roam: ReadonlySet<number>,
  avoid: ReadonlySet<number>,
): Errand | null {
  const { width, height } = OBJECT_REGISTRY[object.kind].footprint;
  const x = object.x + Math.floor((width - 1) / 2);
  const free = (t: TilePoint): boolean => !avoid.has(toIndex(world, t.x, t.y));
  for (const off of VIEW_TILES) {
    const y = object.y + height - 1 + off;
    if (y < world.height && roam.has(toIndex(world, x, y)) && free({ x, y })) {
      return errandAt({ x, y }, 'up');
    }
  }
  const beside = spotsAround(object, world, roam).find((s) => free(s.tile));
  return beside ? errandAt(beside.tile, beside.facing) : null;
}

/** The visitor's day out, or null if the boat has nowhere for them to step ashore. */
export function visitorPlan(
  world: World,
  places: RoutinePlaces,
  roam: ReadonlySet<number>,
  boat: BoatPlaces | null,
  /** The others' places (the viewing spots keep off them). */
  avoid: readonly TilePoint[] = [],
): VisitorPlan | null {
  if (!boat?.landing) return null;
  const landing = errandAt(boat.landing.tile, boat.landing.facing);
  const taken = new Set(avoid.map((t) => toIndex(world, t.x, t.y)));
  const found = SIGHTS.flatMap((kind) => {
    const object = world.objects.find((o) => o.kind === kind);
    const view = object ? viewOf(object, world, roam, taken) : null;
    return view ? [view] : [];
  });
  // A rest on the plaza bench (its right end: the left is where the night owl reads).
  const bench = places.bench;
  if (bench) {
    const goal = { x: bench.x + 1, y: bench.y + 1 };
    if (roam.has(toIndex(world, goal.x, goal.y))) found.push(errandAt(goal, 'down', bench));
  }
  // Round them nearest first, from the dock.
  const sights: Errand[] = [];
  let from = landing.goal;
  const left = [...found];
  while (left.length > 0) {
    left.sort(
      (a, b) =>
        Math.hypot(a.goal.x - from.x, a.goal.y - from.y) -
        Math.hypot(b.goal.x - from.x, b.goal.y - from.y),
    );
    const next = left.shift();
    if (!next) break;
    sights.push(next);
    from = next.goal;
  }
  return sights.length > 0 ? { landing, sights } : null;
}

/**
 * One fixed step of the visitor's tour: the errand the game hands them now (the sight they're
 * making for or looking at; the shore, once it's time to leave), or null when away.
 */
export function visitorErrand(
  visitor: Villager,
  plan: VisitorPlan,
  tour: VisitorTour,
  rng: Rng,
  stepSeconds: number,
  settings: VisitorSettings,
): Errand | null {
  if (visitor.hidden) {
    // (A new visit starts at the first sight.)
    tour.sight = 0;
    tour.looked = 0;
    tour.away = 0;
    // (No dice while away: the others' walks stay as they were.)
    tour.lookFor = settings.lookSeconds.max;
  }
  if (visitor.activity === 'leave') return plan.landing;
  if (visitor.activity !== 'visit') return null;
  const here = plan.sights[tour.sight % plan.sights.length];
  if (!here) return null;
  if (visitor.errand === here && visitor.atErrand) tour.looked += stepSeconds;
  else tour.away += stepSeconds;
  if (tour.looked >= tour.lookFor || tour.away >= settings.giveUpSeconds) {
    // On to the next sight (up off the bench first).
    standUp(visitor);
    tour.sight = (tour.sight + 1) % plan.sights.length;
    tour.looked = 0;
    tour.away = 0;
    tour.lookFor = rng.range(settings.lookSeconds.min, settings.lookSeconds.max);
  }
  return plan.sights[tour.sight % plan.sights.length] ?? null;
}
