// Where a piece of a room's furniture is drawn, for what lies on it or moves in front of it.
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { ISLAND_CONFIG } from '../core/config';
import { OBJECT_REGISTRY, type ObjectKind } from '../core/world/objects';
import type { World } from '../core/world/world';
import { standingSpriteZ } from './worldSpace';

const IN_FRONT = 0.003;

export interface PieceCorner {
  /** Its sprite's left, top and foot (map px), how wide it is, and a depth just in front of it. */
  readonly left: number;
  readonly top: number;
  readonly bottom: number;
  readonly width: number;
  readonly z: number;
}

/** The first piece of that kind in the room (null: there is none). */
export function pieceCorner(
  world: World,
  atlas: SpriteAtlas,
  kind: ObjectKind,
): PieceCorner | null {
  const object = world.objects.find((o) => o.kind === kind);
  if (!object) return null;
  const tile = ISLAND_CONFIG.map.tileSizePx;
  const { footprint, spriteKey } = OBJECT_REGISTRY[kind];
  const { width, height } = atlas.frame(spriteKey);
  const bottom = (object.y + footprint.height) * tile;
  const left = (object.x + footprint.width / 2) * tile - width / 2;
  return { left, top: bottom - height, bottom, width, z: standingSpriteZ(bottom) + IN_FRONT };
}
