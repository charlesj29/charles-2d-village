// The quiet ends of the island, and what there is to do there: a blanket and an easel by the lookout, something
// to pick in the woods, towels and parasols by the sea, and a meadow with a flock of sheep. All worked out
// from the island itself, off everybody else's places; an island without room for one does without. Pure.
import { floodFill, isInBounds, toIndex, type TilePoint } from '@/shared/engine/grid';
import type { IslandConfig } from '../config';
import type { Direction } from '../entities/player';
import type { Errand } from '../entities/villager';
import { LOOKOUT_DOOR } from '../world/lookout';
import { NO_OBJECT, type World } from '../world/world';
import { isSeaTile, TileId } from '../world/tiles';
import { swimFrom, type SwimWater } from './swim';
import { forestDepth } from './woodland';

type Settings = IslandConfig['daysOut'];

/** By the lookout: one paints at the easel, the other keeps them company on a rug, with room for you beside them. */
export interface PaintingPlace {
  /** The rug's top-left tile (it covers `RUG_TILES` each way; they sit along its lower edge). */
  readonly rug: TilePoint;
  readonly yours: TilePoint;
  readonly company: Errand;
  readonly painter: Errand;
  readonly easel: TilePoint;
}
/** Something growing (or fallen) in the woods, and where one stands to pick it. */
export interface Patch {
  readonly tile: TilePoint;
  readonly from: Errand;
}
/** Towels on the sand: two for them, and one for you (each is sat on at its lower tile). */
export interface SunPlace {
  readonly towels: readonly [Errand, Errand];
  readonly yours: TilePoint;
  readonly facing: Direction;
  readonly parasols: readonly TilePoint[];
}
export interface BeachPlace {
  /** (Null: no stretch of sand wide enough.) */
  readonly sun: SunPlace | null;
  /** Where to look for shells, along the water. */
  readonly comb: readonly Errand[];
  /** Where one can go in for a swim (null: too rocky, or too narrow). */
  readonly swim: SwimWater | null;
}
export interface MeadowPlace {
  /** The flock's ground. */
  readonly field: readonly number[];
  /** Where it lies down for the night, and waits out the rain. */
  readonly shelters: readonly number[];
  /** Where whoever minds it stands, in turn. */
  readonly minder: readonly Errand[];
}
export interface DayOutPlaces {
  readonly lookout: PaintingPlace | null;
  readonly woods: readonly Patch[];
  readonly beach: BeachPlace | null;
  readonly meadow: MeadowPlace | null;
}

/** No village, no days out. */
export const NO_DAY_OUT: DayOutPlaces = { lookout: null, woods: [], beach: null, meadow: null };

export const RUG_TILES = 2;
/** The easel is this far from the rug (tiles between them). */
const EASEL_FROM_RUG = [2, 5] as const;
/** Nobody settles this close to the foot of the lookout's steps. */
const STEPS_CLEAR = 3;
/** Three towels with a parasol between each two. */
const BEACH_WIDTH = 5;
const BEACH_DEPTH = 2;

const DIRECTIONS: readonly (readonly [number, number, Direction])[] = [
  [0, 1, 'down'],
  [-1, 0, 'left'],
  [1, 0, 'right'],
  [0, -1, 'up'],
];

const errand = (x: number, y: number, facing: Direction, onGround = false): Errand => ({
  goal: { x, y },
  facing,
  bench: null,
  goInside: false,
  ...(onGround ? { sitFacing: facing, onGround } : {}),
});

const apart = (a: TilePoint, b: TilePoint): number => Math.hypot(a.x - b.x, a.y - b.y);

interface Ground {
  readonly world: World;
  /** Open ground one can walk to, off everybody's places. */
  readonly free: (x: number, y: number) => boolean;
  /** ...with nothing at all lying or growing on it. */
  readonly bare: (x: number, y: number) => boolean;
  readonly is: (x: number, y: number, tile: number) => boolean;
  /** From the middle of the village. */
  readonly away: (tile: TilePoint) => number;
}

