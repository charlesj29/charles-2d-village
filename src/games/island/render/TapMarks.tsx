import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { BufferGeometry, Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { TAP_CORNER_KEY, TAP_GROUND_KEY, TAP_NOWHERE_KEY } from '../assets/paintUi';
import type { GameState } from '../core/game/gameState';
import { markedBox } from '../core/systems/tapMark';
import { useIslandUiStore } from '../state';
import { createSpriteGeometry } from './spriteGeometry';
import { createSpriteMaterial } from './spriteMaterial';
import { worldYFromMapPx } from './worldSpace';

/** Over the whole island (a spot behind a tree shows too), under the arrow and the joystick. */
const MARK_Z = 59;
/** How quickly the ring closes in on the spot (seconds a frame), and then breathes. */
const CLOSE_SECONDS = 0.07;
const BREATHE_SECONDS = 0.4;
/** The corners start this far out and settle round the thing. */
const CORNERS_FROM_PX = 4;
/** Which way each corner lies from the middle of the box. */
const CORNERS = [
  [-1, 1],
  [1, 1],
  [-1, -1],
  [1, -1],
] as const;

interface TapMarksProps {
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
}

/**
 * The mark of the last tap: a ring where you are walking to, four corners round whoever or whatever
 * you tapped (they go along), or a small cross where there is no way. Not darkened at night: it is an
 * answer to your finger, not a thing on the island.
 */
export function TapMarks({ state, atlas }: TapMarksProps): JSX.Element {
  const ground = useRef<Mesh>(null);
  const corners = useRef<(Mesh | null)[]>([]);
  const material = useMemo(() => createSpriteMaterial(atlas.texture), [atlas]);
  const geometries = useMemo(() => {
    const each = (key: string): BufferGeometry[] =>
      atlas.variants(key).map((variant) => createSpriteGeometry(atlas.frame(variant)));
    return {
      ring: each(TAP_GROUND_KEY),
      corners: each(TAP_CORNER_KEY),
      cross: each(TAP_NOWHERE_KEY),
    };
  }, [atlas]);
  useEffect(() => () => material.dispose(), [material]);
  useEffect(
    () => () =>
      Object.values(geometries)
        .flat()
        .forEach((geometry) => geometry.dispose()),
    [geometries],
  );

  useFrame(() => {
    const mark = state.tapMark;
    const calm = useIslandUiStore.getState().reduceMotion;
    const onGround = mark !== null && mark.kind !== 'thing';
    if (ground.current) ground.current.visible = onGround;
    for (const mesh of corners.current) if (mesh) mesh.visible = mark?.kind === 'thing';
    if (!mark) return;
    const closing = calm ? Infinity : Math.floor(mark.age / CLOSE_SECONDS);
    const breath = calm ? 0 : Math.floor(mark.age / BREATHE_SECONDS) % 2;
    if (mark.kind === 'thing') {
      const box = markedBox(mark);
      const out = Math.max(0, CORNERS_FROM_PX - closing) + breath;
      CORNERS.forEach(([right, up], i) => {
        const x = right < 0 ? box.left - out : box.right + out;
        const y = up > 0 ? box.top - out : box.bottom + out;
        corners.current[i]?.position.set(Math.round(x), worldYFromMapPx(Math.round(y)), MARK_Z);
      });
      return;
    }
    const mesh = ground.current;
    if (!mesh) return;
    const frame = Math.min(1 + breath, closing);
    const ring = geometries.ring[frame];
    const cross = geometries.cross[0];
    const shape = mark.kind === 'ground' ? ring : cross;
    if (shape) mesh.geometry = shape;
    mesh.position.set(Math.round(mark.x), worldYFromMapPx(Math.round(mark.y)), MARK_Z);
  });

  return (
    <>
      <mesh ref={ground} geometry={geometries.ring[0]} material={material} visible={false} />
      {geometries.corners.map((geometry, i) => (
        <mesh
          key={i}
          ref={(mesh) => {
            corners.current[i] = mesh;
          }}
          geometry={geometry}
          material={material}
          visible={false}
        />
      ))}
    </>
  );
}
