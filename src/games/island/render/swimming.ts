// Somebody in for a swim: how far down in the water they are drawn.
import type { Villager } from '../core/entities/villager';
import type { GameState } from '../core/game/gameState';

/** Up to the shoulders. */
const DEEPEST_PX = 11;

/** How much of them is under water (px, from the feet; 0 on dry land). */
export const sunkInSea = ({ daysOut }: GameState, { id }: Villager): number =>
  Math.round((daysOut.swimmers.get(id)?.depth ?? 0) * DEEPEST_PX);
