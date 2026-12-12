// Uniforms shared by every world material, so one update per frame relights
// the whole scene: the day/night tint, whether window lights are on, and how the shadows fall.
import { Color } from 'three';

export interface LightingUniforms {
  readonly uTint: { value: Color };
  readonly uLightsOn: { value: number };
  /** How far the shadows stretch to the east (0: short, 1: as long as they get), and how strong they are. */
  readonly uShadowLength: { value: number };
  readonly uShadowStrength: { value: number };
}

export function createLightingUniforms(): LightingUniforms {
  return {
    uTint: { value: new Color(1, 1, 1) },
    uLightsOn: { value: 0 },
    uShadowLength: { value: 0 },
    uShadowStrength: { value: 1 },
  };
}

/** For materials made without shared lighting (e.g. in tests): always daylight. */
export const DAYLIGHT: LightingUniforms = createLightingUniforms();
