import { useCallback, type JSX } from 'react';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { playerSpriteKey, playerWinterKey } from '../assets/paintPlayer';
import { ISLAND_CONFIG } from '../core/config';
import type { Direction } from '../core/entities/player';
import { snowingSeason, type GameState } from '../core/game/gameState';
import { CharacterSprite } from './CharacterSprite';
import type { LightingUniforms } from './lighting';

interface PlayerSpriteProps {
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/** The explorer (the camera follows them, so they snap to the same fine grid as it does). */
export function PlayerSprite({ state, atlas, lighting }: PlayerSpriteProps): JSX.Element {
  // In winter, a red scarf (outdoors and in: they keep it on).
  const keyFor = useCallback(
    (facing: Direction) =>
      snowingSeason(state, ISLAND_CONFIG) ? playerWinterKey(facing) : playerSpriteKey(facing),
    [state],
  );
  return (
    <CharacterSprite
      body={state.player}
      spriteKeyFor={keyFor}
      state={state}
      atlas={atlas}
      lighting={lighting}
      followed
    />
  );
}
