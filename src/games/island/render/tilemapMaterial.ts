import { FrontSide, ShaderMaterial, Vector2, Vector3, type Texture } from 'three';
import type { GrassPatchSettings } from './grassPatches';
import { DAYLIGHT, lampUniforms, type LightingUniforms } from './lighting';
import { LAMP_SHADER } from './nightLight';
import { GROUND_PART, GROUND_SHADER, type GroundUniforms } from './groundShader';
import { FOREST_SHADER, type ForestUniforms } from './forestShader';
import { LAKE_PART, LAKE_SHADER, type LakeUniforms } from './lakeShader';
import { SEA_PART, SEA_SHADER, type SeaUniforms } from './seaShader';
import type { SpriteMaterial } from './spriteMaterial';

// Like the sprite shader (animated strips via uFrame, hard alpha), plus soft
// grass patches: grass quads (patchable = 1) are shaded (or sunlit) where the smoothed
// patch value, nudged by a 4×4 Bayer dither per art pixel, is above (or below) a threshold. What a quad
// is (`part`) decides the rest: the sea's colours and waves are `seaShader.ts`'s, the lake's
// `lakeShader.ts`'s, and `groundShader.ts` cuts sand, paths and grass along their outlines.
const VERTEX_SHADER = /* glsl */ `
  attribute float animStride;
  attribute float patchable;
  attribute float part;
  uniform float uFrame;
  varying vec2 vUv;
  varying vec2 vWorld;
  varying float vPatchable;
  varying float vPart;
  void main() {
    vUv = uv + vec2(animStride * uFrame, 0.0);
    vWorld = position.xy;
    vPatchable = patchable;
    vPart = part;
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
  varying vec2 vUv;
  varying vec2 vWorld;
  varying float vPatchable;
  varying float vPart;
  const float BAYER[16] = float[16](
    0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0,
    3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0
  );
  float bayer(vec2 pixel) {
    int index = int(mod(pixel.x, 4.0)) + int(mod(pixel.y, 4.0)) * 4;
    return (BAYER[index] + 0.5) / 16.0 - 0.5;
  }
  ${LAMP_SHADER}
  ${SEA_SHADER}
  ${FOREST_SHADER}
  ${LAKE_SHADER}
  ${GROUND_SHADER}
  void main() {
    vec4 color = texture2D(map, vUv);
    if (color.a < 0.5) discard;
    if (vPatchable > 0.5) {
      // World y is negative downwards; texture row 0 is the top map row.
      vec2 patches = texture2D(uPatch, vec2(vWorld.x, -vWorld.y) / uMapSizePx).rg;
      float value = patches.r;
      float edge = value + bayer(floor(vWorld)) * uSpread;
      // Snow is no warmer in the sun: only green and gold grass takes the sunny patches' colour.
      bool snowy = color.b > color.g * 0.9;
      if (edge > uThreshold) color.rgb *= snowy ? vec3(uShade.g) : uShade;
      else if (edge < uSunny && !snowy) color.rgb = min(color.rgb * uSun, 1.0);
      if (patches.g > 0.05) {
        color.rgb = forestColour(color.rgb, floor(vec2(vWorld.x, -vWorld.y)), patches.g, snowy);
      }
    }
    vec3 tint = lampTintOnGround(vWorld);
    vec3 lit = color.rgb * tint;
    vec2 pixel = floor(vec2(vWorld.x, -vWorld.y));
    if (vPart > ${GROUND_PART.sand.toFixed(1)} - 0.5) lit = onTheGround(color.rgb, pixel, vPart) * tint;
    else if (vPart > ${LAKE_PART.middle.toFixed(1)} - 0.5) {
      int shallows = vPart > ${LAKE_PART.shallows.toFixed(1)} - 0.5 ? 1 : 0;
      float off = lakeOff(pixel);
      // (Its beach shows from below.)
      if (off < 0.0) discard;
      lit = onTheLake(lakeColour(color.rgb, pixel, shallows, off) * tint, pixel, off);
    } else if (vPart > ${SEA_PART.water.toFixed(1)} - 0.5) lit = seaColour(color.rgb, pixel, tint);
    gl_FragColor = vec4(lit, color.a);
  }
`;

export interface TilemapMaterial extends ShaderMaterial {
  uniforms: SpriteMaterial['uniforms'] &
    SeaUniforms &
    LakeUniforms &
    GroundUniforms &
    ForestUniforms & {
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
  ground: SeaUniforms & LakeUniforms & GroundUniforms & ForestUniforms,
  lighting: LightingUniforms = DAYLIGHT,
): TilemapMaterial {
  return new ShaderMaterial({
    uniforms: {
      map: { value: atlasTexture },
      uFrame: { value: 0 },
      ...lampUniforms(lighting),
      uLightsOn: lighting.uLightsOn,
      uPatch: { value: patchTexture },
      uMapSizePx: { value: new Vector2(mapSizePx.width, mapSizePx.height) },
      uThreshold: { value: patches.threshold },
      uShade: { value: new Vector3(...patches.shade) },
      uSunny: { value: patches.sunny },
      uSun: { value: new Vector3(...patches.sun) },
      uSpread: { value: patches.ditherSpread },
      ...ground,
    },
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    side: FrontSide,
  }) as TilemapMaterial;
}
