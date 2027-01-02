import { FrontSide, LessDepth, ShaderMaterial, type Texture } from 'three';
import { ISLAND_CONFIG } from '../core/config';
import { DAYLIGHT, lampUniforms, type LightingUniforms } from './lighting';
import { MIRROR_UNIFORMS, MIRROR_VERTEX_SHADER } from './mirrorShader';
import { LAMP_SHADER } from './nightLight';

// One shader for every sprite (terrain quads and instanced objects). Animated
// sprites are horizontal strips in the atlas; each vertex carries the u
// distance between frames, so a single `uFrame` uniform animates everything
// drawn with the material (no per-frame CPU work). Static sprites use stride 0.
const VERTEX_SHADER = /* glsl */ `
  attribute float animStride;
  uniform float uFrame;
  varying vec2 vUv;
  varying vec2 vWorld;
  ${MIRROR_VERTEX_SHADER}
  void main() {
    vUv = uv + vec2(animStride * uFrame, 0.0);
    vec4 local = vec4(position, 1.0);
    vec4 middle = vec4(0.0, 0.0, 0.0, 1.0);
    #ifdef USE_INSTANCING
      local = instanceMatrix * local;
      middle = instanceMatrix * middle;
    #endif
    vWorld = (modelMatrix * local).xy;
    gl_Position = onScreen(local, middle);
  }
`;

// Pixel art has hard alpha: discard transparent texels. Colours are only
// multiplied by the day/night tint, or by lamplight (the canvas renders in linear/flat mode).
// (Whoever is in the sea is drawn only above the waterline.)
const FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D map;
  uniform float uWaterline;
  varying vec2 vUv;
  varying vec2 vWorld;
  varying float vShows;
  ${LAMP_SHADER}
  void main() {
    vec4 color = texture2D(map, vUv);
    if (color.a < 0.5 || vWorld.y < uWaterline) discard;
    gl_FragColor = vec4(color.rgb * lampTint(vWorld), color.a * vShows);
  }
`;

/** Below everything on the map: nothing is cut off. */
const HIGH_AND_DRY = -1e6;

export interface SpriteMaterial extends ShaderMaterial {
  uniforms: {
    map: { value: Texture };
    uFrame: { value: number };
    /** (Only where something can be in the water: see `setWaterline`.) */
    uWaterline?: { value: number };
    uLightsOn: { value: number };
  } & ReturnType<typeof lampUniforms>;
}

/** Uniforms every sprite material starts with; lighting ones are shared, not copied. */
function spriteUniforms(
  atlasTexture: Texture,
  lighting: LightingUniforms,
): SpriteMaterial['uniforms'] {
  return {
    map: { value: atlasTexture },
    uFrame: { value: 0 },
    uWaterline: { value: HIGH_AND_DRY },
    ...lampUniforms(lighting),
    uLightsOn: lighting.uLightsOn,
  };
}

export function createSpriteMaterial(
  atlasTexture: Texture,
  lighting: LightingUniforms = DAYLIGHT,
): SpriteMaterial {
  return new ShaderMaterial({
    uniforms: { ...spriteUniforms(atlasTexture, lighting), ...MIRROR_UNIFORMS },
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    side: FrontSide,
  }) as SpriteMaterial;
}

/** Shows the animation frame for `elapsedSeconds` on every animated sprite (once per rendered frame). */
export function showAnimationFrameAt(
  material: SpriteMaterial,
  elapsedSeconds: number,
  frameSeconds: number,
  frameCount: number,
): void {
  material.uniforms.uFrame.value = Math.floor(elapsedSeconds / frameSeconds) % frameCount;
}

/** In the water up to here (world y): nothing is drawn below it. Null: on dry land. */
export function setWaterline(material: SpriteMaterial, worldY: number | null): void {
  const { uWaterline } = material.uniforms;
  if (uWaterline) uWaterline.value = worldY ?? HIGH_AND_DRY;
}

/** Shows a specific frame of every animated sprite drawn with this material (e.g. the player's walk cycle). */
export function setAnimationFrame(material: SpriteMaterial, frameIndex: number): void {
  material.uniforms.uFrame.value = frameIndex;
}

// A standing thing's shadow lies at its foot and, as the sun gets low, stretches to the right: its left
// edge stays, its right edge moves out, by whole pixels so it keeps to the art's grid.
const SHADOW_VERTEX_SHADER = /* glsl */ `
  uniform float uShadowLength;
  uniform float uStretch;
  uniform float uMostPx;
  varying vec2 vUv;
  varying vec2 vWorld;
  void main() {
    vUv = uv;
    vec4 local = vec4(position, 1.0);
    float width = max(position.x, 0.0) * 2.0;
    local.x += floor(min(width * uStretch, uMostPx) * uShadowLength + 0.5);
    #ifdef USE_INSTANCING
      local = instanceMatrix * local;
    #endif
    vWorld = (modelMatrix * local).xy;
    gl_Position = projectionMatrix * modelViewMatrix * local;
  }
