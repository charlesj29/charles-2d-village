import { useMemo, type JSX } from 'react';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { TEA_CUP_FRAMES, teaCupKey } from '../assets/paintTeaCorner';
import { ISLAND_CONFIG } from '../core/config';
import type { GameState } from '../core/game/gameState';
import { TEA_TABLES } from '../core/world/teaHouse';
import type { World } from '../core/world/world';
import type { LightingUniforms } from './lighting';
import { PotSteam } from './PotSteam';
import { Occupant, ServedBowls, type Serving } from './TableLife';
import { VillagerBubbles } from './VillagerBubbles';

/** The season's tea, in little cups. */
const TEA: Serving = {
  seats: TEA_TABLES.seats,
  settings: ISLAND_CONFIG.teaHouse,
  spriteKey: teaCupKey,
  frames: TEA_CUP_FRAMES,
  inHands: { left: [-10, -8], right: [3, -8], down: [-3, -7], up: [-3, -9] },
};
/** Steam from the kettle's spout (from the stove's left and its foot, map px). */
const KETTLE = { kind: 'tea_stove', x: 19, up: 34, risePx: 9 } as const;

interface TeaHouseLifeProps {
  readonly world: World;
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/** The tea house's moving parts: Hana, whoever is in for a cup, the steaming cups and the kettle. */
export function TeaHouseLife({ world, state, atlas, lighting }: TeaHouseLifeProps): JSX.Element {
  const { shift, doubles } = state.teaRoom;
  const people = useMemo(() => [...(shift ? [shift.body] : []), ...doubles], [shift, doubles]);
  const props = { state, atlas, lighting };
  return (
    <group>
      <PotSteam world={world} from={KETTLE} atlas={atlas} lighting={lighting} />
      {people.map((body) => (
        <Occupant key={body.id} body={body} {...props} />
      ))}
      <ServedBowls service={state.teaRoom} serving={TEA} {...props} />
      <VillagerBubbles state={state} villagers={people} atlas={atlas} />
    </group>
  );
}
