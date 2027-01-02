import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import { createRng } from '@/shared/engine/random';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { lightsKey } from '../assets/paintLights';
import { FRONT_DOORS } from '../assets/paintOpenDoors';
import { ISLAND_CONFIG } from '../core/config';
import type { GameState } from '../core/game/gameState';
import { atHome } from '../core/systems/doorways';
import type { World } from '../core/world/world';
import { frontDoors } from './frontDoors';
import type { LightingUniforms } from './lighting';
import { createSpriteGeometry } from './spriteGeometry';
import { homeLit } from './villageNight';
import { atTheDoor, stepWindowShadow, type WindowShadow } from './windowShadow';
import {
  createWindowShadowMaterial,
  MOST_SHADOWS,
  NOBODY,
  type WindowShadowMaterial,
} from './windowShadowMaterial';

/** Over the lit glass (+0.001), under what the seasons hang on the door. */
const SHADOW_Z_OFFSET = 0.0012;
/** The windows stand about this far to either side of the door (px). */
const WINDOW_X = 24;
/** Heads come just under the top of the door (px). */
const HEAD_BELOW_DOOR_TOP = 1;
/** You live alone, and the studio is only worked in: nobody else's shadow there. */
const YOURS: ReadonlySet<string> = new Set(['cabin', 'studio']);
/** After a hidden tab nobody leaps across the room. */
const LONGEST_FRAME = 0.1;
const SEED = 4711;

interface WindowShadowsProps {
  readonly state: GameState;
  readonly world: World;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
  readonly sceneTime: () => number;
}

interface Home {
  readonly key: string;
  readonly tile: number;
  readonly order: number | null;
  readonly geometry: ReturnType<typeof createSpriteGeometry>;
  readonly material: WindowShadowMaterial;
  readonly position: readonly [number, number, number];
  readonly people: WindowShadow[];
}

/** In the evening the shadows of those at home pass behind the lit windows, until the lamp goes out. */
export function WindowShadows({
  state,
  world,
  atlas,
  lighting,
  sceneTime,
}: WindowShadowsProps): JSX.Element {
  const homes = useMemo(
    (): Home[] =>
      frontDoors(world, atlas)
        .filter(({ key }) => !YOURS.has(key) && atlas.has(lightsKey(key)))
        .map(({ key, tile, order, middle, z }) => {
          const frame = atlas.frame(lightsKey(key));
          const painted = FRONT_DOORS[key];
          const door = [
            (painted?.x ?? 0) - frame.width / 2,
            frame.height / 2 - (painted?.top ?? 0) - HEAD_BELOW_DOOR_TOP,
          ] as const;
          return {
            key,
            tile,
            order,
            geometry: createSpriteGeometry(frame),
            material: createWindowShadowMaterial(atlas.texture, lighting, door),
            position: [middle.x, middle.y, z + SHADOW_Z_OFFSET],
            people: [],
          };
        }),
    [world, atlas, lighting],
  );
  useEffect(
    () => () => {
      for (const { geometry, material } of homes) {
        geometry.dispose();
        material.dispose();
      }
    },
    [homes],
  );
  const rng = useMemo(() => createRng(SEED), []);
  const meshes = useRef<(Mesh | null)[]>([]);
  const villageHomes = homes.filter(({ order }) => order !== null).length;

  useFrame((_, delta) => {
    const time = sceneTime();
    const on = lighting.uLightsOn.value >= 0.5;
    homes.forEach(({ key, tile, order, material, people }, i) => {
      const mesh = meshes.current[i];
      if (!mesh) return;
      const count = Math.min(atHome(state.doorways, tile), MOST_SHADOWS);
      people.length = Math.min(people.length, count);
      while (people.length < count) people.push(atTheDoor());
      mesh.visible = on && count > 0 && homeLit(key, time, order, villageHomes, ISLAND_CONFIG);
      if (!mesh.visible) return;
      for (const person of people) {
        stepWindowShadow(
          person,
          WINDOW_X,
          Math.min(delta, LONGEST_FRAME),
          rng,
          ISLAND_CONFIG.homeLife,
        );
      }
      for (let n = 0; n < MOST_SHADOWS; n++) {
        material.uniforms.uPeople.value[n] = Math.round(people[n]?.x ?? NOBODY);
      }
    });
  });

  return (
    <group>
      {homes.map(({ key, geometry, material, position }, i) => (
        <mesh
          key={`${key}:${String(i)}`}
          ref={(mesh) => {
            meshes.current[i] = mesh;
          }}
          geometry={geometry}
          material={material}
          position={position}
          visible={false}
        />
      ))}
    </group>
  );
}
