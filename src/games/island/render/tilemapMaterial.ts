import { FrontSide, ShaderMaterial, Vector2, type Texture } from 'three';
import type { GrassPatchSettings } from './grassPatches';
import { DAYLIGHT, type LightingUniforms } from './lighting';
import { SEA_PART, SEA_SHADER, type SeaUniforms } from './seaShader';
import type { SpriteMaterial } from './spriteMaterial';

// Like the sprite shader (animated strips via uFrame, hard alpha), plus soft
// grass patches: grass quads (patchable = 1) are shaded where the smoothed
// patch value, nudged by a 4×4 Bayer dither per art pixel, passes a threshold. The sea's quads
// (seaPart) get their colours and waves from `seaShader.ts`.
const VERTEX_SHADER = /* glsl */ `
  attribute float animStride;
  attribute float patchable;
  attribute float seaPart;
  uniform float uFrame;
  varying vec2 vUv;
  varying vec2 vWorld;
  varying float vPatchable;
  varying float vSeaPart;
  void main() {
    vUv = uv + vec2(animStride * uFrame, 0.0);
    vWorld = position.xy;
    vPatchable = patchable;
    vSeaPart = seaPart;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D map;
  uniform sampler2D uPatch;
  uniform vec2 uMapSizePx;
  uniform float uThreshold;
  uniform float uShade;
  uniform float uSpread;
  uniform vec3 uTint;
  varying vec2 vUv;
  varying vec2 vWorld;
  varying float vPatchable;
  varying float vSeaPart;
  const float BAYER[16] = float[16](
    0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0,
    3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0
  );
  float bayer(vec2 pixel) {
    int index = int(mod(pixel.x, 4.0)) + int(mod(pixel.y, 4.0)) * 4;
    return (BAYER[index] + 0.5) / 16.0 - 0.5;
  }
  ${SEA_SHADER}
  void main() {
    vec4 color = texture2D(map, vUv);
    if (color.a < 0.5) discard;
    if (vPatchable > 0.5) {
      // World y is negative downwards; texture row 0 is the top map row.
      float value = texture2D(uPatch, vec2(vWorld.x, -vWorld.y) / uMapSizePx).r;
      if (value + bayer(floor(vWorld)) * uSpread > uThreshold) color.rgb *= uShade;
    }
    vec3 lit = color.rgb * uTint;
    if (vSeaPart > ${SEA_PART.edge.toFixed(1)} - 0.5) lit = seaEdge(lit, color.rgb);
    else if (vSeaPart > ${SEA_PART.water.toFixed(1)} - 0.5) {
      lit = seaColour(color.rgb, floor(vec2(vWorld.x, -vWorld.y)), uTint);
    }
    gl_FragColor = vec4(lit, color.a);
  }
`;

export interface TilemapMaterial extends ShaderMaterial {
  uniforms: SpriteMaterial['uniforms'] &
    SeaUniforms & {
      uPatch: { value: Texture };
      uMapSizePx: { value: Vector2 };
      uThreshold: { value: number };
      uShade: { value: number };
      uSpread: { value: number };
    };
}

export function createTilemapMaterial(
  atlasTexture: Texture,
  patchTexture: Texture,
  mapSizePx: { readonly width: number; readonly height: number },
  patches: GrassPatchSettings,
  sea: SeaUniforms,
  lighting: LightingUniforms = DAYLIGHT,
): TilemapMaterial {
  return new ShaderMaterial({
    uniforms: {
      map: { value: atlasTexture },
      uFrame: { value: 0 },
      uTint: lighting.uTint,
      uLightsOn: lighting.uLightsOn,
      uPatch: { value: patchTexture },
      uMapSizePx: { value: new Vector2(mapSizePx.width, mapSizePx.height) },
      uThreshold: { value: patches.threshold },
      uShade: { value: patches.shade },
      uSpread: { value: patches.ditherSpread },
      ...sea,
    },
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    side: FrontSide,
  }) as TilemapMaterial;
}
