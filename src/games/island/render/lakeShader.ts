// The lake's part of the tilemap shader: a shoreline that curves round the tiles' steps (a
// thin line of foam that laps in and out), then colour by depth from pale shallows to a deep middle,
// dissolving in the same pixel-art dither as the sea, with slow light moving over it. In winter the
// same depths are ice: pale at the edge, clearer and bluer in the middle.
import { Color, type IUniform, type Texture } from 'three';
import { PALETTE } from '../assets/palette';
import type { IslandConfig } from '../core/config';
import { MIRROR_REACH_PX, MIRROR_UNIFORMS, NO_PICTURE } from './mirrorShader';
import type { SeaMood } from './seaMood';

/** What a terrain quad is to the lake (after `SEA_PART`'s numbers): its middle, its shallows. */
export const LAKE_PART = { middle: 3, shallows: 4 } as const;

const TONES = PALETTE.lakeDepths.length;
const colourOf = (rgba: readonly number[]): Color =>
  new Color((rgba[0] ?? 0) / 255, (rgba[1] ?? 0) / 255, (rgba[2] ?? 0) / 255);
/** The seasons repaint the atlas in this many steps (`seasonAtlas`): the lake keeps time with it. */
const SEASON_STEPS = 8;

/** What the water mirrors just now (`LakeMirror` draws it). */
export const LAKE_PICTURE = { value: NO_PICTURE as Texture };

export interface LakeUniforms {
  [uniform: string]: IUniform;
  uLakeTones: { value: Color[] };
  uLakeIce: { value: Color[] };
  /** The flat colours its tiles are painted on, thawed and frozen (what differs from them is ripples). */
  uLakePaint: { value: Color[] };
  uLakeIcePaint: { value: Color[] };
  uLakeDeepens: { value: number };
  uLakeShore: { value: number };
  uLakeFrozen: { value: number };
  uLakePicture: { value: Texture };
  uLakeMirror: { value: number };
  uLakeClouds: { value: number };
  uLakeSunset: { value: number };
  uLakeSky: { value: Color[] };
}