const every = (
  x: number,
  y: number,
  width: number,
  height: number,
  test: (x: number, y: number) => boolean,
): boolean => {
  for (let ty = y; ty < y + height; ty++) {
    for (let tx = x; tx < x + width; tx++) if (!test(tx, ty)) return false;
  }
  return true;
};

/** The best of every tile of the island by score (null scores don't count). */
function best(world: World, score: (x: number, y: number) => number | null): TilePoint | null {
  let found: TilePoint | null = null;
  let top = -Infinity;
  for (let y = 1; y < world.height - 1; y++) {
    for (let x = 1; x < world.width - 1; x++) {
      const here = score(x, y);
      if (here === null || here <= top) continue;
      top = here;
      found = { x, y };
    }
  }
  return found;
}

function paintingPlace({ world, free, bare }: Ground, settings: Settings): PaintingPlace | null {
  const lookout = world.objects.find((o) => o.kind.startsWith('lookout_'));
  if (!lookout) return null;
  const steps = { x: lookout.x + LOOKOUT_DOOR.x, y: lookout.y + LOOKOUT_DOOR.y + 1 };
  const gap = (x: number, y: number): number => apart({ x, y }, steps);
  const within = (x: number, y: number): boolean =>
    gap(x, y) >= STEPS_CLEAR && gap(x, y) <= settings.lookoutWithinTiles;
  // The painter, the easel to their right, and a way past both of them.
  const canPaint = (x: number, y: number): boolean =>
    within(x, y) && every(x, y, 2, 1, bare) && every(x - 1, y + 1, 3, 1, free);
  const easelBy = (rug: TilePoint): TilePoint | null => {
    let found: TilePoint | null = null;
    const [near, far] = EASEL_FROM_RUG;
    for (const at of shoreNear(rug, far, canPaint)) {
      // (Beside the rug or above it, so that nobody sits behind the easel.)
      const beside = at.y <= rug.y + 1 && (at.x >= rug.x + RUG_TILES || at.x + 2 <= rug.x - 1);
      if (!beside || apart(at, rug) < near) continue;
      found = at;
      break;
    }
    return found;
  };
  const rug = best(world, (x, y) => {
    if (!within(x, y) || !every(x, y, RUG_TILES, RUG_TILES, bare)) return null;
    if (!every(x, y + RUG_TILES, RUG_TILES, 1, free)) return null;
    return easelBy({ x, y }) ? -gap(x, y) : null;
  });
  const painter = rug && easelBy(rug);
  if (!rug || !painter) return null;
  return {
    rug,
    yours: { x: rug.x + 1, y: rug.y + 1 },
    company: errand(rug.x, rug.y + 1, 'down', true),
    painter: errand(painter.x, painter.y, 'right'),
    easel: { x: painter.x + 1, y: painter.y },
  };
}

/** The nearest first, then the nearest to that, and so on: a round without criss-crossing. */
function inTurn<T>(items: readonly T[], at: (item: T) => TilePoint, start: TilePoint): T[] {
  const left = [...items];
  const order: T[] = [];
  let from = start;
  while (left.length > 0) {
    const gaps = left.map((item) => apart(at(item), from));
    const [next] = left.splice(gaps.indexOf(Math.min(...gaps)), 1);
    if (next === undefined) break;
    order.push(next);
    from = at(next);
  }
  return order;
}

/** As many of them as there is room for, `spacing` tiles from each other. */
function spaced<T>(
  items: readonly T[],
  at: (item: T) => TilePoint,
  spacing: number,
  most: number,
): T[] {
  const chosen: T[] = [];
  for (const item of items) {
    if (chosen.length >= most) break;
    if (chosen.every((other) => apart(at(other), at(item)) >= spacing)) chosen.push(item);
  }
  return chosen;
}

