import { FrontSide, ShaderMaterial, type Texture } from 'three';
import { lampUniforms, type LightingUniforms } from './lighting';
import { MIRROR_UNIFORMS, MIRROR_VERTEX_SHADER } from './mirrorShader';
import { LAMP_SHADER } from './nightLight';

// Plants in the breeze: like the sprite shader, but the top edge of each quad
// leans with the wind while the bottom edge stays rooted, so the sprite shears
// gently (trunks stay put, crowns sway). Each instance gets its own rhythm from
// where it stands. Hard alpha and the day/night tint, as for every sprite.
const VERTEX_SHADER = /* glsl */ `
  attribute float animStride;
  uniform float uFrame;
  uniform float uTime;
  uniform float uWind;
  uniform float uSwayPx;
  varying vec2 vUv;
  varying vec2 vWorld;
  ${MIRROR_VERTEX_SHADER}
  void main() {
    vUv = uv + vec2(animStride * uFrame, 0.0);
    vec4 local = vec4(position, 1.0);
    float phase = 0.0;
    #ifdef USE_INSTANCING
      phase = instanceMatrix[3].x * 0.045 + instanceMatrix[3].y * 0.031;
    #endif
    float top = step(0.0, position.y);
    // A slow swell of gusts over a gentle sway.
    float gust = 0.65 + 0.35 * sin(uTime * 0.37 + phase * 0.5);
    local.x += top * uSwayPx * uWind * gust * sin(uTime * 1.7 + phase);
    vec4 middle = vec4(0.0, 0.0, 0.0, 1.0);
    #ifdef USE_INSTANCING
      local = instanceMatrix * local;
      middle = instanceMatrix * middle;
    #endif
    vWorld = (modelMatrix * local).xy;
    gl_Position = onScreen(local, middle);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D map;
  varying vec2 vUv;
  varying vec2 vWorld;
  varying float vShows;
  ${LAMP_SHADER}
  void main() {
    vec4 color = texture2D(map, vUv);
    if (color.a < 0.5) discard;
    gl_FragColor = vec4(color.rgb * lampTint(vWorld), color.a * vShows);
  }
`;

export interface SwayMaterial extends ShaderMaterial {
  uniforms: {
    map: { value: Texture };
    uFrame: { value: number };
    uLightsOn: { value: number };
    uTime: { value: number };
    uWind: { value: number };
    uSwayPx: { value: number };
  } & ReturnType<typeof lampUniforms>;
}

export function createSwayMaterial(
  atlasTexture: Texture,
  lighting: LightingUniforms,
  swayPx: number,
): SwayMaterial {
  return new ShaderMaterial({
    uniforms: {
      map: { value: atlasTexture },
      uFrame: { value: 0 },
      ...lampUniforms(lighting),
      uLightsOn: lighting.uLightsOn,
      uTime: { value: 0 },
      uWind: { value: 0 },
      uSwayPx: { value: swayPx },
      ...MIRROR_UNIFORMS,
    },
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    side: FrontSide,
  }) as SwayMaterial;
}

/** Moves the breeze on: the clock and how strong the wind is now. */
export function setBreeze(material: SwayMaterial, seconds: number, wind: number): void {
  material.uniforms.uTime.value = seconds;
  material.uniforms.uWind.value = wind;
}

/** Sprites that sway: trees, bushes and grass tufts (any of their variants). */
export function isSwayingSprite(key: string): boolean {
  return key.startsWith('tree_') || key.startsWith('bush') || key.startsWith('grass_tuft');
}
