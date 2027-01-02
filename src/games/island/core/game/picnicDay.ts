// The spring picnic in the game: which afternoons there is one, whether the blanket is out just now,
// and sitting down on it with them.
import type { TilePoint } from '@/shared/engine/grid';
import type { IslandConfig } from '../config';
import { campfireEvening } from '../systems/campfire';
import { blanketOf, isPicnicking, onBlanket, type Picnic } from '../systems/picnic';
import { sitOnGround } from '../systems/seat';
import { seasonAmount, type SeasonNow } from '../systems/seasons';
import type { GameState } from './gameState';
import { ISLAND_MAP } from './mapTravel';

/** The grass this wet after a shower is no place for a blanket. */
export const TOO_WET = 0.35;

/** Today's picnic, if it's one of those afternoons: well into spring, dry, and the grass too. */
export function picnicToday(
  state: GameState,
  season: SeasonNow,
  raining: boolean,
  wet: number,
  config: IslandConfig,
): Picnic | null {
  if (raining || wet > TOO_WET) return null;
  return seasonAmount(season, 'spring') >= config.picnic.fromSpring ? state.picnic : null;
}

/** When it breaks up this afternoon: sooner with a campfire to walk to. */
export function picnicUntil(day: number, config: IslandConfig): number {
  const { to, toBeforeCampfire } = config.picnic;
  return campfireEvening(day, config.campfire) ? toBeforeCampfire : to;
}

const isYourPlace = (state: GameState, picnic: Picnic, tileSizePx: number): boolean =>
  state.mapId === ISLAND_MAP &&
  state.player.sitting?.onGround === true &&
  Math.floor(state.player.x / tileSizePx) === picnic.yours.x &&
  Math.floor(state.player.y / tileSizePx) === picnic.yours.y;

/** The picnic while its blanket is out: someone sits on it (you, if you stay on after them). */
export function picnicNow(state: GameState, config: IslandConfig): Picnic | null {
  const { picnic } = state;
  if (!picnic) return null;
  const out =
    state.villagers.some((v) => isPicnicking(v) && blanketOf(v) === 0) ||
    isYourPlace(state, picnic, config.map.tileSizePx);
  return out ? picnic : null;
}

/** The neighbours' blanket, while any of them sits on it. */
export const secondBlanketNow = (state: GameState): TilePoint | null =>
  state.villagers.some((v) => isPicnicking(v) && blanketOf(v) === 1)
    ? (state.picnic?.second ?? null)
    : null;

/** May the player sit down with them from this tile (a tile of the blanket)? */
export function canJoinPicnic(state: GameState, tile: TilePoint, config: IslandConfig): boolean {
  if (state.mapId !== ISLAND_MAP) return false;
  const picnic = picnicNow(state, config);
  return picnic !== null && onBlanket(picnic, tile);
}

/** Down you sit, in the place they kept for you. */
export function joinPicnic(state: GameState, tileSizePx: number): void {
  if (!state.picnic) return;
  const { x, y } = state.picnic.yours;
  sitOnGround(state.player, (x + 0.5) * tileSizePx, (y + 0.5) * tileSizePx, 'down');
}
