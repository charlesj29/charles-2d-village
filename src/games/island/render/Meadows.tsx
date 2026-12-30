import { useFrame } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef, type JSX } from 'react';
import { InstancedBufferAttribute, Object3D, type InstancedMesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { ISLAND_CONFIG } from '../core/config';
import { eventGround } from '../core/game/eventGround';
import { interpolatedPlayerPosition, seasonOf, type GameState } from '../core/game/gameState';
import { meadowTiles } from '../core/systems/meadows';
import { SEASONS } from '../core/systems/seasons';
import type { World } from '../core/world/world';
import { useIslandUiStore } from '../state';
import type { LightingUniforms } from './lighting';
import { createMeadowMaterial, type MeadowMaterial } from './meadowMaterial';
import { meadowBatches, meadowSpots, plantsOut, type MeadowBatch } from './meadowPlants';
import { createSpriteGeometry } from './spriteGeometry';
import { worldYFromMapPx } from './worldSpace';

interface MeadowsProps {
  readonly state: GameState;
  readonly world: World;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
  readonly windStrength: () => number;
}

/** All of a season's copies of one plant, in a single draw call. */
function PlantBatch({
  batch,
  atlas,
  material,
}: {
  readonly batch: MeadowBatch;
  readonly atlas: SpriteAtlas;
  readonly material: MeadowMaterial;
}): JSX.Element {
  const meshRef = useRef<InstancedMesh>(null);
  const geometry = useMemo(() => {
    const plant = createSpriteGeometry(atlas.frame(batch.key));
    plant.setAttribute('turnsAt', new InstancedBufferAttribute(batch.turnsAt, 1));
    return plant;
  }, [atlas, batch]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const placer = new Object3D();
    batch.instances.forEach(({ x, y, z }, i) => {
      placer.position.set(x, y, z);
      placer.updateMatrix();
      mesh.setMatrixAt(i, placer.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [batch]);
  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry, material, batch.instances.length]}
      frustumCulled={false}
    />
  );
}

/**
 * The flower meadows (island only): drifts of the season's wildflowers and tall grass on the open
 * lawns. The wind rolls over them, and they part where you walk.
 */
export function Meadows({
  state,
  world,
  atlas,
  lighting,
  windStrength,
}: MeadowsProps): JSX.Element {
  const settings = ISLAND_CONFIG.meadows;
  const bySeason = useMemo(() => {
    const tiles = meadowTiles(world, eventGround(state), settings);
    const spots = meadowSpots(tiles, settings, ISLAND_CONFIG.map.tileSizePx);
    const batches = meadowBatches(spots, SEASONS);
    return SEASONS.map((season) => ({
      season,
      batches: batches.filter((batch) => batch.season === season),
    }));
  }, [state, world, settings]);
  // (One material a season: each shows its own share of the plants.)
  const materials = useMemo(
    () => SEASONS.map(() => createMeadowMaterial(atlas.texture, lighting, settings)),
    [atlas, lighting, settings],
  );
  useEffect(() => () => materials.forEach((material) => material.dispose()), [materials]);

  useFrame(({ clock }) => {
    const now = seasonOf(state, ISLAND_CONFIG);
    const walker = interpolatedPlayerPosition(state);
    const calm = useIslandUiStore.getState().reduceMotion
      ? ISLAND_CONFIG.accessibility.calmFallFactor
      : 1;
    materials.forEach((material, i) => {
      const [from, to] = plantsOut(SEASONS[i] ?? 'summer', now);
      material.visible = to > from;
      const { uTime, uWind, uWalker, uOut } = material.uniforms;
      uTime.value = clock.elapsedTime;
      uWind.value = windStrength() * calm;
      uWalker.value.set(walker.x, worldYFromMapPx(walker.y));
      uOut.value.set(from, to);
    });
  });

  return (
    <group>
      {bySeason.map(({ season, batches }, i) => {
        const material = materials[i];
        return (
          material &&
          batches.map((batch) => (
            <PlantBatch
              key={`${season}:${batch.key}:${String(batch.instances.length)}`}
              batch={batch}
              atlas={atlas}
              material={material}
            />
          ))
        );
      })}
    </group>
  );
}
