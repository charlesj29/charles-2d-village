import { FrontSide, ShaderMaterial, Vector2, type Texture } from 'three';
import { lampUniforms, type LightingUniforms } from './lighting';
import { MIRROR_UNIFORMS, MIRROR_VERTEX_SHADER } from './mirrorShader';
import { LAMP_SHADER } from './nightLight';

// The meadows' plants: like the trees' sway (rooted at the bottom edge, the top leaning with the
// wind), but the wind runs over a drift in waves, the tops lean out of the way of whoever walks
// through, and each plant shows only while its season's turn lasts (`uOut`).
const VERTEX_SHADER = /* glsl */ `
  attribute float turnsAt;
  uniform float uTime;
  uniform float uWind;
  uniform float uSwayPx;
  uniform vec2 uWalker;
  uniform float uBrushPx;
  uniform vec2 uOut;
  varying vec2 vUv;
  varying vec2 vWorld;
  ${MIRROR_VERTEX_SHADER}
  void main() {
    vUv = uv;
    if (turnsAt < uOut.x || turnsAt >= uOut.y) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    vec4 local = vec4(position, 1.0);
    float top = step(0.0, position.y);
    vec2 middle = instanceMatrix[3].xy;
    vec2 foot = vec2(middle.x, middle.y - abs(position.y));
    // Gusts roll across the lawn from the west.
    float gust = 0.5 + 0.5 * sin(uTime * 0.8 - foot.x * 0.022 + foot.y * 0.009);
    float shiver = 0.35 * sin(uTime * 2.3 + turnsAt * 6.28);
    float lean = uSwayPx * uWind * (gust * 1.4 - 0.4 + shiver);
    vec2 away = foot - uWalker;
    // (Seen from above at a slant: less far up and down than across.)
    float near = 1.0 - clamp(length(away * vec2(1.0, 1.5)) / uBrushPx, 0.0, 1.0);
    lean += (away.x < 0.0 ? -1.0 : 1.0) * near * 5.0;
    local.x += top * lean;
    local.y -= top * near * 2.0;
    vec4 placed = instanceMatrix * local;
    vWorld = (modelMatrix * placed).xy;
    gl_Position = onScreen(placed, vec4(middle, 0.0, 1.0));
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

export interface MeadowMaterial extends ShaderMaterial {
  uniforms: {
    map: { value: Texture };
    uTime: { value: number };
    uWind: { value: number };
    uSwayPx: { value: number };
    /** Whoever walks through: their feet, in world units. */
    uWalker: { value: Vector2 };
    uBrushPx: { value: number };
    /** Plants whose turn lies from x up to y are out (`plantsOut`). */
    uOut: { value: Vector2 };
  } & ReturnType<typeof lampUniforms>;
}

export function createMeadowMaterial(
  atlasTexture: Texture,
  lighting: LightingUniforms,
  settings: { readonly swayPx: number; readonly brushPx: number },
): MeadowMaterial {
  return new ShaderMaterial({
    uniforms: {
      map: { value: atlasTexture },
      ...lampUniforms(lighting),
      ...MIRROR_UNIFORMS,
      uTime: { value: 0 },
      uWind: { value: 0 },
      uSwayPx: { value: settings.swayPx },
      uWalker: { value: new Vector2() },
      uBrushPx: { value: settings.brushPx },
      uOut: { value: new Vector2() },
    },
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    side: FrontSide,
  }) as MeadowMaterial;
}
