import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import { Vector3, type Camera, type Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { STICK_BASE_KEY, STICK_KNOB_KEY, STICK_RANGE_PX } from '../assets/paintUi';
import { ISLAND_CONFIG } from '../core/config';
import { setStick, tapAt, type GameState } from '../core/game/gameState';
import { noteActivity } from '../core/game/idleTour';
import { stickIntent } from '../core/systems/stick';
import { createSpriteGeometry } from './spriteGeometry';
import { createSpriteMaterial } from './spriteMaterial';
import { worldYFromMapPx } from './worldSpace';

/** A press that moves less than this (CSS px) is a tap, however long it is held. */
const TAP_SLOP_PX = 12;
/** The joystick is drawn over everything (rain and mist included). */
const STICK_Z = 70;

interface Press {
  readonly id: number;
  readonly touch: boolean;
  /** Where the finger came down (CSS px): the joystick's middle. */
  readonly startX: number;
  readonly startY: number;
  /** Where the finger is now (CSS px). */
  x: number;
  y: number;
  /** Dragged past a tap: the joystick is out. */
  dragging: boolean;
}

interface TapToWalkProps {
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
}

/** The world point (x, y) under a screen point, for this camera. */
function underScreen(canvas: HTMLCanvasElement, camera: Camera, x: number, y: number): Vector3 {
  const rect = canvas.getBoundingClientRect();
  return new Vector3(
    ((x - rect.left) / rect.width) * 2 - 1,
    -((y - rect.top) / rect.height) * 2 + 1,
    0,
  ).unproject(camera);
}

/**
 * Taps, clicks and drags on the canvas. A tap or click (a press that hardly
 * moves, however long) walks there, or up to the thing tapped to use it, or
 * turns the page of an open message. On phones, a drag anywhere brings up a
 * joystick where the finger came down: the player walks the way it is dragged
 * (eight ways; further out runs) until the finger lets go.
 */
export function TapToWalk({ state, atlas }: TapToWalkProps): JSX.Element {
  const canvas = useThree((three) => three.gl.domElement);
  const camera = useThree((three) => three.camera);
  const press = useRef<Press | null>(null);
  const base = useRef<Mesh>(null);
  const knob = useRef<Mesh>(null);
  const baseGeometry = useMemo(() => createSpriteGeometry(atlas.frame(STICK_BASE_KEY)), [atlas]);
  const knobGeometry = useMemo(() => createSpriteGeometry(atlas.frame(STICK_KNOB_KEY)), [atlas]);
  // Not darkened at night: the joystick is part of the screen, not the island.
  const material = useMemo(() => createSpriteMaterial(atlas.texture), [atlas]);
  useEffect(() => () => baseGeometry.dispose(), [baseGeometry]);
  useEffect(() => () => knobGeometry.dispose(), [knobGeometry]);
  useEffect(() => () => material.dispose(), [material]);

  useEffect(() => {
    const letGo = (): void => {
      press.current = null;
      setStick(state, null);
    };
    const onDown = (event: PointerEvent): void => {
      if (!event.isPrimary || event.button !== 0) return;
      letGo();
      const touch = event.pointerType === 'touch';
      if (touch) canvas.setPointerCapture(event.pointerId);
      press.current = {
        id: event.pointerId,
        touch,
        startX: event.clientX,
        startY: event.clientY,
        x: event.clientX,
        y: event.clientY,
        dragging: false,
      };
    };
    const onMove = (event: PointerEvent): void => {
      const current = press.current;
      if (!current || event.pointerId !== current.id) return;
      current.x = event.clientX;
      current.y = event.clientY;
      const moved = Math.hypot(current.x - current.startX, current.y - current.startY);
      if (current.touch && !current.dragging && moved > TAP_SLOP_PX) {
        current.dragging = true;
        noteActivity(state, ISLAND_CONFIG); // (brings the camera back from the tour)
      }
    };
    const onUp = (event: PointerEvent): void => {
      const current = press.current;
      if (!current || event.pointerId !== current.id) return;
      const moved = Math.hypot(event.clientX - current.startX, event.clientY - current.startY);
      const dragged = current.dragging || moved > TAP_SLOP_PX;
      letGo();
      if (dragged) return;
      // A tap during the ambient tour just brings the camera back.
      if (noteActivity(state, ISLAND_CONFIG)) return;
      // Taps on phones always walk (there are no keys); mouse and pen clicks only if switched on.
      const canWalk = current.touch || ISLAND_CONFIG.pointer.clickToWalk;
      const point = underScreen(canvas, camera, event.clientX, event.clientY);
      tapAt(state, { x: point.x, y: worldYFromMapPx(point.y) }, ISLAND_CONFIG, canWalk);
    };
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', letGo);
    return () => {
      letGo();
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', letGo);
    };
  }, [canvas, camera, state]);

  // Every frame while dragging: the walking direction, and the joystick drawn under the thumb
  // (the ring where it came down, the knob towards the finger, kept inside the ring).
  useFrame(() => {
    const current = press.current;
    const dragging = current?.dragging === true;
    if (base.current) base.current.visible = dragging;
    if (knob.current) knob.current.visible = dragging;
    if (!current || !dragging) return;
    const dx = current.x - current.startX;
    const dy = current.y - current.startY;
    setStick(state, stickIntent(dx, dy, state.player.facing, ISLAND_CONFIG.touch));
    const middle = underScreen(canvas, camera, current.startX, current.startY);
    const finger = underScreen(canvas, camera, current.x, current.y);
    const offX = finger.x - middle.x;
    const offY = finger.y - middle.y;
    const reach = Math.hypot(offX, offY);
    const scale = reach > STICK_RANGE_PX ? STICK_RANGE_PX / reach : 1;
    base.current?.position.set(Math.round(middle.x), Math.round(middle.y), STICK_Z);
    knob.current?.position.set(
      Math.round(middle.x + offX * scale),
      Math.round(middle.y + offY * scale),
      STICK_Z + 0.01,
    );
  });

  return (
    <>
      <mesh ref={base} geometry={baseGeometry} material={material} visible={false} />
      <mesh ref={knob} geometry={knobGeometry} material={material} visible={false} />
    </>
  );
}
