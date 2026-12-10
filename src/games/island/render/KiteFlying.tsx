import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { KITE_BRIDLE, KITE_FRAME_COUNT, KITE_KEYS } from '../assets/paintKite';
import type { GameState } from '../core/game/gameState';
import type { LightingUniforms } from './lighting';
import { placeTopLeft } from './rodPose';
import { createSpriteGeometry } from './spriteGeometry';
import { createSpriteMaterial, showAnimationFrameAt } from './spriteMaterial';
import { standingSpriteZ, worldYFromMapPx } from './worldSpace';

/** The kid's raised hand, holding the string (from the feet, map pixels): as the ball's in a throw. */
const HAND = { side: 5, up: 9 } as const;
/** Where the kite flies, all the way up: this far out to its side and up from the hand. */
const KITE_REACH = { out: 22, up: 40 } as const;
/** How far the kite dips and drifts in the breeze (at the base breeze), and how quickly. */
const DRIFT_PX = { x: 2, y: 2 } as const;
const DRIFT_HZ = { x: 0.23, y: 0.37 } as const;
/** The string sags this far below a straight line (map pixels, at full height). */
const SAG_PX = 7;
/** Enough string for the longest line, a pixel at a time. */
const STRING_PIXELS = 64;
const TAIL_FRAME_SECONDS = 0.2;
const IN_FRONT = 0.003;

interface KiteFlyingProps {
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
  /** The breeze (the trees' sway): the kite drifts further in a stronger one. */
  readonly windStrength: () => number;
  readonly calmWind: number;
}

/**
 * The kid's kite on a dry afternoon: up over the field on its string from the kid's raised hand,
 * drifting with the breeze, its tail waving (island only). The string is drawn a pixel at a time,
 * so it stays crisp at any angle.
 */
export function KiteFlying({
  state,
  atlas,
  lighting,
  windStrength,
  calmWind,
}: KiteFlyingProps): JSX.Element {
  const kiteFrame = atlas.frame(KITE_KEYS.kite);
  const stringFrame = atlas.frame(KITE_KEYS.string);
  const kiteGeometry = useMemo(() => createSpriteGeometry(kiteFrame), [kiteFrame]);
  const stringGeometry = useMemo(() => createSpriteGeometry(stringFrame), [stringFrame]);
  const kiteMaterial = useMemo(
    () => createSpriteMaterial(atlas.texture, lighting),
    [atlas, lighting],
  );
  const stringMaterial = useMemo(
    () => createSpriteMaterial(atlas.texture, lighting),
    [atlas, lighting],
  );
  useEffect(() => () => kiteGeometry.dispose(), [kiteGeometry]);
  useEffect(() => () => stringGeometry.dispose(), [stringGeometry]);
  useEffect(() => () => kiteMaterial.dispose(), [kiteMaterial]);
  useEffect(() => () => stringMaterial.dispose(), [stringMaterial]);
  const kite = useRef<Mesh>(null);
  const string = useRef<(Mesh | null)[]>([]);

  useFrame(({ clock }) => {
    const p = state.playmates;
    const pixels = string.current;
    const up = p !== null && !p.kid.hidden && p.kite.height > 0;
    if (kite.current) kite.current.visible = up;
    if (!p || !up || !kite.current) {
      for (const pixel of pixels) if (pixel) pixel.visible = false;
      return;
    }
    const t = state.interpolation;
    const kx = Math.round(p.kid.previousX + (p.kid.x - p.kid.previousX) * t);
    const ky = Math.round(p.kid.previousY + (p.kid.y - p.kid.previousY) * t);
    const side = p.kite.side === 'left' ? -1 : 1;
    const hand = { x: kx + side * HAND.side, y: ky - HAND.up };
    const h = p.kite.height;
    const seconds = clock.elapsedTime;
    const breeze = calmWind > 0 ? windStrength() / calmWind : 1;
    const to = {
      x: Math.round(
        hand.x +
          side * KITE_REACH.out * h +
          Math.sin(seconds * Math.PI * 2 * DRIFT_HZ.x) * DRIFT_PX.x * breeze * h,
      ),
      y: Math.round(
        hand.y - KITE_REACH.up * h + Math.sin(seconds * Math.PI * 2 * DRIFT_HZ.y) * DRIFT_PX.y * h,
      ),
    };
    const z = standingSpriteZ(ky) + IN_FRONT;
    showAnimationFrameAt(kiteMaterial, seconds, TAIL_FRAME_SECONDS, KITE_FRAME_COUNT);
    placeTopLeft(kite.current, kiteFrame, to.x - KITE_BRIDLE.x, to.y - KITE_BRIDLE.y, z);
    // The string: a gentle curve sagging below the straight line, one pixel per step along it.
    const sag = { x: (hand.x + to.x) / 2, y: (hand.y + to.y) / 2 + SAG_PX * h };
    const steps = Math.min(
      STRING_PIXELS,
      Math.max(Math.abs(to.x - hand.x), Math.abs(to.y - hand.y)),
    );
    pixels.forEach((pixel, i) => {
      if (!pixel) return;
      pixel.visible = i < steps;
      if (i >= steps) return;
      const s = i / steps;
      const a = (1 - s) * (1 - s);
      const b = 2 * (1 - s) * s;
      const c = s * s;
      const x = Math.round(a * hand.x + b * sag.x + c * to.x);
      const y = Math.round(a * hand.y + b * sag.y + c * to.y);
      pixel.position.set(x + 0.5, worldYFromMapPx(y) - 0.5, z);
    });
  });

  return (
    <group>
      <mesh ref={kite} geometry={kiteGeometry} material={kiteMaterial} visible={false} />
      {Array.from({ length: STRING_PIXELS }, (_, i) => (
        <mesh
          key={i}
          ref={(mesh) => {
            string.current[i] = mesh;
          }}
          geometry={stringGeometry}
          material={stringMaterial}
          visible={false}
        />
      ))}
    </group>
  );
}
