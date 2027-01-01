// Uniforms shared by every world material, so one update per frame relights
// the whole scene: the day/night tint, whether window lights are on, how the shadows fall, and where the
// lamps shine (`nightLight.ts`).
import { Color, Vector2 } from 'three';
import { NO_LIGHT, type LightMapUniforms, type LightSource } from './nightLight';

export interface LightingUniforms extends LightMapUniforms {
  readonly uTint: { value: Color };
  readonly uLightsOn: { value: number };
  /** How far the shadows stretch to the east (0: short, 1: as long as they get), and how strong they are. */
  readonly uShadowLength: { value: number };
  readonly uShadowStrength: { value: number };
  /** Every lamp, window and fire there is now (`useLightSources` adds them). */
  readonly sources: Set<LightSource>;
}

export function createLightingUniforms(): LightingUniforms {
  return {
    uTint: { value: new Color(1, 1, 1) },
    uLightsOn: { value: 0 },
    uShadowLength: { value: 0 },
    uShadowStrength: { value: 1 },
    uLight: { value: NO_LIGHT },
    uLightMapPx: { value: new Vector2(1, 1) },
    sources: new Set(),
  };
}

/** For materials made without shared lighting (e.g. in tests): always daylight. */
export const DAYLIGHT: LightingUniforms = createLightingUniforms();

/** The uniforms `LAMP_SHADER` reads, shared (not copied) with every other material. */
export function lampUniforms({
  uTint,
  uLight,
  uLightMapPx,
}: LightingUniforms): Pick<LightingUniforms, 'uTint' | 'uLight' | 'uLightMapPx'> {
  return { uTint, uLight, uLightMapPx };
}
