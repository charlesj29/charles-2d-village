// The cocoa stand in the game: up for as long as the lake is frozen, and the cup you take from it,
// which you carry about (skating, or sitting down with it) until it is finished.
import type { IslandConfig } from '../config';
import { COCOA_COLD, COCOA_ENOUGH, COCOA_LINES } from '../content/cocoa';
import { cocoaIsHot, type CocoaStand } from '../systems/cocoaStand';
import type { TilePoint } from '@/shared/engine/grid';
import type { GameState } from './gameState';
import { ISLAND_MAP } from './mapTravel';

export interface Cocoa {
  /** Where it stands in winter (null: no rink on this island, or no room by it). */
  readonly stand: CocoaStand | null;
  /** How much longer your cup lasts (seconds; 0: no cup). */
  cupSeconds: number;
}

/** The stand, while it is out (the lake frozen); else null. */
export function cocoaStandNow(state: GameState): CocoaStand | null {
  return state.lakeIce.frozen ? state.cocoa.stand : null;
}

const isStandAt = (state: GameState, tile: TilePoint): boolean => {
  const stand = state.mapId === ISLAND_MAP ? cocoaStandNow(state) : null;
  return stand?.tile.x === tile.x && stand.tile.y === tile.y;
};

/** What the stand says if it is on this tile (null: it isn't). */
export function cocoaPagesAt(
  state: GameState,
  tile: TilePoint,
  time: number,
  config: IslandConfig,
): readonly string[] | null {
  if (!isStandAt(state, tile)) return null;
  if (!cocoaIsHot(time, config.cocoa)) return [COCOA_COLD];
  return state.cocoa.cupSeconds > 0 ? [COCOA_ENOUGH] : COCOA_LINES;
}

/** A fresh cup, if the pot is hot and you have none. */
export function takeCocoa(state: GameState, time: number, config: IslandConfig): void {
  if (state.cocoa.cupSeconds > 0 || !cocoaIsHot(time, config.cocoa)) return;
  state.cocoa.cupSeconds = config.cocoa.cupSeconds;
}

/** One step of your cup: it lasts a while; going indoors, or fishing (two hands), you put it down. */
export function stepCocoaCup(state: GameState, stepSeconds: number): void {
  const down = state.mapId !== ISLAND_MAP || state.fishing.line !== null;
  // (While you read the stand's message it waits.)
  if (state.dialog && !down) return;
  state.cocoa.cupSeconds = down ? 0 : Math.max(0, state.cocoa.cupSeconds - stepSeconds);
}
