// The orchard as you walk through it: what its trees and hives say through the year, and the ripe
// apple you pick in autumn and eat as you go.
import type { IslandConfig } from '../config';
import {
  APPLE_ENOUGH,
  APPLE_HANDS_FULL,
  APPLE_PICKED,
  APPLE_TREE_LOOK,
  HIVE_ASLEEP,
  HIVE_LOOK,
  HIVE_RAIN,
} from '../content/orchard';
import { beesOut } from '../systems/bees';
import { pickedApple } from '../systems/noticing';
import type { Season } from '../systems/seasons';
import type { World, WorldObject } from '../world/world';
import type { GameState } from './gameState';

export interface Orchard {
  /** This island has one. */
  readonly planted: boolean;
  /** How much longer your apple lasts (seconds; 0: none). */
  appleSeconds: number;
  /** Apples picked so far, kept between visits (each its own line; they fill your cottage's bowl). */
  picked: number;
}

export const createOrchard = (island: World): Orchard => ({
  planted: island.objects.some((o) => o.kind === 'tree_apple'),
  appleSeconds: 0,
  picked: 0,
});

/** The apples are ripe for as long as it looks like autumn. */
export const applesRipe = (season: Season): boolean => season === 'autumn';

/** What else is in your hands (a bun, a cup, the rod): no room for an apple. */
const handsFull = (state: GameState): boolean =>
  state.bakery.bunSeconds > 0 || state.cocoa.cupSeconds > 0 || state.fishing.line !== null;

/** What a tree or a hive says now; null for everything else. */
export function orchardPages(
  state: GameState,
  object: WorldObject,
  time: number,
  season: Season,
): readonly string[] | null {
  if (object.kind === 'beehive') {
    if (season !== 'spring' && season !== 'summer') return [HIVE_LOOK[season]];
    if (beesOut(season, time, state.rainSense.raining)) return [HIVE_LOOK[season]];
    return [state.rainSense.raining ? HIVE_RAIN : HIVE_ASLEEP];
  }
  if (object.kind !== 'tree_apple') return null;
  if (season !== 'autumn') return [APPLE_TREE_LOOK[season]];
  if (state.orchard.appleSeconds > 0) return [APPLE_ENOUGH];
  if (handsFull(state)) return [APPLE_HANDS_FULL];
  return [APPLE_PICKED[state.orchard.picked % APPLE_PICKED.length] ?? ''];
}

/** Picks a ripe apple, unless you still have one or your hands are full. */
export function pickApple(state: GameState, season: Season, config: IslandConfig): void {
  const { orchard } = state;
  if (!applesRipe(season) || orchard.appleSeconds > 0 || handsFull(state)) return;
  orchard.appleSeconds = config.orchard.appleSeconds;
  orchard.picked += 1;
  pickedApple(state.deeds, state.day + state.timeOfDay);
}

/** One step of eating it. Hands needed for something else: the last of it goes in one bite. */
export function stepOrchard(state: GameState, stepSeconds: number): void {
  const { orchard } = state;
  if (handsFull(state)) orchard.appleSeconds = 0;
  else if (!state.dialog) orchard.appleSeconds = Math.max(0, orchard.appleSeconds - stepSeconds);
}