function pickingPlace(
  { world, bare, is, away }: Ground,
  well: TilePoint,
  /** The flock's meadow: the other end of the island is best. */
  meadow: TilePoint | null,
  settings: Settings,
  woodland: IslandConfig['woodland'],
): Patch[] {
  const depth = forestDepth(world, woodland);
  const spots: Patch[] = [];
  for (let y = 1; y < world.height - 1; y++) {
    for (let x = 1; x < world.width - 1; x++) {
      if ((depth[toIndex(world, x, y)] ?? 0) < settings.woodsFromDepth) continue;
      if (!bare(x, y) || !is(x, y, TileId.Grass) || away({ x, y }) < settings.woodsFromTiles) {
        continue;
      }
      // Stood beside (so that nobody's crown hides them both): left or right of it, or below.
      const side = (
        [
          [-1, 0, 'right'],
          [1, 0, 'left'],
          [0, 1, 'up'],
        ] as const
      ).find(([dx, dy]) => bare(x + dx, y + dy));
      if (side) spots.push({ tile: { x, y }, from: errand(x + side[0], y + side[1], side[2]) });
    }
  }
  const at = (patch: Patch): TilePoint => patch.tile;
  const out = ({ tile }: Patch): number =>
    away(tile) + (meadow ? apart(tile, meadow) * settings.woodsFromMeadowMatters : 0);
  // As many as there can be together; of such places, the one furthest out.
  let most: Patch[] = [];
  const outermost = spaced(
    [...spots].sort((a, b) => out(b) - out(a)),
    at,
    settings.woodsReachTiles / 2,
    spots.length,
  ).filter((spot) => away(spot.tile) <= settings.woodsToTiles);
  for (const middle of outermost) {
    const near = spots.filter((s) => apart(s.tile, middle.tile) <= settings.woodsReachTiles);
    const chosen = spaced(near, at, settings.patchSpacingTiles, settings.patches);
    if (chosen.length > most.length) most = chosen;
    if (most.length >= settings.patches) break;
  }
  return most.length >= settings.fewestPatches ? inTurn(most, at, well) : [];
}

function beachPlace(ground: Ground, settings: Settings): BeachPlace | null {
  const { world, bare, is, away } = ground;
  const fire = world.objects.find((o) => o.kind === 'campfire');
  const sea = (x: number, y: number): boolean =>
    isInBounds(world, x, y) && isSeaTile(world.terrain[toIndex(world, x, y)] ?? TileId.Sand);
  const sand = (x: number, y: number): boolean => bare(x, y) && is(x, y, TileId.Sand);
  const byTheSea = ({ x, y }: TilePoint): boolean =>
    DIRECTIONS.some(([dx, dy]) => sea(x + dx, y + dy));
  const quiet = (at: TilePoint): boolean =>
    away(at) >= settings.beachFromTiles &&
    (!fire || apart(at, fire) >= settings.beachFromFireTiles);
  // Going in southwards comes first: whoever sits on the sand looks out to sea, and we see their faces.
  const waters = new Map<number, SwimWater | null>();
  const waterNear = (at: TilePoint): SwimWater | null => {
    const key = toIndex(world, at.x, at.y);
    const known = waters.get(key);
    if (known !== undefined) return known;
    const shore = shoreNear(at, settings.swimWithinTiles, sand).filter(byTheSea);
    const all = shore.flatMap((tile) =>
      DIRECTIONS.flatMap(([dx, dy, facing]) => swimFrom(tile, dx, dy, facing, sea) ?? []),
    );
    const south = all.filter((water) => water.shore.facing === 'down');
    // (The towels lie on every other tile: between two of them nobody waits right in front of another.)
    const between = south.find((water) => (water.shore.goal.x - at.x) % 2 !== 0);
    const found = between ?? south[0] ?? all[0] ?? null;
    waters.set(key, found);
    return found;
  };
  const worth = (at: TilePoint): number => {
    const swim = waterNear(at);
    const south = swim?.shore.facing === 'down' ? settings.southMatters : 0;
    return (swim ? settings.swimMatters : 0) + south - away(at);
  };
  const middleOf = (x: number, y: number): TilePoint => ({ x: x + 2, y });
  const wide = best(world, (x, y) => {
    // (Room to walk up to the towels.)
    const open =
      every(x, y, BEACH_WIDTH, BEACH_DEPTH, sand) &&
      every(x, y + BEACH_DEPTH, BEACH_WIDTH, 1, bare);
    return open && quiet(middleOf(x, y)) ? worth(middleOf(x, y)) : null;
  });
  const middle = wide
    ? middleOf(wide.x, wide.y)
    : best(world, (x, y) =>
        sand(x, y) && byTheSea({ x, y }) && quiet({ x, y }) ? worth({ x, y }) : null,
      );
  if (!middle) return null;
  const comb = spaced(
    shoreNear(middle, settings.combWithinTiles, sand).filter(byTheSea),
    (t) => t,
    settings.combSpacingTiles,
    settings.combStops,
  );
  if (comb.length < 2) return null;
  const facingSea = (t: TilePoint): Direction =>
    DIRECTIONS.find(([dx, dy]) => sea(t.x + dx, t.y + dy))?.[2] ?? 'down';
  const swim = waterNear(middle);
  return {
    sun: wide && sunPlace(wide, swim?.shore.facing ?? facingSea(comb[0] ?? middle)),
    comb: inTurn(comb, (t) => t, middle).map((t) => errand(t.x, t.y, facingSea(t))),
    swim,
  };
}

