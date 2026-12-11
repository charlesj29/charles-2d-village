import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { FESTIVAL_KEYS, FIREWORK_COLOURS, FIREWORK_FRAMES } from '../assets/paintFestival';
import { ISLAND_CONFIG } from '../core/config';
import { newYearTonight, villageTime, type GameState } from '../core/game/gameState';
import { newYearFireworks } from '../core/systems/newYear';
import { createLightingUniforms, DAYLIGHT } from './lighting';
import { burstPlace, REFLECTION_SQUASH } from './newYearSky';
import { createSpriteGeometry } from './spriteGeometry';
import { createSpriteMaterial, showAnimationFrameAt } from './spriteMaterial';
import { GROUND_DECAL_Z, worldYFromMapPx } from './worldSpace';

/** Over everything (as the festival's); the reflections lie on the water. */
const FIREWORK_Z = 45;
const REFLECTION_Z = GROUND_DECAL_Z;
/** More at once than at the festival: it's New Year. Each burst lasts this long (seconds). */
const BURSTS = 6;
const BURST_SECONDS = 1.3;
/** Up from the water for this long before it bursts (see `newYearSky` for where). */
const RISE_SECONDS = 0.55;
const ROCKET_FLICKER_SECONDS = 0.08;
/** The reflection is dimmed blue-grey by the dark lake. */
const REFLECTION_TINT = [0.45, 0.55, 0.8] as const;

interface NewYearFireworksProps {
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
}

/**
 * New Year by the lake: fireworks go up from the water one after another and burst over it, each
 * mirrored dimly in the lake below. They shine by themselves.
 */
export function NewYearFireworks({ state, atlas }: NewYearFireworksProps): JSX.Element {
  const tile = ISLAND_CONFIG.map.tileSizePx;
  const settings = ISLAND_CONFIG.newYear;
  const sky = state.newYearPlaces?.sky ?? [];
  const geometries = useMemo(
    () => ({
      bursts: Array.from({ length: FIREWORK_COLOURS * FIREWORK_FRAMES }, (_, i) =>
        createSpriteGeometry(
          atlas.frame(FESTIVAL_KEYS.firework(Math.floor(i / FIREWORK_FRAMES), i % FIREWORK_FRAMES)),
        ),
      ),
      rocket: createSpriteGeometry(atlas.frame(FESTIVAL_KEYS.rocket)),
    }),
    [atlas],
  );
  const lit = useMemo(() => createSpriteMaterial(atlas.texture, DAYLIGHT), [atlas]);
  const rocketMaterial = useMemo(() => createSpriteMaterial(atlas.texture, DAYLIGHT), [atlas]);
  const reflected = useMemo(() => {
    const light = createLightingUniforms();
    light.uTint.value.setRGB(...REFLECTION_TINT);
    return createSpriteMaterial(atlas.texture, light);
  }, [atlas]);
  useEffect(
    () => () => {
      geometries.rocket.dispose();
      geometries.bursts.forEach((g) => g.dispose());
    },
    [geometries],
  );
  useEffect(() => () => lit.dispose(), [lit]);
  useEffect(() => () => rocketMaterial.dispose(), [rocketMaterial]);
  useEffect(() => () => reflected.dispose(), [reflected]);
  const bursts = useRef<(Mesh | null)[]>([]);
  const mirrors = useRef<(Mesh | null)[]>([]);
  const rockets = useRef<(Mesh | null)[]>([]);

  useFrame(({ clock }) => {
    const going =
      sky.length > 0 &&
      newYearFireworks(
        newYearTonight(state, ISLAND_CONFIG),
        state.rainSense.raining,
        villageTime(state),
        settings,
      );
    const t = clock.elapsedTime;
    const every = settings.fireworkEverySeconds;
    showAnimationFrameAt(rocketMaterial, t, ROCKET_FLICKER_SECONDS, 2);
    for (let slot = 0; slot < BURSTS; slot++) {
      const mesh = bursts.current[slot];
      const mirror = mirrors.current[slot];
      const rocket = rockets.current[slot];
      if (!mesh || !mirror || !rocket) continue;
      const n = Math.floor(t / every) - slot;
      const age = t - n * every;
      const burstAge = age - RISE_SECONDS;
      rocket.visible = going && age < RISE_SECONDS;
      mesh.visible = going && burstAge >= 0 && burstAge < BURST_SECONDS;
      mirror.visible = mesh.visible;
      if (!rocket.visible && !mesh.visible) continue;
      const burst = burstPlace(n, sky, FIREWORK_COLOURS, tile);
      if (!burst) continue;
      if (rocket.visible) {
        const up = Math.round(burst.height * (age / RISE_SECONDS));
        rocket.position.set(burst.x, worldYFromMapPx(burst.water - up), FIREWORK_Z);
        continue;
      }
      const frame = Math.min(
        FIREWORK_FRAMES - 1,
        Math.floor((burstAge / BURST_SECONDS) * FIREWORK_FRAMES),
      );
      const geometry = geometries.bursts[burst.colour * FIREWORK_FRAMES + frame];
      if (geometry && mesh.geometry !== geometry) {
        mesh.geometry = geometry;
        mirror.geometry = geometry;
      }
      mesh.position.set(burst.x, worldYFromMapPx(burst.y), FIREWORK_Z);
      mirror.position.set(burst.x, worldYFromMapPx(burst.mirrorY), REFLECTION_Z);
    }
  });

  return (
    <group>
      {Array.from({ length: BURSTS }, (_, i) => (
        <group key={i}>
          <mesh
            ref={(mesh) => {
              mirrors.current[i] = mesh;
            }}
            geometry={geometries.bursts[0]}
            material={reflected}
            scale={[1, -REFLECTION_SQUASH, 1]}
            visible={false}
          />
          <mesh
            ref={(mesh) => {
              bursts.current[i] = mesh;
            }}
            geometry={geometries.bursts[0]}
            material={lit}
            visible={false}
          />
          <mesh
            ref={(mesh) => {
              rockets.current[i] = mesh;
            }}
            geometry={geometries.rocket}
            material={rocketMaterial}
            visible={false}
          />
        </group>
      ))}
    </group>
  );
}
