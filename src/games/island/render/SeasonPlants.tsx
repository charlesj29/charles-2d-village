import { useFrame } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef, type JSX } from 'react';
import { InstancedBufferAttribute, Object3D, type InstancedMesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { ISLAND_CONFIG } from '../core/config';
import { interpolatedPlayerPosition, seasonOf, type GameState } from '../core/game/gameState';
import { SEASONS } from '../core/systems/seasons';
import { useIslandUiStore } from '../state';
import type { LightingUniforms } from './lighting';
import { createMeadowMaterial, type MeadowMaterial } from './meadowMaterial';
import { plantsOut, type PlantBatch } from './plantBatches';
import { createSpriteGeometry } from './spriteGeometry';
import { worldYFromMapPx } from './worldSpace';

interface SeasonPlantsProps {
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
  readonly windStrength: () => number;
  /** Every season's (keep the same array while nothing changes). */
  readonly batches: readonly PlantBatch[];
  /** How far they sway, and how near you must pass for them to lean out of your way (px). */
  readonly settings: { readonly swayPx: number; readonly brushPx: number };
}

/** All of a season's copies of one plant, in a single draw call. */
function PlantBatchMesh({
  batch,
  atlas,
  material,
}: {
  readonly batch: PlantBatch;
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

/** Plants that turn with the seasons: the wind rolls over them, and they part where you walk. */
export function SeasonPlants({
  state,
  atlas,
  lighting,
  windStrength,
  batches,
  settings,
}: SeasonPlantsProps): JSX.Element {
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
      {batches.map((batch) => {
        const material = materials[SEASONS.indexOf(batch.season)];
        return (
          material && (
            <PlantBatchMesh
              key={`${batch.key}:${String(batch.instances.length)}`}
              batch={batch}
              atlas={atlas}
              material={material}
            />
          )
        );
      })}
    </group>
  );
}
