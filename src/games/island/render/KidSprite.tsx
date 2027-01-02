import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { SPLASH_KEYS } from '../assets/paintLakeLife';
import { KID_FRAMES, kidKey, kidWinterKey, type KidView } from '../assets/paintPlaymates';
import { SHADOW_KEYS } from '../assets/paintShadows';
import { ISLAND_CONFIG } from '../core/config';
import { snowingSeason, type GameState } from '../core/game/gameState';
import { tileOf } from '../core/systems/playmateMotion';
import type { Child, ChildMate } from '../core/systems/playTeam';
import type { LightingUniforms } from './lighting';
import { createSpriteGeometry, setSpriteGeometryFrame } from './spriteGeometry';
import { createShadowMaterial, createSpriteMaterial, setAnimationFrame } from './spriteMaterial';
import { SHADOW_Z, standingSpriteZ, worldYFromMapPx } from './worldSpace';

const WALK_FRAME_SECONDS = 0.16;
/** Running (a game of tag), their legs go faster than at a stroll. */
const RUN_FRAME_SECONDS = 0.11;
const RUN_FROM = 1.3;
/** Feet sit this far above the sprites' bottom edge (the outline row). */
const FOOT_INSET_PX = 1;
/** Hopping (in a puddle, or for joy): how high, and how fast the splash flickers. */
const HOP_PX = 2;
const SPLASH_FRAME_SECONDS = 0.18;
const IN_FRONT = 0.002;

const viewOf = (kid: ChildMate): KidView =>
  kid.facing === 'up' ? 'back' : kid.facing === 'down' ? 'front' : 'side';

function frameOf(kid: ChildMate, seconds: number): number {
  if (kid.moving) {
    const { kidSpeedTilesPerSecond } = ISLAND_CONFIG.playmates;
    const stroll = kidSpeedTilesPerSecond * ISLAND_CONFIG.map.tileSizePx;
    const stepFor = kid.speedPx > stroll * RUN_FROM ? RUN_FRAME_SECONDS : WALK_FRAME_SECONDS;
    return KID_FRAMES.walk[Math.floor(seconds / stepFor) % 2] ?? 0;
  }
  return kid.pose === 'stand' ? KID_FRAMES.stand : KID_FRAMES[kid.pose];
}

interface KidSpriteProps {
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
  readonly child: Child;
}

/** One of the two children: walking, throwing, cheering, hopping in a puddle; wrapped up in winter. */
export function KidSprite({ state, atlas, lighting, child }: KidSpriteProps): JSX.Element | null {
  const p = state.playmates;
  const kid = p?.[child] ?? null;
  const size = atlas.frame(kidKey('front', child));
  const splashSize = atlas.frame(SPLASH_KEYS[0]);
  const geometries = useMemo(
    () => ({
      kid: createSpriteGeometry(atlas.frame(kidKey('front', child))),
      shadow: createSpriteGeometry(atlas.frame(SHADOW_KEYS.small)),
      splashes: SPLASH_KEYS.slice(0, 2).map((key) => createSpriteGeometry(atlas.frame(key))),
    }),
    [atlas, child],
  );
  const materials = useMemo(
    () => ({
      kid: createSpriteMaterial(atlas.texture, lighting),
      splash: createSpriteMaterial(atlas.texture, lighting),
      shadow: createShadowMaterial(atlas.texture, lighting),
    }),
    [atlas, lighting],
  );
  useEffect(
    () => () => {
      geometries.kid.dispose();
      geometries.shadow.dispose();
      geometries.splashes.forEach((g) => g.dispose());
    },
    [geometries],
  );
  useEffect(() => () => Object.values(materials).forEach((m) => m.dispose()), [materials]);
  const body = useRef<Mesh>(null);
  const shadow = useRef<Mesh>(null);
  const splash = useRef<Mesh>(null);
  const shownKey = useRef(kidKey('front', child));

  useFrame(({ clock }) => {
    if (!p || !kid || !body.current || !shadow.current || !splash.current) return;
    const seconds = clock.elapsedTime;
    const t = state.interpolation;
    const x = Math.round(kid.previousX + (kid.x - kid.previousX) * t);
    const y = Math.round(kid.previousY + (kid.y - kid.previousY) * t);
    // (On the way through the door they are drawn with it: see `HomeDoors`.)
    const seen = !kid.hidden && !state.doorways.passing.has(kid);
    body.current.visible = seen;
    shadow.current.visible = seen;
    const view = viewOf(kid);
    // (In winter, wrapped up warm.)
    const key = (snowingSeason(state, ISLAND_CONFIG) ? kidWinterKey : kidKey)(view, child);
    if (key !== shownKey.current) {
      setSpriteGeometryFrame(geometries.kid, atlas.frame(key));
      shownKey.current = key;
    }
    setAnimationFrame(materials.kid, frameOf(kid, seconds));
    // (Drawn facing left; mirrored to the right.)
    body.current.scale.x = kid.facing === 'right' ? -1 : 1;
    // A little hop: in a puddle (with a splash at the feet), or for joy.
    const jumping = kid.pose === 'cheer' && !kid.moving && !kid.hidden;
    const inPuddle =
      jumping &&
      p.mode === 'splash' &&
      (child === 'kid' || p.puddles.includes(tileOf(kid, p.ground)));
    const hop = inPuddle || (jumping && (p.mode === 'hide' || p.mode === 'boat')) ? HOP_PX : 0;
    body.current.position.set(
      x,
      worldYFromMapPx(y + FOOT_INSET_PX - hop) + size.height / 2,
      standingSpriteZ(y),
    );
    splash.current.visible = inPuddle;
    const crown = geometries.splashes[Math.floor(seconds / SPLASH_FRAME_SECONDS) % 2];
    if (inPuddle && crown) {
      if (splash.current.geometry !== crown) splash.current.geometry = crown;
      splash.current.position.set(
        x,
        worldYFromMapPx(y + 2) + splashSize.height / 2,
        standingSpriteZ(y) + IN_FRONT,
      );
    }
    shadow.current.position.set(x + 1, worldYFromMapPx(y), SHADOW_Z);
  });

  if (!kid) return null;
  return (
    <group>
      <mesh ref={shadow} geometry={geometries.shadow} material={materials.shadow} />
      <mesh ref={body} geometry={geometries.kid} material={materials.kid} />
      <mesh
        ref={splash}
        geometry={geometries.splashes[0]}
        material={materials.splash}
        visible={false}
      />
    </group>
  );
}
