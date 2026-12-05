// Festival evenings: the evenings take turns (the campfire, the festival, the well).
// On a festival evening the plaza is hung with lanterns and flags, the night owl plays
// the guitar on the plaza bench with Old Tom beside him, and the others dance in pairs
// on the plaza, facing each other, turning now and then, resting between dances. Pure.
import { toIndex, type TilePoint } from '@/shared/engine/grid';
import type { IslandConfig } from '../config';
import type { Direction } from '../entities/player';
import type { Errand, Villager } from '../entities/villager';
import type { World, WorldObject } from '../world/world';
import type { Spot } from './routine';

type FestivalSettings = IslandConfig['festival'];

/** The plaza on a festival evening: pairs of places to dance (each pair facing each other), and a seat to watch from. */
export interface FestivalPlaces {
  /** Pairs side by side: the first of each pair faces right, the second left. */
  readonly floor: readonly Errand[];
  /** The plaza bench's other end (the night owl plays at the first). */
  readonly watch: Errand | null;
  /**
   * Tall poles put up for the evening, in pairs across the plaza, to hang lanterns and flags from
   * (just to look at: they block nobody).
   */
  readonly poles: readonly (readonly [TilePoint, TilePoint])[];
}

/** As many pairs as can dance at once. */
const PAIRS = 3;
/** Pole pairs: at most this many, this far apart (tiles), on rows at least this far apart. */
const POLE_PAIRS = 2;
const POLE_SPAN = { min: 4, max: 10 } as const;
const POLE_ROWS_APART = 2;

export function festivalEvening(day: number, settings: FestivalSettings): boolean {
  return settings.everyDays > 0 && day % settings.everyDays === settings.offsetDays;
}

const errandAt = (tile: TilePoint, facing: Direction): Errand => ({
  goal: tile,
  facing,
  bench: null,
  goInside: false,
});

/**
 * Places to dance among the gathering spots round the well (nearest first): two side by side,
 * with room round each pair, never before the bench.
 */
export function festivalPlaces(
  world: World,
  roam: ReadonlySet<number>,
  gather: readonly Spot[],
  bench: WorldObject | null,
): FestivalPlaces {
  const free = new Set(gather.map((s) => toIndex(world, s.tile.x, s.tile.y)));
  if (bench) {
    for (const dx of [0, 1]) free.delete(toIndex(world, bench.x + dx, bench.y + 1));
  }
  const taken: TilePoint[] = [];
  const floor: Errand[] = [];
  for (const spot of gather) {
    if (floor.length >= PAIRS * 2) break;
    const a = spot.tile;
    const b = { x: a.x + 1, y: a.y };
    if (!free.has(toIndex(world, a.x, a.y)) || !free.has(toIndex(world, b.x, b.y))) continue;
    const roomy = taken.every((t) => Math.max(Math.abs(t.x - a.x), Math.abs(t.y - a.y)) > 2);
    if (!roomy) continue;
    taken.push(a);
    floor.push(errandAt(a, 'right'), errandAt(b, 'left'));
  }
  const open = (x: number, y: number): boolean => roam.has(toIndex(world, x, y));
  const watch: Errand | null =
    bench && open(bench.x + 1, bench.y + 1)
      ? { goal: { x: bench.x + 1, y: bench.y + 1 }, facing: 'down', bench, goInside: false }
      : null;
  return { floor, watch, poles: polePairs(world, gather, free, taken) };
}

/**
 * Across the plaza: on a row of the gathering spots near the well, its two far ends (clear of the
 * dance floor and the bench), nearest rows first.
 */
