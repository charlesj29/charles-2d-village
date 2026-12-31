// The inn you can walk into: when its door is open, who is in there (the villagers who have dropped
// in, and the innkeeper), and the bowls of soup, yours too.
import { createRng, type Rng } from '@/shared/engine/random';
import type { TilePoint } from '@/shared/engine/grid';
import type { IslandConfig } from '../config';
import {
  GUEST_GREETINGS,
  GUEST_RAIN_GREETING,
  INNKEEPER_AFTER_HOURS,
  INNKEEPER_AT_WORK,
  INNKEEPER_IN_RAIN,
  INN_THINGS,
  SOUP_IN_POT,
  SOUP_SERVED,
} from '../content/inn';
import {
  createVillager,
  INNKEEPER_LOOK,
  type Errand,
  type Outing,
  type Villager,
} from '../entities/villager';
import { belongsAtInn, innOpen, isRegular, type InnFacts } from '../systems/innEvening';
import {
  chatter,
  seatIndexOf,
  seatUnseen,
  staysIn,
  stepGuest,
  type InnGuest,
} from '../systems/innGuests';
import {
  createInnkeeperShift,
  innkeeperAt,
  stepInnkeeper,
  stepInnkeeperUnseen,
  type InnkeeperShift,
} from '../systems/innkeeper';
import type { Season } from '../systems/seasons';
import { INN_DOORMAT, INN_MAP, INN_SEATS } from '../world/inn';
import { getDoorFrontTile, type World, type WorldObject } from '../world/world';
import type { GameState } from './gameState';

export interface InnRoom {
  /** Where a villager goes to drop in (null: no inn on this island). */
  readonly visit: Errand | null;
  readonly shift: InnkeeperShift | null;
  readonly guests: InnGuest[];
  /** Everyone who might drop in, as they are in here (`hidden` while they are not). */
  readonly doubles: readonly Villager[];
  /** The bowl at each of `INN_SEATS`: seconds until it is empty and cleared (0: none there). */
  readonly bowls: number[];
  /** Seconds until you would like a bowl (again), sitting there. */
  hungryIn: number;
  /** The first bowl of a sitting comes with a word. */
  greeted: boolean;
  chatIn: number;
  readonly rng: Rng;
}

const INN_SEED_SALT = 0x1f0c;
/** Less than this left (of a bowl) looks half gone, and then empty. */
const HALF_FROM = 0.55;
const EMPTY_FROM = 0.2;

export function createInnRoom(
  island: World,
  room: World | undefined,
  villagers: readonly Villager[],
  config: IslandConfig,
): InnRoom {
  const house = island.objects.find((o) => o.kind === 'inn');
  const door = house && getDoorFrontTile(house);
  const tile = config.map.tileSizePx;
  const floor = room ? floorOf(room) : [];
  let shift: InnkeeperShift | null = null;
  if (house && room) {
    const body = createVillager(
      // (Nobody on the island has this id yet.)
      villagers.length,
      INNKEEPER_LOOK,
      INN_DOORMAT,
      floor,
      tile,
      'innkeeper',
    );
    shift = createInnkeeperShift(body, config.inn);
  }
  return {
    visit: door ? { goal: door, facing: 'up', bench: null, goInside: true } : null,
    shift,
    guests: [],
    doubles: shift
      ? villagers
          .filter(({ role }) => isRegular(role))
          .map(({ id, look, role }) => {
            const body = createVillager(id, look, INN_DOORMAT, floor, tile, role);
            return Object.assign(body, { hidden: true, activity: 'inn' });
          })
      : [],
    bowls: INN_SEATS.map(() => 0),
    hungryIn: 0,
    greeted: false,
    chatIn: config.inn.chatEverySeconds.min,
    rng: createRng(island.generationSeed ^ INN_SEED_SALT),
  };
}

const floorOf = (room: World): number[] =>
  [...room.blocked.keys()].filter((i) => room.blocked[i] === 0);

/** Off to the inn, if that is where this villager belongs now. */
export function innOuting(
  state: GameState,
  villager: Villager,
  facts: InnFacts,
  config: IslandConfig,
): Outing | null {
  const { visit } = state.inn;
  return visit && belongsAtInn(villager, facts, config.inn)
    ? { activity: 'inn', errand: visit }
    : null;
}

