import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import {
  Color,
  Mesh,
  NearestFilter,
  OrthographicCamera,
  ShaderMaterial,
  WebGLRenderTarget,
  type Camera,
  type Scene,
  type WebGLRenderer,
} from 'three';
import { ISLAND_CONFIG } from '../core/config';
import type { World } from '../core/world/world';
import { MIRROR_UNIFORMS, NO_PICTURE, NO_SHORE } from './mirrorShader';
import { createMirrorShoreTexture, mirrorArea, mirrorShore, type MirrorArea } from './mirrorShore';
import { LAKE_PICTURE } from './lakeShader';
import { worldYFromMapPx } from './worldSpace';

/** Sprites that can turn over in the water are on this layer too. */
const MIRROR_LAYER = 1;
/** How often newly drawn things are looked for. */
const LOOK_SECONDS = 0.4;
const CAMERA_Z = 100;

const canMirror = (mesh: Mesh): boolean =>
  mesh.material instanceof ShaderMaterial && 'uMirroring' in mesh.material.uniforms;

/** Whether any of the lake is on screen. */
function inView(camera: Camera, area: MirrorArea): boolean {
  if (!(camera instanceof OrthographicCamera)) return true;
  const { x, y } = camera.position;
  const [halfWidth, halfHeight] = [
    (camera.right - camera.left) / 2 / camera.zoom,
    (camera.top - camera.bottom) / 2 / camera.zoom,
  ];
  return (
    x + halfWidth > area.left &&
    x - halfWidth < area.left + area.width &&
    -y + halfHeight > area.top &&
    -y - halfHeight < area.top + area.height
  );
}

interface MirrorPainter {
  readonly paint: (gl: WebGLRenderer, scene: Scene) => void;
  readonly dispose: () => void;
}

function createMirror(
  world: World,
  tileSizePx: number,
): (MirrorPainter & { area: MirrorArea }) | null {
  const { mirror, shoreTiles } = ISLAND_CONFIG.render.lake;
  const area = mirrorArea(world, tileSizePx, mirror.reachTiles * tileSizePx);
  if (!area) return null;
  const shore = createMirrorShoreTexture(mirrorShore(world, area, tileSizePx, shoreTiles));
  const target = new WebGLRenderTarget(area.width, area.height, {
    magFilter: NearestFilter,
    minFilter: NearestFilter,
  });
  const right = area.left + area.width;
  const bottom = worldYFromMapPx(area.top + area.height);
  // (Top and bottom swapped: sprites turned over still face the camera, and row 0 is the map's top row.)
  const camera = new OrthographicCamera(
    area.left,
    right,
    bottom,
    worldYFromMapPx(area.top),
    0,
    CAMERA_Z,
  );
  camera.position.z = CAMERA_Z;
  camera.layers.set(MIRROR_LAYER);
  const clearColour = new Color();
  return {
    area,
    paint: (gl, scene) => {
      MIRROR_UNIFORMS.uMirrorShore.value = shore;
      MIRROR_UNIFORMS.uMirrorArea.value.set(area.left, area.top, area.width, area.height);
      LAKE_PICTURE.value = target.texture;
      const { background } = scene;
      const before = gl.getRenderTarget();
      gl.getClearColor(clearColour);
      const clearAlpha = gl.getClearAlpha();
      scene.background = null;
      gl.setClearColor(0x000000, 0);
      MIRROR_UNIFORMS.uMirroring.value = 1;
      gl.setRenderTarget(target);
      gl.render(scene, camera);
      gl.setRenderTarget(before);
      MIRROR_UNIFORMS.uMirroring.value = 0;
      gl.setClearColor(clearColour, clearAlpha);
      scene.background = background;
    },
    dispose: () => {
      shore.dispose();
      target.dispose();
      MIRROR_UNIFORMS.uMirrorShore.value = NO_SHORE;
      LAKE_PICTURE.value = NO_PICTURE;
    },
  };
}

interface LakeMirrorProps {
  readonly world: World;
  readonly tileSizePx: number;
}

/** Draws what stands by the lake, head down, into the picture its water shows. */
export function LakeMirror({ world, tileSizePx }: LakeMirrorProps): null {
  const scene = useThree((state) => state.scene);
  const mirror = useMemo(() => createMirror(world, tileSizePx), [world, tileSizePx]);
  useEffect(() => () => mirror?.dispose(), [mirror]);
  const since = useRef({ paint: Infinity, look: Infinity });

  useFrame(({ gl, camera }, deltaSeconds) => {
    const clock = since.current;
    clock.paint += deltaSeconds;
    clock.look += deltaSeconds;
    if (!mirror || clock.paint < ISLAND_CONFIG.render.lake.mirror.everySeconds) return;
    if (!inView(camera, mirror.area)) return;
    clock.paint = 0;
    if (clock.look >= LOOK_SECONDS) {
      clock.look = 0;
      scene.traverse((thing) => {
        if (thing instanceof Mesh && canMirror(thing)) thing.layers.enable(MIRROR_LAYER);
      });
    }
    mirror.paint(gl, scene);
  });
  return null;
}
