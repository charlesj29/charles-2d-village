import { useMemo, type JSX } from 'react';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { ISLAND_CONFIG } from '../core/config';
import { eventGround } from '../core/game/eventGround';
import type { GameState } from '../core/game/gameState';
import { meadowTiles } from '../core/systems/meadows';
import { SEASONS } from '../core/systems/seasons';
import { forestDepth, forestFloor, forestTiles } from '../core/systems/woodland';
import type { World } from '../core/world/world';
import type { LightingUniforms } from './lighting';
import { meadowBatches, meadowSpots } from './meadowPlants';
import { SeasonPlants } from './SeasonPlants';
import { woodlandBatches, woodlandSpots } from './woodlandPlants';

interface MeadowsProps {
  readonly state: GameState;
  readonly world: World;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
  readonly windStrength: () => number;
}

/**
 * What grows wild (island only): drifts of the season's wildflowers and tall grass on the open lawns,
 * and ferns, mushrooms and woodland flowers under the trees.
 */
export function Meadows({ state, world, ...shared }: MeadowsProps): JSX.Element {
  const { meadows, woodland, map } = ISLAND_CONFIG;
  const { lawn, forest } = useMemo(() => {
    const events = eventGround(state);
    const depth = forestDepth(world, woodland);
    const open = new Set([...events, ...forestTiles(depth, woodland)]);
    const floor = forestFloor(world, depth, events, woodland);
    const drifts = meadowTiles(world, open, meadows);
    return {
      lawn: meadowBatches(meadowSpots(drifts, meadows, map.tileSizePx), SEASONS),
      forest: woodlandBatches(woodlandSpots(floor, woodland, map.tileSizePx), SEASONS),
    };
  }, [state, world, meadows, woodland, map]);
  return (
    <group>
      <SeasonPlants state={state} batches={lawn} settings={meadows} {...shared} />
      <SeasonPlants state={state} batches={forest} settings={woodland} {...shared} />
    </group>
  );
}
