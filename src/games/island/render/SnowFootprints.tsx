import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { FOOTPRINT_FRAME_COUNT, FOOTPRINT_KEYS } from '../assets/paintFootprints';
import { ISLAND_CONFIG } from '../core/config';
import { onIsland, seasonOf, snowingSeason, type GameState } from '../core/game/gameState';
import { winterAmount } from '../core/systems/seasons';
import { takesPrints } from '../core/world/snowGround';
import { printFrame, stepPrint, type Footprint } from './footprints';
import type { LightingUniforms } from './lighting';
import { placeTopLeft } from './rodPose';
import { createSpriteGeometry } from './spriteGeometry';
import { createSpriteMaterial, setAnimationFrame } from './spriteMaterial';
import { SEASON_GROUND_Z } from './worldSpace';

interface SnowFootprintsProps {
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/**
 * Your footprints in the snow (island, deep winter): each step on the snowy grass leaves a print
 * that fills in again over time, sooner while it snows. Renders a fixed pool of prints.
 */
export function SnowFootprints({ state, atlas, lighting }: SnowFootprintsProps): JSX.Element {
  const settings = ISLAND_CONFIG.footprints;
  const tile = ISLAND_CONFIG.map.tileSizePx;
  const frames = useMemo(
    () => ({
      along: atlas.frame(FOOTPRINT_KEYS.along),
      across: atlas.frame(FOOTPRINT_KEYS.across),
    }),
    [atlas],
  );
  const geometries = useMemo(
    () => ({
      along: createSpriteGeometry(frames.along),
      across: createSpriteGeometry(frames.across),
    }),
    [frames],
  );
  // One material per frame (fresh, older, faint): each print picks the one for its age.
  const materials = useMemo(
    () =>
      Array.from({ length: FOOTPRINT_FRAME_COUNT }, (_, frame) => {
        const material = createSpriteMaterial(atlas.texture, lighting);
        setAnimationFrame(material, frame);
        return material;
      }),
    [atlas, lighting],
  );
  useEffect(
    () => () => {
      geometries.along.dispose();
      geometries.across.dispose();
    },
    [geometries],
  );
  useEffect(() => () => materials.forEach((m) => m.dispose()), [materials]);
  const prints = useRef<Footprint[]>([]);
  const heard = useRef(state.player.footfalls);
  const meshes = useRef<(Mesh | null)[]>([]);

  useFrame((_, deltaSeconds) => {
    const { player } = state;
    const island = onIsland(state);
    const deepWinter = winterAmount(seasonOf(state, ISLAND_CONFIG)) >= settings.fromWinter;
    // Fresh snow fills them in sooner (as hard as it is snowing).
    const snowfall = snowingSeason(state, ISLAND_CONFIG) ? state.weather.intensity : 0;
    const rate = 1 + (settings.snowingFadeFactor - 1) * snowfall;
    // (Once the thaw comes, the snow and its prints go.)
    const list = deepWinter ? prints.current : [];
    for (const print of list) print.age += deltaSeconds * rate;
    prints.current = list.filter((print) => print.age < settings.fadeSeconds);
    if (player.footfalls !== heard.current) {
      heard.current = player.footfalls;
      if (island && deepWinter && takesPrints(state.world, player.x, player.y, tile)) {
        prints.current.push(
          stepPrint(player.x, player.y, player.facing, player.footfalls, settings.feetApartPx),
        );
        if (prints.current.length > settings.max) prints.current.shift();
      }
    }
    meshes.current.forEach((mesh, i) => {
      if (!mesh) return;
      const print = prints.current[i];
      const frame = print
        ? printFrame(print.age, settings.fadeSeconds, FOOTPRINT_FRAME_COUNT)
        : null;
      mesh.visible = island && print !== undefined && frame !== null;
      if (!print || frame === null) return;
      const size = print.along ? frames.along : frames.across;
      mesh.geometry = print.along ? geometries.along : geometries.across;
      mesh.material = materials[frame] ?? materials[0] ?? mesh.material;
      placeTopLeft(
        mesh,
        size,
        print.x - Math.floor(size.width / 2),
        print.y - Math.floor(size.height / 2),
        SEASON_GROUND_Z,
      );
    });
  });

  return (
    <group>
      {Array.from({ length: settings.max }, (_, i) => (
        <mesh
          key={i}
          ref={(mesh) => {
            meshes.current[i] = mesh;
          }}
          geometry={geometries.along}
          material={materials[0]}
          visible={false}
        />
      ))}
    </group>
  );
}