export function createLakeUniforms(settings: IslandConfig['render']['lake']): LakeUniforms {
  const { lakeDepths, lakeIce, lakeIcePaint, lakeWater, lakeShallow } = PALETTE;
  return {
    uLakeTones: { value: lakeDepths.map(colourOf) },
    uLakeIce: { value: lakeIce.map(colourOf) },
    uLakePaint: { value: [lakeWater.base, lakeShallow.base].map(colourOf) },
    uLakeIcePaint: { value: lakeIcePaint.map(colourOf) },
    uLakeDeepens: { value: settings.deepensTiles },
    uLakeShore: { value: settings.shoreTiles },
    uLakeFrozen: { value: 0 },
    uLakePicture: LAKE_PICTURE,
    uLakeMirror: { value: settings.mirror.strength },
    uLakeClouds: { value: settings.mirror.clouds },
    uLakeSunset: { value: settings.mirror.sunset },
    uLakeSky: { value: PALETTE.lakeSunset.map(colourOf) },
    uMirrorShore: MIRROR_UNIFORMS.uMirrorShore,
    uMirrorArea: MIRROR_UNIFORMS.uMirrorArea,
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
  uniform float uLakeDeepens;
  uniform float uLakeShore;
  uniform float uLakeFrozen;
  uniform sampler2D uLakePicture;
  uniform sampler2D uMirrorShore;
  uniform vec4 uMirrorArea;
  uniform float uLakeMirror;
  uniform float uLakeClouds;
  uniform float uLakeSunset;
  uniform vec3 uLakeSky[3];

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

  /** How far (px) out from the lake's shore a pixel is; below 0 on its beach. */
  float lakeOff(vec2 pixel) {
    float depth = textureLod(uSeaDepth, (pixel + 0.5) / (uSeaMapTiles * SEA_TILE_PX), 0.0).g;
    // The shore wanders a little, so no stretch of it runs dead straight.
    float ragged = (seaNoise(pixel / 21.0 + 3.0) - 0.5) * 0.24 + (seaNoise(pixel / 6.0) - 0.5) * 0.08;
    return (depth + ragged - uLakeShore) * SEA_TILE_PX;
  }

  /** shallows: 1 on the tiles painted as shallows, 0 on the middle's. The beach shows from below. */
  vec3 lakeColour(vec3 painted, vec2 pixel, int shallows, float off) {
    // The foam's thin line laps in and out (a rim of snow on the ice).
    float lap = sin(uSeaSeconds * 0.8 + seaNoise(pixel / 30.0) * 9.0) * 0.6 * (1.0 - uLakeFrozen);
    vec3 colour = lakeWater(painted, pixel, shallows, off);
    if (off < 1.4 + lap) colour = mix(uSeaFoam, lakeTone(0.0), 0.2);
    return colour;
  }

  /** What the lake mirrors, over its lit water: the bank's dark edge, the sky, and whatever stands by it. */
  vec3 onTheLake(vec3 water, vec2 pixel, float off) {
    vec3 lit = water;
    float open = step(2.5, off);
    vec2 at = (pixel + 0.5 - uMirrorArea.xy) / uMirrorArea.zw;
    float up = textureLod(uMirrorShore, at, 0.0).g;
    float calm = (1.0 - uSeaChop * 0.75) * mix(1.0, 0.4, uLakeFrozen);
    float thawed = 1.0 - uLakeFrozen;
    float grain = bayer(pixel);
    // By day, clouds drift by in it; while the sun is low, the sky's gold and pink.
    float day = uSeaSun * (1.0 - uSeaGold) * thawed;
    vec2 sky = vec2(pixel.x - uSeaSeconds * 1.6, pixel.y * 1.9);
    float puff = seaNoise(sky / 58.0 + 4.0) * 0.62 + seaNoise(sky / 23.0 + 9.0) * 0.28 + seaNoise(sky / 9.0) * 0.1;
    float cloud = floor(smoothstep(0.52, 0.74, puff) * 3.0 + 0.5 + grain * 0.8) / 3.0;
    lit = mix(lit, vec3(0.93, 0.97, 1.0), clamp(cloud, 0.0, 1.0) * uLakeClouds * day * calm);
    float low = uSeaSun * uSeaGold * mix(1.0, 0.5, uLakeFrozen);
    // (Down the lake from its northernmost bank, so the bands run straight across.)
    float south = pixel.y - uMirrorArea.y - ${MIRROR_REACH_PX.toFixed(1)};
    float across = south / 92.0 + (seaNoise(vec2(pixel.x / 52.0, pixel.y / 6.0 - uSeaSeconds * 0.1)) - 0.5) * 1.1;
    float band = clamp(floor(across * 3.0 + 0.5 + grain) / 3.0, 0.0, 2.0);
    vec3 glow = mix(uLakeSky[0], uLakeSky[1], min(band, 1.0));
    glow = mix(glow, uLakeSky[2], max(band - 1.0, 0.0));
    lit = mix(lit, glow, low * uLakeSunset * calm * (1.0 - smoothstep(110.0, 260.0, south) * 0.6));
    // The bank itself: a darker rim under it.
    float rim = 1.0 - smoothstep(3.0, 15.0, up + grain * 7.0);
    lit *= mix(vec3(1.0), vec3(0.74, 0.86, 0.84), rim * 0.8 * calm);
    float stroke = seaNoise(vec2(pixel.x / 15.0 + uSeaSeconds * 0.2, pixel.y / 1.7 - uSeaSeconds * 0.35));
    // The picture, each row pushed about by the ripples: more, the further from the bank.
    float row = pixel.y;
    float push = sin(row * 0.83 + uSeaSeconds * 1.5) + sin(row * 0.31 - uSeaSeconds * 0.9);
    push *= mix(0.35, 1.0, smoothstep(0.0, 60.0, up)) * thawed * (1.0 + uSeaChop);
    vec2 from = pixel + 0.5 + vec2(floor(push + 0.5), 0.0);
    vec4 seen = textureLod(uLakePicture, (from - uMirrorArea.xy) / uMirrorArea.zw, 0.0);
    // Strokes of open water run through it.
    float clear = mix(1.0, 0.4, step(0.7, stroke) * thawed) * mix(1.0, 0.45, smoothstep(12.0, 95.0, up));
    vec3 picture = seen.rgb * vec3(0.8, 0.92, 1.0);
    lit = mix(lit, picture, seen.a * step(grain, 0.5 - uLakeFrozen * 0.35) * uLakeMirror * calm * clear);
    return mix(water, lit, open);
  }
`;
