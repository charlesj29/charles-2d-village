// The forest floor's part of the tilemap shader: under the trees the grass turns mossy, then dark, in
// dithered steps like the grass patches, and spots of sun fall through the leaves, swaying with them.
import { Vector3, type IUniform } from 'three';
import type { ISLAND_CONFIG } from '../core/config';
import type { SeaMood } from './seaMood';

export type ForestFloorSettings = (typeof ISLAND_CONFIG)['render']['forestFloor'];

export interface ForestUniforms {
  [uniform: string]: IUniform;
  uForestMossy: { value: number };
  uForestDark: { value: number };
  uForestMossShade: { value: Vector3 };
  uForestDarkShade: { value: Vector3 };
  uForestSpots: { value: Vector3 };
  uForestSpotLight: { value: Vector3 };
  /** 0..1: how much sun comes through, and how far round its spots have swayed (turns). */
  uForestSun: { value: number };
  uForestSway: { value: number };
}

export function createForestUniforms(settings: ForestFloorSettings): ForestUniforms {
  const { sunSpots } = settings;
  return {
    uForestMossy: { value: settings.mossy },
    uForestDark: { value: settings.dark },
    uForestMossShade: { value: new Vector3(...settings.mossShade) },
    uForestDarkShade: { value: new Vector3(...settings.darkShade) },
    uForestSpots: {
      value: new Vector3(sunSpots.gapPx, sunSpots.sizePx.min, sunSpots.sizePx.max),
    },
    uForestSpotLight: { value: new Vector3(...sunSpots.light) },
    uForestSun: { value: 0 },
    uForestSway: { value: 0 },
  };
}

/** Called once a frame. (With reduce motion on the spots barely drift, like the sea.) */
export function updateForest(
  uniforms: ForestUniforms,
  mood: SeaMood,
  deltaSeconds: number,
  settings: ForestFloorSettings,
): void {
  const turns = (deltaSeconds * mood.pace) / settings.sunSpots.swaySeconds;
  uniforms.uForestSway.value = (uniforms.uForestSway.value + turns) % 1;
  uniforms.uForestSun.value = mood.sun;
}

/** Goes after `SEA_SHADER` (its noise). Needs `bayer(pixel)`. */
export const FOREST_SHADER = /* glsl */ `
  uniform float uForestMossy;
  uniform float uForestDark;
  uniform vec3 uForestMossShade;
  uniform vec3 uForestDarkShade;
  uniform vec3 uForestSpots;
  uniform vec3 uForestSpotLight;
  uniform float uForestSun;
  uniform float uForestSway;
  const float FOREST_DITHER = 0.16;

  /** Whether the sun falls here between the leaves: loose round spots, a few together, never in rows. */
  bool inSunSpot(vec2 pixel) {
    vec2 cell = floor(pixel / uForestSpots.x);
    for (int y = -1; y <= 1; y++) {
      for (int x = -1; x <= 1; x++) {
        vec2 at = cell + vec2(float(x), float(y));
        float turn = (uForestSway + seaHash(at + 61.0)) * 6.2832;
        vec2 middle = (at + vec2(seaHash(at + 19.0), seaHash(at + 37.0))) * uForestSpots.x;
        middle += vec2(sin(turn) * 2.5, cos(turn) * 1.2);
        // (They come and go a little, and shrink as the sun gets weak.)
        float size = mix(uForestSpots.y, uForestSpots.z, seaHash(at + 83.0)) * uForestSun;
        size *= 0.85 + 0.15 * sin(turn + 1.7);
        float far = length((pixel + 0.5 - middle) * vec2(1.0, 1.45));
        if (seaHash(at + 97.0) < 0.6 && far + bayer(pixel) * 1.8 < size) return true;
      }
    }
    return false;
  }

  /** The ground this deep in the forest (0..1). */
  vec3 forestColour(vec3 colour, vec2 pixel, float deep, bool snowy) {
    float here = deep + bayer(pixel) * FOREST_DITHER + (seaNoise(pixel / 11.0 + 41.0) - 0.5) * 0.22;
    if (here < uForestMossy) return colour;
    if (uForestSun > 0.05 && inSunSpot(pixel)) return min(colour * (snowy ? vec3(1.02) : uForestSpotLight), 1.0);
    vec3 shade = here < uForestDark ? uForestMossShade : uForestDarkShade;
    // (Snow is only shaded, a little blue.)
    if (snowy) shade = mix(vec3(shade.g), vec3(1.0), vec3(0.35, 0.42, 0.55));
    return colour * shade;
  }
`;
