import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { BEE_FRAME_COUNT, ORCHARD_KEYS } from '../assets/paintOrchard';
import { ISLAND_CONFIG } from '../core/config';
import { seasonOf, type GameState } from '../core/game/gameState';
import { applesRipe } from '../core/game/orchardLife';
import { beeKeepsOut, beePose, beesOut, createBees } from '../core/systems/bees';
import { seasonShown } from '../core/systems/seasons';
import type { World } from '../core/world/world';
import type { LightingUniforms } from './lighting';
import { createSpriteGeometry } from './spriteGeometry';
import { createSpriteMaterial, setAnimationFrame } from './spriteMaterial';
import { useIslandUiStore } from '../state';
import { standingSpriteZ, worldYFromMapPx } from './worldSpace';

/** The basket stands against its tree's trunk, on the right (from the trunk tile's left, map px). */
const BASKET_X_PX = 11;
/** Wing beats a second. */
const BEATS_PER_SECOND = 14;

interface OrchardLifeProps {
  readonly world: World;
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/** What comes and goes in the orchard: the bees by day in spring and summer, and in autumn a basket. */
export function OrchardLife({ world, state, atlas, lighting }: OrchardLifeProps): JSX.Element {
  const tile = ISLAND_CONFIG.map.tileSizePx;
  const bees = useMemo(() => createBees(world, ISLAND_CONFIG.orchard, tile), [world, tile]);
  const beeFrame = atlas.frame(ORCHARD_KEYS.bee);
  const basketFrame = atlas.frame(ORCHARD_KEYS.basket);
  const geometries = useMemo(
    () => ({ bee: createSpriteGeometry(beeFrame), basket: createSpriteGeometry(basketFrame) }),
    [beeFrame, basketFrame],
  );
  const materials = useMemo(
    () => ({
      bee: createSpriteMaterial(atlas.texture, lighting),
      basket: createSpriteMaterial(atlas.texture, lighting),
    }),
    [atlas, lighting],
  );
  useEffect(
    () => () => {
      geometries.bee.dispose();
      geometries.basket.dispose();
    },
    [geometries],
  );
  useEffect(
    () => () => {
      materials.bee.dispose();
      materials.basket.dispose();
    },
    [materials],
  );
  // By the first tree of the front row, the last one planted: nothing stands before it.
  const tree = useMemo(() => world.objects.filter((o) => o.kind === 'tree_apple').at(-1), [world]);
  const meshes = useRef<(Mesh | null)[]>([]);
  const about = useRef<boolean[]>([]);
  const basket = useRef<Mesh>(null);

  useFrame(({ clock }) => {
    const season = seasonShown(seasonOf(state, ISLAND_CONFIG));
    if (basket.current) basket.current.visible = applesRipe(season);
    const out = beesOut(season, state.timeOfDay, state.rainSense.raining);
    const seconds = clock.elapsedTime;
    const still = useIslandUiStore.getState().reduceMotion;
    setAnimationFrame(
      materials.bee,
      still ? 0 : Math.floor(seconds * BEATS_PER_SECOND) % BEE_FRAME_COUNT,
    );
    bees.forEach((bee, i) => {
      const mesh = meshes.current[i];
      if (!mesh) return;
      const pose = beePose(bee, seconds, ISLAND_CONFIG.orchard);
      const flying = beeKeepsOut(about.current[i] ?? null, out, pose === null);
      about.current[i] = flying;
      mesh.visible = flying && pose !== null;
      if (!pose || !flying) return;
      const top = Math.round(pose.groundY - pose.lift);
      mesh.position.set(
        Math.round(pose.x) + 0.5,
        worldYFromMapPx(top) - beeFrame.height / 2,
        standingSpriteZ(Math.round(pose.groundY)),
      );
    });
  });

  return (
    <group>
      {bees.map((_, i) => (
        <mesh
          key={i}
          visible={false}
          ref={(mesh) => {
            meshes.current[i] = mesh;
          }}
          geometry={geometries.bee}
          material={materials.bee}
        />
      ))}
      {tree && (
        <mesh
          ref={basket}
          visible={false}
          geometry={geometries.basket}
          material={materials.basket}
          position={[
            tree.x * tile + BASKET_X_PX + basketFrame.width / 2,
            worldYFromMapPx((tree.y + 1) * tile + 1) + basketFrame.height / 2,
            standingSpriteZ((tree.y + 1) * tile + 1),
          ]}
        />
      )}
    </group>
  );
}
