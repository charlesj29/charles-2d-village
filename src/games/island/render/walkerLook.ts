// How somebody looks as they step through a door: their sprite from behind (going in) or in front (coming
// out), in what they have on, and the frame of their walk.
import { KID_FRAMES, kidKey, kidWinterKey } from '../assets/paintPlaymates';
import { ISLAND_CONFIG } from '../core/config';
import type { Villager } from '../core/entities/villager';
import { snowingSeason, type GameState } from '../core/game/gameState';
import { playerFrameIndex } from '../core/systems/animation';
import type { ChildMate } from '../core/systems/playTeam';
import { villagerOutfitKey } from './villagerOutfit';

export type Walker =
  | { readonly kind: 'villager'; readonly who: Villager }
  | { readonly kind: 'kid' | 'friend'; readonly who: ChildMate };

const KID_STEP_SECONDS = 0.14;

export function walkerLook(
  state: GameState,
  walker: Walker,
  way: 'in' | 'out',
  seconds: number,
): { readonly key: string; readonly frame: number } {
  if (walker.kind !== 'villager') {
    const keyOf = snowingSeason(state, ISLAND_CONFIG) ? kidWinterKey : kidKey;
    return {
      key: keyOf(way === 'in' ? 'back' : 'front', walker.kind),
      frame: KID_FRAMES.walk[Math.floor(seconds / KID_STEP_SECONDS) % 2] ?? 0,
    };
  }
  const { walkSpeedTilesPerSecond } = ISLAND_CONFIG.villagers;
  const walking = {
    ...walker.who,
    // (Out of sight or not, they have their coat on in the doorway.)
    hidden: false,
    sitting: null,
    skate: null,
    moving: true,
    running: false,
    strideDistance: seconds * walkSpeedTilesPerSecond * ISLAND_CONFIG.map.tileSizePx,
  };
  return {
    key: villagerOutfitKey(state, walking, way === 'in' ? 'up' : 'down'),
    frame: playerFrameIndex(walking, ISLAND_CONFIG.player),
  };
}
