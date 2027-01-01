// The brook's water, drawn over its painted bed (`assets/paintBrook.ts`): clear at the edges, where the sand and
// pebbles show through, deeper and bluer in the middle; streaks of light gliding downstream,
// white water where it tumbles and behind the stones, rings welling up in the spring. In winter ice creeps in
// from both sides while the middle runs on. Everything is worked out per art pixel.
import {
  Color,
  DataTexture,
  FloatType,
  FrontSide,
  NearestFilter,
  RGBAFormat,
  ShaderMaterial,
  type Texture,
} from 'three';
import { MOUTH } from '../assets/brookCourse';
import { NOT_WATER, SHADED } from '../assets/brookPainter';
import type { BrookPicture } from '../assets/paintBrook';
import { PALETTE } from '../assets/palette';
import type { IslandConfig } from '../core/config';
import { lampUniforms, type LightingUniforms } from './lighting';
import { LAMP_SHADER } from './nightLight';
import type { SeaMood } from './seaMood';

const TONES = PALETTE.lakeDepths.length;
const colourOf = (rgba: readonly number[]): Color =>
  new Color((rgba[0] ?? 0) / 255, (rgba[1] ?? 0) / 255, (rgba[2] ?? 0) / 255);

/** Its last pixels, thinning out into the lake. */
const FADES = 12;

const VERTEX_SHADER = /* glsl */ `
  attribute vec2 fieldUv;
  varying vec2 vUv;
  varying vec2 vField;
  varying vec2 vWorld;
  void main() {
    vUv = uv;
    vWorld = (modelMatrix * vec4(position, 1.0)).xy;
    vField = fieldUv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D map;
  uniform sampler2D uWater;
  uniform vec2 uSizePx;
  uniform vec3 uTones[${String(TONES)}];
  uniform vec3 uLakeTones[${String(TONES)}];
  uniform vec3 uIce[${String(TONES)}];
  uniform vec3 uFoam;
  uniform float uSeconds;
  uniform float uFlow;
  uniform float uFrozen;
  uniform float uLength;
  varying vec2 vUv;
  varying vec2 vField;
  varying vec2 vWorld;
  ${LAMP_SHADER}
  const float BAYER[16] = float[16](
    0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0,
    3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0
  );
  float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float noise(vec2 p) {
    vec2 c = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(c), hash(c + vec2(1.0, 0.0)), f.x),
      mix(hash(c + vec2(0.0, 1.0)), hash(c + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }
  // (Its own blue, turning to the lake's where it runs in.)
  float mouth = 0.0;
  vec3 tone(float level) {
    int i = int(clamp(level, 0.0, ${(TONES - 1).toFixed(1)}));
    return mix(uTones[i], uLakeTones[i], mouth);
  }

  void main() {
    vec4 painted = texture2D(map, vUv);
    if (painted.a < 0.5) discard;
    vec4 water = texture2D(uWater, vField);
    if (water.a < ${NOT_WATER.toFixed(1)} + 0.5) {
      gl_FragColor = vec4(painted.rgb * lampTintOnGround(vWorld), 1.0);
      return;
    }
    vec2 pixel = floor(vField * uSizePx);
    float dither = (BAYER[int(mod(pixel.x, 4.0)) + int(mod(pixel.y, 4.0)) * 4] + 0.5) / 16.0;
    float along = water.r;
    float across = water.g;
    float off = clamp(1.0 - water.b, 0.0, 1.0);
    bool shaded = water.a >= ${SHADED.toFixed(1)};
    float foam = shaded ? water.a - ${SHADED.toFixed(1)} : water.a;
    // It thins out into the lake.
    if ((along - uLength) / ${FADES.toFixed(1)} + 1.0 > dither) discard;

    bool pool = along < 0.0;
    // Each lane of the stream runs at its own pace, the middle fastest, a whole pixel at a time.
    float lane = floor(across);
    float run = floor(uSeconds * uFlow * (1.1 - 0.07 * abs(lane)));
    float down = pool ? 0.0 : along - run;

    float drift = noise(vec2(pool ? pixel.x / 7.0 : (along - uSeconds * uFlow * 0.45) / 17.0, across / 3.5 + pixel.y * 0.02));
    // (Shallower again as it spreads out into the lake.)
    mouth = clamp((along - uLength) / ${MOUTH.length.toFixed(1)} + 1.0, 0.0, 1.0);
    float level = off * 4.6 * (1.0 - mouth * 0.7) + (drift - 0.5) * 1.5 + (pool ? 0.8 : 0.0);
    float shown = max(0.0, floor(level + dither * 0.8 - 0.1));
    vec3 colour = tone(shown);
    float covers = clamp(0.5 + floor(off * 5.0) * 0.14 + mouth * 0.6, 0.0, 0.95);
    colour = mix(painted.rgb * vec3(0.62, 0.92, 1.2), colour, covers);
    if (shaded) colour *= vec3(0.74, 0.82, 0.88);

    // Streaks of light, gliding down.
    float cell = floor((down + hash(vec2(lane, 3.0)) * 24.0) / 24.0);
    float inCell = down + hash(vec2(lane, 3.0)) * 24.0 - cell * 24.0;
    float own = hash(vec2(cell, lane + 40.0));
    float streak = 4.0 + floor(hash(vec2(cell, lane + 90.0)) * 9.0);
    if (!pool && off > 0.12 && own > 0.66 && inCell < streak) {
      colour = mix(colour, tone(shown - 2.0), 0.75);
      if (own > 0.86 && inCell > 1.0 && inCell < streak - 1.0) colour = mix(colour, uFoam, 0.55);
    }
    // White water: thick where the foam is strong, breaking up as it goes.
    if (foam > 0.0) {
      float froth = noise(vec2(down / 2.6, across / 1.5 + 20.0)) * 0.8 + hash(vec2(floor(down / 2.0), lane)) * 0.2;
      if (froth < foam * 0.82) colour = froth < foam * 0.6 ? uFoam : mix(colour, uFoam, 0.5);
    }
    // The spring wells up in rings.
    if (pool) {
      float r = -along;
      float ring = mod(r - floor(uSeconds * 5.0) * 0.8, 5.2);
      if (ring < 1.0 && r > 1.5 && r < 9.0) colour = mix(colour, tone(0.0), 0.7 - r * 0.05);
      if (r < 3.4 && hash(pixel + floor(uSeconds * 4.0)) > 0.55) colour = uFoam;
    }
    // A pale line where it laps the bank.
    if (off < 0.1 + 0.08 * noise(vec2(along / 5.0 - uSeconds * 0.8, across)) && !shaded) {
      colour = mix(colour, uFoam, 0.45);
    }

    if (uFrozen > 0.0) {
      colour *= mix(vec3(1.0), vec3(0.8, 0.88, 0.96), uFrozen);
      float reach = uFrozen * (0.46 + 0.3 * noise(vec2(along / 9.0, across > 0.0 ? 3.0 : 8.0))) * (1.0 - min(foam, 1.0) * 0.6)
        + uFrozen * mouth * 1.2;
      if (off < reach) {
        float in_ = reach - off;
        colour = uIce[int(clamp(floor(off * 5.0 + dither * 0.8), 0.0, 2.0))];
        if (in_ < 0.13) colour = vec3(0.97, 0.99, 1.0);
        else if (hash(vec2(floor(along / 3.0), lane)) > 0.93) colour = mix(colour, vec3(1.0), 0.6);
      }
    }
    gl_FragColor = vec4(colour * lampTintOnGround(vWorld), 1.0);
  }
`;

