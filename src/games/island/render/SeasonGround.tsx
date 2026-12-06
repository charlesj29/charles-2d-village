import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Group } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { ISLAND_CONFIG } from '../core/config';
import { seasonOf, type GameState } from '../core/game/gameState';
import { seasonAmount } from '../core/systems/seasons';
import type { World } from '../core/world/world';
import type { LightingUniforms } from './lighting';
import { objectSpriteKey } from './objectSpriteKeys';
import { CRACKS_FROM, fallenLevel, levelOfKey, placeSeasonGround } from './seasonGroundSpots';
import { SpriteBatch } from './SpriteBatch';
import { createSpriteMaterial } from './spriteMaterial';

interface SeasonGroundProps {
  readonly state: GameState;
  readonly world: World;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

type Layer = 'cracks' | 'petals' | 'leaves';

/**
 * What the seasons leave on the ground (island only): cracks in the frozen lake edge once winter
 * has frozen it, petals under the blossom in spring, leaves under the trees in autumn, more of
 * them as the season deepens and fewer as it goes. Only the right amount is shown.
 */
export function SeasonGround({ state, world, atlas, lighting }: SeasonGroundProps): JSX.Element {
  const tile = ISLAND_CONFIG.map.tileSizePx;
  const ground = useMemo(
    () => placeSeasonGround(world, tile, (object) => objectSpriteKey(world, object, atlas)),
    [world, tile, atlas],
  );
  const batches = useMemo(
    () =>
      (['cracks', 'petals', 'leaves'] as const).flatMap((layer) =>
        [...ground[layer]].map(([key, instances]) => ({ layer, key, instances })),
      ),
    [ground],
  );
  const material = useMemo(() => createSpriteMaterial(atlas.texture, lighting), [atlas, lighting]);
  useEffect(() => () => material.dispose(), [material]);
  const groups = useRef<(Group | null)[]>([]);

  useFrame(() => {
    const now = seasonOf(state, ISLAND_CONFIG);
    const shown: Readonly<Record<Layer, (key: string) => boolean>> = {
      cracks: () => seasonAmount(now, 'winter') >= CRACKS_FROM,
      petals: (key) => levelOfKey(key) === fallenLevel(seasonAmount(now, 'spring')),
      leaves: (key) => levelOfKey(key) === fallenLevel(seasonAmount(now, 'autumn')),
    };
    batches.forEach(({ layer, key }, i) => {
      const group = groups.current[i];
      if (group) group.visible = shown[layer](key);
    });
  });

  return (
    <group>
      {batches.map(({ key, instances }, i) => (
        <group
          key={`${key}:${String(instances.length)}`}
          ref={(group) => {
            groups.current[i] = group;
          }}
          visible={false}
        >
          <SpriteBatch frame={atlas.frame(key)} material={material} instances={instances} />
        </group>
      ))}
    </group>
  );
}
