// The ground's part of the tilemap shader: cuts the beach, the paths and the grass along their smooth
// outlines (`groundFields`), and finishes the edges per art pixel: grass blades and a soft shadow under
// them, sand darkened by the water that runs up and down it, paths worn smooth in the middle and lost
// in the sand where they cross a beach, and laid with flagstones in the village.
import type { IUniform, Texture } from 'three';
import { hexToRgba } from '@/shared/render/pixelCanvas';

/** What a terrain quad is, for the shader (see also `SEA_PART` and `LAKE_PART`). */
export const GROUND_PART = {
  sand: 6,
  path: 7,
  /** The village square's cobbles. */
  paving: 8,
  grass: 9,
  /** What lies on the sand or in the grass: cut off where its ground ends. */
  onSand: 10,
  onGrass: 11,
} as const;

/** Outlines are worth looking at this close to them (px): how ragged an edge may get. */
export const EDGE_REACH_PX = 5;

export interface GroundUniforms {
  [uniform: string]: IUniform;
  uGround: { value: Texture };
}

export function createGroundUniforms(texture: Texture): GroundUniforms {
  return { uGround: { value: texture } };
}

const stoneColour = (hex: string): string =>
  `vec3(${hexToRgba(hex)
    .slice(0, 3)
    .map((share) => (share / 255).toFixed(3))
    .join(', ')})`;
const is = (part: number): string => `abs(part - ${part.toFixed(1)}) < 0.5`;

