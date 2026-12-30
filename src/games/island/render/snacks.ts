// What you can eat as you walk: a bun from the bakery, an apple from the orchard.
import { BAKERY_KEYS, BUN_FRAME_COUNT } from '../assets/paintBakery';
import { APPLE_FRAME_COUNT, ORCHARD_KEYS } from '../assets/paintOrchard';
import { ISLAND_CONFIG } from '../core/config';
import type { GameState } from '../core/game/gameState';

/** Something to eat as you go: how it's drawn, and how much of it is left (1: whole, 0: none). */
export interface Snack {
  readonly key: string;
  readonly frames: number;
  /** Fresh from the oven: it steams at first. */
  readonly warm: boolean;
  readonly left: (state: GameState) => number;
}

/** The bun you took from the bakery's counter. */
export const BUN: Snack = {
  key: BAKERY_KEYS.bun,
  frames: BUN_FRAME_COUNT,
  warm: true,
  left: (state) => state.bakery.bunSeconds / ISLAND_CONFIG.bakery.bunSeconds,
};
/** The apple you picked in the orchard. */
export const APPLE: Snack = {
  key: ORCHARD_KEYS.apple,
  frames: APPLE_FRAME_COUNT,
  warm: false,
  left: (state) => state.orchard.appleSeconds / ISLAND_CONFIG.orchard.appleSeconds,
};