/** Everyone in the room with you, when you are in the inn. */
export function innPeople(state: GameState): Villager[] {
  const { shift, guests } = state.inn;
  if (state.mapId !== INN_MAP || !shift) return [];
  return [shift.body, ...guests.map((guest) => guest.body).filter((body) => !body.hidden)];
}

/** One step of the inn: who comes and goes, the innkeeper's work, and the bowls. */
export function stepInn(
  state: GameState,
  season: Season,
  stepSeconds: number,
  config: IslandConfig,
): void {
  const { inn } = state;
  const { shift, guests, bowls } = inn;
  const room = state.maps.get(INN_MAP);
  if (!shift || !room) return;
  const tile = config.map.tileSizePx;
  for (const body of inn.doubles) {
    const resident = state.villagers.find(({ id }) => id === body.id);
    if (!resident || guests.some((guest) => guest.body === body)) continue;
    // (The night owl came to play: soup can wait.)
    const hungryIn = body.role === 'owl' ? config.inn.playSeconds : 0;
    const guest: InnGuest = { body, resident, seat: null, hungryIn };
    if (!staysIn(guest)) continue;
    // (Outside the door, until they walk in.)
    Object.assign(body, { hidden: true, route: [], errand: null, bubble: null, sitting: null });
    body.timesTalked = resident.timesTalked;
    guests.push(guest);
  }
  bowls.forEach((left, i) => {
    bowls[i] = Math.max(0, left - stepSeconds);
  });
  if (state.mapId !== INN_MAP) {
    seatUnseen(guests, room, config);
    stepInnkeeperUnseen(shift, config.inn, tile);
    for (const seat of waitingSeats(state, stepSeconds, config)) setDown(state, seat, config);
    inn.greeted = false;
    return;
  }
  const people = innPeople(state);
  const crowd = { player: state.player, villagers: people };
  for (let i = guests.length - 1; i >= 0; i--) {
    const guest = guests[i];
    if (!guest) continue;
    const seat = guest.body.sitting ? guest.seat : null;
    if (!stepGuest(guest, guests, room, crowd, inn.rng, stepSeconds, config)) guests.splice(i, 1);
    // (Up from the table: they finished what was left first.)
    if (seat !== null && !guest.body.sitting) {
      bowls[seat] = Math.min(bowls[seat] ?? 0, EMPTY_FROM * config.inn.bowlSeconds);
    }
  }
  const waiting = waitingSeats(state, stepSeconds, config);
  const served = stepInnkeeper(shift, waiting, room, crowd, inn.rng, stepSeconds, config);
  if (served !== null) {
    setDown(state, served, config);
    if (served === seatIndexOf(state.player, tile)) hereYouAre(state, season, config);
  }
  inn.chatIn -= stepSeconds;
  if (inn.chatIn <= 0) {
    chatter(guests, inn.rng, config.inn);
    inn.chatIn = inn.rng.range(config.inn.chatEverySeconds.min, config.inn.chatEverySeconds.max);
  }
}

/** The seats where somebody would like a bowl and has none: yours first. */
function waitingSeats(state: GameState, stepSeconds: number, config: IslandConfig): number[] {
  const { inn } = state;
  const waiting: number[] = [];
  const wants = (seat: number, hungryIn: number): number => {
    if ((inn.bowls[seat] ?? 0) > 0) return config.inn.againAfterSeconds;
    if (hungryIn <= 0) waiting.push(seat);
    return Math.max(0, hungryIn - stepSeconds);
  };
  const mine = state.mapId === INN_MAP ? seatIndexOf(state.player, config.map.tileSizePx) : null;
  if (mine === null) {
    inn.hungryIn = 0;
    inn.greeted = false;
  } else inn.hungryIn = wants(mine, inn.hungryIn);
  for (const guest of inn.guests) {
    if (guest.seat !== null && guest.body.sitting) {
      guest.hungryIn = wants(guest.seat, guest.hungryIn);
    }
  }
  return waiting;
}

function setDown(state: GameState, seat: number, config: IslandConfig): void {
  state.inn.bowls[seat] = config.inn.bowlSeconds;
}

