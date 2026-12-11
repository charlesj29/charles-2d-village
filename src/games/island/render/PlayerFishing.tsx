import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { BUBBLE_SPRITE, bubbleKey } from '../assets/paintBubbles';
import { CHORE_KEYS } from '../assets/paintChoreProps';
import { catchKey } from '../assets/paintFish';
import { ICE_HOLE_KEY } from '../assets/paintIceHole';
import { FISH_IDS } from '../core/content/fish';
import { ISLAND_CONFIG } from '../core/config';
import { playerFootY } from '../core/entities/player';
import type { GameState } from '../core/game/gameState';
import type { LightingUniforms } from './lighting';
import { BOB_HZ, placeTopLeft, ROD_BY_FACING } from './rodPose';
import { createSpriteGeometry } from './spriteGeometry';
import { createSpriteMaterial } from './spriteMaterial';
import { SEASON_GROUND_Z, standingSpriteZ, worldYFromMapPx } from './worldSpace';

/** The rod sits a hair in front of (or behind) the player holding it. */
const IN_FRONT = 0.002;
/** On a bite the float is pulled under and jerks about: this deep, this often. */
const BITE_DIP_PX = 2;
const BITE_JERK_HZ = 7;
/** The bubble and the catch go over the head (characters are 24 px tall, from the feet point). */
const HEAD_ABOVE_FEET_PX = 25;
const BESIDE_HEAD_PX = 6;
/** Mirrored to the left of the head, a little further out (the head is drawn a pixel left of centre). */
const BUBBLE_SIDE_SWAP_PX = 1;
/** Above everything on the ground, like the villagers' bubbles. */
const OVER_Z = 40;
/** From the feet point (`player.y`) down to where the feet are drawn. */
const FEET_BELOW_POINT = playerFootY(0, ISLAND_CONFIG.player);
/** Through the ice the float sits in its hole: the hole's top-left from the float's. */
const HOLE_FROM_BOBBER = { x: -4, y: -1 } as const;

interface PlayerFishingProps {
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/**
 * The player fishing off the dock: the rod in their hands and the float on the water (pulled
 * under on a bite, with a "!" over their head), then what they caught held up over their head
 * while its message shows. Through the frozen lake the float sits in a hole in the ice. Reads the
 * game state every frame (no React).
 */
export function PlayerFishing({ state, atlas, lighting }: PlayerFishingProps): JSX.Element {
  const geometries = useMemo(
    () => ({
      rodSide: createSpriteGeometry(atlas.frame(CHORE_KEYS.rodSide)),
      rodDown: createSpriteGeometry(atlas.frame(CHORE_KEYS.rodDown)),
      rodUp: createSpriteGeometry(atlas.frame(CHORE_KEYS.rodUp)),
      bobber: createSpriteGeometry(atlas.frame(CHORE_KEYS.bobber)),
      hole: createSpriteGeometry(atlas.frame(ICE_HOLE_KEY)),
      bite: createSpriteGeometry(atlas.frame(bubbleKey('bite'))),
      catches: new Map(FISH_IDS.map((id) => [id, createSpriteGeometry(atlas.frame(catchKey(id)))])),
    }),
    [atlas],
  );
  const material = useMemo(() => createSpriteMaterial(atlas.texture, lighting), [atlas, lighting]);
  // Not tinted by the night: as readable as the message box (like the villagers' bubbles).
  const bubbleMaterial = useMemo(() => createSpriteMaterial(atlas.texture), [atlas]);
  useEffect(
    () => () => {
      const { catches, ...rest } = geometries;
      Object.values(rest).forEach((g) => g.dispose());
      catches.forEach((g) => g.dispose());
    },
    [geometries],
  );
  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => () => bubbleMaterial.dispose(), [bubbleMaterial]);
  const rod = useRef<Mesh>(null);
  const bobber = useRef<Mesh>(null);
  const bite = useRef<Mesh>(null);
  const held = useRef<Mesh>(null);
  const hole = useRef<Mesh>(null);

