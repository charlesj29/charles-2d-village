// The guests in a room with tables (the inn, the tea house): in by the door, over to a free chair, a bowl
// of soup or a cup of tea, a word with whoever sits nearby, and out again when it is time. Each is the
// double, in here, of a villager who is indoors there as far as the island knows. Pure.
import type { Rng } from '@/shared/engine/random';
import type { TilePoint } from '@/shared/engine/grid';
import type { IslandConfig } from '../config';
import type { Player } from '../entities/player';
import type { BubbleKind, Villager } from '../entities/villager';
import type { RoomSeat, TableRoom } from '../world/tableRoom';
import type { World } from '../world/world';
import { updatePlayerAnimation } from './animation';
import type { ServingSettings } from './innkeeper';
import { blocksTheWayOut, meetsYouInTheDoorway, placeInRoom, walkInRoom } from './roomWalk';
import { sitOn, standUp } from './seat';

export interface InnGuest {
  readonly body: Villager;
  /** The villager this is, as the island knows them. */
  readonly resident: Villager;
  /** The chair they have, or are making for (an index into the room's seats). */
  seat: number | null;
  /** Seconds until they would like a bowl (again). */
  hungryIn: number;
}

/** Nearer the doormat than this (tiles), somebody is in the doorway: the next one waits. */
const DOORWAY_TILES = 1.5;

/** Which seat somebody sits on (null: none, or not sitting). */
export function seatIndexOf(
  body: Player,
  seats: readonly RoomSeat[],
  tileSizePx: number,
): number | null {
  if (!body.sitting) return null;
  // (Sitting, the feet are just below the chair's tile.)
  const x = Math.floor(body.x / tileSizePx);
  const y = Math.floor(body.y / tileSizePx) - 1;
  const seat = seats.findIndex(({ chair }) => chair.x === x && chair.y === y);
  return seat < 0 ? null : seat;
}

const below = (chair: TilePoint): TilePoint => ({ x: chair.x, y: chair.y + 1 });

const chairAt = (room: World, chair: TilePoint): World['objects'][number] | undefined =>
  room.objects.find((o) => o.x === chair.x && o.y === chair.y);

/** The first chair nobody has or wants. */
function freeSeat(
  guests: readonly InnGuest[],
  seats: readonly RoomSeat[],
  player: Player | null,
  tile: number,
): number | null {
  const mine = player && seatIndexOf(player, seats, tile);
  const seat = seats.findIndex((_, i) => i !== mine && !guests.some((guest) => guest.seat === i));
  return seat < 0 ? null : seat;
}

const say = (body: Villager, kind: BubbleKind, seconds: number): void => {
  body.bubble = { kind, seconds };
};

function sitDown(
  guest: InnGuest,
  seats: readonly RoomSeat[],
  room: World,
  player: Player | null,
  tile: number,
): boolean {
  const seat = guest.seat === null ? undefined : seats[guest.seat];
  const chair = seat && chairAt(room, seat.chair);
  if (!chair || !sitOn(guest.body, chair, tile, player ? [player] : [])) return false;
  guest.body.previousX = guest.body.x;
  guest.body.previousY = guest.body.y;
  return true;
}

/** Nobody there to see it: everyone who is in sits at their place already. */
export function seatUnseen(
  guests: InnGuest[],
  { seats }: TableRoom,
  staysIn: StaysIn,
  room: World,
  config: IslandConfig,
): void {
  const tile = config.map.tileSizePx;
  for (let i = guests.length - 1; i >= 0; i--) {
    const guest = guests[i];
    if (!guest) continue;
    if (!staysIn(guest.resident)) {
      goneHome(guest.body);
      guests.splice(i, 1);
      continue;
    }
    guest.body.bubble = null;
    guest.body.talking = false;
    if (guest.body.sitting) continue;
    guest.seat ??= freeSeat(guests, seats, null, tile);
    const seat = guest.seat === null ? undefined : seats[guest.seat];
    if (!seat) continue;
    guest.body.hidden = false;
    placeInRoom(guest.body, below(seat.chair), tile);
    sitDown(guest, seats, room, null, tile);
  }
}

/** Is the villager still in there, as far as the island knows? */
export type StaysIn = (resident: Villager) => boolean;

/** Out of the room (and off the chair). */
function goneHome(body: Villager): void {
  body.hidden = true;
  body.sitting = null;
  body.bubble = null;
  body.talking = false;
}

/** One step of one guest while the player is in the room. False: they have gone out by the door. */
export function stepGuest(
  guest: InnGuest,
  guests: readonly InnGuest[],
  { seats, doormat }: TableRoom,
  staysIn: StaysIn,
  room: World,
  crowd: { readonly player: Player; readonly villagers: readonly Villager[] },
  rng: Rng,
  stepSeconds: number,
  config: IslandConfig,
): boolean {
  const { body } = guest;
  const tile = config.map.tileSizePx;
  const { player } = crowd;
  if (body.bubble) {
    body.bubble.seconds -= stepSeconds;
    if (body.bubble.seconds <= 0) body.bubble = null;
  }
  const leaving = !staysIn(guest.resident);
  if (body.hidden) {
    // At the door: in as soon as the doorway is clear.
    if (leaving) return false;
    const door = { x: (doormat.x + 0.5) * tile, y: (doormat.y + 0.5) * tile };
    const taken = [player, ...crowd.villagers].some(
      (b) => b !== body && Math.hypot(b.x - door.x, b.y - door.y) < DOORWAY_TILES * tile,
    );
    if (taken) return true;
    placeInRoom(body, doormat, tile);
    body.hidden = false;
    body.facing = 'up';
    say(body, 'wave', config.social.waveSeconds);
  }
  if (!leaving && meetsYouInTheDoorway(body, player, doormat, tile)) {
    Object.assign(body, { hidden: true, bubble: null });
    return true;
  }
  if (body.sitting) {
    body.previousX = body.x;
    body.previousY = body.y;
    body.moving = false;
    updatePlayerAnimation(body, stepSeconds, config.player, tile);
    if (!leaving || body.talking || blocksTheWayOut(player, doormat, tile)) return true;
    standUp(body);
    guest.seat = null;
  }
  if (leaving) {
    guest.seat = null;
    const out = { goal: doormat, facing: 'down' } as const;
    if (!walkInRoom(body, out, room, crowd, rng, stepSeconds, config)) return true;
    goneHome(body);
    return false;
  }
  // (You have sat down on the chair they were making for: another, then.)
  if (guest.seat === null || guest.seat === seatIndexOf(player, seats, tile)) {
    guest.seat = null;
    guest.seat = freeSeat(guests, seats, player, tile);
  }
  const seat = guest.seat === null ? undefined : seats[guest.seat];
  const goal = seat ? below(seat.chair) : doormat;
  if (walkInRoom(body, { goal, facing: 'up' }, room, crowd, rng, stepSeconds, config) && seat) {
    if (!sitDown(guest, seats, room, player, tile)) guest.seat = null;
  }
  return true;
}

/** Now and then one of those sitting says something, and somebody else smiles. */
export function chatter(guests: readonly InnGuest[], rng: Rng, settings: ServingSettings): void {
  const idle = guests.filter(({ body }) => body.sitting && !body.bubble && !body.talking);
  if (idle.length < 2) return;
  const first = rng.int(0, idle.length - 1);
  const speaker = idle[first];
  const listener = idle[(first + 1) % idle.length];
  if (!speaker || !listener) return;
  say(speaker.body, 'dots', settings.chatSeconds);
  say(listener.body, 'smile', settings.chatSeconds);
}
