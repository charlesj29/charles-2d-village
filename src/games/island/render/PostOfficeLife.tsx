import { useCallback, type JSX } from 'react';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { favourItemKey } from '../assets/paintFavourItems';
import { PIP_LETTERS_KEY } from '../assets/paintPostRoom';
import type { GameState } from '../core/game/gameState';
import { pipCarries } from '../core/game/postOfficeRoom';
import type { LightingUniforms } from './lighting';
import { RoomWorker } from './RoomWorker';

const IN_HAND = { letters: PIP_LETTERS_KEY, parcel: favourItemKey('parcel') } as const;
const LOADS = Object.values(IN_HAND);

interface PostOfficeLifeProps {
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/** The post office's moving part: Pip at work, letters or a parcel in hand between one job and the next. */
export function PostOfficeLife({ state, ...props }: PostOfficeLifeProps): JSX.Element | null {
  const { shift } = state.postOffice;
  const carries = useCallback((): string | null => {
    const load = shift && pipCarries(shift);
    return load ? IN_HAND[load] : null;
  }, [shift]);
  if (!shift) return null;
  return <RoomWorker body={shift.body} loads={LOADS} carries={carries} state={state} {...props} />;
}
