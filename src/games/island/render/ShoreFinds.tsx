import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { SHORE_GLINT_FRAMES, SHORE_GLINT_KEY, shoreFindKey } from '../assets/paintShoreFinds';
import { ISLAND_CONFIG } from '../core/config';
import { SHORE_FIND_IDS, type ShoreFindId } from '../core/content/shore';
import type { GameState } from '../core/game/gameState';
import { useIslandUiStore } from '../state';
import type { LightingUniforms } from './lighting';
import { createSpriteGeometry } from './spriteGeometry';
import { createSpriteMaterial, setAnimationFrame } from './spriteMaterial';
import { GROUND_DECAL_Z, worldYFromMapPx } from './worldSpace';

/** The glint just over its find (still under anything standing). */
const GLINT_Z = GROUND_DECAL_Z + 0.01;
/** Where on the find the glint catches (map px from the tile's top-left). */
const GLINT_AT = { x: 9, y: 7 } as const;
/** Each find glints at its own moment (seconds apart, by its place in the list). */
const GLINT_STAGGER_SECONDS = 0.9;

interface ShoreFindsProps {
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/** Which frame of the glint shows now (-1: none): a speck, a cross, a star, a cross, gone. */
function glintFrame(seconds: number): number {
  const { glintEverySeconds, glintSeconds } = ISLAND_CONFIG.shore;
  const into = seconds % glintEverySeconds;
  if (into >= glintSeconds) return -1;
  const step = Math.floor((into / glintSeconds) * (SHORE_GLINT_FRAMES * 2 - 1));
  return step < SHORE_GLINT_FRAMES ? step : SHORE_GLINT_FRAMES * 2 - 2 - step;
}

/** What the sea left on the beach today to pick up (island only; see `core/systems/shoreFinds`). */
export function ShoreFinds({ state, atlas, lighting }: ShoreFindsProps): JSX.Element {
  const most = ISLAND_CONFIG.shore.findsPerDay;
  const tile = ISLAND_CONFIG.map.tileSizePx;
  const geometries = useMemo(
    () =>
      new Map<ShoreFindId, ReturnType<typeof createSpriteGeometry>>(
        SHORE_FIND_IDS.map((id) => [id, createSpriteGeometry(atlas.frame(shoreFindKey(id)))]),
      ),
    [atlas],
  );
  const glintGeometry = useMemo(() => createSpriteGeometry(atlas.frame(SHORE_GLINT_KEY)), [atlas]);
  const material = useMemo(() => createSpriteMaterial(atlas.texture, lighting), [atlas, lighting]);
  // One per glint (each its own frame).
  const glintMaterials = useMemo(
    () => Array.from({ length: most }, () => createSpriteMaterial(atlas.texture, lighting)),
    [atlas, lighting, most],
  );
  useEffect(() => () => geometries.forEach((g) => g.dispose()), [geometries]);
  useEffect(() => () => glintGeometry.dispose(), [glintGeometry]);
  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => () => glintMaterials.forEach((m) => m.dispose()), [glintMaterials]);
  const finds = useRef<(Mesh | null)[]>([]);
  const glints = useRef<(Mesh | null)[]>([]);
  const findHeight = atlas.frame(shoreFindKey('cockle')).height;

  useFrame(({ clock }) => {
    const laid = state.shore.finds;
    const calm = useIslandUiStore.getState().reduceMotion;
    for (let i = 0; i < most; i++) {
      const mesh = finds.current[i];
      const glint = glints.current[i];
      const glintMaterial = glintMaterials[i];
      if (!mesh || !glint || !glintMaterial) continue;
      const find = laid[i];
      const showing = find !== undefined && !find.taken;
      mesh.visible = showing;
      glint.visible = false;
      if (!showing) continue;
      const geometry = geometries.get(find.kind);
      if (geometry && mesh.geometry !== geometry) mesh.geometry = geometry;
      // Resting on the tile's lower middle (its picture's bottom row is the wet sand under it).
      const bottom = (find.y + 1) * tile - 2;
      mesh.position.set(
        (find.x + 0.5) * tile,
        worldYFromMapPx(bottom) + findHeight / 2,
        GROUND_DECAL_Z,
      );
      // (With reduce motion, no twinkling: the finds still show.)
      const frame = calm ? -1 : glintFrame(clock.elapsedTime + i * GLINT_STAGGER_SECONDS);
      if (frame < 0) continue;
      glint.visible = true;
      setAnimationFrame(glintMaterial, frame);
      glint.position.set(
        find.x * tile + GLINT_AT.x,
        worldYFromMapPx(find.y * tile + GLINT_AT.y),
        GLINT_Z,
      );
    }
  });

  return (
    <group>
      {Array.from({ length: most }, (_, i) => (
        <group key={i}>
          <mesh
            ref={(mesh) => {
              finds.current[i] = mesh;
            }}
            geometry={geometries.get('cockle')}
            material={material}
            visible={false}
          />
          <mesh
            ref={(mesh) => {
              glints.current[i] = mesh;
            }}
            geometry={glintGeometry}
            material={glintMaterials[i]}
            visible={false}
          />
        </group>
      ))}
    </group>
  );
}
