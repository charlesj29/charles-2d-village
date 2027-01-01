import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import {
  AdditiveBlending,
  Color,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedMesh,
  LinearFilter,
  Object3D,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  WebGLRenderTarget,
  type WebGLRenderer,
} from 'three';
import type { LightingUniforms } from './lighting';
import { LIGHT_SCALE, LIGHT_SQUASH, NO_LIGHT, type LightSource } from './nightLight';
import { worldYFromMapPx } from './worldSpace';

/** One dot of the light map for this many map pixels (light is soft: smoothed between them). */
const PX_PER_DOT = 4;
/** More lights than any island has on its busiest evening. */
const MOST_LIGHTS = 320;

const VERTEX_SHADER = /* glsl */ `
  attribute float strength;
  varying vec2 vFrom;
  varying float vStrength;
  void main() {
    vFrom = position.xy * 2.0;
    vStrength = strength;
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  }
`;
// Brightest by the lamp, gone at the edge of its reach without a visible rim.
const FRAGMENT_SHADER = /* glsl */ `
  varying vec2 vFrom;
  varying float vStrength;
  void main() {
    float near = max(0.0, 1.0 - length(vFrom));
    float light = pow(near, 1.6) * vStrength * ${LIGHT_SCALE.toFixed(2)};
    gl_FragColor = vec4(vec3(light), 1.0);
  }
`;

interface LightMapPainter {
  /** Draws the lights as they are now, and hands the picture to the materials. */
  readonly paint: (gl: WebGLRenderer, lighting: LightingUniforms) => void;
  readonly dispose: () => void;
}

/** Everything needed to draw the lights from above, added up. */
function createLightMap(widthPx: number, heightPx: number): LightMapPainter {
  const target = new WebGLRenderTarget(
    Math.ceil(widthPx / PX_PER_DOT),
    Math.ceil(heightPx / PX_PER_DOT),
    { magFilter: LinearFilter, minFilter: LinearFilter, depthBuffer: false },
  );
  const camera = new OrthographicCamera(0, widthPx, 0, -heightPx, 0, 2);
  camera.position.z = 1;
  const geometry = new PlaneGeometry(1, 1);
  const strengths = new InstancedBufferAttribute(new Float32Array(MOST_LIGHTS), 1);
  strengths.setUsage(DynamicDrawUsage);
  geometry.setAttribute('strength', strengths);
  const material = new ShaderMaterial({
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    blending: AdditiveBlending,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const lights = new InstancedMesh(geometry, material, MOST_LIGHTS);
  lights.instanceMatrix.setUsage(DynamicDrawUsage);
  lights.frustumCulled = false;
  const scene = new Scene();
  scene.background = new Color(0, 0, 0);
  scene.add(lights);
  const placer = new Object3D();

  /** Lays the lights out; returns how many are lit. */
  const layOut = (sources: ReadonlySet<LightSource>): number => {
    let lit = 0;
    for (const { x, y, reach, strength } of sources) {
      if (strength <= 0 || lit >= MOST_LIGHTS) continue;
      placer.position.set(x, worldYFromMapPx(y), 0);
      placer.scale.set(reach * 2, reach * 2 * LIGHT_SQUASH, 1);
      placer.updateMatrix();
      lights.setMatrixAt(lit, placer.matrix);
      strengths.setX(lit, strength);
      lit++;
    }
    lights.count = lit;
    lights.instanceMatrix.needsUpdate = true;
    strengths.needsUpdate = true;
    return lit;
  };
  let dark = true;
  return {
    paint: (gl, lighting) => {
      const lit = layOut(lighting.sources);
      lighting.uLight.value = lit > 0 ? target.texture : NO_LIGHT;
      if (lit === 0 && dark) return;
      dark = lit === 0;
      const before = gl.getRenderTarget();
      gl.setRenderTarget(target);
      gl.render(scene, camera);
      gl.setRenderTarget(before);
    },
    dispose: () => {
      target.dispose();
      geometry.dispose();
      material.dispose();
      lights.dispose();
    },
  };
}

interface LightMapProps {
  readonly lighting: LightingUniforms;
  readonly widthPx: number;
  readonly heightPx: number;
}

/**
 * Draws every light there is now into one small picture of the island, which all world materials read
 * (`LAMP_SHADER`). By day nothing is lit, and nothing is drawn.
 */
export function LightMap({ lighting, widthPx, heightPx }: LightMapProps): null {
  const map = useMemo(() => createLightMap(widthPx, heightPx), [widthPx, heightPx]);
  useEffect(() => () => map.dispose(), [map]);
  useEffect(() => {
    lighting.uLightMapPx.value.set(widthPx, heightPx);
    return () => {
      lighting.uLight.value = NO_LIGHT;
    };
  }, [lighting, widthPx, heightPx]);

  useFrame(({ gl }) => {
    map.paint(gl, lighting);
  });
  return null;
}
