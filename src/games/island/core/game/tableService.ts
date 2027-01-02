// A room where you sit down and are brought something, as you play it: who is in (the doubles of the
// villagers who have dropped in), whoever serves, and the bowls on the tables, yours too. The inn
// (innRoom.ts) and the tea house (teaHouseRoom.ts) are two of these.
import type { Rng } from '@/shared/engine/random';
import type { IslandConfig } from '../config';
import { createVillager, type Activity, type Villager } from '../entities/villager';
import {
  chatter,
  seatIndexOf,
  seatUnseen,
  stepGuest,
  type InnGuest,
  type StaysIn,
} from '../systems/innGuests';
import {
  stepInnkeeper,
  stepInnkeeperUnseen,
  type InnkeeperShift,
  type ServingSettings,
} from '../systems/innkeeper';
import { comeAndGo, floorOf } from '../systems/roomWalk';
import type { TableRoom } from '../world/tableRoom';
import type { World } from '../world/world';
import type { GameState } from './gameState';

export interface TableService {
  readonly shift: InnkeeperShift | null;
  readonly guests: InnGuest[];
  /** Everyone who might drop in, as they are in here (`hidden` while they are not). */
  readonly doubles: readonly Villager[];
  /** The bowl (or cup) at each seat: seconds until it is empty and cleared (0: none there). */
  readonly bowls: number[];
  /** Seconds until you would like one (again), sitting there. */
  hungryIn: number;
  /** The first of a sitting comes with a word. */
  greeted: boolean;
  chatIn: number;
  /** Nobody serving: how long the next one has been pouring itself (seconds). */
  pouring: number;
  readonly rng: Rng;
}

/** Which room, and how things go in it. */
export interface TableRules {
  readonly mapId: string;
  readonly place: TableRoom;
  readonly settings: ServingSettings;
  readonly staysIn: StaysIn;
  /** Whoever serves is in (otherwise everybody helps themselves). */
  readonly hostIn: boolean;
  /** How long a guest sits before the first bowl (seconds). */
  readonly firstAfter: (guest: Villager) => number;
  /** What you read when the first of a sitting is set down before you. */
  readonly served: (byHost: boolean) => string;
}

/** Less than this left (of a bowl) looks half gone, and then empty. */
const HALF_FROM = 0.55;
const EMPTY_FROM = 0.2;

/** The villagers who might drop in, as they will be in there. */
export const doublesOf = (
  villagers: readonly Villager[],
  room: World,
  { doormat }: TableRoom,
  activity: Activity,
  tileSizePx: number,
): Villager[] =>
  villagers.map(({ id, look, role }) => {
    const body = createVillager(id, look, doormat, floorOf(room), tileSizePx, role);
    return Object.assign(body, { hidden: true, activity });
  });

export function createTableService(
  shift: InnkeeperShift | null,
  doubles: readonly Villager[],
  { seats }: TableRoom,
  settings: ServingSettings,
  rng: Rng,
): TableService {
  return {
    shift,
    guests: [],
    doubles,
    bowls: seats.map(() => 0),
    hungryIn: 0,
    greeted: false,
    chatIn: settings.chatEverySeconds.min,
    pouring: 0,
    rng,
  };
}

/** Everyone in the room with you, when you are in it. */
export const peopleAtTables = ({ shift, guests }: TableService): Villager[] =>
  [...(shift ? [shift.body] : []), ...guests.map((guest) => guest.body)].filter(
    (body) => !body.hidden,
  );

/** The seat you have in there (null: none). */
export const yourSeat = (
  state: GameState,
  { mapId, place }: Pick<TableRules, 'mapId' | 'place'>,
  tileSizePx: number,
): number | null =>
  state.mapId === mapId ? seatIndexOf(state.player, place.seats, tileSizePx) : null;

