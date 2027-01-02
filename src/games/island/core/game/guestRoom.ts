// The room upstairs at the inn: its guest book, and waking up there (the bed itself is like your own:
// see cottageLife.ts).
import { BOOK_SIGNED, BOOK_SIGNING, GUEST_BOOK } from '../content/innRoom';
import type { WorldObject } from '../world/world';
import type { GameState } from './gameState';

export interface GuestRoom {
  /** You've written in the guest book. */
  signed: boolean;
}

export const createGuestRoom = (): GuestRoom => ({ signed: false });

/** What the guest book says (null: something else). */
export const guestRoomPages = (state: GameState, object: WorldObject): readonly string[] | null =>
  object.kind === 'guest_desk'
    ? [...GUEST_BOOK, state.guestRoom.signed ? BOOK_SIGNED : BOOK_SIGNING]
    : null;

export function afterReading(state: GameState, object: WorldObject): void {
  if (object.kind === 'guest_desk') state.guestRoom.signed = true;
}