const sunPlace = ({ x, y }: TilePoint, facing: Direction): SunPlace => ({
  towels: [errand(x, y + 1, facing, true), errand(x + 2, y + 1, facing, true)],
  yours: { x: x + 4, y: y + 1 },
  facing,
  parasols: [
    { x: x + 1, y: y + 1 },
    { x: x + 3, y: y + 1 },
  ],
});

/** Open tiles within reach of a place, the nearest first. */
function shoreNear(
  at: TilePoint,
  reach: number,
  open: (x: number, y: number) => boolean,
): TilePoint[] {
  const tiles: TilePoint[] = [];
  for (let y = at.y - reach; y <= at.y + reach; y++) {
    for (let x = at.x - reach; x <= at.x + reach; x++) if (open(x, y)) tiles.push({ x, y });
  }
  return tiles.sort((a, b) => apart(a, at) - apart(b, at));
}

function meadowPlace(
  { world, free, is, away }: Ground,
  taken: readonly TilePoint[],
  settings: Settings,
): MeadowPlace | null {
  const reach = settings.meadowReachTiles;
  const grass = (x: number, y: number): boolean => free(x, y) && is(x, y, TileId.Grass);
  const round = (x: number, y: number): TilePoint[] =>
    shoreNear({ x, y }, reach, (tx, ty) => grass(tx, ty)).filter(
      (t) => apart(t, { x, y }) <= reach,
    );
  const middle = best(world, (x, y) => {
    const far = away({ x, y });
    if (far < settings.meadowFromTiles || far > settings.meadowToTiles || !grass(x, y)) return null;
    if (taken.some((t) => apart(t, { x, y }) < reach * 2)) return null;
    return round(x, y).length + far * settings.meadowFarMatters;
  });
  if (!middle) return null;
  // (All of one piece: what one can walk to from the middle.)
  const inside = new Set(round(middle.x, middle.y).map((t) => toIndex(world, t.x, t.y)));
  const reached = floodFill(world, [toIndex(world, middle.x, middle.y)], (i) => inside.has(i));
  const field = [...inside].filter((i) => reached[i] === 1);
  if (field.length < settings.meadowFewestTiles) return null;
  const at = (i: number): TilePoint => ({ x: i % world.width, y: Math.floor(i / world.width) });
  // Lying down under a tree, if there is one; side by side, but not on top of each other.
  const tree = world.objects
    .filter((o) => o.kind.startsWith('tree_'))
    .sort((a, b) => apart(a, middle) - apart(b, middle))[0];
  const bed = tree ?? middle;
  const byTheBed = field.map(at).sort((a, b) => apart(a, bed) - apart(b, bed));
  const shelters = spaced(byTheBed, (t) => t, settings.sheepBedsApart, settings.sheep + 1);
  // The minder round the edge of the flock, looking in.
  const edge = field
    .map(at)
    .filter((t) => shelters.every((s) => apart(s, t) >= settings.sheepBedsApart))
    .sort((a, b) => apart(b, middle) - apart(a, middle));
  const minder = spaced(edge, (t) => t, reach, settings.minderStops).map((t, i) =>
    errand(t.x, t.y, t.x < middle.x ? 'right' : 'left', i === 1),
  );
  if (minder.length < 2 || shelters.length < settings.sheep) return null;
  return {
    field,
    shelters: shelters.map((t) => toIndex(world, t.x, t.y)),
    minder,
  };
}