/** One step of the room: who comes and goes, the serving, and the bowls. */
export function stepTables(
  state: GameState,
  service: TableService,
  rules: TableRules,
  stepSeconds: number,
  config: IslandConfig,
): void {
  const { shift, guests, bowls, rng } = service;
  const { mapId, place, settings, staysIn, hostIn } = rules;
  const room = state.maps.get(mapId);
  if (!shift || !room) return;
  const tile = config.map.tileSizePx;
  for (const body of service.doubles) {
    const resident = state.villagers.find(({ id }) => id === body.id);
    if (!resident || !staysIn(resident) || guests.some((guest) => guest.body === body)) continue;
    // (Outside the door, until they walk in.)
    Object.assign(body, { hidden: true, route: [], errand: null, bubble: null, sitting: null });
    body.timesTalked = resident.timesTalked;
    guests.push({ body, resident, seat: null, hungryIn: rules.firstAfter(body) });
  }
  bowls.forEach((left, i) => {
    bowls[i] = Math.max(0, left - stepSeconds);
  });
  if (state.mapId !== mapId) {
    seatUnseen(guests, place, staysIn, room, config);
    stepInnkeeperUnseen(shift, place, settings, tile);
    shift.body.hidden = !hostIn;
    for (const seat of waitingSeats(state, service, rules, stepSeconds, tile)) {
      bowls[seat] = settings.bowlSeconds;
    }
    service.greeted = false;
    return;
  }
  const people = peopleAtTables(service);
  const crowd = { player: state.player, villagers: people };
  for (let i = guests.length - 1; i >= 0; i--) {
    const guest = guests[i];
    if (!guest) continue;
    const seat = guest.body.sitting ? guest.seat : null;
    const stays = stepGuest(guest, guests, place, staysIn, room, crowd, rng, stepSeconds, config);
    if (!stays) guests.splice(i, 1);
    // (Up from the table: they finished what was left first.)
    if (seat !== null && !guest.body.sitting) {
      bowls[seat] = Math.min(bowls[seat] ?? 0, EMPTY_FROM * settings.bowlSeconds);
    }
  }
  const waiting = waitingSeats(state, service, rules, stepSeconds, tile);
  const atWork = comeAndGo(
    shift.body,
    hostIn,
    place.doormat,
    room,
    crowd,
    rng,
    stepSeconds,
    config,
  );
  const served = atWork
    ? stepInnkeeper(shift, waiting, place, room, crowd, rng, stepSeconds, settings, config)
    : pourItself(service, waiting, stepSeconds, settings);
  if (served !== null) {
    bowls[served] = settings.bowlSeconds;
    if (served === yourSeat(state, rules, tile)) hereYouAre(state, service, rules, atWork, config);
  }
  service.chatIn -= stepSeconds;
  if (service.chatIn <= 0) {
    chatter(guests, rng, settings);
    service.chatIn = rng.range(settings.chatEverySeconds.min, settings.chatEverySeconds.max);
  }
}

/** Nobody there to serve: whoever waits longest pours their own. The seat, once it is poured. */
function pourItself(
  service: TableService,
  waiting: readonly number[],
  stepSeconds: number,
  { workSeconds }: ServingSettings,
): number | null {
  const [next] = waiting;
  service.pouring = next === undefined ? 0 : service.pouring + stepSeconds;
  if (next === undefined || service.pouring < workSeconds.ladle) return null;
  service.pouring = 0;
  return next;
}

/** The seats where somebody would like a bowl and has none: yours first. */
function waitingSeats(
  state: GameState,
  service: TableService,
  rules: TableRules,
  stepSeconds: number,
  tileSizePx: number,
): number[] {
  const waiting: number[] = [];
  const wants = (seat: number, hungryIn: number): number => {
    if ((service.bowls[seat] ?? 0) > 0) return rules.settings.againAfterSeconds;
    if (hungryIn <= 0) waiting.push(seat);
    return Math.max(0, hungryIn - stepSeconds);
  };
  const mine = yourSeat(state, rules, tileSizePx);
  if (mine === null) {
    service.hungryIn = 0;
    service.greeted = false;
  } else service.hungryIn = wants(mine, service.hungryIn);
  for (const guest of service.guests) {
    if (guest.seat !== null && guest.body.sitting) {
      guest.hungryIn = wants(guest.seat, guest.hungryIn);
    }
  }
  return waiting;
}

/** Yours: the first of a sitting with a word about what is in it. */
function hereYouAre(
  state: GameState,
  service: TableService,
  rules: TableRules,
  byHost: boolean,
  config: IslandConfig,
): void {
  if (service.shift && byHost) {
    service.shift.body.bubble = { kind: 'smile', seconds: config.social.waveSeconds };
  }
  if (service.greeted || state.dialog) return;
  service.greeted = true;
  const host = byHost ? service.shift?.body : undefined;
  state.dialog = {
    pages: [rules.served(byHost)],
    page: 0,
    ...(host ? { from: { kind: 'villager', villager: host } } : {}),
  };
}

export type Fill = 'full' | 'half' | 'empty';

/** How full the bowl at a seat is (null: none there). */
export function fillAt(
  { bowls }: TableService,
  seat: number,
  { bowlSeconds }: ServingSettings,
): Fill | null {
  const left = (bowls[seat] ?? 0) / bowlSeconds;
  if (left <= 0) return null;
  return left > HALF_FROM ? 'full' : left > EMPTY_FROM ? 'half' : 'empty';
}

/** How loud the talk in the room is (0..1), by how many sit there. */
export function voicesAt({ guests }: TableService): number {
  const seated = guests.filter((guest) => guest.body.sitting).length;
  return seated < 2 ? 0 : Math.min(1, seated / 4);
}
