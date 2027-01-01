// The sea's part of the tilemap shader: its colour by depth (bands that dissolve into each other in a
// pixel-art dither, like the grass patches), waves that roll in along the coast and break white on
// the beach, long swells further out, the sun glinting on them, and on some summer nights their
// glow. Everything is worked out per art pixel, so the water stays on the art's grid.
import { Color, Vector2, type IUniform, type Texture } from 'three';
import { PALETTE } from '../assets/palette';
import type { IslandConfig } from '../core/config';
import type { SeaMood } from './seaMood';

/** What a terrain quad is to the sea: nothing, or its water. */
export const SEA_PART = { none: 0, water: 1 } as const;

const TONES = PALETTE.seaDepths.length;
const colourOf = (rgba: readonly number[]): Color =>
  new Color((rgba[0] ?? 0) / 255, (rgba[1] ?? 0) / 255, (rgba[2] ?? 0) / 255);

export interface SeaUniforms {
  [uniform: string]: IUniform;
  uSeaDepth: { value: Texture };
  uSeaMapTiles: { value: Vector2 };
  uSeaTones: { value: Color[] };
  /** The flat colour the sea's tiles are painted on (what differs from it is ripples). */
  uSeaPaint: { value: Color };
  uSeaFoam: { value: Color };
  uSeaDeepens: { value: number };
  uSeaWaveGap: { value: number };
  uSeaWaveSeconds: { value: number };
  uSeaSwellGap: { value: number };
  uSeaSwellSeconds: { value: number };
  uSeaSeconds: { value: number };
  uSeaSun: { value: number };
  uSeaGold: { value: number };
  uSeaWinter: { value: number };
  uSeaChop: { value: number };
  uSeaGlow: { value: number };
}

export function createSeaUniforms(
  depthTexture: Texture,
  mapTiles: { readonly width: number; readonly height: number },
  settings: IslandConfig['render']['sea'],
): SeaUniforms {
  return {
    uSeaDepth: { value: depthTexture },
    uSeaMapTiles: { value: new Vector2(mapTiles.width, mapTiles.height) },
    uSeaTones: { value: PALETTE.seaDepths.map(colourOf) },
    uSeaPaint: { value: colourOf(PALETTE.deepSea.base) },
    uSeaFoam: { value: colourOf(PALETTE.foam.bright) },
    uSeaDeepens: { value: settings.deepensTiles },
    uSeaWaveGap: { value: settings.waveGapTiles },
    uSeaWaveSeconds: { value: settings.waveSeconds },
    uSeaSwellGap: { value: settings.swellGapTiles },
    uSeaSwellSeconds: { value: settings.swellSeconds },
    uSeaSeconds: { value: 0 },
    uSeaSun: { value: 0 },
    uSeaGold: { value: 0 },
    uSeaWinter: { value: 0 },
    uSeaChop: { value: 0 },
    uSeaGlow: { value: 0 },
  };
}

/** Once per rendered frame: rolls the waves on, and takes on the mood. */
export function updateSea(uniforms: SeaUniforms, mood: SeaMood, deltaSeconds: number): void {
  uniforms.uSeaSeconds.value += deltaSeconds * mood.pace;
  uniforms.uSeaSun.value = mood.sun;
  uniforms.uSeaGold.value = mood.gold;
  uniforms.uSeaWinter.value = mood.winter;
  uniforms.uSeaChop.value = mood.chop;
  uniforms.uSeaGlow.value = mood.glow;
}

