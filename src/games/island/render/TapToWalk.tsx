import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import { Vector3, type Camera, type Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { STICK_BASE_KEY, STICK_KNOB_KEY, STICK_RANGE_PX, STICK_RUN_KEY } from '../assets/paintUi';
import { ISLAND_CONFIG } from '../core/config';
import { setStick, tapAt, type GameState } from '../core/game/gameState';
import { noteActivity } from '../core/game/idleTour';
import type { Spot } from '../core/systems/bodies';
import { stickIntent } from '../core/systems/stick';
import { Presses } from './presses';
import { createSpriteGeometry } from './spriteGeometry';
import { createSpriteMaterial } from './spriteMaterial';
import { worldYFromMapPx } from './worldSpace';

/** The joystick is drawn over everything (rain and mist included). */
const STICK_Z = 70;
/** About how big a pixel of the joystick is on the screen (CSS px): as big on a tablet as on a phone. */
const STICK_PIXEL = 1.5;

interface TapToWalkProps {
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
}

/** The world point (x, y) under a screen point, for this camera. */
function underScreen(canvas: HTMLCanvasElement, camera: Camera, { x, y }: Spot): Vector3 {
  const rect = canvas.getBoundingClientRect();
  return new Vector3(
    ((x - rect.left) / rect.width) * 2 - 1,
    -((y - rect.top) / rect.height) * 2 + 1,
    0,
  ).unproject(camera);
}

/** How many world units (art pixels) one CSS pixel covers. */
function worldPerCssPx(canvas: HTMLCanvasElement, camera: Camera): number {
  const [from, to] = [0, 100].map((x) => underScreen(canvas, camera, { x, y: 0 }).x);
  return ((to ?? 0) - (from ?? 0)) / 100;
}

/**
 * Taps, clicks and drags on the canvas. A tap or click (a press that hardly
 * moves, however long) walks there, or up to the thing tapped to use it, or
 * turns the page of an open message. On phones, a drag anywhere brings up a
 * joystick where the finger came down: the player walks the way it is dragged
 * (eight ways; out at the ring's edge runs) until the finger lets go. Pulled further, the
 * ring comes along, so turning round is always quick. Every finger counts on its own.
 */
export function TapToWalk({ state, atlas }: TapToWalkProps): JSX.Element {
  const canvas = useThree((three) => three.gl.domElement);
  const camera = useThree((three) => three.camera);
  const dpr = useThree((three) => three.viewport.dpr);
  const presses = useMemo(() => new Presses(), []);
  const base = useRef<Mesh>(null);
  const knob = useRef<Mesh>(null);
  const geometries = useMemo(
    () => ({
      walking: createSpriteGeometry(atlas.frame(STICK_BASE_KEY)),
      running: createSpriteGeometry(atlas.frame(STICK_RUN_KEY)),
      knob: createSpriteGeometry(atlas.frame(STICK_KNOB_KEY)),
    }),
    [atlas],
  );
  // Not darkened at night: the joystick is part of the screen, not the island.
  const material = useMemo(() => createSpriteMaterial(atlas.texture), [atlas]);
  useEffect(
    () => () => Object.values(geometries).forEach((geometry) => geometry.dispose()),
    [geometries],
  );
  useEffect(() => () => material.dispose(), [material]);

  useEffect(() => {
    const where = (event: PointerEvent): Spot => ({ x: event.clientX, y: event.clientY });
    const letGoOfStick = (): void => {
      if (!presses.stick) setStick(state, null);
    };
    const onDown = (event: PointerEvent): void => {
      const touch = event.pointerType === 'touch';
      if (!touch && (!event.isPrimary || event.button !== 0)) return;
      if (touch) canvas.setPointerCapture(event.pointerId);
      presses.start(event.pointerId, where(event), touch);
    };
    const onMove = (event: PointerEvent): void => {
      if (presses.move(event.pointerId, where(event), ISLAND_CONFIG.touch.reachPx)) {
        noteActivity(state, ISLAND_CONFIG); // (brings the camera back from the tour)
      }
    };
    const onUp = (event: PointerEvent): void => {
      const ended = presses.end(event.pointerId, where(event));
      letGoOfStick();
      // (A tap while the other thumb steers only turns pages: the walk is the joystick's.)
      if (!ended?.tap || (ended.steering && !state.dialog)) return;
      // A tap during the ambient tour just brings the camera back.
      if (noteActivity(state, ISLAND_CONFIG)) return;
      // Taps on phones always walk (there are no keys); mouse and pen clicks only if switched on.
      const touch = event.pointerType === 'touch';
      const canWalk = touch || ISLAND_CONFIG.pointer.clickToWalk;
      const point = underScreen(canvas, camera, where(event));
      const slackPx = touch ? ISLAND_CONFIG.touch.tapSlackPx * worldPerCssPx(canvas, camera) : 0;
      const mapPoint = { x: point.x, y: worldYFromMapPx(point.y) };
      tapAt(state, mapPoint, ISLAND_CONFIG, canWalk, slackPx);
    };
    const onCancel = (event: PointerEvent): void => {
      presses.drop(event.pointerId);
      letGoOfStick();
    };
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onCancel);
    return () => {
      presses.clear();
      setStick(state, null);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onCancel);
    };
  }, [canvas, camera, state, presses]);

  // Every frame while dragging: the walking direction, and the joystick drawn under the thumb
  // (the knob towards the finger, as far as the ring).
  useFrame(() => {
    const { stick } = presses;
    if (base.current) base.current.visible = stick !== null;
    if (knob.current) knob.current.visible = stick !== null;
    if (!stick || !base.current || !knob.current) return;
    const { touch } = ISLAND_CONFIG;
    const dx = stick.at.x - stick.from.x;
    const dy = stick.at.y - stick.from.y;
    const intent = stickIntent(dx, dy, touch, state.stick);
    setStick(state, intent);
    const perCss = worldPerCssPx(canvas, camera);
    const device = perCss / dpr;
    const toWhole = (at: number): number => Math.round(at / device) * device;
    // (Whole device pixels for each of its own, whatever the island's are.)
    const size = Math.max(1, Math.round(STICK_PIXEL * dpr)) * device;
    const reach = (STICK_RANGE_PX * size) / touch.reachPx;
    const middle = underScreen(canvas, camera, stick.from);
    base.current.geometry = intent?.run ? geometries.running : geometries.walking;
    base.current.scale.setScalar(size);
    knob.current.scale.setScalar(size);
    base.current.position.set(toWhole(middle.x), toWhole(middle.y), STICK_Z);
    knob.current.position.set(
      toWhole(middle.x + dx * reach),
      toWhole(middle.y - dy * reach),
      STICK_Z + 0.01,
    );
  });

  return (
    <>
      <mesh ref={base} geometry={geometries.walking} material={material} visible={false} />
      <mesh ref={knob} geometry={geometries.knob} material={material} visible={false} />
    </>
  );
}
