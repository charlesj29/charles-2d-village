import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Group } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { harvestKey, wreathKey } from '../assets/paintDoorstepSeasons';
import { ISLAND_CONFIG } from '../core/config';
import { seasonOf, type GameState } from '../core/game/gameState';
import { seasonShown, type Season } from '../core/systems/seasons';
import type { World } from '../core/world/world';
import type { LightingUniforms } from './lighting';
import { placeObjectSprites } from './objectSprites';
import { objectSpriteKey } from './objectSpriteKeys';
import { SpriteBatch } from './SpriteBatch';
import { createSpriteMaterial } from './spriteMaterial';

/** In front of the house, its window lights and its roof snow (they sit at +0.001 at most). */
const DOORSTEP_Z_OFFSET = 0.0015;

interface DoorstepSeasonsProps {
  readonly state: GameState;
  readonly world: World;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/** Each overlay and the season it belongs to. */
const OVERLAYS: readonly (readonly [season: Season, keyFor: (spriteKey: string) => string])[] = [
  ['winter', wreathKey],
  ['autumn', harvestKey],
];

/**
 * What the seasons bring to the houses' doors (island only): a wreath on every front door in
 * winter, a pumpkin and a gourd on every step in autumn.
 */
export function DoorstepSeasons({
  state,
  world,
  atlas,
  lighting,
}: DoorstepSeasonsProps): JSX.Element {
  const tile = ISLAND_CONFIG.map.tileSizePx;
  const batches = useMemo(() => {
    const houses = placeObjectSprites(
      world.objects,
      tile,
      (object) => objectSpriteKey(world, object, atlas),
      atlas.frame,
    );
    return OVERLAYS.flatMap(([season, keyFor]) =>
      [...houses]
        .filter(([key]) => atlas.has(keyFor(key)))
        .map(([key, instances]) => ({
          season,
          key: keyFor(key),
          instances: instances.map((i) => ({ ...i, z: i.z + DOORSTEP_Z_OFFSET })),
        })),
    );
  }, [world, tile, atlas]);
  const material = useMemo(() => createSpriteMaterial(atlas.texture, lighting), [atlas, lighting]);
  useEffect(() => () => material.dispose(), [material]);
  const groups = useRef<(Group | null)[]>([]);

  useFrame(() => {
    const season = seasonShown(seasonOf(state, ISLAND_CONFIG));
    batches.forEach((batch, i) => {
      const group = groups.current[i];
      if (group) group.visible = batch.season === season;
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
