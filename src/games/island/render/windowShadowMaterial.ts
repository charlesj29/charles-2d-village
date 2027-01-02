import { FrontSide, ShaderMaterial, type Texture } from 'three';
import type { LightingUniforms } from './lighting';

/** At most so many shadows at one house's windows. */
export const MOST_SHADOWS = 2;
/** Somebody out of sight. */
export const NOBODY = -999;
/** So near the door's middle there are its own pane and the wall lanterns: no shadow on those (px). */
const CLEAR_OF_DOOR_PX = 15;

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec2 vLocal;
  void main() {
    vUv = uv;
    vLocal = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// Only on the glass that shines (the house's `_lights` picture), and only while it does.
const FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D map;
  uniform float uLightsOn;
  uniform vec2 uDoor;
  uniform float uPeople[${String(MOST_SHADOWS)}];
  varying vec2 vUv;
  varying vec2 vLocal;
  bool shades(float middle) {
    float across = abs(floor(vLocal.x - uDoor.x - middle) + 0.5);
    float down = floor(uDoor.y - vLocal.y);
    if (down < 0.0) return false;
    if (down < 4.0) return across < (down < 1.0 ? 1.0 : 2.0);
    return across < (down < 5.0 ? 2.0 : 3.0);
  }
  void main() {
    if (uLightsOn < 0.5 || texture2D(map, vUv).a < 0.5) discard;
    if (abs(vLocal.x - uDoor.x) < ${CLEAR_OF_DOOR_PX.toFixed(1)}) discard;
    bool seen = false;
    for (int i = 0; i < ${String(MOST_SHADOWS)}; i++) seen = seen || shades(uPeople[i]);
    if (!seen) discard;
    gl_FragColor = vec4(0.56, 0.32, 0.14, 1.0);
  }
`;

export interface WindowShadowMaterial extends ShaderMaterial {
  uniforms: {
    map: { value: Texture };
    uLightsOn: { value: number };
    /** The front door's middle and the height of a head (px from the picture's middle, upwards). */
    uDoor: { value: readonly [x: number, y: number] };
    /** Where each stands (px right of the door), or `NOBODY`. */
    uPeople: { value: number[] };
  };
}

/** Warm brown shadows on a house's lit windows. */
export function createWindowShadowMaterial(
  atlasTexture: Texture,
  lighting: LightingUniforms,
  door: readonly [x: number, y: number],
): WindowShadowMaterial {
  return new ShaderMaterial({
    uniforms: {
      map: { value: atlasTexture },
      uLightsOn: lighting.uLightsOn,
      uDoor: { value: door },
      uPeople: { value: Array.from({ length: MOST_SHADOWS }, () => NOBODY) },
    },
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    side: FrontSide,
  }) as WindowShadowMaterial;
}
