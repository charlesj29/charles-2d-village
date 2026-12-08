import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import {
  NOTICE_POSTER_AT,
  NOTICE_POSTER_FRAMES,
  NOTICE_POSTER_KEY,
} from '../assets/paintNoticeBoard';
import { ISLAND_CONFIG } from '../core/config';
import { noticeFacts, type GameState } from '../core/game/gameState';
import { noticeHeadline, noticesNow } from '../core/systems/noticeBoard';
import { NOTICE_BOARD_SPRITE } from '../core/world/noticeBoard';
import { OBJECT_REGISTRY } from '../core/world/objects';
import type { World } from '../core/world/world';
import type { LightingUniforms } from './lighting';
import { createSpriteGeometry } from './spriteGeometry';
import { createSpriteMaterial, setAnimationFrame } from './spriteMaterial';
import { standingSpriteZ, worldYFromMapPx } from './worldSpace';

/** A hair in front of the board. */
const IN_FRONT = 0.001;
/** The news changes slowly: looked at again this often (seconds). */
const CHECK_EVERY_SECONDS = 1;

interface NoticePosterProps {
  readonly world: World;
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/** The poster of the day's news pinned over the notice board's boat sheet (not on boat days). */
export function NoticePoster({
  world,
  state,
  atlas,
  lighting,
}: NoticePosterProps): JSX.Element | null {
  const board = useMemo(() => world.objects.find((o) => o.kind === 'notice_board'), [world]);
  const frame = atlas.frame(NOTICE_POSTER_KEY);
  const geometry = useMemo(() => createSpriteGeometry(frame), [frame]);
  const material = useMemo(() => createSpriteMaterial(atlas.texture, lighting), [atlas, lighting]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);
  const mesh = useRef<Mesh>(null);
  const nextCheck = useRef(0);

  useFrame(({ clock }) => {
    if (!mesh.current || clock.elapsedTime < nextCheck.current) return;
    nextCheck.current = clock.elapsedTime + CHECK_EVERY_SECONDS;
    const headline = noticeHeadline(noticesNow(noticeFacts(state, ISLAND_CONFIG), ISLAND_CONFIG));
    const index = headline === 'boat' ? -1 : NOTICE_POSTER_FRAMES.indexOf(headline);
    mesh.current.visible = index >= 0;
    if (index >= 0) setAnimationFrame(material, index);
  });

  if (!board) return null;
  const tile = ISLAND_CONFIG.map.tileSizePx;
  const { footprint } = OBJECT_REGISTRY.notice_board;
  const footY = (board.y + footprint.height) * tile;
  const left = (board.x + footprint.width / 2) * tile - NOTICE_BOARD_SPRITE.width / 2;
  const top = footY - NOTICE_BOARD_SPRITE.height;
  const half = NOTICE_POSTER_AT.size / 2;
  return (
    <mesh
      ref={mesh}
      geometry={geometry}
      material={material}
      position={[
        left + NOTICE_POSTER_AT.x + half,
        worldYFromMapPx(top + NOTICE_POSTER_AT.y + half),
        standingSpriteZ(footY) + IN_FRONT,
      ]}
      visible={false}
    />
  );
}
