import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { MAILBOX_FULL_KEY } from '../assets/paintStructures';
import { ISLAND_CONFIG } from '../core/config';
import type { GameState } from '../core/game/gameState';
import type { World } from '../core/world/world';
import type { LightingUniforms } from './lighting';
import { createSpriteGeometry } from './spriteGeometry';
import { createSpriteMaterial } from './spriteMaterial';
import { standingSpriteZ, worldYFromMapPx } from './worldSpace';

/** A hair in front of the usual mailbox. */
const IN_FRONT = 0.001;

interface MailboxFlagProps {
  readonly world: World;
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/** The cottage mailbox with its flag up, over the usual one, while a letter waits in it. */
export function MailboxFlag({
  world,
  state,
  atlas,
  lighting,
}: MailboxFlagProps): JSX.Element | null {
  const mailbox = useMemo(() => world.objects.find((o) => o.kind === 'mailbox'), [world]);
  const frame = atlas.frame(MAILBOX_FULL_KEY);
  const geometry = useMemo(() => createSpriteGeometry(frame), [frame]);
  const material = useMemo(() => createSpriteMaterial(atlas.texture, lighting), [atlas, lighting]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);
  const mesh = useRef<Mesh>(null);

  useFrame(() => {
    if (mesh.current) mesh.current.visible = state.post?.letterWaiting === true;
  });

  if (!mailbox) return null;
  const tile = ISLAND_CONFIG.map.tileSizePx;
  const footY = (mailbox.y + 1) * tile;
  return (
    <mesh
      ref={mesh}
      geometry={geometry}
      material={material}
      position={[
        (mailbox.x + 0.5) * tile,
        worldYFromMapPx(footY) + frame.height / 2,
        standingSpriteZ(footY) + IN_FRONT,
      ]}
      visible={false}
    />
  );
}
