import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { Color, type Scene } from 'three';
import { approach } from '@/shared/engine/math';
import { ISLAND_CONFIG } from '../core/config';
import { seasonOf, type GameState } from '../core/game/gameState';
import { shownTime, targetLighting } from '../core/systems/dayNight';
import { shadowsAt, type ShadowLook } from '../core/systems/longShadows';
import { winterAmount, winterTint } from '../core/systems/seasons';
import { flashLight } from '../core/systems/thunder';
import { rainyTint } from '../core/systems/weather';
import { useIslandUiStore } from '../state';
import type { LightingUniforms } from './lighting';
import { weatherMotion } from './weatherMotion';

/** Lightning is a cold white: a touch more blue. */
const FLASH_BLUE = 1.15;
/** Rooms are lit by lamps and windows: short shadows, always there. */
const INDOOR_SHADOWS: ShadowLook = { length: 0, strength: 1 };

interface DayNightLightingProps {
  readonly state: GameState;
  readonly lighting: LightingUniforms;
  /** The sea colour beyond the map, tinted along with everything else. */
  readonly background: string;
}

/** Writes the eased light into the shared uniforms and tints the background (per frame). */
function applyLight(
  lighting: LightingUniforms,
  scene: Scene,
  base: Color,
  tinted: Color,
  [r = 1, g = 1, b = 1, lights = 0, length = 0, strength = 1]: readonly number[],
): void {
  lighting.uTint.value.setRGB(r, g, b);
  lighting.uLightsOn.value = lights;
  lighting.uShadowLength.value = length;
  lighting.uShadowStrength.value = strength;
  tinted.setRGB(base.r * r, base.g * g, base.b * b);
  scene.background = tinted;
}

/**
 * Relights the scene every frame from the game clock and the day/night mode:
 * eases the shared tint towards the target (so switching modes fades instead
 * of snapping) and switches window lights. Renders nothing.
 */
export function DayNightLighting({ state, lighting, background }: DayNightLightingProps): null {
  const current = useRef<number[] | null>(null);
  const base = useRef(new Color(background));
  const tinted = useRef(new Color());

  useFrame(({ scene }, deltaSeconds) => {
    const mode = useIslandUiStore.getState().dayNightMode;
    const indoor = state.world.indoor === true;
    const target = targetLighting(mode, state.timeOfDay, indoor);
    // Rain greys the daylight outdoors and winter cools it (rooms keep their lamplight).
    const tint = indoor
      ? target.tint
      : winterTint(
          rainyTint(target.tint, state.weather.intensity, ISLAND_CONFIG.weather),
          winterAmount(seasonOf(state, ISLAND_CONFIG)),
          ISLAND_CONFIG.seasons.winterLight,
        );
    const { length, strength } = indoor
      ? INDOOR_SHADOWS
      : shadowsAt(
          shownTime(mode, state.timeOfDay),
          state.weather.intensity,
          ISLAND_CONFIG.goldenHour,
        );
    const goal = [...tint, target.lights, length, strength];
    // Start at the right light; afterwards ease towards it.
    const now = (current.current ??= goal);
    const sharpness = ISLAND_CONFIG.dayNight.transitionSharpness;
    for (let i = 0; i < now.length; i++) {
      now[i] = approach(now[i] ?? 0, goal[i] ?? 0, sharpness, deltaSeconds);
    }
    // A storm's far-off lightning lightens everything outdoors for a moment (not eased: a flicker;
    // none with reduce motion on, in the Accessibility panel).
    const calm = weatherMotion(
      useIslandUiStore.getState().reduceMotion,
      ISLAND_CONFIG.accessibility,
    );
    const flash = indoor
      ? 0
      : flashLight(state.thunder.flashAge, ISLAND_CONFIG.thunder) *
        ISLAND_CONFIG.thunder.flashStrength *
        calm.flash;
    const [r = 1, g = 1, b = 1, ...rest] = now;
    applyLight(lighting, scene, base.current, tinted.current, [
      r + flash,
      g + flash,
      b + flash * FLASH_BLUE,
      ...rest,
    ]);
  });
  return null;
}
