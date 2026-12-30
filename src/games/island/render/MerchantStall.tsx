import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Group, Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import {
  MERCHANT_FOOT_UP_PX,
  MERCHANT_SETUP_KEY,
  merchantStage,
  merchantWaresKey,
  packKey,
  type PackView,
} from '../assets/paintMerchant';
import { SHADOW_KEYS } from '../assets/paintShadows';
import { ISLAND_CONFIG } from '../core/config';
import { playerFootY } from '../core/entities/player';
import type { Villager } from '../core/entities/villager';
import type { GameState } from '../core/game/gameState';
import { carriesPack, merchantOf, merchantStallNow, waresNow } from '../core/game/merchantStall';
import type { LightingUniforms } from './lighting';
import { placeTopLeft } from './rodPose';
import { createSpriteGeometry, setSpriteGeometryFrame } from './spriteGeometry';
import { createShadowMaterial, createSpriteMaterial, setAnimationFrame } from './spriteMaterial';
import { SHADOW_Z, standingSpriteZ, worldYFromMapPx } from './worldSpace';

interface MerchantStallProps {
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/** The merchant's stall on the plaza: up stage by stage, then full of the season's goods. */
export function MerchantStall({ state, atlas, lighting }: MerchantStallProps): JSX.Element | null {
  const stall = state.merchant.plan?.stall ?? null;
  const frame = atlas.frame(MERCHANT_SETUP_KEY);
  const geometry = useMemo(() => createSpriteGeometry(frame), [frame]);
  const shadow = useMemo(() => createSpriteGeometry(atlas.frame(SHADOW_KEYS.large)), [atlas]);
  const material = useMemo(() => createSpriteMaterial(atlas.texture, lighting), [atlas, lighting]);
  const shadowMaterial = useMemo(
    () => createShadowMaterial(atlas.texture, lighting),
    [atlas, lighting],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => shadow.dispose(), [shadow]);
  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => () => shadowMaterial.dispose(), [shadowMaterial]);
  const group = useRef<Group>(null);
  const shownKey = useRef<string>(MERCHANT_SETUP_KEY);

  useFrame(() => {
    if (!group.current) return;
    group.current.visible = merchantStallNow(state) !== null;
    if (!group.current.visible) return;
    const { setUp } = state.merchant;
    const key = setUp >= 1 ? merchantWaresKey(waresNow(state, ISLAND_CONFIG)) : MERCHANT_SETUP_KEY;
    if (shownKey.current !== key) {
      setSpriteGeometryFrame(geometry, atlas.frame(key));
      shownKey.current = key;
    }
    setAnimationFrame(material, setUp >= 1 ? 0 : merchantStage(setUp));
  });

  if (!stall) return null;
  const tile = ISLAND_CONFIG.map.tileSizePx;
  const [left] = stall.tiles;
  const x = (left.x + 1) * tile;
  const footY = (left.y + 1) * tile - MERCHANT_FOOT_UP_PX;
  return (
    <group ref={group} visible={false}>
      <mesh
        geometry={shadow}
        material={shadowMaterial}
        position={[x + 1, worldYFromMapPx(footY - 1), SHADOW_Z]}
      />
      <mesh
        geometry={geometry}
        material={material}
        position={[x, worldYFromMapPx(footY) + frame.height / 2, standingSpriteZ(footY)]}
      />
    </group>
  );
}

/**
 * The pack's top-left from the middle of the merchant's feet (map px), by the way they face, and
 * whether it is before them (seen from behind) or behind them.
 */
const PACK_BY_FACING: Readonly<
  Record<Villager['facing'], { view: PackView; left: number; aboveFeet: number; before: boolean }>
> = {
  down: { view: 'front', left: -9, aboveFeet: 28, before: false },
  up: { view: 'back', left: -9, aboveFeet: 25, before: true },
  right: { view: 'side', left: -12, aboveFeet: 25, before: false },
  // (The side view mirrored.)
  left: { view: 'side', left: 2, aboveFeet: 25, before: false },
};
const NUDGE = 0.002;

/** The tall pack on the merchant's back, all the way from the boat and back to it. */
export function MerchantPack({ state, atlas, lighting }: MerchantStallProps): JSX.Element {
  const first = atlas.frame(packKey('front'));
  const geometry = useMemo(() => createSpriteGeometry(first), [first]);
  const material = useMemo(() => createSpriteMaterial(atlas.texture, lighting), [atlas, lighting]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);
  const mesh = useRef<Mesh>(null);
  const shownView = useRef<PackView>('front');

  useFrame(() => {
    const pack = mesh.current;
    const trader = merchantOf(state);
    if (!pack) return;
    pack.visible = trader !== null && carriesPack(state, trader);
    if (!trader || !pack.visible) return;
    const { view, left, aboveFeet, before } = PACK_BY_FACING[trader.facing];
    const frame = atlas.frame(packKey(view));
    if (shownView.current !== view) {
      setSpriteGeometryFrame(geometry, frame);
      shownView.current = view;
    }
    // Where the merchant is drawn (between logic steps), so it stays on their back.
    const at = state.interpolation;
    const smoothY = trader.previousY + (trader.y - trader.previousY) * at;
    const x = Math.round(trader.previousX + (trader.x - trader.previousX) * at);
    const footY = Math.round(playerFootY(smoothY, ISLAND_CONFIG.player));
    const z = standingSpriteZ(footY) + (before ? NUDGE : -NUDGE);
    placeTopLeft(pack, frame, x + left, footY - aboveFeet, z);
    pack.scale.x = trader.facing === 'left' ? -1 : 1;
  });

  return <mesh ref={mesh} geometry={geometry} material={material} visible={false} />;
}
