import { useMemo, type JSX } from 'react';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { STEW_FRAMES, stewKey } from '../assets/paintFarmTable';
import { ISLAND_CONFIG } from '../core/config';
import type { GameState } from '../core/game/gameState';
import { FARM_TABLES } from '../core/world/farmhouse';
import type { World } from '../core/world/world';
import type { LightingUniforms } from './lighting';
import { PotSteam } from './PotSteam';
import { Occupant, ServedBowls, type Serving } from './TableLife';
import { VillagerBubbles } from './VillagerBubbles';

/** The season's stew, in big enamel bowls. */
const STEW: Serving = {
  seats: FARM_TABLES.seats,
  settings: ISLAND_CONFIG.farmhouse,
  spriteKey: stewKey,
  frames: STEW_FRAMES,
  inHands: { left: [-12, -8], right: [2, -8], down: [-5, -7], up: [-5, -9] },
};
/** Steam from the big pot (from the range's left and its foot, map px). */
const POT = { kind: 'farm_range', x: 20, up: 34, risePx: 9 } as const;

interface FarmhouseLifeProps {
  readonly world: World;
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/** The farmhouse's moving parts: Old Tom, whoever has come to dinner, the bowls and the steaming pot. */
export function FarmhouseLife({ world, state, atlas, lighting }: FarmhouseLifeProps): JSX.Element {
  const { shift, doubles } = state.farmhouse;
  const people = useMemo(() => [...(shift ? [shift.body] : []), ...doubles], [shift, doubles]);
  const props = { state, atlas, lighting };
  return (
    <group>
      <PotSteam world={world} from={POT} atlas={atlas} lighting={lighting} />
      {people.map((body) => (
        <Occupant key={body.id} body={body} {...props} />
      ))}
      <ServedBowls service={state.farmhouse} serving={STEW} {...props} />
      <VillagerBubbles state={state} villagers={people} atlas={atlas} />
    </group>
  );
}
