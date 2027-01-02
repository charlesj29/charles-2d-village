import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { ISLAND_CONFIG } from '../core/config';
import { playerFootY, type Direction, type Player } from '../core/entities/player';
import type { GameState } from '../core/game/gameState';
import { playerFrameIndex } from '../core/systems/animation';
import type { LightingUniforms } from './lighting';
import { PLAYER_SHADOW } from './objectShadows';
import { seatLiftPx } from './seatLift';
import { createSpriteGeometry, setSpriteGeometryFrame } from './spriteGeometry';
import {
  createShadowMaterial,
  createSpriteMaterial,
  setAnimationFrame,
  setWaterline,
} from './spriteMaterial';
import { SHADOW_Z, standingSpriteZ, worldYFromMapPx } from './worldSpace';

/** Someone up on the lookout sorts just in front of its foot. */
const ON_LOOKOUT_PX = 1;

interface CharacterSpriteProps {
  /** The player or a villager: anything that walks and animates like the player. */
  readonly body: Player;
  /** Atlas key of the animation strip for a facing direction. */
  readonly spriteKeyFor: (facing: Direction) => string;
  /** Read for the interpolation factor between logic steps. */
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
  /**
   * Snap to the screen's device pixels (like the camera) instead of whole art pixels: for the
   * character the camera follows, so the two move together (on a diagonal, whole art pixels
   * jumped unevenly against the smoothly gliding camera and looked like skipped frames).
   */
  readonly followed?: boolean;
  /** In the water: this far down (px), and nothing of them below it. */
  readonly sunkPx?: () => number;
}

/**
 * Draws a character from the simulation every frame: interpolated position
 * snapped to whole pixels (crisp; the followed character to device pixels), the strip for the facing direction, the
 * animation frame, a soft shadow, and depth from the feet so crowns, roofs and
 * fences cover them when they stand behind.
 */
export function CharacterSprite({
  body,
  spriteKeyFor,
  state,
  atlas,
  lighting,
  followed = false,
  sunkPx,
}: CharacterSpriteProps): JSX.Element {
  const meshRef = useRef<Mesh>(null);
  const shadowRef = useRef<Mesh>(null);
  const shownKey = useRef('');
  const geometry = useMemo(
    () => createSpriteGeometry(atlas.frame(spriteKeyFor(body.facing))),
    [atlas, body, spriteKeyFor],
  );
  const material = useMemo(() => createSpriteMaterial(atlas.texture, lighting), [atlas, lighting]);
  const shadowGeometry = useMemo(
    () => createSpriteGeometry(atlas.frame(PLAYER_SHADOW.key)),
    [atlas],
  );
  const shadowMaterial = useMemo(
    () => createShadowMaterial(atlas.texture, lighting),
    [atlas, lighting],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => () => shadowGeometry.dispose(), [shadowGeometry]);
  useEffect(() => () => shadowMaterial.dispose(), [shadowMaterial]);

  useFrame(({ camera, viewport }) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    // Device pixels per art pixel (the camera's zoom times the screen's pixel ratio).
    const scale = followed && 'zoom' in camera ? (camera.zoom as number) * viewport.dpr : 1;
    const snap = (value: number): number => Math.round(value * scale) / scale;
    const key = spriteKeyFor(body.facing);
    const frame = atlas.frame(key);
    if (shownKey.current !== key) {
      setSpriteGeometryFrame(geometry, frame);
      shownKey.current = key;
    }
    setAnimationFrame(material, playerFrameIndex(body, ISLAND_CONFIG.player));
    const t = state.interpolation;
    const x = snap(body.previousX + (body.x - body.previousX) * t);
    const y = body.previousY + (body.y - body.previousY) * t;
    const footY = snap(playerFootY(y, ISLAND_CONFIG.player));
    // Sitting on a bench: drawn up on the seat (depth stays at the feet, in front of the bench).
    const sunk = Math.round(sunkPx?.() ?? 0);
    const lift = seatLiftPx(body) - sunk;
    setWaterline(material, sunk > 0 ? worldYFromMapPx(footY) : null);
    const climb = body.sitting?.climb;
    // Gone in at the lighthouse door (up in the lamp room): not seen outside.
    mesh.visible = !(climb?.view === 'sea' && climb.onTop);
    // On the lookout: drawn in front of it.
    mesh.position.set(
      x,
      worldYFromMapPx(footY - lift) + frame.height / 2,
      standingSpriteZ(climb ? Math.max(footY, climb.footY + ON_LOOKOUT_PX) : footY),
    );
    if (shadowRef.current) shadowRef.current.visible = !body.sitting && sunk === 0;
    shadowRef.current?.position.set(
      x + PLAYER_SHADOW.offsetX,
      worldYFromMapPx(footY + PLAYER_SHADOW.offsetY),
      SHADOW_Z,
    );
  });

  return (
    <>
      <mesh ref={shadowRef} geometry={shadowGeometry} material={shadowMaterial} />
      <mesh ref={meshRef} geometry={geometry} material={material} />
    </>
  );
}
