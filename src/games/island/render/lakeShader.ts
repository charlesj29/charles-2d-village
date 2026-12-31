// The lake's part of the tilemap shader: a shoreline that curves round the tiles' steps (a
// thin line of foam that laps in and out), then colour by depth from pale shallows to a deep middle,
// dissolving in the same pixel-art dither as the sea, with slow light moving over it. In winter the
// same depths are ice: pale at the edge, clearer and bluer in the middle.
import { Color, type IUniform } from 'three';
import { PALETTE } from '../assets/palette';
import type { IslandConfig } from '../core/config';
import type { SeaMood } from './seaMood';

/** What a terrain quad is to the lake (after `SEA_PART`'s numbers): its middle, its shallows, its beach. */
export const LAKE_PART = { middle: 3, shallows: 4, edge: 5 } as const;

const TONES = PALETTE.lakeDepths.length;
const colourOf = (rgba: readonly number[]): Color =>
  new Color((rgba[0] ?? 0) / 255, (rgba[1] ?? 0) / 255, (rgba[2] ?? 0) / 255);
/** The seasons repaint the atlas in this many steps (`seasonAtlas`): the lake keeps time with it. */
const SEASON_STEPS = 8;

export interface LakeUniforms {
  [uniform: string]: IUniform;
  uLakeTones: { value: Color[] };
  uLakeIce: { value: Color[] };
  /** The flat colours its tiles are painted on, thawed and frozen (what differs from them is ripples). */
  uLakePaint: { value: Color[] };
  uLakeIcePaint: { value: Color[] };
  /** The beach's sand, bare and in winter. */
  uLakeSand: { value: Color[] };
  uLakeDeepens: { value: number };
  uLakeShore: { value: number };
  uLakeFrozen: { value: number };
}

export function createLakeUniforms(settings: IslandConfig['render']['lake']): LakeUniforms {
  const { lakeDepths, lakeIce, lakeIcePaint, lakeWater, lakeShallow, sand } = PALETTE;
  return {
    uLakeTones: { value: lakeDepths.map(colourOf) },
    uLakeIce: { value: lakeIce.map(colourOf) },
    uLakePaint: { value: [lakeWater.base, lakeShallow.base].map(colourOf) },
    uLakeIcePaint: { value: lakeIcePaint.map(colourOf) },
    uLakeSand: { value: [sand.base, PALETTE.sandFrosted].map(colourOf) },
    uLakeDeepens: { value: settings.deepensTiles },
    uLakeShore: { value: settings.shoreTiles },
    uLakeFrozen: { value: 0 },
  };
}

export function updateLake(uniforms: LakeUniforms, mood: SeaMood): void {
  uniforms.uLakeFrozen.value = Math.round(mood.winter * SEASON_STEPS) / SEASON_STEPS;
}

/** Goes after `SEA_SHADER` (its noise, its clock and its depth texture: the lake's is in green). */
export const LAKE_SHADER = /* glsl */ `
  const int LAKE_TONES = ${String(TONES)};
  uniform vec3 uLakeTones[LAKE_TONES];
  uniform vec3 uLakeIce[LAKE_TONES];
  uniform vec3 uLakePaint[2];
  uniform vec3 uLakeIcePaint[2];
  uniform vec3 uLakeSand[2];
  uniform float uLakeDeepens;
  uniform float uLakeShore;
  uniform float uLakeFrozen;

  vec3 lakeTone(float level) {
    int i = int(clamp(level, 0.0, float(LAKE_TONES - 1)));
    return mix(uLakeTones[i], uLakeIce[i], uLakeFrozen);
  }

  vec3 lakeWater(vec3 painted, vec2 pixel, int shallows, float off) {
    float thawed = 1.0 - uLakeFrozen;
    float wander = (seaNoise(pixel / 34.0 + 8.0) - 0.5) * 0.9 * smoothstep(8.0, 30.0, off);
    float level = float(LAKE_TONES) * (1.0 - exp(-max(off / SEA_TILE_PX + wander, 0.0) / uLakeDeepens));
    // Slow light over the water: broad soft patches, drifting (still ice has none).
    float drift = seaNoise(vec2(pixel.x / 40.0 + uSeaSeconds * 0.05, pixel.y / 22.0 - uSeaSeconds * 0.03));
    level -= smoothstep(0.6, 0.9, drift) * 0.8 * thawed;
    float shown = floor(level + bayer(pixel) * 0.6);
    vec3 colour = lakeTone(shown);
    // Ripples: short level strokes, each fading in and out in its own time, a lit one over a dark.
    vec2 cell = floor(pixel / vec2(13.0, 7.0));
    float own = seaHash(cell + 2.3);
    vec2 at = pixel - cell * vec2(13.0, 7.0) - floor(vec2(own * 5.0, seaHash(cell + 7.9) * 4.0));
    float width = 3.0 + floor(seaHash(cell + 5.1) * 5.0);
    float life = sin(uSeaSeconds * 0.7 + own * 40.0);
    float on = step(0.45, seaHash(cell + 11.7)) * step(0.0, life) * step(0.0, at.x) * step(at.x, width)
      * step(5.0, off) * thawed;
    colour = mix(colour, lakeTone(shown - 1.6) + 0.03, on * step(at.y, 0.5) * step(-0.5, at.y));
    colour = mix(colour, lakeTone(shown + 1.0), on * step(abs(at.y - 1.0), 0.5) * step(1.0, at.x));
    // The painted ripples very faintly; frozen, they are the ice's shine and cracks.
    vec3 paint = mix(uLakePaint[shallows], uLakeIcePaint[shallows], uLakeFrozen);
    return colour + dot(painted - paint, vec3(0.333)) * mix(0.12, 0.7, uLakeFrozen);
  }

  /** shallows: 1 on the tiles painted as shallows, 0 on the middle's. */
  vec3 lakeColour(vec3 painted, vec2 pixel, int shallows) {
    float depth = texture2D(uSeaDepth, (pixel + 0.5) / (uSeaMapTiles * SEA_TILE_PX)).g;
    // The shore wanders a little, so no stretch of it runs dead straight.
    float ragged = (seaNoise(pixel / 21.0 + 3.0) - 0.5) * 0.24 + (seaNoise(pixel / 6.0) - 0.5) * 0.08;
    float off = (depth + ragged - uLakeShore) * SEA_TILE_PX;
    // The foam's thin line laps in and out (a rim of snow on the ice).
    float lap = sin(uSeaSeconds * 0.8 + seaNoise(pixel / 30.0) * 9.0) * 0.6 * (1.0 - uLakeFrozen);
    vec3 colour = lakeWater(painted, pixel, shallows, off);
    if (off < 1.4 + lap) colour = mix(uSeaFoam, lakeTone(0.0), 0.2);
    if (off < 0.0) colour = mix(uLakeSand[0], uLakeSand[1], uLakeFrozen);
    return colour;
  }
`;