  useFrame(({ clock, camera, viewport }) => {
    if (!rod.current || !bobber.current || !bite.current || !held.current || !hole.current) return;
    const { player, fishing } = state;
    const line = fishing.line;
    const landed = state.dialog ? fishing.landed : null;
    rod.current.visible = line !== null;
    bobber.current.visible = line !== null;
    bite.current.visible = line?.phase === 'bite';
    held.current.visible = landed !== null;
    hole.current.visible = line !== null && state.lakeIce.frozen;
    if (!line && !landed) return;
    // Snapped like the player's own sprite (to device pixels: the camera follows them).
    const scale = 'zoom' in camera ? (camera.zoom as number) * viewport.dpr : 1;
    const snap = (value: number): number => Math.round(value * scale) / scale;
    const x = snap(player.x);
    const footY = snap(playerFootY(player.y, ISLAND_CONFIG.player));
    const y = footY - FEET_BELOW_POINT;
    const t = clock.elapsedTime;

    if (line) {
      const pose = ROD_BY_FACING[player.facing];
      const geometry =
        pose.key === CHORE_KEYS.rodSide
          ? geometries.rodSide
          : pose.key === CHORE_KEYS.rodUp
            ? geometries.rodUp
            : geometries.rodDown;
      if (rod.current.geometry !== geometry) rod.current.geometry = geometry;
      rod.current.scale.x = pose.mirror ? -1 : 1;
      const feetZ = standingSpriteZ(footY);
      const rodZ = pose.behind ? feetZ - IN_FRONT : feetZ + IN_FRONT;
      placeTopLeft(rod.current, atlas.frame(pose.key), x + pose.rod[0], y + pose.rod[1], rodZ);
      const biting = line.phase === 'bite';
      const bob = biting
        ? BITE_DIP_PX + (Math.sin(t * Math.PI * 2 * BITE_JERK_HZ) > 0 ? 1 : 0)
        : Math.sin(t * Math.PI * 2 * BOB_HZ) > 0.55
          ? 1
          : 0;
      placeTopLeft(
        hole.current,
        atlas.frame(ICE_HOLE_KEY),
        x + pose.bobber[0] + HOLE_FROM_BOBBER.x,
        y + pose.bobber[1] + HOLE_FROM_BOBBER.y,
        SEASON_GROUND_Z,
      );
      placeTopLeft(
        bobber.current,
        atlas.frame(CHORE_KEYS.bobber),
        x + pose.bobber[0],
        y + pose.bobber[1] + bob,
        standingSpriteZ(y + pose.bobber[1]),
      );
      if (biting) {
        // (Looking out over the water the float is up beside the head: the bubble goes to the
        // other side, mirrored so its tail still points at the player.)
        const side = player.facing === 'up' ? -1 : 1;
        bite.current.scale.x = side;
        bite.current.position.set(
          x + side * (BESIDE_HEAD_PX + (side < 0 ? BUBBLE_SIDE_SWAP_PX : 0)),
          worldYFromMapPx(y - HEAD_ABOVE_FEET_PX) + BUBBLE_SPRITE.height / 2,
          OVER_Z,
        );
      }
    }
    if (landed) {
      const geometry = geometries.catches.get(landed);
      if (geometry && held.current.geometry !== geometry) held.current.geometry = geometry;
      const frame = atlas.frame(catchKey(landed));
      placeTopLeft(
        held.current,
        frame,
        Math.round(x - frame.width / 2),
        y - HEAD_ABOVE_FEET_PX - frame.height + 2,
        OVER_Z,
      );
    }
  });

  return (
    <group>
      <mesh ref={hole} geometry={geometries.hole} material={material} visible={false} />
      <mesh ref={rod} geometry={geometries.rodDown} material={material} visible={false} />
      <mesh ref={bobber} geometry={geometries.bobber} material={material} visible={false} />
      <mesh ref={bite} geometry={geometries.bite} material={bubbleMaterial} visible={false} />
      {/* (Untinted too: the catch is shown off, night or day.) */}
      <mesh
        ref={held}
        geometry={geometries.catches.get('perch')}
        material={bubbleMaterial}
        visible={false}
      />
    </group>
  );
}
