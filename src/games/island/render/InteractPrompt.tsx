import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { animalKey } from '../assets/animalFrames';
import { COCOA_KEYS } from '../assets/paintCocoa';
import { DAY_OUT_KEYS } from '../assets/paintDaysOut';
import {
  MERCHANT_AWNING_FROM,
  MERCHANT_FOOT_UP_PX,
  MERCHANT_SETUP_KEY,
  MERCHANT_TABLE_PX,
} from '../assets/paintMerchant';
import { dogKey } from '../assets/paintPuppy';
import { PROMPT_KEY } from '../assets/paintUi';
import { ISLAND_CONFIG } from '../core/config';
import { PLAYER_HEIGHT } from '../assets/playerPixels';
import { playerFootY } from '../core/entities/player';
import type { GameState } from '../core/game/gameState';
import type { InteractTarget } from '../core/systems/interaction';
import { OBJECT_REGISTRY } from '../core/world/objects';
import { objectSpriteKey } from './objectSpriteKeys';
import { createSpriteGeometry } from './spriteGeometry';
import { createSpriteMaterial } from './spriteMaterial';
import { worldYFromMapPx } from './worldSpace';

/** Above every sprite in the world (they top out near z = 32 on a 192-tile map). */
const PROMPT_Z = 60;
const GAP_PX = 2;
/** Roughly how tall a door is on the building sprites. */
const DOOR_HEIGHT_PX = 22;
/** How far a find on the sand rises above its tile's middle. */
const FIND_RISE_PX = 4;
/** The key bobs one pixel up and down. */
const BOB_SECONDS = 0.5;

/** Where the arrow goes: centred above the top of the target's sprite (map pixels). */
function promptAnchor(
  target: InteractTarget,
  state: GameState,
  atlas: SpriteAtlas,
): { x: number; topY: number } {
  const tile = ISLAND_CONFIG.map.tileSizePx;
  if (target.kind === 'villager') {
    const { villager } = target;
    const t = state.interpolation;
    const footY = Math.round(
      playerFootY(villager.previousY + (villager.y - villager.previousY) * t, ISLAND_CONFIG.player),
    );
    return {
      x: villager.previousX + (villager.x - villager.previousX) * t,
      topY: footY - PLAYER_HEIGHT,
    };
  }
  if (target.kind === 'animal') {
    const { animal } = target;
    const t = state.interpolation;
    const height = atlas.frame(animalKey(animal.kind, 'side')).height;
    return {
      x: animal.previousX + (animal.x - animal.previousX) * t,
      topY: Math.round(animal.previousY + (animal.y - animal.previousY) * t) - height,
    };
  }
  if (target.kind === 'pet') {
    const { who, at } = target.pet;
    const t = state.interpolation;
    const key = who === 'cat' ? animalKey('cat', 'side') : dogKey('side');
    return {
      x: at.previousX + (at.x - at.previousX) * t,
      topY: Math.round(at.previousY + (at.y - at.previousY) * t) - atlas.frame(key).height,
    };
  }
  if (target.kind === 'water' || target.kind === 'crumbs') {
    // Over the water where the float would go (looking out from the dock's end, above the head).
    const waterMid = (target.tile.y + 0.5) * tile;
    const headTop = Math.round(playerFootY(state.player.y, ISLAND_CONFIG.player)) - PLAYER_HEIGHT;
    return {
      x: (target.tile.x + 0.5) * tile,
      topY: state.player.facing === 'up' ? Math.min(waterMid, headTop) : waterMid,
    };
  }
  if (target.kind === 'find') {
    // Over the find; over your head when it's at your feet (the arrow would cover you).
    const { find } = target;
    const atFeet =
      find.x === Math.floor(state.player.x / tile) && find.y === Math.floor(state.player.y / tile);
    const headTop = Math.round(playerFootY(state.player.y, ISLAND_CONFIG.player)) - PLAYER_HEIGHT;
    return {
      x: (find.x + 0.5) * tile,
      topY: atFeet ? headTop : (find.y + 0.5) * tile - FIND_RISE_PX,
    };
  }
  if (target.kind === 'cocoa') {
    const height = atlas.frame(COCOA_KEYS.stand).height;
    return { x: (target.tile.x + 0.5) * tile, topY: (target.tile.y + 1) * tile - height };
  }
  if (target.kind === 'wares') {
    // Over the middle of the stall (just the table and boxes while it goes up).
    const stall = state.merchant.plan?.stall.tiles[0] ?? target.tile;
    const { height } = atlas.frame(MERCHANT_SETUP_KEY);
    const topPx = state.merchant.setUp >= MERCHANT_AWNING_FROM ? height : MERCHANT_TABLE_PX;
    return { x: (stall.x + 1) * tile, topY: (stall.y + 1) * tile - MERCHANT_FOOT_UP_PX - topPx };
  }
  if (target.kind === 'picnic') {
    // On the place they keep for you (over it, it would cover you, standing behind).
    const yours = state.picnic?.yours ?? { x: 0, y: 0 };
    return { x: (yours.x + 0.5) * tile, topY: (yours.y + 1) * tile };
  }
  if (target.kind === 'ground') {
    return { x: (target.seat.x + 0.5) * tile, topY: (target.seat.y + 0.5) * tile };
  }
  if (target.kind === 'patch') {
    return { x: (target.tile.x + 0.5) * tile, topY: target.tile.y * tile };
  }
  if (target.kind === 'easel') {
    const { height } = atlas.frame(DAY_OUT_KEYS.easel);
    return { x: (target.tile.x + 0.5) * tile, topY: (target.tile.y + 1) * tile - height };
  }
  if (target.kind === 'harvest') {
    // Over the place they keep for you, at the middle of the table.
    const yours = state.harvest.place?.yours ?? { x: 0, y: 0 };
    return { x: (yours.x + 0.5) * tile, topY: (yours.y + 0.5) * tile };
  }
  const { object } = target;
  const { footprint, door } = OBJECT_REGISTRY[object.kind];
  if (door) {
    // Buildings answer at their door, so the arrow points at the door.
    return {
      x: (object.x + door.x + 0.5) * tile,
      topY: (object.y + door.y + 1) * tile - DOOR_HEIGHT_PX,
    };
  }
  const spriteHeight = atlas.frame(objectSpriteKey(state.world, object, atlas)).height;
  return {
    x: (object.x + footprint.width / 2) * tile,
    topY: (object.y + footprint.height) * tile - spriteHeight,
  };
}

interface InteractPromptProps {
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
}

/**
 * A small bobbing arrow pointing down at whatever the player could interact with,
 * hidden while a message is open. Reads the game state every frame (no React).
 */
export function InteractPrompt({ state, atlas }: InteractPromptProps): JSX.Element {
  const meshRef = useRef<Mesh>(null);
  const frame = atlas.frame(PROMPT_KEY);
  const geometry = useMemo(() => createSpriteGeometry(frame), [frame]);
  const material = useMemo(() => createSpriteMaterial(atlas.texture), [atlas]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);

  useFrame(({ clock }) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const target = state.dialog || state.panel ? null : state.interactTarget;
    mesh.visible = target !== null;
    if (!target) return;
    const anchor = promptAnchor(target, state, atlas);
    const bob = Math.floor(clock.elapsedTime / BOB_SECONDS) % 2;
    mesh.position.set(
      Math.round(anchor.x),
      worldYFromMapPx(anchor.topY) + GAP_PX + bob + frame.height / 2,
      PROMPT_Z,
    );
  });

  return <mesh ref={meshRef} geometry={geometry} material={material} visible={false} />;
}
