// The neighbours move in: the kid's mother and father (at the kid's own house), the grandmother (at the
// bakery, who taught the baker that loaf), the gardener (at another of the village houses) and, where the
// island has a tea house, its host. They come last, after everyone who was here before them, and
// take places nobody else wants, so the rest of the village's day is as it was.
import { toIndex, toPoint, type TilePoint } from '@/shared/engine/grid';
import type { IslandConfig } from '../config';
import {
  createVillager,
  isNeighbour,
  NEIGHBOUR_LOOKS,
  type Errand,
  type NeighbourRole,
  type Villager,
  type VillagerRole,
} from '../entities/villager';
import { leavesAWay } from '../systems/elbowRoom';
import { eveningSpots } from '../systems/eveningSpots';
import { festivalPartners } from '../systems/festival';
import type { NeighbourHomes } from '../systems/neighbourPlaces';
import type { RoutinePlaces } from '../systems/routine';
import { doorSteps, villageHouses, villagerSpawns, wanderTiles } from '../world/village';
import { getDoorFrontTile, type World } from '../world/world';

const same = (a: TilePoint, b: TilePoint): boolean => a.x === b.x && a.y === b.y;

/** Who lives where (null without a village). */
export function neighbourHomes(world: World, kidsDoor: number | null): NeighbourHomes | null {
  const doors = villagerSpawns(world);
  const [first] = doors;
  if (!world.village || !first) return null;
  const family = kidsDoor === null ? first : toPoint(world, kidsDoor);
  const bakery = villageHouses(world).find((house) => house.kind === 'house_bakery');
  const others = doors.filter((door) => !same(door, family));
  const grandmother = bakery ? getDoorFrontTile(bakery) : (others[0] ?? family);
  const gardener = others.find((door) => !same(door, grandmother)) ?? family;
  return { family, grandmother, gardener };
}

/** The neighbours themselves, numbered on from the villagers already there. */
export function createNeighbours(
  world: World,
  homes: NeighbourHomes,
  roam: ReadonlySet<number>,
  firstId: number,
  config: IslandConfig,
): Villager[] {
  const teaHouse = world.objects.find((o) => o.kind === 'tea_house');
  const livesAt: readonly (readonly [NeighbourRole, TilePoint | null])[] = [
    ['mother', homes.family],
    ['father', homes.family],
    ['grandmother', homes.grandmother],
    ['gardener', homes.gardener],
    ['teaHost', teaHouse ? getDoorFrontTile(teaHouse) : null],
  ];
  const strolls = wanderTiles(world);
  return livesAt
    .flatMap(([role, door]) => (door ? [{ role, door }] : []))
    .map(({ role, door }, i) => {
      const look = NEIGHBOUR_LOOKS[role];
      const { tileSizePx } = config.map;
      return createVillager(firstId + i, look, door, strolls, tileSizePx, role, roam);
    });
}

/** The kid's parents dance too, if there is a third pair's room on the floor. */
const DANCES: ReadonlySet<VillagerRole> = new Set<VillagerRole>(['mother', 'father']);
const PARENTS_PAIR = 4;

/** (Room enough that the two don't dance in everybody's way to the well.) */
function roomForParents(
  world: World,
  roam: ReadonlySet<number>,
  floor: readonly Errand[],
): boolean {
  const [a, b] = floor.slice(PARENTS_PAIR).map((e) => e.goal);
  if (!a || !b) return false;
  const without = (t: TilePoint): ReadonlySet<number> => {
    const rest = new Set(roam);
    rest.delete(toIndex(world, t.x, t.y));
    return rest;
  };
  return leavesAWay(world, without(b), a) && leavesAWay(world, without(a), b);
}

const beforeBenches = (world: World): TilePoint[] =>
  world.objects
    .filter((o) => o.kind === 'bench')
    .flatMap(({ x, y }) => [
      { x, y: y + 1 },
      { x: x + 1, y: y + 1 },
    ]);

/** Where nobody stops for a chat: on and round the doorsteps, before the benches, in the line at the stall. */
export function noCallersHere(world: World, line: readonly Errand[]): ReadonlySet<number> {
  const atTheDoors = doorSteps(world).flatMap(({ x, y }) =>
    [-1, 0, 1].flatMap((dx) => [0, 1, 2].map((dy) => ({ x: x + dx, y: y + dy }))),
  );
  const tiles = [...atTheDoors, ...beforeBenches(world), ...line.map((e) => e.goal)];
  return new Set(tiles.map((t) => toIndex(world, t.x, t.y)));
}

/**
 * Gives everyone their place for the festival, and the neighbours theirs for any evening (returned):
 * those who were here before them first.
 */
export function placeForTheEvening(
  world: World,
  roam: ReadonlySet<number>,
  villagers: readonly Villager[],
  places: Pick<RoutinePlaces, 'festival' | 'gather'>,
): ReadonlyMap<VillagerRole, Errand> {
  const neighbours = villagers.filter((v) => isNeighbour(v.role));
  const parentsDance = roomForParents(world, roam, places.festival.floor);
  const dancers = villagers.filter(
    (v) => !isNeighbour(v.role) || (parentsDance && DANCES.has(v.role)),
  );
  const floor = new Set(places.festival.floor);
  for (const [id, spot] of festivalPartners(dancers, places.festival, places.gather)) {
    const villager = villagers.find((v) => v.id === id);
    if (villager && (floor.has(spot) || !isNeighbour(villager.role))) villager.festivalSpot = spot;
  }
  if (neighbours.length === 0) return new Map();
  const spots = eveningSpots(
    world,
    roam,
    places.gather,
    [
      // Round the well, and at the festival.
      [
        ...villagers
          .filter((v) => !isNeighbour(v.role))
          .flatMap((v) => places.gather[v.id % Math.max(1, places.gather.length)]?.tile ?? []),
      ],
      villagers.flatMap((v) => v.festivalSpot?.goal ?? []),
    ],
    // (Nor before a bench: somebody may want to sit down.)
    new Set([...doorSteps(world), ...beforeBenches(world)].map((t) => toIndex(world, t.x, t.y))),
    neighbours.length,
  );
  const evening = new Map<VillagerRole, Errand>();
  neighbours.forEach((v, i) => {
    const spot = spots[i];
    if (!spot) return;
    const errand = { goal: spot.tile, facing: spot.facing, bench: null, goInside: false };
    evening.set(v.role, errand);
    // (Its own errand: being at it is what says they are at the festival.)
    v.festivalSpot ??= { ...errand };
  });
  return evening;
}
