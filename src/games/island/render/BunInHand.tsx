import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { BAKERY_KEYS, BUN_FRAME_COUNT } from '../assets/paintBakery';
import { STEAM_KEYS } from '../assets/paintSmoke';
import { ISLAND_CONFIG } from '../core/config';
import { playerFootY } from '../core/entities/player';
import type { GameState } from '../core/game/gameState';
import type { LightingUniforms } from './lighting';
import { placeTopLeft } from './rodPose';
import { seatLiftPx } from './seatLift';
import { createSpriteGeometry } from './spriteGeometry';
import { createSpriteMaterial, setAnimationFrame } from './spriteMaterial';
import { wispAt } from './steamWisps';
import { standingSpriteZ } from './worldSpace';

/** Where it is held (its top-left, from the middle of the feet): before the chest. */
const HELD_BY_FACING = {
  left: [-8, -5],
  right: [3, -5],
  down: [-2, -4],
  up: [3, -5],
} as const satisfies Record<string, readonly [number, number]>;
/** Every so often a bite: up to the mouth for a moment. */
const BITE_EVERY_SECONDS = 4;
const BITE_SECONDS = 0.8;
const BITE_UP_PX = 3;
/** It steams for this first part of its life. */
const WARM_SHARE = 0.4;
const RISE_PX = 6;
const IN_FRONT = 0.0025;

interface BunInHandProps {
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/** The bun you took from the bakery's counter: steaming at first, and smaller bite by bite. */
export function BunInHand({ state, atlas, lighting }: BunInHandProps): JSX.Element {
  const bunFrame = atlas.frame(BAKERY_KEYS.bun);
  const steamFrame = atlas.frame(STEAM_KEYS[0]);
  const geometries = useMemo(
    () => ({
      bun: createSpriteGeometry(atlas.frame(BAKERY_KEYS.bun)),
      steam: STEAM_KEYS.map((key) => createSpriteGeometry(atlas.frame(key))),
    }),
    [atlas],
  );
  const materials = useMemo(
    () => ({
      bun: createSpriteMaterial(atlas.texture, lighting),
      steam: createSpriteMaterial(atlas.texture, lighting),
    }),
    [atlas, lighting],
  );
  useEffect(
    () => () => {
      geometries.bun.dispose();
      geometries.steam.forEach((g) => g.dispose());
    },
    [geometries],
  );
  useEffect(
    () => () => {
      materials.bun.dispose();
      materials.steam.dispose();
    },
    [materials],
  );
  const bun = useRef<Mesh>(null);
  const steam = useRef<Mesh>(null);

  useFrame(({ clock, camera, viewport }) => {
    if (!bun.current || !steam.current) return;
    const { player } = state;
    const left = state.bakery.bunSeconds / ISLAND_CONFIG.bakery.bunSeconds;
    // (Seen from behind, it's in front of you: out of sight.)
    const shown = left > 0 && !player.sitting?.climb && player.facing !== 'up';
    bun.current.visible = shown;
    steam.current.visible = false;
    if (!shown) return;
    // (On the screen's own pixels, like the player, whom the camera follows.)
    const scale = 'zoom' in camera ? (camera.zoom as number) * viewport.dpr : 1;
    const snap = (value: number): number => Math.round(value * scale) / scale;
    const at = state.interpolation;
    const smoothY = player.previousY + (player.y - player.previousY) * at;
    const x = snap(player.previousX + (player.x - player.previousX) * at);
    const y = snap(smoothY) - seatLiftPx(player);
    const z = standingSpriteZ(snap(playerFootY(smoothY, ISLAND_CONFIG.player))) + IN_FRONT;
    const [dx, dy] = HELD_BY_FACING[player.facing];
    const biting = !player.moving && clock.elapsedTime % BITE_EVERY_SECONDS < BITE_SECONDS;
    const top = y + dy - (biting ? BITE_UP_PX : 0);
    setAnimationFrame(
      materials.bun,
      Math.min(BUN_FRAME_COUNT - 1, Math.floor((1 - left) * BUN_FRAME_COUNT)),
    );
    placeTopLeft(bun.current, bunFrame, x + dx, top, z);
    const warm = left > 1 - WARM_SHARE && !biting && player.facing !== 'down';
    const wisp = warm ? wispAt(clock.elapsedTime, 0, RISE_PX) : null;
    if (!wisp) return;
    steam.current.visible = true;
    steam.current.geometry = geometries.steam[wisp.shape] ?? steam.current.geometry;
    placeTopLeft(
      steam.current,
      steamFrame,
      x + dx + 1,
      top - steamFrame.height + 1 - wisp.risePx,
      z,
    );
  });

  return (
    <group>
      <mesh ref={steam} geometry={geometries.steam[0]} material={materials.steam} visible={false} />
      <mesh ref={bun} geometry={geometries.bun} material={materials.bun} visible={false} />
    </group>
  );
}
