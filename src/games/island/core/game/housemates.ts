// Whoever is at home in a house you can walk into: those who live there and friends who have dropped in.
// On the island they are simply indoors; in the room each has a body of their own that goes from one job to
// the next (see systems/roomShift.ts). Shared by every home; what they do and say is each house's own.
import type { TilePoint } from '@/shared/engine/grid';
import type { Rng } from '@/shared/engine/random';
import type { IslandConfig } from '../config';
import { createVillager, type Villager } from '../entities/villager';
import { stepShift, stepShiftUnseen, type RoomShift, type Workplace } from '../systems/roomShift';
import { floorOf } from '../systems/roomWalk';
import { OBJECT_REGISTRY } from '../world/objects';
import { getDoorFrontTile, type World, type WorldObject } from '../world/world';
import type { GameState } from './gameState';

/** Somebody who may be in there: as the island knows them, and as they are in the room. */
export interface Housemate<Job extends string> {
  readonly resident: Villager;
  readonly shift: RoomShift;
  /** They have jobs of their own there (friends who drop in take a free spot as they come). */
  readonly isAtHome: boolean;
  /** Where they go in there. */
  place: Workplace<Job>;
}

/** A home's people and its door on the island (null: no such house here). */
export interface Household<Job extends string> {
  readonly door: TilePoint | null;
  readonly people: readonly Housemate<Job>[];
  readonly rng: Rng;
}

/** The room itself: which map it is, where friends stand, how long each job takes. */
export interface HomeRoom<Job extends string> {
  readonly mapId: string;
  readonly guestSpots: readonly Workplace<Job>[];
  readonly workSeconds: Readonly<Record<Job, number>>;
}

const sameTile = (a: TilePoint, b: TilePoint): boolean => a.x === b.x && a.y === b.y;

export const livesAt = (villager: Villager, door: TilePoint | null): boolean =>
  door !== null && sameTile(villager.door, door);

/**
 * The house somebody lives in, if it has no room of its own kind yet (null: they live over the bakery,
 * say, where the shop is downstairs, or aren't on this island).
 */
export function houseOf(island: World, resident: Villager | undefined): WorldObject | null {
  const home = island.objects.find(
    (o) => OBJECT_REGISTRY[o.kind].door && livesAtDoor(resident, getDoorFrontTile(o)),
  );
  return home && OBJECT_REGISTRY[home.kind].interior === undefined ? home : null;
}
const livesAtDoor = (resident: Villager | undefined, door: TilePoint): boolean =>
  resident !== undefined && livesAt(resident, door);

/** A body in the room for everyone who might ever be in it, all of them out to begin with. */
export function createHousemates<Job extends string>(
  room: World | undefined,
  villagers: readonly Villager[],
  /** Their own round of the house (null: they only ever drop in). */
  ownPlace: (resident: Villager) => Workplace<Job> | null,
  guestSpots: readonly Workplace<Job>[],
  config: IslandConfig,
): Housemate<Job>[] {
  const [firstSpot] = guestSpots;
  if (!room || !firstSpot) return [];
  const floor = floorOf(room);
  return villagers.map((resident) => {
    const own = ownPlace(resident);
    const place = own ?? firstSpot;
    const { id, look, role } = resident;
    const body = createVillager(id, look, place.doormat, floor, config.map.tileSizePx, role);
    body.hidden = true;
    return {
      resident,
      place,
      isAtHome: own !== null,
      shift: { body, station: 0, secondsLeft: 0 },
    };
  });
}

/** A friend who comes in takes a spot nobody else has. */
function takeSpot<Job extends string>(
  mate: Housemate<Job>,
  others: readonly Housemate<Job>[],
  guestSpots: readonly Workplace<Job>[],
): void {
  const taken = new Set(others.filter((o) => !o.shift.body.hidden).map((o) => o.place));
  mate.place = guestSpots.find((spot) => !taken.has(spot)) ?? mate.place;
}

/** One step: whoever is indoors behind that door is in the room, each at what they do. */
export function stepHousemates<Job extends string>(
  state: GameState,
  { door, people, rng }: Household<Job>,
  { mapId, guestSpots, workSeconds }: HomeRoom<Job>,
  stepSeconds: number,
  config: IslandConfig,
): void {
  if (!door) return;
  const isHere = state.mapId === mapId;
  for (const mate of people) {
    const { resident, shift } = mate;
    const isIn = resident.hidden && sameTile(resident.indoorsAt ?? resident.door, door);
    if (!isIn && shift.body.hidden) continue;
    if (shift.body.hidden && !mate.isAtHome) takeSpot(mate, people, guestSpots);
    if (!isHere) {
      const { tileSizePx } = config.map;
      stepShiftUnseen(shift, mate.place, isIn, workSeconds, stepSeconds, tileSizePx);
      continue;
    }
    const others = people.flatMap((o) => (o === mate || o.shift.body.hidden ? [] : [o.shift.body]));
    const { world, player } = state;
    stepShift(shift, mate.place, isIn, workSeconds, world, player, rng, stepSeconds, config, {
      others,
    });
  }
}

/** Everyone in the room with you, when you are in there. */
export const peopleAtHome = <Job extends string>(
  state: GameState,
  { people }: Household<Job>,
  mapId: string,
): Villager[] =>
  state.mapId === mapId
    ? people.flatMap(({ shift }) => (shift.body.hidden ? [] : [shift.body]))
    : [];