`;

// Shadows keep their painted alpha (blended), unlike every other sprite.
const SHADOW_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D map;
  uniform float uShadowStrength;
  varying vec2 vUv;
  varying vec2 vWorld;
  ${LAMP_SHADER}
  void main() {
    vec4 color = texture2D(map, vUv);
    float alpha = color.a * uShadowStrength;
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(color.rgb * lampTint(vWorld), alpha);
  }
`;

/**
 * Material for soft cast shadows. They blend over the ground, but write depth
 * and use a strict depth test: where two shadows overlap (same depth), the
 * second is rejected, so overlaps never get darker. Anything standing is
 * closer to the camera and hides the shadow underneath it. `afloat`: the shadow of something up in
 * the air (a cloud, a bird in flight), which doesn't stretch in the evening.
 */
export function createShadowMaterial(
  atlasTexture: Texture,
  lighting: LightingUniforms = DAYLIGHT,
  afloat = false,
): SpriteMaterial {
  const { stretch, mostPx } = ISLAND_CONFIG.goldenHour;
  return new ShaderMaterial({
    uniforms: {
      ...spriteUniforms(atlasTexture, lighting),
      uShadowLength: lighting.uShadowLength,
      uShadowStrength: lighting.uShadowStrength,
      uStretch: { value: afloat ? 0 : stretch },
      uMostPx: { value: mostPx },
    },
    vertexShader: SHADOW_VERTEX_SHADER,
    fragmentShader: SHADOW_FRAGMENT_SHADER,
    side: FrontSide,
    transparent: true,
    depthWrite: true,
    depthFunc: LessDepth,
  }) as SpriteMaterial;
}

// Mist keeps its painted alpha, faded as a whole (it comes and goes with the morning).
const MIST_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D map;
  uniform float uOpacity;
  varying vec2 vUv;
  varying vec2 vWorld;
  ${LAMP_SHADER}
  void main() {
    vec4 color = texture2D(map, vUv);
    float alpha = color.a * uOpacity;
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(color.rgb * lampTint(vWorld), alpha);
  }
`;

export interface MistMaterial extends ShaderMaterial {
  uniforms: SpriteMaterial['uniforms'] & { uOpacity: { value: number } };
}

/**
 * Material for mist banks: blended like the soft shadows, but without writing
 * depth (overlapping banks just thicken a little), and faded by `uOpacity`.
 */
export function createMistMaterial(
  atlasTexture: Texture,
  lighting: LightingUniforms,
): MistMaterial {
  return new ShaderMaterial({
    uniforms: { ...spriteUniforms(atlasTexture, lighting), uOpacity: { value: 0 } },
    vertexShader: VERTEX_SHADER,
    fragmentShader: MIST_FRAGMENT_SHADER,
    side: FrontSide,
    transparent: true,
    depthWrite: false,
  }) as MistMaterial;
}

/** Fades the mist as a whole (0 = gone). */
export function setMistOpacity(material: MistMaterial, opacity: number): void {
  material.uniforms.uOpacity.value = opacity;
}

// Window lights glow by themselves: untinted, and only drawn while lights are on.
const LIGHTS_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D map;
  uniform float uLightsOn;
  varying vec2 vUv;
  varying float vShows;
  void main() {
    vec4 color = texture2D(map, vUv);
    if (color.a < 0.5 || uLightsOn < 0.5) discard;
    gl_FragColor = vec4(color.rgb, color.a * vShows);
  }
`;

/**
 * Material for `*_lights` overlays (lit window panes): hard alpha like any
 * sprite, but not darkened at night, and hidden while the lights are off.
 */
export function createLightsMaterial(
  atlasTexture: Texture,
  lighting: LightingUniforms,
): SpriteMaterial {
  return new ShaderMaterial({
    uniforms: { ...spriteUniforms(atlasTexture, lighting), ...MIRROR_UNIFORMS },
    vertexShader: VERTEX_SHADER,
    fragmentShader: LIGHTS_FRAGMENT_SHADER,
    side: FrontSide,
  }) as SpriteMaterial;
}
