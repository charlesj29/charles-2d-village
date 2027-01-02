// The windmill from the inside: pull the rope and the stones grind for a while, then there is another sack
// of flour on the bakery's cart. In the night the cart goes down to the bakery, and comes back empty.
import type { IslandConfig } from '../config';
import {
  cartWords,
  MILL_BLUSTERY,
  MILL_THINGS,
  ROPE_ENOUGH,
  ROPE_PULLED,
  ROPE_TURNING,
  STONES_STILL,
  STONES_TURNING,
} from '../content/mill';
import type { WorldObject } from '../world/world';
import type { GameState } from './gameState';

export interface Mill {
  /** The stones turn for this much longer (seconds). */
  grinding: number;
  /** Sacks on the cart today. */
  sacks: number;
  day: number;
}

export const createMill = (day: number): Mill => ({ grinding: 0, sacks: 0, day });

/** One step: the stones grind, and a sack fills. */
export function stepMill(mill: Mill, day: number, stepSeconds: number): void {
  if (mill.day !== day) Object.assign(mill, { day, sacks: 0 });
  if (mill.grinding <= 0) return;
  mill.grinding = Math.max(0, mill.grinding - stepSeconds);
  if (mill.grinding === 0) mill.sacks += 1;
}

const isFull = (mill: Mill, { cartHolds }: IslandConfig['windmill']): boolean =>
  mill.sacks >= cartHolds;

/** What the mill's things say now (null: as usual, or not the mill's). */
export function millPages(
  state: GameState,
  object: WorldObject,
  config: IslandConfig,
): readonly string[] | null {
  const { mill } = state;
  switch (object.kind) {
    case 'windmill':
      return [];
    case 'mill_gears':
      // In a shower the wind picks up, and the sails race.
      return state.weather.intensity >= config.rainyDay.shelterAt
        ? [...MILL_THINGS.gears, MILL_BLUSTERY]
        : null;
    case 'millstones':
      return [mill.grinding > 0 ? STONES_TURNING : STONES_STILL];
    case 'mill_rope':
      if (mill.grinding > 0) return [ROPE_TURNING];
      return isFull(mill, config.windmill) ? [ROPE_ENOUGH] : ROPE_PULLED;
    case 'flour_cart':
      return [cartWords(mill.sacks, config.windmill.cartHolds)];
    default:
      return null;
  }
}

/** You've just used something in there: the rope sets the stones going. */
export function afterMilling(state: GameState, object: WorldObject, config: IslandConfig): void {
  const { mill } = state;
  if (object.kind !== 'mill_rope' || mill.grinding > 0 || isFull(mill, config.windmill)) return;
  mill.grinding = config.windmill.grindSeconds;
}
