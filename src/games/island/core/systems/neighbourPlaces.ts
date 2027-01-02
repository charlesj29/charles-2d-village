// Where the neighbours (the kid's parents, the grandmother, the gardener, the tea house's host) spend
// their day: the hedges and flower beds to water, the fences to mend, the wild flowers to pick, a place
// to watch the children from, a bench to knit on, the ducks' shore, the terrace's tables. All worked
// out from what is on the island already, off everybody else's places, so nothing moves for them. An
// island without one of these has none: they stroll about the village instead. Pure.
import { toIndex, toPoint, type TilePoint } from '@/shared/engine/grid';
import type { IslandConfig } from '../config';
import type { Direction } from '../entities/player';
import type { Activity, Errand, VillagerRole } from '../entities/villager';
import { TileId } from '../world/tiles';
import { villageTiles } from '../world/village';
import type { World, WorldObject } from '../world/world';
import { leavesAWay } from './elbowRoom';
import { spotsAround, type Spot } from './routine';
import { walkingSteps } from './walkingSteps';

type Settings = IslandConfig['neighbours'];

export interface NeighbourPlaces {
  /** Gone round in turn: the gardener's, the carpenter's, the flowers, the tables. */
  readonly tend: readonly Errand[];
  readonly mend: readonly Errand[];
  readonly posy: readonly Errand[];
  readonly serve: readonly Errand[];
  /** By the children's field: the mother's place, and the father's beside it. */
  readonly mind: readonly Errand[];
  /** One place each: on a bench, on the lake's shore. */
  readonly knit: Errand | null;
  readonly ducks: Errand | null;
  /** Each one's place round the well of an evening. */
  readonly evening: ReadonlyMap<VillagerRole, Errand>;
}

export interface NeighbourHomes {
  readonly family: TilePoint;
  readonly grandmother: TilePoint;
  readonly gardener: TilePoint;
}

const GARDEN = /^(hedge|flower_bed|big_pot|bird_bath|flower_barrow)/;
const TO_MEND = /^(fence(?!_gate)|bench$|barrel$|crate$)/;
const WILD_FLOWER = /^flower_(red|yellow|white|blue)$/;
/** The watering can is held side on. */
const SIDE_ON: ReadonlySet<Direction> = new Set<Direction>(['left', 'right']);

const far = (a: TilePoint, b: TilePoint): number => Math.hypot(a.x - b.x, a.y - b.y);
const errandAt = ({ tile, facing }: Spot, bench: WorldObject | null = null): Errand => ({
  goal: tile,
  facing,
  bench,
  goInside: false,
});

/** Steps from there, on foot (never: there is no way). */
function stepsFrom(
  world: World,
  roam: ReadonlySet<number>,
  from: TilePoint,
): (to: TilePoint) => number {
  const steps = walkingSteps(world, roam, from);
  return (to) => steps.get(toIndex(world, to.x, to.y)) ?? Infinity;
}

/** From one to the next nearest, so most of the round is work and not walking. */
function inWalkingOrder(
  world: World,
  roam: ReadonlySet<number>,
  spots: readonly Spot[],
  home: TilePoint,
): Spot[] {
  const left = [...spots];
  const round: Spot[] = [];
  while (left.length > 0) {
    const from = round.at(-1)?.tile ?? home;
    const steps = stepsFrom(world, roam, from);
    left.sort((a, b) => steps(a.tile) - steps(b.tile));
    round.push(...left.splice(0, 1));
  }
  return round;
}

/** Beside things of a kind near home, a few steps apart. */
function roundOf(
  world: World,
  roam: ReadonlySet<number>,
  kinds: RegExp,
  home: TilePoint,
  free: (tile: TilePoint) => boolean,
  settings: Settings,
  sideOn = false,
): Errand[] {
  const found: Spot[] = [];
  const steps = stepsFrom(world, roam, home);
  const things = world.objects
    .filter((o) => kinds.test(o.kind) && far(o, home) <= settings.withinTiles)
    .sort((a, b) => far(a, home) - far(b, home));
  for (const thing of things) {
    if (found.length >= settings.stops) break;
    const spot = spotsAround(thing, world, roam).find(
      (s) =>
        free(s.tile) && (!sideOn || SIDE_ON.has(s.facing)) && steps(s.tile) <= settings.withinTiles,
    );
    if (spot && found.every((s) => far(s.tile, spot.tile) >= settings.apartTiles)) found.push(spot);
  }
  return inWalkingOrder(world, roam, found, home).map((spot) => errandAt(spot));
}

