// Lamplight after dark. Every lamp, window and fire is a light source; once a frame they are all drawn, added
// up, into one small picture of the whole island (`render/LightMap.tsx`), and every world material looks up how
// much light falls where it is drawn. So whatever stands near a lamp is lit by it: walls, trees, people, ground.
import { DataTexture, type Texture, type Vector2 } from 'three';

/** One light. Positions and reach in map pixels; changed freely from frame to frame. */
export interface LightSource {
  x: number;
  y: number;
  /** How far its light falls to the sides (up and down it falls `LIGHT_SQUASH` as far). */
  reach: number;
  /** 0: out. 1: as bright as a lamp post in full dark. */
  strength: number;
}

/** What the materials need: how much light falls where, and how big the map is (px). */
export interface LightMapUniforms {
  readonly uLight: { value: Texture };
  readonly uLightMapPx: { value: Vector2 };
}

/** The world is seen from above at a slant: a round pool of light looks wider than it is tall. */
export const LIGHT_SQUASH = 0.74;
/** The light map keeps half the light (its 8 bits end at 1): two lamps side by side still add up. */
export const LIGHT_SCALE = 0.5;

/** No light at all: rooms (lit by their own tint) and anything drawn by daylight. */
export const NO_LIGHT: Texture = new DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
NO_LIGHT.needsUpdate = true;

export const unlitSource = (): LightSource => ({ x: 0, y: 0, reach: 0, strength: 0 });

/** Puts a light somewhere (map px), this bright (`strength` 0: out). */
export function shine(
  light: LightSource | undefined,
  at: { readonly x: number; readonly y: number },
  reach: number,
  strength: number,
): void {
  if (!light) return;
  light.x = at.x;
  light.y = at.y;
  light.reach = reach;
  light.strength = strength;
}

/** Puts a light out till it is next `shine`d. */
export function putOut(light: LightSource | undefined): void {
  if (light) light.strength = 0;
}

/** The colour lamplight shows things in (the night's tint is blue and much darker). */
const LAMPLIGHT = [1.16, 0.88, 0.62] as const;
/** How quickly light builds up to full lamplight: two lamps together never glare. */
const BUILDS_UP = 1.25;
/** On the ground it falls off in this many steps, dithered into each other like the grass patches. */
const STEPS = 9;

/**
 * For fragment shaders, with the world position of the pixel (`vWorld`): the tint to draw it in. The night's
 * (or the day's) tint where no lamp reaches, lamplight near one. `lampTint` is smooth, for things that move
 * or stand; `lampTintOnGround` falls off in dithered steps, on whole art pixels.
 */
export const LAMP_SHADER = /* glsl */ `
  uniform vec3 uTint;
  uniform sampler2D uLight;
  uniform vec2 uLightMapPx;
  float lampLight(vec2 world) {
    float light = texture2D(uLight, vec2(world.x, world.y + uLightMapPx.y) / uLightMapPx).r;
    return 1.0 - exp(-light * ${(BUILDS_UP / LIGHT_SCALE).toFixed(3)});
  }
  vec3 tintInLight(float light) {
    return mix(uTint, max(uTint, vec3(${LAMPLIGHT.map((c) => c.toFixed(3)).join(', ')})), light);
  }
  vec3 lampTint(vec2 world) {
    return tintInLight(lampLight(world));
  }
  vec3 lampTintOnGround(vec2 world) {
    vec2 pixel = floor(world);
    vec2 cell = mod(pixel, 4.0);
    // (A 4×4 Bayer threshold, worked out instead of looked up.)
    vec2 fine = mod(cell, 2.0);
    vec2 coarse = floor(cell * 0.5);
    float threshold = (4.0 * mod(2.0 * fine.x + 3.0 * fine.y, 4.0)
      + mod(2.0 * coarse.x + 3.0 * coarse.y, 4.0) + 0.5) / 16.0;
    float light = lampLight(pixel + 0.5);
    return tintInLight(floor(light * ${STEPS.toFixed(1)} + threshold) / ${STEPS.toFixed(1)});
  }
`;
