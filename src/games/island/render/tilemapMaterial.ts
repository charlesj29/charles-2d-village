import { FrontSide, ShaderMaterial, Vector2, Vector3, type Texture } from 'three';
import type { GrassPatchSettings } from './grassPatches';
import { DAYLIGHT, type LightingUniforms } from './lighting';
import { LAKE_PART, LAKE_SHADER, type LakeUniforms } from './lakeShader';
import { SEA_PART, SEA_SHADER, type SeaUniforms } from './seaShader';
import type { SpriteMaterial } from './spriteMaterial';

// Like the sprite shader (animated strips via uFrame, hard alpha), plus soft
// grass patches: grass quads (patchable = 1) are shaded (or sunlit) where the smoothed
// patch value, nudged by a 4×4 Bayer dither per art pixel, is above (or below) a threshold. The sea's quads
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
  uniform vec3 uShade;
  uniform float uSunny;
  uniform vec3 uSun;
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
  ${LAKE_SHADER}
  void main() {
    vec4 color = texture2D(map, vUv);
    if (color.a < 0.5) discard;
    if (vPatchable > 0.5) {
      // World y is negative downwards; texture row 0 is the top map row.
      float value = texture2D(uPatch, vec2(vWorld.x, -vWorld.y) / uMapSizePx).r;
      float edge = value + bayer(floor(vWorld)) * uSpread;
      // Snow is no warmer in the sun: only green and gold grass takes the sunny patches' colour.
      bool snowy = color.b > color.g * 0.9;
      if (edge > uThreshold) color.rgb *= snowy ? vec3(uShade.g) : uShade;
      else if (edge < uSunny && !snowy) color.rgb = min(color.rgb * uSun, 1.0);
    }
    vec3 lit = color.rgb * uTint;
    if (vSeaPart > ${LAKE_PART.edge.toFixed(1)} - 0.5) {
      // Only the beach's sand: the lake draws its own foam, along its own curves.
      if (color.b >= color.r) discard;
    } else if (vSeaPart > ${LAKE_PART.middle.toFixed(1)} - 0.5) {
      int shallows = vSeaPart > ${LAKE_PART.shallows.toFixed(1)} - 0.5 ? 1 : 0;
      lit = lakeColour(color.rgb, floor(vec2(vWorld.x, -vWorld.y)), shallows) * uTint;
    } else if (vSeaPart > ${SEA_PART.edge.toFixed(1)} - 0.5) lit = seaEdge(lit, color.rgb);
    else if (vSeaPart > ${SEA_PART.water.toFixed(1)} - 0.5) {
      lit = seaColour(color.rgb, floor(vec2(vWorld.x, -vWorld.y)), uTint);
    }
    gl_FragColor = vec4(lit, color.a);
  }
`;

export interface TilemapMaterial extends ShaderMaterial {
  uniforms: SpriteMaterial['uniforms'] &
    SeaUniforms &
    LakeUniforms & {
      uPatch: { value: Texture };
      uMapSizePx: { value: Vector2 };
      uThreshold: { value: number };
      uShade: { value: Vector3 };
      uSunny: { value: number };
      uSun: { value: Vector3 };
      uSpread: { value: number };
    };
}

export function createTilemapMaterial(
  atlasTexture: Texture,
  patchTexture: Texture,
  mapSizePx: { readonly width: number; readonly height: number },
  patches: GrassPatchSettings,
  water: SeaUniforms & LakeUniforms,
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
      uShade: { value: new Vector3(...patches.shade) },
      uSunny: { value: patches.sunny },
      uSun: { value: new Vector3(...patches.sun) },
      uSpread: { value: patches.ditherSpread },
      ...water,
    },
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    side: FrontSide,
  }) as TilemapMaterial;
}
