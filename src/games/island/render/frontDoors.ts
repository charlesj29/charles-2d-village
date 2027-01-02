// Where the front doors of the island's houses are on the map.
import { toIndex } from '@/shared/engine/grid';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { DOORWAY_LEFT, DOORWAY_WIDTH, FRONT_DOORS } from '../assets/paintOpenDoors';
import { ISLAND_CONFIG } from '../core/config';
import { OBJECT_REGISTRY } from '../core/world/objects';
import { villageHouses } from '../core/world/village';
import { getDoorFrontTile, type World } from '../core/world/world';
import type { PxBox } from './doorFigure';
import { standingSpriteZ, worldYFromMapPx } from './worldSpace';

export interface FrontDoor {
  /** Its building's sprite. */
  readonly key: string;
  /** The tile before it (how the game knows a door). */
  readonly tile: number;
  /** In map pixels. */
  readonly doorway: PxBox;
  /** The middle of its building's picture (world units), and how deep it stands. */
  readonly middle: { readonly x: number; readonly y: number };
  readonly z: number;
  /** When its house goes to bed among the village's (left to right); null outside the village. */
  readonly order: number | null;
}

export function frontDoors(world: World, atlas: SpriteAtlas): FrontDoor[] {
  const size = ISLAND_CONFIG.map.tileSizePx;
  const village = villageHouses(world);
  return world.objects.flatMap((object) => {
    const { footprint, spriteKey, door } = OBJECT_REGISTRY[object.kind];
    const painted = FRONT_DOORS[spriteKey];
    if (!painted || !door) return [];
    const frame = atlas.frame(spriteKey);
    const footY = (object.y + footprint.height) * size;
    const middleX = (object.x + footprint.width / 2) * size;
    const left = middleX - frame.width / 2 + painted.x - DOORWAY_LEFT;
    const top = footY - frame.height;
    const front = getDoorFrontTile(object);
    const order = village.indexOf(object);
    return [
      {
        key: spriteKey,
        tile: toIndex(world, front.x, front.y),
        doorway: {
          left,
          right: left + DOORWAY_WIDTH,
          top: top + painted.top,
          bottom: top + painted.bottom,
        },
        middle: { x: middleX, y: worldYFromMapPx(top + frame.height / 2) },
        z: standingSpriteZ(footY),
        order: order >= 0 ? order : null,
      },
    ];
  });
}