/** Goes after `SEA_SHADER` (its noise, its clock, and `groundAt`) and `LAKE_SHADER` (whether it is winter). */
export const GROUND_SHADER = /* glsl */ `
  // Colours are the painted ones, shaded, so the edges turn with the seasons by themselves.
  const vec3 RIM = vec3(0.71, 0.81, 0.86);
  const vec3 LIP = vec3(1.16, 1.08, 1.08);
  const vec3 CAST = vec3(0.80, 0.78, 0.80);
  const vec3 WET = vec3(0.84, 0.79, 0.76);
  const vec3 DAMP = vec3(0.93, 0.90, 0.88);

  // The village's flagstones: about this big, this far apart, in these stones.
  const vec2 FLAG_PX = vec2(9.0, 7.0);
  const float FLAG_JOINT_PX = 1.5;
  const vec3 FLAG_WARM = ${stoneColour('#d9c6a0')};
  const vec3 FLAG_PALE = ${stoneColour('#e6d8b8')};
  const vec3 FLAG_GREY = ${stoneColour('#c6b99e')};
  const vec3 FLAG_FROST = ${stoneColour('#c8d2de')};

  /** How far inside the grass, its ragged edge and its blades counted. */
  float grassEdge(vec2 pixel, vec3 ground) {
    float ragged = (seaNoise(pixel / 4.3 + 17.0) - 0.5) * 2.6;
    float blade = step(0.62, seaHash(vec2(pixel.x, floor(pixel.y / 5.0)) + 71.0)) * 1.5;
    // (Never right across a narrow path.)
    float overhang = 1.0 - smoothstep(1.5, 3.2, ground.b);
    return min(ground.g, -ground.b) + (ragged + blade) * overhang;
  }

  /** The grass, its rim darker and its lip catching the light. */
  vec3 grassColour(vec3 colour, vec2 pixel, float grass) {
    vec3 lip = seaHash(pixel + 5.0) > 0.25 && grass < 2.1 ? LIP : vec3(1.0);
    return min(colour * (grass < 1.0 ? RIM : lip), 1.0);
  }

  /** The beach, darker as far up as the water last ran (the sea's, or the lake's). */
  vec3 sandColour(vec3 colour, vec2 pixel, float land) {
    float dither = bayer(pixel) * 2.6;
    float wet = land + (seaNoise(pixel / 9.0 + 3.0) - 0.5) * 3.0;
    wet = min(wet, 1.0 - lakeOff(pixel)) + dither;
    return colour * (wet < 3.4 ? WET : wet < 7.0 ? DAMP : vec3(1.0));
  }

  /** A path trodden smooth down the middle, a few pebbles along its sides. */
  vec3 pathColour(vec3 colour, vec2 pixel, float path) {
    float middle = path + (seaNoise(pixel / 5.0 + 9.0) - 0.5) * 3.0 + bayer(pixel) * 2.4;
    vec3 worn = mix(vec3(1.06, 1.05, 1.03), vec3(0.94, 0.86, 0.77), uLakeFrozen);
    if (middle > 4.2) colour = min(colour * worn, 1.0);
    vec2 stone = floor(pixel / 3.0);
    vec2 within = pixel - stone * 3.0;
    bool pebble = path > 0.5 && path < 4.0 && seaHash(stone + 2.9) > 0.955
      && within.x < 2.0 && within.y < 2.0;
    vec3 lit = within.y < 1.0 ? vec3(1.1, 1.1, 1.12) : vec3(0.74, 0.72, 0.74);
    return pebble ? min(colour * lit, 1.0) : colour;
  }

  /** The flagstone an art pixel belongs to: its middle (xy), and how clear of its joints it is (z). */
  vec3 flagstoneAt(vec2 pixel) {
    vec2 cell = floor(pixel / FLAG_PX);
    vec3 nearest = vec3(0.0, 0.0, 99.0);
    float second = 99.0;
    for (int y = -1; y <= 1; y++) {
      for (int x = -1; x <= 1; x++) {
        vec2 at = cell + vec2(float(x), float(y));
        vec2 middle = (at + 0.5 + (vec2(seaHash(at + 7.0), seaHash(at + 43.0)) - 0.5) * 0.72) * FLAG_PX;
        vec2 away = abs(pixel + 0.5 - middle);
        // (Between round and square: worn slabs.)
        float far = mix(length(away), max(away.x, away.y), 0.45);
        if (far < nearest.z) {
          second = nearest.z;
          nearest = vec3(middle, far);
        } else second = min(second, far);
      }
    }
    return vec3(nearest.xy, second - nearest.z);
  }

  /**
   * Flagstones over a path: whole stones only, as many as the lane has here (the alpha of uGround), the
   * earth showing between them. In winter they are swept, with snow left in the joints.
   */
  vec3 flagstones(vec3 earth, vec2 pixel, vec3 worn) {
    vec3 stone = flagstoneAt(pixel);
    vec2 middle = floor(stone.xy);
    float laid = texture2D(uGround, (middle + 0.5) / (uSeaMapTiles * SEA_TILE_PX)).a;
    bool missing = laid * (groundAt(middle).b > 1.0 ? 1.0 : 0.0) <= seaHash(middle + 13.0);
    if (missing) return worn;
    if (stone.z < FLAG_JOINT_PX) return earth * mix(vec3(0.74, 0.72, 0.72), vec3(1.05), uLakeFrozen);
    float tone = seaHash(middle + 29.0);
    vec3 colour = mix(tone < 0.4 ? FLAG_WARM : tone < 0.75 ? FLAG_PALE : FLAG_GREY, FLAG_FROST, uLakeFrozen * 0.6);
    // Lit from above: the edge up there catches the light, the one below is in shade.
    bool top = flagstoneAt(pixel - vec2(0.0, 1.0)).z < FLAG_JOINT_PX;
    bool foot = flagstoneAt(pixel + vec2(0.0, 1.0)).z < FLAG_JOINT_PX;
    float speck = seaHash(pixel + 3.0);
    if (top) return min(colour * 1.1, 1.0);
    if (foot) return colour * vec3(0.84, 0.81, 0.79);
    return speck > 0.93 ? colour * 0.92 : colour;
  }

  vec3 onTheGround(vec3 colour, vec2 pixel, float part) {
    vec3 ground = groundAt(pixel);
    float grass = grassEdge(pixel, ground);
    float ashore = ground.r - lapAt(pixel);
    // (How far inside what this quad is: below 0, it isn't there.)
    float here = 1.0;
    bool bare = false;
    if (${is(GROUND_PART.grass)}) {
      here = grass;
      colour = grassColour(colour, pixel, grass);
    } else if (${is(GROUND_PART.onGrass)}) here = grass - 1.0;
    else if (${is(GROUND_PART.onSand)}) here = ashore - 1.0;
    else if (${is(GROUND_PART.sand)}) {
      here = ashore;
      bare = true;
      colour = sandColour(colour, pixel, ground.r);
    } else {
      bare = true;
      // Over a beach a path fades into the sand.
      if (ground.g < 0.0) {
        here = ground.b + bayer(pixel) * 5.0 - 1.5 - seaNoise(pixel / 6.0) * 2.0;
      }
      if (${is(GROUND_PART.path)}) colour = flagstones(colour, pixel, pathColour(colour, pixel, ground.b));
    }
    if (here <= 0.0) discard;
    // The shadow of the grass up and to the left of it (the light comes from there).
    vec2 towards = pixel - vec2(1.0, 2.0);
    bool shaded = bare && grassEdge(towards, groundAt(towards)) > 0.0;
    return shaded ? colour * CAST : colour;
  }
`;
