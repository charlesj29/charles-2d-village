import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import { Object3D, type InstancedMesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { FOOTPRINT_FRAME_COUNT, PAW_PRINT_KEY } from '../assets/paintFootprints';
import { ISLAND_CONFIG } from '../core/config';
import type { GameState } from '../core/game/gameState';
import { printAge } from '../core/systems/foxTracks';
import { printFrame } from './footprints';
import type { LightingUniforms } from './lighting';
import { createSpriteGeometry } from './spriteGeometry';
import { createSpriteMaterial, setAnimationFrame } from './spriteMaterial';
import { SEASON_GROUND_Z, worldYFromMapPx } from './worldSpace';

interface FoxTrailProps {
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/** One batch per stage of filling in (fresh, older, faint). */
const STAGES = Array.from({ length: FOOTPRINT_FRAME_COUNT }, (_, frame) => frame);

/**
 * The fox's paw prints in the snow: they lead from the tree it came out from, round the village and
 * away, and are still there in the morning (unless it has snowed). Set out anew only when a print
 * is made or fills in some more.
 */
export function FoxTrail({ state, atlas, lighting }: FoxTrailProps): JSX.Element {
  const { max, fadeSeconds } = ISLAND_CONFIG.fox.tracks;
  const size = atlas.frame(PAW_PRINT_KEY);
  const geometry = useMemo(() => createSpriteGeometry(size), [size]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const materials = useMemo(
    () =>
      STAGES.map((frame) => {
        const material = createSpriteMaterial(atlas.texture, lighting);
        setAnimationFrame(material, frame);
        return material;
      }),
    [atlas, lighting],
  );
  useEffect(() => () => materials.forEach((m) => m.dispose()), [materials]);
  const meshes = useRef<(InstancedMesh | null)[]>([]);
  const placer = useMemo(() => new Object3D(), []);
  // What the batches show now ('' : nothing yet, or they were just made anew).
  const shown = useRef('');
  useEffect(() => {
    shown.current = '';
  }, [state, geometry, materials]);

  useFrame(() => {
    const { foxTracks } = state;
    const frames = foxTracks.prints.map((print) =>
      printFrame(printAge(foxTracks, print), fadeSeconds, FOOTPRINT_FRAME_COUNT),
    );
    // (Prints only ever get older, in the order they were made: the counts say it all.)
    const look = [
      foxTracks.made,
      ...STAGES.map((stage) => frames.filter((frame) => frame === stage).length),
    ].join();
    if (look === shown.current) return;
    shown.current = look;
    STAGES.forEach((stage) => {
      const mesh = meshes.current[stage];
      if (!mesh) return;
      let count = 0;
      foxTracks.prints.forEach((print, p) => {
        if (frames[p] !== stage) return;
        // (The sprite is placed by its middle: half a pixel along, for an odd size.)
        placer.position.set(
          print.x - Math.floor(size.width / 2) + size.width / 2,
          worldYFromMapPx(print.y - Math.floor(size.height / 2) + size.height / 2),
          SEASON_GROUND_Z,
        );
        placer.updateMatrix();
        mesh.setMatrixAt(count, placer.matrix);
        count += 1;
      });
      mesh.count = count;
      mesh.visible = count > 0;
      mesh.instanceMatrix.needsUpdate = true;
    });
  });

  return (
    <group>
      {STAGES.map((stage) => (
        <instancedMesh
          key={stage}
          ref={(mesh) => {
            meshes.current[stage] = mesh;
          }}
          args={[geometry, materials[stage], max]}
          visible={false}
          // The trail can run right across the village.
          frustumCulled={false}
        />
      ))}
    </group>
  );
}
