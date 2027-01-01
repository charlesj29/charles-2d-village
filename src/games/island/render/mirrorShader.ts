// The lake's mirror. Whatever stands by the lake is drawn a second time into a small picture of it, head down
// from its feet (`render/LakeMirror.tsx`), and the lake's shader shows that picture broken up by ripples. A
// standing sprite's depth says where its feet are (`standingSpriteZ`), so every sprite material can turn
// itself over in the water without knowing what it draws.
import { DataTexture, FloatType, RGFormat, Vector4, type Texture } from 'three';
import { ISLAND_CONFIG } from '../core/config';
import { NO_WATER } from './mirrorShore';
import { FLYING_Z, standingSpriteZ } from './worldSpace';

const { reachTiles, beachShare } = ISLAND_CONFIG.render.lake.mirror;
/** How far above the water (px) things still show in it. */
export const MIRROR_REACH_PX = reachTiles * ISLAND_CONFIG.map.tileSizePx;
/** From this share of the mirror's reach on, things fade out of it (so nobody walking off blinks out). */
const FADES_FROM = 0.6;
const FOOT_Z = standingSpriteZ(0);
const PX_PER_Z = 1 / (standingSpriteZ(1) - FOOT_Z);

const nothing = (): Texture => {
  const texture = new DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1);
  texture.needsUpdate = true;
  return texture;
};
/** No picture in the water: rooms, and islands without a lake. */
export const NO_PICTURE = nothing();
export const NO_SHORE = new DataTexture(new Float32Array([NO_WATER, 0]), 1, 1, RGFormat, FloatType);
NO_SHORE.needsUpdate = true;

/** Shared (not copied) by every material: only one picture is being drawn at a time. */
export const MIRROR_UNIFORMS = {
  /** 1 while the picture in the water is being drawn. */
  uMirroring: { value: 0 },
  /** See `mirrorShore`, and the piece of the map it (and the picture) covers: left, top, width, height (px). */
  uMirrorShore: { value: NO_SHORE as Texture },
  uMirrorArea: { value: new Vector4(0, 0, 1, 1) },
};
export type MirrorUniforms = typeof MIRROR_UNIFORMS;

/**
 * For vertex shaders of standing sprites: `onScreen(placed, middle)` from the vertex's and the sprite's
 * middle's place in the model.
 */
export const MIRROR_VERTEX_SHADER = /* glsl */ `
  uniform float uMirroring;
  uniform sampler2D uMirrorShore;
  uniform vec4 uMirrorArea;
  /** How clearly it shows: less, the further up the bank it stands (1 on the screen itself). */
  varying float vShows;
  vec4 onScreen(vec4 placed, vec4 middle) {
    vShows = 1.0;
    if (uMirroring < 0.5) return projectionMatrix * modelViewMatrix * placed;
    vec4 nowhere = vec4(2.0, 2.0, 2.0, 1.0);
    vec4 world = modelMatrix * placed;
    // Flat on the ground, or up in the sky: not in the water.
    if (world.z < ${FOOT_Z.toFixed(1)} || world.z > ${(FLYING_Z - 1).toFixed(1)}) return nowhere;
    float foot = floor((world.z - ${FOOT_Z.toFixed(1)}) * ${PX_PER_Z.toFixed(1)} + 0.5);
    vec2 at = (vec2((modelMatrix * middle).x, foot - 1.0) - uMirrorArea.xy) / uMirrorArea.zw;
    if (at.x < 0.0 || at.x > 1.0 || at.y < 0.0 || at.y > 1.0) return nowhere;
    float beach = textureLod(uMirrorShore, at, 0.0).r;
    if (beach > ${MIRROR_REACH_PX.toFixed(1)}) return nowhere;
    vShows = 1.0 - smoothstep(${(FADES_FROM * MIRROR_REACH_PX).toFixed(1)}, ${MIRROR_REACH_PX.toFixed(1)}, beach);
    // Head down from its feet, and most of the beach between it and the water left out.
    world.y = -(2.0 * foot + floor(beach * ${beachShare.toFixed(2)} + 0.5)) - world.y;
    return projectionMatrix * viewMatrix * world;
  }
`;