/** The four places on this island, off `keepOff` (everybody's errands, the games, the meals outdoors). */
export function dayOutPlaces(
  world: World,
  roam: ReadonlySet<number>,
  well: TilePoint,
  keepOff: ReadonlySet<number>,
  settings: Settings,
  woodland: IslandConfig['woodland'],
): DayOutPlaces {
  const reached = floodFill(world, [toIndex(world, well.x, well.y)], (i) => roam.has(i));
  const is = (x: number, y: number, tile: number): boolean =>
    isInBounds(world, x, y) && world.terrain[toIndex(world, x, y)] === tile;
  const free = (x: number, y: number): boolean => {
    if (!isInBounds(world, x, y)) return false;
    const i = toIndex(world, x, y);
    return (
      reached[i] === 1 &&
      world.blocked[i] === 0 &&
      world.terrain[i] !== TileId.Path &&
      !keepOff.has(i)
    );
  };
  const ground: Ground = {
    world,
    free,
    bare: (x, y) =>
      free(x, y) && (world.occupancy[toIndex(world, x, y)] ?? NO_OBJECT) === NO_OBJECT,
    is,
    away: (tile) => apart(tile, well),
  };
  const lookout = paintingPlace(ground, settings);
  const beach = beachPlace(ground, settings);
  const taken = [
    ...(lookout ? [lookout.easel] : []),
    ...(beach ? beach.comb.map((e) => e.goal) : []),
  ];
  const meadow = meadowPlace(ground, taken, settings);
  const flock = meadow ? new Set(meadow.field) : null;
  const inTheWoods: Ground = flock
    ? { ...ground, bare: (x, y) => ground.bare(x, y) && !flock.has(toIndex(world, x, y)) }
    : ground;
  const minder = meadow?.minder[0]?.goal ?? null;
  const woods = pickingPlace(inTheWoods, well, minder, settings, woodland);
  return { lookout, woods, beach, meadow };
}

/** Every tile of them people stand, sit or put something on (the flock's ground is anybody's). */
export function dayOutTiles({ lookout, woods, beach, meadow }: DayOutPlaces): TilePoint[] {
  const rug = lookout
    ? Array.from({ length: RUG_TILES ** 2 }, (_, i) => ({
        x: lookout.rug.x + (i % RUG_TILES),
        y: lookout.rug.y + Math.floor(i / RUG_TILES),
      }))
    : [];
  const sun = beach?.sun;
  const towels = sun ? [...sun.towels.map((t) => t.goal), sun.yours] : [];
  return [
    ...rug,
    ...(lookout ? [lookout.painter.goal, lookout.easel] : []),
    ...woods.flatMap(({ tile, from }) => [tile, from.goal]),
    ...towels.flatMap((t) => [t, { x: t.x, y: t.y - 1 }]),
    ...(sun?.parasols ?? []),
    ...(beach?.comb.map((e) => e.goal) ?? []),
    ...(beach?.swim ? [beach.swim.shore.goal] : []),
    ...(meadow ? meadow.minder.map((e) => e.goal) : []),
  ];
}