const MINDING = 2;

/** By the edge of the children's field, on the side nearest home, looking in: a place for each parent. */
function byTheField(
  world: World,
  roam: ReadonlySet<number>,
  field: ReadonlySet<number>,
  home: TilePoint,
  free: (tile: TilePoint) => boolean,
): Errand[] {
  const edge = [...field].flatMap((index): Spot[] => {
    const { x, y } = toPoint(world, index);
    return [
      { tile: { x: x - 1, y }, facing: 'right' },
      { tile: { x: x + 1, y }, facing: 'left' },
      { tile: { x, y: y - 1 }, facing: 'down' },
      { tile: { x, y: y + 1 }, facing: 'up' },
    ];
  });
  const open = edge.filter(({ tile }) => {
    const index = toIndex(world, tile.x, tile.y);
    return roam.has(index) && !field.has(index) && free(tile);
  });
  const steps = stepsFrom(world, roam, home);
  const found: Spot[] = [];
  for (const spot of open.sort((a, b) => steps(a.tile) - steps(b.tile))) {
    if (found.length >= MINDING || !Number.isFinite(steps(spot.tile))) break;
    // (Near enough for a word, not shoulder to shoulder across the way.)
    if (found.every((s) => far(s.tile, spot.tile) >= MINDING)) found.push(spot);
  }
  return found.map((spot) => errandAt(spot));
}

const isLake = (tile: number | undefined): boolean =>
  tile === TileId.LakeWater || tile === TileId.LakeShallow;

/** On the lake's shore, clear of the dock, looking out over the water. */
function byTheLake(
  world: World,
  roam: ReadonlySet<number>,
  home: TilePoint,
  free: (tile: TilePoint) => boolean,
  settings: Settings,
): Errand | null {
  const dock: TilePoint[] = [];
  world.terrain.forEach((tile, index) => {
    if (tile === TileId.Dock) dock.push(toPoint(world, index));
  });
  const ways: readonly (readonly [number, number, Direction])[] = [
    [0, 1, 'down'],
    [1, 0, 'right'],
    [-1, 0, 'left'],
    [0, -1, 'up'],
  ];
  const steps = stepsFrom(world, roam, home);
  let best: Spot | null = null;
  for (const index of roam) {
    const tile = toPoint(world, index);
    if (best && steps(tile) >= steps(best.tile)) continue;
    if (world.terrain[index] === TileId.Dock || steps(tile) > settings.lakeWithinTiles) continue;
    const way = ways.find(([dx, dy]) =>
      isLake(world.terrain[toIndex(world, tile.x + dx, tile.y + dy)]),
    );
    if (!way || !free(tile) || dock.some((d) => far(d, tile) < settings.apartTiles)) continue;
    best = { tile, facing: way[2] };
  }
  return best && errandAt(best);
}

/** The bench nearest the well that nobody reads on. */
function knittingBench(
  world: World,
  roam: ReadonlySet<number>,
  plazaBench: WorldObject | null,
  free: (tile: TilePoint) => boolean,
): Errand | null {
  const well = world.objects.find((o) => o.kind === 'well');
  if (!well || !world.village) return null;
  const village = new Set(villageTiles(world.village, world));
  const benches = world.objects
    .filter((o) => o.kind === 'bench' && o !== plazaBench && village.has(toIndex(world, o.x, o.y)))
    .sort((a, b) => far(a, well) - far(b, well));
  for (const bench of benches) {
    const before = [0, 1]
      .map((along) => ({ x: bench.x + along, y: bench.y + 1 }))
      .find((t) => roam.has(toIndex(world, t.x, t.y)) && free(t));
    if (before) return errandAt({ tile: before, facing: 'down' }, bench);
  }
  return null;
}

