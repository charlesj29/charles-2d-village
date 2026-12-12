import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Group, Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { PICNIC_KEYS } from '../assets/paintPicnic';
import { ISLAND_CONFIG } from '../core/config';
import { playerFootY } from '../core/entities/player';
import type { Villager } from '../core/entities/villager';
import type { GameState } from '../core/game/gameState';
import { picnicNow } from '../core/game/picnicDay';
import { BLANKET_TILES } from '../core/systems/picnic';
import type { LightingUniforms } from './lighting';
import { placeTopLeft } from './rodPose';
import { createSpriteGeometry } from './spriteGeometry';
import { createSpriteMaterial } from './spriteMaterial';
import { GROUND_DECAL_Z, standingSpriteZ } from './worldSpace';

/** Where the basket's foot is (px from the blanket's tiles' top left): in the middle, by the food. */
const BASKET_AT = { x: 18, footY: 46 } as const;
/** Carried at the hip on the side they face (its left edge from their middle), this far up. */
const CARRIED_SIDE = { left: -11, right: -2, down: -9, up: -4 } as const;
const CARRIED_UP_PX = 9;
const IN_FRONT = 0.002;

interface PicnicBlanketProps {
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

const bringsBasket = (v: Villager): boolean =>
  v.activity === 'picnic' && !v.atErrand && !v.hidden && !v.groceries && !v.carrying;

/**
 * The spring picnic: the blanket with lunch on it while anyone sits there, and the basket, carried over
 * by the first to come.
 */
export function PicnicBlanket({ state, atlas, lighting }: PicnicBlanketProps): JSX.Element {
  const blanketFrame = atlas.frame(PICNIC_KEYS.blanket);
  const basketFrame = atlas.frame(PICNIC_KEYS.basket);
  const blanketGeometry = useMemo(() => createSpriteGeometry(blanketFrame), [blanketFrame]);
  const basketGeometry = useMemo(() => createSpriteGeometry(basketFrame), [basketFrame]);
  const material = useMemo(() => createSpriteMaterial(atlas.texture, lighting), [atlas, lighting]);
  useEffect(() => () => blanketGeometry.dispose(), [blanketGeometry]);
  useEffect(() => () => basketGeometry.dispose(), [basketGeometry]);
  useEffect(() => () => material.dispose(), [material]);
  const laid = useRef<Group>(null);
  const blanket = useRef<Mesh>(null);
  const basket = useRef<Mesh>(null);
  const carried = useRef<Mesh>(null);

  useFrame(() => {
    if (!laid.current || !blanket.current || !basket.current || !carried.current) return;
    const tile = ISLAND_CONFIG.map.tileSizePx;
    const picnic = picnicNow(state, ISLAND_CONFIG);
    laid.current.visible = picnic !== null;
    // Whoever is first there brings the basket (unless their arms are full already).
    const bringer = picnic ? undefined : state.villagers.find(bringsBasket);
    carried.current.visible = bringer !== undefined;
    if (picnic) {
      const left = picnic.blanket.x * tile;
      const top = picnic.blanket.y * tile;
      const size = BLANKET_TILES * tile;
      const inset = { x: (size - blanketFrame.width) / 2, y: (size - blanketFrame.height) / 2 };
      placeTopLeft(blanket.current, blanketFrame, left + inset.x, top + inset.y, GROUND_DECAL_Z);
      const footY = top + BASKET_AT.footY;
      placeTopLeft(
        basket.current,
        basketFrame,
        left + BASKET_AT.x,
        footY - basketFrame.height,
        standingSpriteZ(footY),
      );
    }
    if (!bringer) return;
    const at = state.interpolation;
    const x = Math.round(bringer.previousX + (bringer.x - bringer.previousX) * at);
    const smoothY = bringer.previousY + (bringer.y - bringer.previousY) * at;
    const feetZ = standingSpriteZ(Math.round(playerFootY(smoothY, ISLAND_CONFIG.player)));
    placeTopLeft(
      carried.current,
      basketFrame,
      x + CARRIED_SIDE[bringer.facing],
      Math.round(smoothY) - CARRIED_UP_PX,
      bringer.facing === 'up' ? feetZ - IN_FRONT : feetZ + IN_FRONT,
    );
  });

  return (
    <group>
      <group ref={laid} visible={false}>
        <mesh ref={blanket} geometry={blanketGeometry} material={material} />
        <mesh ref={basket} geometry={basketGeometry} material={material} />
      </group>
      <mesh ref={carried} geometry={basketGeometry} material={material} visible={false} />
    </group>
  );
}