function polePairs(
  world: World,
  gather: readonly Spot[],
  free: ReadonlySet<number>,
  floor: readonly TilePoint[],
): [TilePoint, TilePoint][] {
  const onFloor = (t: TilePoint): boolean =>
    floor.some((a) => t.y === a.y && (t.x === a.x || t.x === a.x + 1));
  const usable = gather
    .map((s) => s.tile)
    .filter((t) => free.has(toIndex(world, t.x, t.y)) && !onFloor(t));
  const rows = [...new Set(usable.map((t) => t.y))];
  const middle = gather[0]?.tile.y ?? 0;
  rows.sort((a, b) => Math.abs(a - middle) - Math.abs(b - middle));
  const pairs: [TilePoint, TilePoint][] = [];
  for (const y of rows) {
    if (pairs.length >= POLE_PAIRS) break;
    if (pairs.some(([a]) => Math.abs(a.y - y) < POLE_ROWS_APART)) continue;
    const row = usable.filter((t) => t.y === y).sort((a, b) => a.x - b.x);
    const left = row[0];
    const right = row.filter((t) => left && t.x - left.x <= POLE_SPAN.max).at(-1);
    if (left && right && right.x - left.x >= POLE_SPAN.min) pairs.push([left, right]);
  }
  return pairs;
}

/** Who dances where (the night owl plays and Old Tom watches; the rest pair up in turn). */
export function festivalPartners(
  villagers: readonly Villager[],
  places: FestivalPlaces,
  /** The gathering spots round the well: those with no place on the floor stand at a free one. */
  gather: readonly Spot[] = [],
): Map<number, Errand> {
  const partners = new Map<number, Errand>();
  const used = [...places.floor.map((e) => e.goal), ...(places.watch ? [places.watch.goal] : [])];
  const spare = gather.filter((s) => !used.some((t) => t.x === s.tile.x && t.y === s.tile.y));
  const dancers = villagers.filter((v) => v.role !== 'owl' && v.role !== 'rancher');
  let next = 0;
  dancers.forEach((v, i) => {
    const place = places.floor[i];
    const aside = place ? undefined : spare[next++];
    if (place) partners.set(v.id, place);
    else if (aside) partners.set(v.id, errandAt(aside.tile, aside.facing));
  });
  // Old Tom watches from the bench (or, with none, from a free spot); the night owl plays on the
  // bench, or, with none, stands at a free spot too.
  const tom = villagers.find((v) => v.role === 'rancher');
  const owl = villagers.find((v) => v.role === 'owl');
  for (const [v, seat] of [
    [tom, places.watch],
    [owl, null],
  ] as const) {
    if (!v) continue;
    const aside = seat ?? spare[next++];
    if (aside) partners.set(v.id, 'tile' in aside ? errandAt(aside.tile, aside.facing) : aside);
  }
  return partners;
}

/** The festive tune plays on a dry festival evening while it lasts, for whoever is near the well. */
export function festiveMusicPlays(
  day: number,
  raining: boolean,
  time: number,
  near: TilePoint | null,
  well: TilePoint | null,
  settings: FestivalSettings,
): boolean {
  if (!near || !well || raining || !festivalEvening(day, settings)) return false;
  const [from, to] = settings.music;
  if (time < from || time >= to) return false;
  return Math.hypot(near.x - well.x, near.y - well.y) <= settings.musicRangeTiles;
}

/** Turning on the spot, a beat at a time: towards the partner, away, round, and back. */
const TURN: readonly ('partner' | 'down' | 'away' | 'up')[] = [
  'partner',
  'partner',
  'down',
  'away',
  'up',
  'partner',
  'partner',
  'partner',
];
const AWAY: Readonly<Record<Direction, Direction>> = {
  left: 'right',
  right: 'left',
  up: 'down',
  down: 'up',
};

/** How a dancer moves now: which way they face, and whether their feet are stepping. */
export function danceMoves(
  time: number,
  partner: Direction,
  settings: FestivalSettings,
): { facing: Direction; stepping: boolean } {
  const beat = Math.floor(time / settings.danceBeat);
  const inRound = beat % (settings.danceBeats + settings.restBeats);
  if (inRound >= settings.danceBeats) return { facing: partner, stepping: false };
  const turn = TURN[beat % TURN.length] ?? 'partner';
  const facing = turn === 'partner' ? partner : turn === 'away' ? AWAY[partner] : turn;
  return { facing, stepping: true };
}