/** All of it. `taken`: where everybody else stands by day; `gathering`: and of an evening. */
export function neighbourPlaces(
  world: World,
  roam: ReadonlySet<number>,
  homes: NeighbourHomes,
  plazaBench: WorldObject | null,
  field: ReadonlySet<number>,
  taken: ReadonlySet<number>,
  gathering: ReadonlySet<number>,
  settings: Settings,
): Omit<NeighbourPlaces, 'evening'> {
  const used = new Set<number>();
  const offTheDay = (t: TilePoint): boolean => {
    const index = toIndex(world, t.x, t.y);
    return !taken.has(index) && !used.has(index);
  };
  const free = (t: TilePoint): boolean =>
    offTheDay(t) &&
    leavesAWay(world, roam, t) &&
    !gathering.has(toIndex(world, t.x, t.y)) &&
    !field.has(toIndex(world, t.x, t.y));
  const keep = <T extends Errand | null | readonly Errand[]>(found: T): T => {
    const errands: readonly (Errand | null)[] = [found].flat();
    for (const errand of errands) {
      if (errand) used.add(toIndex(world, errand.goal.x, errand.goal.y));
    }
    return found;
  };
  const village = new Set(world.village ? villageTiles(world.village, world) : []);
  const wild = (t: TilePoint): boolean => free(t) && !village.has(toIndex(world, t.x, t.y));
  const tables = world.objects.filter((o) => o.kind === 'tea_table');
  return {
    knit: keep(knittingBench(world, roam, plazaBench, offTheDay)),
    mind: keep(byTheField(world, roam, field, homes.family, free)),
    ducks: keep(byTheLake(world, roam, homes.grandmother, free, settings)),
    serve: keep(
      tables.flatMap((table) => {
        const spot = spotsAround(table, world, roam).find(
          (s) => offTheDay(s.tile) && !gathering.has(toIndex(world, s.tile.x, s.tile.y)),
        );
        return spot ? [errandAt(spot)] : [];
      }),
    ),
    tend: keep(roundOf(world, roam, GARDEN, homes.gardener, free, settings, true)),
    mend: keep(roundOf(world, roam, TO_MEND, homes.family, free, settings)),
    posy: keep(roundOf(world, roam, WILD_FLOWER, homes.family, wild, settings)),
  };
}

/** Every tile of it. */
export const neighbourTiles = (places: Omit<NeighbourPlaces, 'evening'>): TilePoint[] =>
  [
    ...[places.tend, places.mend, places.posy, places.serve].flat(),
    ...[...places.mind, places.knit, places.ducks].flatMap((e) => (e ? [e] : [])),
  ].map((e) => e.goal);

export type RoundActivity = 'tend' | 'mend' | 'posy' | 'serve';
const ROUNDS: ReadonlySet<Activity> = new Set<Activity>(['tend', 'mend', 'posy', 'serve']);
export const isRound = (activity: Activity): activity is RoundActivity => ROUNDS.has(activity);

/** The tea house's host comes away early on a festival or a lakeside evening. */
export const partyDay = (
  { teaHost }: IslandConfig['villagerDay'],
  { partyFrom }: Settings,
): Pick<IslandConfig['villagerDay'], 'teaHost'> => ({
  teaHost: teaHost.map(([from, what]) => [what === 'gather' ? partyFrom : from, what]),
});

/** Out of doors all the same in winter, but there are no flowers to pick then, and the ducks are gone. */
const NOT_IN_WINTER: ReadonlySet<string> = new Set<Activity>(['posy', 'ducks']);

/** (And tea is indoors, not out on a snowy terrace.) */
export const winterDays = ({
  mother,
  grandmother,
  teaHost,
}: IslandConfig['villagerDay']): Pick<
  IslandConfig['villagerDay'],
  'mother' | 'grandmother' | 'teaHost'
> => {
  const instead = (day: typeof mother): typeof mother =>
    day.map(([from, what]) => [from, NOT_IN_WINTER.has(what) ? 'wander' : what]);
  return {
    mother: instead(mother),
    grandmother: instead(grandmother),
    teaHost: teaHost.map(([from, what]) => [from, what === 'serve' ? 'brew' : what]),
  };
};
