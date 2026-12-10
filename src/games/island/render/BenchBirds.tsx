import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { BIRD_COLORS, BIRD_FRAMES, birdKey } from '../assets/paintBirds';
import { SHADOW_KEYS } from '../assets/paintShadows';
import { ISLAND_CONFIG } from '../core/config';
import type { GameState } from '../core/game/gameState';
import type { PerchBird } from '../core/systems/benchBirds';
import type { LightingUniforms } from './lighting';
import { createSpriteGeometry } from './spriteGeometry';
import { createShadowMaterial, createSpriteMaterial, setAnimationFrame } from './spriteMaterial';
import { SHADOW_Z, standingSpriteZ, worldYFromMapPx } from './worldSpace';

/** Flying in or off, above the roofs and trees (as the other little birds). */
const FLYING_Z = 42;
/** Wing beats in flight; pecks and blinks on the ground. */
const FLAP_SECONDS = 0.09;
const PECK_SECONDS = 0.28;
const BLINK_EVERY_SECONDS = 3.1;
const BLINK_SECONDS = 0.14;
/** Low enough to cast its little shadow on the ground (map px): on the ground or just hopping. */
const SHADOW_BELOW_PX = 4;

function perchFrame(bird: PerchBird, seconds: number): number {
  if (bird.flight?.kind === 'fly') {
    return Math.floor(seconds / FLAP_SECONDS) % 2 === 0
      ? BIRD_FRAMES.wingsUp
      : BIRD_FRAMES.wingsDown;
  }
  if (bird.flight) return BIRD_FRAMES.stand;
  const offset = bird.id * 0.7;
  if (
    bird.idle === 'peck' &&
    !bird.onSeat &&
    Math.floor((seconds + offset) / PECK_SECONDS) % 3 === 0
  ) {
    return BIRD_FRAMES.peck;
  }
  return (seconds + offset) % BLINK_EVERY_SECONDS < BLINK_SECONDS
    ? BIRD_FRAMES.blink
    : BIRD_FRAMES.stand;
}

interface BenchBirdsProps {
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/** The sparrows that keep you company on a bench (island only; see `core/systems/benchBirds`). */
export function BenchBirds({ state, atlas, lighting }: BenchBirdsProps): JSX.Element {
  const most = Math.ceil(ISLAND_CONFIG.benchBirds.count.max);
  const geometries = useMemo(
    () =>
      new Map(
        BIRD_COLORS.map((color) => [color, createSpriteGeometry(atlas.frame(birdKey(color)))]),
      ),
    [atlas],
  );
  const shadowGeometry = useMemo(
    () => createSpriteGeometry(atlas.frame(SHADOW_KEYS.tiny)),
    [atlas],
  );
  // One material per bird (each its own frame), and the shadows'.
  const materials = useMemo(
    () => Array.from({ length: most }, () => createSpriteMaterial(atlas.texture, lighting)),
    [atlas, lighting, most],
  );
  const shadowMaterial = useMemo(
    () => createShadowMaterial(atlas.texture, lighting),
    [atlas, lighting],
  );
  useEffect(() => () => geometries.forEach((g) => g.dispose()), [geometries]);
  useEffect(() => () => shadowGeometry.dispose(), [shadowGeometry]);
  useEffect(() => () => materials.forEach((m) => m.dispose()), [materials]);
  useEffect(() => () => shadowMaterial.dispose(), [shadowMaterial]);
  const birds = useRef<(Mesh | null)[]>([]);
  const shadows = useRef<(Mesh | null)[]>([]);
  const frameHeight = atlas.frame(birdKey('brown')).height;

  useFrame(({ clock }) => {
    const flock = state.benchBirds.birds;
    const t = state.interpolation;
    for (let i = 0; i < most; i++) {
      const mesh = birds.current[i];
      const shadow = shadows.current[i];
      const material = materials[i];
      if (!mesh || !shadow || !material) continue;
      const bird = flock[i];
      mesh.visible = bird !== undefined;
      shadow.visible = false;
      if (!bird) continue;
      const geometry = geometries.get(bird.color);
      if (geometry && mesh.geometry !== geometry) mesh.geometry = geometry;
      setAnimationFrame(material, perchFrame(bird, clock.elapsedTime));
      const x = Math.round(bird.previousX + (bird.x - bird.previousX) * t);
      const footY = Math.round(bird.previousY + (bird.y - bird.previousY) * t);
      const lift = Math.round(bird.previousLift + (bird.lift - bird.previousLift) * t);
      mesh.scale.x = bird.facing === 'right' ? -1 : 1;
      mesh.position.set(
        x,
        worldYFromMapPx(footY - lift) + frameHeight / 2,
        bird.flight?.kind === 'fly' ? FLYING_Z : standingSpriteZ(footY),
      );
      shadow.visible = !bird.onSeat && lift <= SHADOW_BELOW_PX;
      shadow.position.set(x, worldYFromMapPx(footY), SHADOW_Z);
    }
  });

  return (
    <group>
      {Array.from({ length: most }, (_, i) => (
        <group key={i}>
          <mesh
            ref={(mesh) => {
              shadows.current[i] = mesh;
            }}
            geometry={shadowGeometry}
            material={shadowMaterial}
            visible={false}
          />
          <mesh
            ref={(mesh) => {
              birds.current[i] = mesh;
            }}
            geometry={geometries.get('brown')}
            material={materials[i]}
            visible={false}
          />
        </group>
      ))}
    </group>
  );
}