export interface BrookMaterial extends ShaderMaterial {
  uniforms: {
    map: { value: Texture };
    uSeconds: { value: number };
    uFrozen: { value: number };
    [name: string]: { value: unknown };
  };
}

/** What the water needs to know at each pixel, as a texture (row 0 is the picture's top). Caller disposes it. */
export function createBrookWaterTexture({ water, field }: BrookPicture): DataTexture {
  const texture = new DataTexture(water, field.width, field.height, RGBAFormat, FloatType);
  texture.magFilter = NearestFilter;
  texture.minFilter = NearestFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return texture;
}

/** The seasons repaint in this many steps (`seasonAtlas`): the ice keeps time with them. */
const SEASON_STEPS = 8;

/** Moves the water on, and the ice with the winter (once per rendered frame). */
export function updateBrook(material: BrookMaterial, mood: SeaMood, deltaSeconds: number): void {
  material.uniforms.uSeconds.value += deltaSeconds * mood.pace;
  material.uniforms.uFrozen.value = Math.round(mood.winter * SEASON_STEPS) / SEASON_STEPS;
}

export function createBrookMaterial(
  picture: Texture,
  water: Texture,
  brook: BrookPicture,
  settings: IslandConfig['render']['brook'],
  lighting: LightingUniforms,
): BrookMaterial {
  return new ShaderMaterial({
    uniforms: {
      map: { value: picture },
      uWater: { value: water },
      uSizePx: { value: [brook.field.width, brook.field.height] },
      ...lampUniforms(lighting),
      uTones: { value: PALETTE.brookDepths.map(colourOf) },
      uLakeTones: { value: PALETTE.lakeDepths.map(colourOf) },
      uIce: { value: PALETTE.lakeIce.map(colourOf) },
      uFoam: { value: colourOf(PALETTE.lakeShallow.highlight) },
      uSeconds: { value: 0 },
      uFlow: { value: settings.flowPxPerSecond },
      uFrozen: { value: 0 },
      uLength: { value: brook.course.line.length },
    },
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    side: FrontSide,
  }) as unknown as BrookMaterial;
}