/** Needs `bayer(pixel)` (-0.5..0.5) and the ground's outlines (`groundFields`) in `uGround`. */
export const SEA_SHADER = /* glsl */ `
  const int SEA_TONES = ${String(TONES)};
  const float SEA_TILE_PX = 16.0;
  uniform sampler2D uSeaDepth;
  uniform sampler2D uGround;
  uniform vec2 uSeaMapTiles;
  uniform vec3 uSeaTones[SEA_TONES];
  uniform vec3 uSeaPaint;
  uniform vec3 uSeaFoam;
  uniform float uSeaDeepens;
  uniform float uSeaWaveGap;
  uniform float uSeaWaveSeconds;
  uniform float uSeaSwellGap;
  uniform float uSeaSwellSeconds;
  uniform float uSeaSeconds;
  uniform float uSeaSun;
  uniform float uSeaGold;
  uniform float uSeaWinter;
  uniform float uSeaChop;
  uniform float uSeaGlow;

  const vec3 SUN_GOLD = vec3(1.0, 0.86, 0.52);
  const vec3 GLOW_BRIGHT = vec3(0.62, 0.98, 1.0);
  const vec3 GLOW_SOFT = vec3(0.10, 0.55, 0.95);

  float seaHash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }

  float seaNoise(vec2 p) {
    vec2 cell = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(seaHash(cell), seaHash(cell + vec2(1.0, 0.0)), f.x),
      mix(seaHash(cell + vec2(0.0, 1.0)), seaHash(cell + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  /** How far (px) inside the land, the grass and the paths an art pixel is (map px, y down). */
  vec3 groundAt(vec2 pixel) {
    return texture2D(uGround, (pixel + 0.5) / (uSeaMapTiles * SEA_TILE_PX)).rgb;
  }

  /** How far (px) the sea has just run up the sand: each stretch of beach in its own time. */
  float lapAt(vec2 pixel) {
    return sin(uSeaSeconds * 0.9 + seaNoise(pixel / 46.0) * 14.0) * 1.3
      + (seaNoise(pixel / 7.0 + 31.0) - 0.5) * 1.6;
  }

  /** Tiles to the shore from an art pixel: along the coast's own curves close in, softer further out. */
  float seaDepthAt(vec2 pixel, float offshorePx) {
    float soft = texture2D(uSeaDepth, (pixel + 0.5) / (uSeaMapTiles * SEA_TILE_PX)).r;
    float near = max(offshorePx, 0.0) / SEA_TILE_PX;
    return mix(near, max(soft, near), smoothstep(0.3, 1.0, near));
  }

  /**
   * Waves coming in to the shore: x how many px behind a crest, y which wave it is. They bend with
   * the coast, a little ragged.
   */
  vec2 shoreWave(vec2 pixel, float depth) {
    float ragged = (seaNoise(pixel / 37.0) - 0.5) * 0.9;
    float along = (depth + ragged) / uSeaWaveGap + uSeaSeconds / uSeaWaveSeconds;
    return vec2(fract(along) * uSeaWaveGap * SEA_TILE_PX, floor(along));
  }

  /** The same for the long swells further out: they wander more, but roll in as well. */
  vec2 swellWave(vec2 pixel, float depth) {
    float bend = (seaNoise(pixel / 120.0 + 11.0) - 0.5) * 3.6;
    float along = (depth + bend) / uSeaSwellGap
      + uSeaSeconds / uSeaSwellSeconds;
    return vec2(fract(along) * uSeaSwellGap * SEA_TILE_PX, floor(along));
  }

  /** How steadily it gets deeper here: 0 where two shores meet halfway, and no wave can run. */
  float openWater(vec2 pixel, float depth) {
    vec2 texel = vec2(8.0) / (uSeaMapTiles * SEA_TILE_PX);
    vec2 at = (pixel + 0.5) / (uSeaMapTiles * SEA_TILE_PX);
    vec2 slope = vec2(
      texture2D(uSeaDepth, at + vec2(texel.x, 0.0)).r - texture2D(uSeaDepth, at - vec2(texel.x, 0.0)).r,
      texture2D(uSeaDepth, at + vec2(0.0, texel.y)).r - texture2D(uSeaDepth, at - vec2(0.0, texel.y)).r
    );
    return max(smoothstep(0.45, 0.8, length(slope)), smoothstep(2.5, 3.5, depth));
  }

  vec3 seaTone(float level) {
    vec3 tone = uSeaTones[int(clamp(level, 0.0, float(SEA_TONES - 1)))];
    // Colder and darker in winter.
    float grey = dot(tone, vec3(0.333));
    return mix(tone, mix(vec3(grey), tone, 0.8) * vec3(0.88, 0.91, 0.95), uSeaWinter);
  }

  vec3 seaColour(vec3 painted, vec2 pixel, vec3 tint) {
    float offshore = lapAt(pixel) - groundAt(pixel).r;
    float depth = seaDepthAt(pixel, offshore);
    float wander = (seaNoise(pixel / 52.0 + 5.0) - 0.5) * 1.6 * smoothstep(0.4, 3.0, depth);
    float level = float(SEA_TONES) * (1.0 - exp(-max(depth + wander, 0.0) / uSeaDeepens));
    float dither = bayer(pixel);

    // Waves near the shore give way to long swells further out.
    float inshore = 1.0 - smoothstep(2.5, 4.5, depth);
    vec2 wave = shoreWave(pixel, depth);
    float waveRuns = seaNoise(vec2(pixel.x + pixel.y * 0.35, pixel.y - pixel.x * 0.35) / 23.0
      + wave.y * 17.3);
    // (How far past the start of its run: a crest tapers off to both ends.)
    float waveBody = smoothstep(0.0, 0.22, waveRuns - mix(1.0, mix(0.55, 0.30, 1.0 - smoothstep(0.6, 3.0, depth)), inshore) + uSeaChop * 0.12 * inshore)
      * openWater(pixel, depth);
    float waveOn = step(0.001, waveBody);
    vec2 swell = swellWave(pixel, depth);
    float swellRuns = seaNoise(pixel / 58.0 + swell.y * 7.7);
    float swellBody = smoothstep(0.0, 0.38, swellRuns - mix(1.0, 0.45 - uSeaChop * 0.12, smoothstep(3.0, 5.0, depth)));
    float swellOn = step(0.001, swellBody);

    // Sunlit water just behind a crest, shade in front of it.
    float lift = 0.0;
    lift += waveOn * (1.0 - smoothstep(1.0, 2.0 + 9.0 * waveBody, wave.x)) * 0.9;
    lift -= waveBody * step(uSeaWaveGap * SEA_TILE_PX - 2.0, wave.x) * 0.7;
    lift += swellOn * (1.0 - smoothstep(1.0, 2.0 + 17.0 * swellBody, swell.x)) * 1.1;
    lift -= swellBody * smoothstep(uSeaSwellGap * SEA_TILE_PX - 7.0, uSeaSwellGap * SEA_TILE_PX, swell.x) * 0.6;
    float shown = floor(level - lift + dither * 0.55);
    vec3 colour = seaTone(shown);
    // The painted ripples, over whatever colour is there.
    colour += dot(painted - uSeaPaint, vec3(0.333)) * 0.5;

    float crest = waveOn * step(wave.x, 1.0);
    float breaking = 1.0 - smoothstep(0.7, 1.7, depth + dither * 0.5);
    colour = mix(colour, mix(seaTone(shown - 2.0) + 0.05, uSeaFoam, breaking), crest);
    float spray = waveOn * step(1.0, wave.x) * step(wave.x, 4.0) * breaking
      * step(0.62, seaHash(pixel + wave.y));
    colour = mix(colour, uSeaFoam, spray * 0.7);
    float swellCrest = swellOn * step(swell.x, 1.0) * step(0.22, swellBody);
    colour = mix(colour, seaTone(shown - 1.0) + 0.04, swellCrest);

    // The water's own edge: a line of foam, and a broken one behind it.
    float edge = offshore < 1.3 ? 1.0
      : 0.75 * step(offshore, 3.4) * step(2.2, offshore) * step(0.42, seaNoise(pixel / 3.1 + wave.y));
    colour = mix(colour, uSeaFoam, edge);

    vec3 lit = colour * tint;
    // The low sun catches the crests: gold where they're highest.
    float caught = max(crest * smoothstep(0.1, 0.8, waveBody), swellCrest * smoothstep(0.35, 0.9, swellBody));
    lit = mix(lit, SUN_GOLD, step(0.5, caught + dither * 0.6) * uSeaGold * uSeaSun * 0.8);

    // The sun on the water: tiny stars where the waves lift it, each in its own time.
    if (uSeaSun > 0.0) {
      vec2 cell = floor(pixel / 9.0);
      float own = seaHash(cell + 3.7);
      vec2 middle = cell * 9.0 + 2.0 + floor(vec2(seaHash(cell + 9.1), seaHash(cell + 21.3)) * 5.0);
      vec2 off = abs(pixel - middle);
      float shine = sin(6.2831 * (uSeaSeconds / (1.6 + own) + own * 9.0));
      float often = mix(0.90, 0.72, uSeaGold);
      float star = step(off.x + off.y, shine > 0.93 ? 1.0 : 0.0) * step(0.72, shine)
        * step(often, seaHash(cell + 40.0 + floor(uSeaSeconds / 7.0 + own)));
      lit = mix(lit, mix(vec3(1.0), SUN_GOLD, uSeaGold), star * uSeaSun * 0.9);
    }

    if (uSeaGlow > 0.0) {
      // Brightest where waves break, thinning out to sea, with sparks drifting between.
      float near = 1.0 - smoothstep(0.5, 5.5, depth);
      float haze = step(0.5, near * 0.9 + dither * 0.8) * 0.16
        + waveOn * step(0.45, 1.0 - wave.x / (3.0 + 11.0 * waveBody) + dither * 0.7) * near * 0.42;
      float spark = step(0.985, seaHash(pixel + floor(uSeaSeconds * 0.8 + seaHash(pixel) * 3.0)))
        * step(0.25, near + dither * 0.3);
      lit += GLOW_SOFT * haze * uSeaGlow;
      lit = mix(lit, GLOW_BRIGHT, max(crest * (0.35 + 0.6 * near), max(spray, spark * 0.6)) * uSeaGlow);
      lit = mix(lit, GLOW_SOFT, swellCrest * 0.35 * uSeaGlow);
      lit = mix(lit, GLOW_BRIGHT, edge * 0.75 * uSeaGlow);
    }
    return lit;
  }
`;
