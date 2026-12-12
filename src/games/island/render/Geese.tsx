import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { GOOSE_KEYS, type GooseWings } from '../assets/paintBirds';
import { SHADOW_KEYS } from '../assets/paintShadows';
import { ISLAND_CONFIG } from '../core/config';
import type { GameState } from '../core/game/gameState';
import { geesePlaces } from '../core/systems/geese';
import type { LightingUniforms } from './lighting';
import { createSpriteGeometry } from './spriteGeometry';
import { createShadowMaterial, createSpriteMaterial } from './spriteMaterial';
import { SHADOW_Z, worldYFromMapPx } from './worldSpace';

/** High over everything (with the seagulls, below the mist and the clouds). */
const GEESE_Z = 45;
/** They fly higher than the gulls: their shadows fall further below them. */
const SHADOW_DROP_PX = 30;
const SHADOW_ASIDE_PX = 5;
/** A steady wing beat: out, up, out, down; each goose a little out of step with the next. */
const BEAT: readonly GooseWings[] = ['out', 'up', 'out', 'down'];
const BEAT_FRAME_SECONDS = 0.15;
const OUT_OF_STEP_SECONDS = 0.23;
const STEP_SECONDS = 1 / ISLAND_CONFIG.loop.stepsPerSecond;

interface GeeseProps {
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/** A V of geese crossing the sky in autumn (`core/systems/geese.ts`), their shadows far below. */
export function Geese({ state, atlas, lighting }: GeeseProps): JSX.Element {
  const most = ISLAND_CONFIG.geese.flockSize.max;
  const geometries = useMemo(
    () => ({
      out: createSpriteGeometry(atlas.frame(GOOSE_KEYS.out)),
      up: createSpriteGeometry(atlas.frame(GOOSE_KEYS.up)),
      down: createSpriteGeometry(atlas.frame(GOOSE_KEYS.down)),
      shadow: createSpriteGeometry(atlas.frame(SHADOW_KEYS.tiny)),
    }),
    [atlas],
  );
  const material = useMemo(() => createSpriteMaterial(atlas.texture, lighting), [atlas, lighting]);
  const shadowMaterial = useMemo(
    () => createShadowMaterial(atlas.texture, lighting, true),
    [atlas, lighting],
  );
  useEffect(() => () => Object.values(geometries).forEach((g) => g.dispose()), [geometries]);
  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => () => shadowMaterial.dispose(), [shadowMaterial]);
  // Two meshes per goose: its shadow, then the goose.
  const meshes = useRef<(Mesh | null)[]>([]);

  useFrame(({ clock }) => {
    const { flight } = state.geese;
    // (Drawn between fixed steps, like everyone else: smooth at any frame rate.)
    const elapsed = flight
      ? Math.max(0, flight.elapsed - (1 - state.interpolation) * STEP_SECONDS)
      : 0;
    const places = flight ? geesePlaces(flight, elapsed, ISLAND_CONFIG.geese) : [];
    for (let i = 0; i < most; i++) {
      const shadow = meshes.current[i * 2];
      const goose = meshes.current[i * 2 + 1];
      if (!shadow || !goose) continue;
      const place = places[i];
      shadow.visible = place !== undefined;
      goose.visible = place !== undefined;
      if (!place) continue;
      const beat = Math.floor((clock.elapsedTime + i * OUT_OF_STEP_SECONDS) / BEAT_FRAME_SECONDS);
      const geometry = geometries[BEAT[beat % BEAT.length] ?? 'out'];
      if (goose.geometry !== geometry) goose.geometry = geometry;
      const x = Math.round(place.x);
      const y = Math.round(place.y);
      goose.position.set(x + 0.5, worldYFromMapPx(y), GEESE_Z);
      shadow.position.set(x + SHADOW_ASIDE_PX, worldYFromMapPx(y + SHADOW_DROP_PX), SHADOW_Z);
    }
  });

  return (
    <group>
      {Array.from({ length: most }, (_, i) => [
        <mesh
          key={`shadow:${String(i)}`}
          ref={(mesh) => {
            meshes.current[i * 2] = mesh;
          }}
          geometry={geometries.shadow}
          material={shadowMaterial}
          visible={false}
        />,
        <mesh
          key={`goose:${String(i)}`}
          ref={(mesh) => {
            meshes.current[i * 2 + 1] = mesh;
          }}
          geometry={geometries.out}
          material={material}
          visible={false}
        />,
      ])}
    </group>
  );
}
