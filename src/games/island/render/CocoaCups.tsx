import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { COCOA_KEYS } from '../assets/paintCocoa';
import { ISLAND_CONFIG } from '../core/config';
import { playerFootY, type Player } from '../core/entities/player';
import type { GameState } from '../core/game/gameState';
import { hasCocoa } from '../core/systems/cocoaStand';
import type { LightingUniforms } from './lighting';
import { placeTopLeft } from './rodPose';
import { seatLiftPx } from './seatLift';
import { createSpriteGeometry } from './spriteGeometry';
import { createSpriteMaterial } from './spriteMaterial';
import { wispAt } from './steamWisps';
import { standingSpriteZ } from './worldSpace';

/** Where the mug is held (its top-left, from the middle of the feet): before the chest. */
const HELD_BY_FACING = {
  left: [-9, -7],
  right: [2, -7],
  down: [-3, -6],
  up: [2, -7],
} as const satisfies Record<string, readonly [number, number]>;
/** Every so often a sip: the mug goes up to the mouth for a moment. */
const SIP_EVERY_SECONDS = 4.5;
const SIP_SECONDS = 0.9;
const SIP_UP_PX = 3;
/** Each drinker sips in their own time. */
const SIP_APART = 1.7;
const RISE_PX = 7;
const IN_FRONT = 0.0025;

interface CupOfProps {
  readonly state: GameState;
  readonly body: Player;
  readonly turn: number;
  /** Has a cup in hand now. */
  readonly holding: () => boolean;
  /** The character the camera follows: snapped to the screen's pixels, like its sprite. */
  readonly followed?: boolean;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

function CupOf(props: CupOfProps): JSX.Element {
  const { state, body, turn, holding, followed = false, atlas, lighting } = props;
  const mugFrame = atlas.frame(COCOA_KEYS.mugRight);
  const steamFrame = atlas.frame(COCOA_KEYS.steam[0]);
  const geometries = useMemo(
    () => ({
      right: createSpriteGeometry(atlas.frame(COCOA_KEYS.mugRight)),
      left: createSpriteGeometry(atlas.frame(COCOA_KEYS.mugLeft)),
      steam: COCOA_KEYS.steam.map((key) => createSpriteGeometry(atlas.frame(key))),
    }),
    [atlas],
  );
  useEffect(
    () => () => {
      geometries.right.dispose();
      geometries.left.dispose();
      geometries.steam.forEach((g) => g.dispose());
    },
    [geometries],
  );
  const material = useMemo(() => createSpriteMaterial(atlas.texture, lighting), [atlas, lighting]);
  useEffect(() => () => material.dispose(), [material]);
  const mug = useRef<Mesh>(null);
  const steam = useRef<Mesh>(null);

  useFrame(({ clock, camera, viewport }) => {
    if (!mug.current || !steam.current) return;
    // (Seen from behind, it's in front of them: out of sight.)
    const shown = holding() && !body.sitting?.climb && body.facing !== 'up';
    mug.current.visible = shown;
    steam.current.visible = false;
    if (!shown) return;
    const scale = followed && 'zoom' in camera ? (camera.zoom as number) * viewport.dpr : 1;
    const snap = (value: number): number => Math.round(value * scale) / scale;
    const at = state.interpolation;
    const smoothY = body.previousY + (body.y - body.previousY) * at;
    const x = snap(body.previousX + (body.x - body.previousX) * at);
    const y = snap(smoothY) - seatLiftPx(body);
    const z = standingSpriteZ(snap(playerFootY(smoothY, ISLAND_CONFIG.player))) + IN_FRONT;
    const [dx, dy] = HELD_BY_FACING[body.facing];
    const now = clock.elapsedTime + turn * SIP_APART;
    const sipping = !body.moving && now % SIP_EVERY_SECONDS < SIP_SECONDS;
    const top = y + dy - (sipping ? SIP_UP_PX : 0);
    mug.current.geometry = body.facing === 'left' ? geometries.left : geometries.right;
    placeTopLeft(mug.current, mugFrame, x + dx, top, z);
    // (Facing us the curl would cross their face.)
    const wisp = sipping || body.facing === 'down' ? null : wispAt(now, 0, RISE_PX);
    if (!wisp) return;
    steam.current.visible = true;
    steam.current.geometry = geometries.steam[wisp.shape] ?? steam.current.geometry;
    const wispTop = top - steamFrame.height + 1 - wisp.risePx;
    placeTopLeft(steam.current, steamFrame, x + dx + 2, wispTop, z);
  });

  return (
    <group>
      <mesh ref={steam} geometry={geometries.steam[0]} material={material} visible={false} />
      <mesh ref={mug} geometry={geometries.right} material={material} visible={false} />
    </group>
  );
}

interface CocoaCupsProps {
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/** Steaming mugs in the hands of the skaters at the cocoa stand, and yours once you've taken one. */
export function CocoaCups({ state, atlas, lighting }: CocoaCupsProps): JSX.Element {
  const shared = { state, atlas, lighting };
  return (
    <group>
      {state.villagers.map((villager) => (
        <CupOf
          key={villager.id}
          {...shared}
          body={villager}
          turn={villager.id + 1}
          holding={() => hasCocoa(villager)}
        />
      ))}
      <CupOf
        {...shared}
        body={state.player}
        turn={0}
        followed
        holding={() => state.cocoa.cupSeconds > 0}
      />
    </group>
  );
}
