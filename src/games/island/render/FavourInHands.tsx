import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { favourItemKey } from '../assets/paintFavourItems';
import { ISLAND_CONFIG } from '../core/config';
import { FAVOUR_ITEMS, FAVOURS, type FavourItem } from '../core/content/favours';
import { playerFootY } from '../core/entities/player';
import type { GameState } from '../core/game/gameState';
import type { LightingUniforms } from './lighting';
import { placeTopLeft } from './rodPose';
import { seatLiftPx } from './seatLift';
import { createSpriteGeometry } from './spriteGeometry';
import { createSpriteMaterial } from './spriteMaterial';
import { standingSpriteZ } from './worldSpace';

/** The middle of it, from the middle of the feet: in both hands, before the chest. */
const MIDDLE_BY_FACING = { left: -5, right: 5, down: 0, up: 0 } as const;
/** Its underside, above the feet. */
const UNDERSIDE_PX = 0;
/** Just before the one who carries it. */
const IN_FRONT = 0.0025;

/** What you have for somebody, if your hands aren't busy with something else. */
function inHands(state: GameState): FavourItem | null {
  const { favours, player, fishing, bakery, orchard, cocoa } = state;
  if (favours.active?.step !== 'bring') return null;
  const isBusy =
    fishing.line !== null ||
    fishing.landed !== null ||
    bakery.bunSeconds > 0 ||
    orchard.appleSeconds > 0 ||
    cocoa.cupSeconds > 0 ||
    Boolean(player.sitting);
  // (Seen from behind, it's in front of you: out of sight.)
  return isBusy || player.facing === 'up' ? null : FAVOURS[favours.active.id].item;
}

interface FavourInHandsProps {
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/** What you carry to one villager for another. */
export function FavourInHands({ state, atlas, lighting }: FavourInHandsProps): JSX.Element {
  const geometries = useMemo(
    () =>
      new Map(
        FAVOUR_ITEMS.map((item) => [item, createSpriteGeometry(atlas.frame(favourItemKey(item)))]),
      ),
    [atlas],
  );
  const material = useMemo(() => createSpriteMaterial(atlas.texture, lighting), [atlas, lighting]);
  useEffect(() => () => geometries.forEach((g) => g.dispose()), [geometries]);
  useEffect(() => () => material.dispose(), [material]);
  const meshRef = useRef<Mesh>(null);

  useFrame(({ camera, viewport }) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const item = inHands(state);
    mesh.visible = item !== null;
    if (!item) return;
    const geometry = geometries.get(item);
    if (geometry && mesh.geometry !== geometry) mesh.geometry = geometry;
    const { player, interpolation: at } = state;
    // (On the screen's own pixels, like the player, whom the camera follows.)
    const scale = 'zoom' in camera ? (camera.zoom as number) * viewport.dpr : 1;
    const snap = (value: number): number => Math.round(value * scale) / scale;
    const smoothY = player.previousY + (player.y - player.previousY) * at;
    const x = snap(player.previousX + (player.x - player.previousX) * at);
    const y = snap(smoothY) - seatLiftPx(player) - UNDERSIDE_PX;
    const z = standingSpriteZ(snap(playerFootY(smoothY, ISLAND_CONFIG.player))) + IN_FRONT;
    const frame = atlas.frame(favourItemKey(item));
    const left = x + MIDDLE_BY_FACING[player.facing] - Math.round(frame.width / 2);
    placeTopLeft(mesh, frame, left, y - frame.height, z);
  });

  return (
    <mesh ref={meshRef} geometry={geometries.get('parcel')} material={material} visible={false} />
  );
}