/** Your bowl: the first of a sitting with a word about what is in it. */
function hereYouAre(state: GameState, season: Season, config: IslandConfig): void {
  const { inn } = state;
  if (inn.shift) inn.shift.body.bubble = { kind: 'smile', seconds: config.social.waveSeconds };
  if (inn.greeted || state.dialog) return;
  inn.greeted = true;
  state.dialog = { pages: [SOUP_SERVED[season]], page: 0 };
}

/** How full the bowl at a seat is (null: none there). */
export function bowlAtSeat(
  state: GameState,
  seat: number,
  settings: IslandConfig['inn'],
): 'full' | 'half' | 'empty' | null {
  const left = (state.inn.bowls[seat] ?? 0) / settings.bowlSeconds;
  if (left <= 0) return null;
  return left > HALF_FROM ? 'full' : left > EMPTY_FROM ? 'half' : 'empty';
}

/** Whoever plays the guitar in there: the night owl, but not over their soup. */
export function innMusician(state: GameState): Villager | null {
  const owl = state.inn.guests.find((guest) => guest.body.role === 'owl');
  if (state.mapId !== INN_MAP || !owl || owl.seat === null || !owl.body.sitting || owl.body.talking)
    return null;
  return (state.inn.bowls[owl.seat] ?? 0) > 0 || owl.hungryIn <= 0 ? null : owl.body;
}

/** How loud the talk in the room is (0..1), by how many sit there with you. */
export function innVoices(state: GameState): number {
  if (state.mapId !== INN_MAP) return 0;
  const seated = state.inn.guests.filter((guest) => guest.body.sitting).length;
  return seated < 2 ? 0 : Math.min(1, seated / 4);
}

/** An evening at the inn, for the journal: you are sitting there with company. */
export function eveningAtInn(state: GameState, company: number, tileSizePx: number): boolean {
  if (state.mapId !== INN_MAP || seatIndexOf(state.player, tileSizePx) === null) return false;
  return state.inn.guests.filter((guest) => guest.body.sitting).length >= company;
}

/**
 * What the inn's own things say now: nothing at the door while you can walk in (null: as usual,
 * locked), and the soup of the season in the pot. Null for everything else.
 */
export function innPages(
  object: WorldObject,
  time: number,
  season: Season,
  config: IslandConfig,
): readonly string[] | null {
  if (object.kind === 'inn') return innOpen(time, config.inn) ? [] : null;
  if (object.kind === 'inn_hearth') return [INN_THINGS.hearth, SOUP_IN_POT[season]];
  return null;
}

/** Hello from the innkeeper, or from a guest (undefined: neither, in here). */
export function innGreeting(
  state: GameState,
  villager: Villager,
  time: number,
  raining: boolean,
  config: IslandConfig,
): string | undefined {
  const { shift, guests } = state.inn;
  if (villager === shift?.body) {
    if (!innOpen(time, config.inn)) return INNKEEPER_AFTER_HOURS;
    return raining && shift.job === 'counter' ? INNKEEPER_IN_RAIN : INNKEEPER_AT_WORK[shift.job];
  }
  if (!guests.some((guest) => guest.body === villager)) return undefined;
  return raining ? GUEST_RAIN_GREETING : GUEST_GREETINGS[villager.role];
}

/** The innkeeper, if you can talk to them across this (the counter, while they are behind it). */
export function behindBar(state: GameState, object: WorldObject): Villager | null {
  const { shift } = state.inn;
  return object.kind === 'inn_bar' && shift && innkeeperAt(shift, 'counter') ? shift.body : null;
}

/** The villager the island knows, for someone in here (what is said to one counts for both). */
export const residentOf = (state: GameState, villager: Villager): Villager =>
  state.inn.guests.find((guest) => guest.body === villager)?.resident ?? villager;

/** Where on the island the inn's door is, for someone in here (null: they aren't). */
export function innTileOf(state: GameState, villager: Villager): TilePoint | null {
  const { shift, guests, visit } = state.inn;
  const here = villager === shift?.body || guests.some((guest) => guest.body === villager);
  return here && visit ? visit.goal : null;
}
