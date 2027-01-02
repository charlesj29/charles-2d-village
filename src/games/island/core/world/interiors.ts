// Interiors: small hand-made rooms behind enterable doors (registry:
// `interior`). Each is plain data — tile rows (w wall, f floor, d doormat),
// furniture, where you appear and the doormat that takes you back out — and
// becomes a `World` the game walks exactly like the island.
import { cellCount, toIndex, type TilePoint } from '@/shared/engine/grid';
import type { Direction } from '../entities/player';
import { BAKERY } from './bakery';
import { BRAMS_CABIN } from './bramsCabin';
import { FAMILY_HOUSE } from './familyHouse';
import { FARMHOUSE } from './farmhouse';
import { GARDENER_HOUSE } from './gardenerHouse';
import { INN } from './inn';
import { GUEST_ROOM } from './innRoom';
import { MILL } from './millRoom';
import { POST_OFFICE } from './postOffice';
import { TEA_HOUSE } from './teaHouse';
import { computeBlockedMask } from './collision';
import { OBJECT_REGISTRY, type ObjectKind } from './objects';
import { tileIdForMapChar } from './tiles';
import type { WallStyle } from './wallStyle';
import { NO_OBJECT, type RoomExit, type World, type WorldObject } from './world';

export interface InteriorDefinition {
  readonly id: string;
  /** What its back wall is made of (papered, if it doesn't say). */
  readonly walls?: WallStyle;
  /** Where its door leads (out on to the island, if it doesn't say). */
  readonly leadsTo?: RoomExit;
  readonly rows: readonly string[];
  readonly furniture: readonly {
    readonly kind: ObjectKind;
    readonly x: number;
    readonly y: number;
  }[];
  /** Where you stand after walking in, and which way you face. */
  readonly entry: TilePoint & { readonly facing: Direction };
}

/**
 * Your cottage, inside: bookshelf, fireplace and bed along the back wall, a
 * rug by the fire (and the cat asleep beside it), a table with chairs, plants
 * and a reading lamp.
 */
const COTTAGE: InteriorDefinition = {
  id: 'cottage',
  // prettier-ignore
  rows: [
    'wwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwww',
    'wfffffffffffffffffw',
    'wfffffffffffffffffw',
    'wfffffffffffffffffw',
    'wfffffffffffffffffw',
    'wfffffffffffffffffw',
    'wfffffffffffffffffw',
    'wfffffffffffffffffw',
    'wwwwwwdwwwwwwwwwwww',
  ],
  furniture: [
    { kind: 'bookshelf', x: 2, y: 2 },
    // The kitchen corner beside the fire: the counter and stove, cups and jars on a shelf above.
    { kind: 'kitchen_stove', x: 4, y: 2 },
    { kind: 'wall_shelf', x: 4, y: 1 },
    { kind: 'fireplace', x: 6, y: 2 },
    // The cat, curled up asleep beside the fire.
    { kind: 'cat_sleeping', x: 8, y: 3 },
    { kind: 'bed', x: 10, y: 2 },
    { kind: 'floor_lamp', x: 12, y: 2 },
    { kind: 'plant', x: 1, y: 2 },
    { kind: 'rug', x: 5, y: 4 },
    { kind: 'rug_round', x: 9, y: 5 },
    { kind: 'table', x: 2, y: 6 },
    { kind: 'chair_right', x: 1, y: 6 },
    { kind: 'chair_left', x: 4, y: 6 },
    { kind: 'plant', x: 1, y: 8 },
    { kind: 'plant', x: 17, y: 8 },
    // Your keepsakes: the best fish by the fire, and a corner for the rest.
    { kind: 'fish_plaque', x: 8, y: 1 },
    { kind: 'photo_board', x: 13, y: 1 },
    { kind: 'shell_case', x: 14, y: 5 },
    { kind: 'side_table', x: 17, y: 2 },
  ],
  entry: { x: 6, y: 8, facing: 'up' },
};

/**
 * The Developer's Studio: every piece is part of the portfolio. Framed
 * certificates, phones on a shelf (the projects) and a timeline hang on the back
 * wall; a tech bookshelf and a trophy shelf stand by the side walls; the desk
 * with the laptop and the post desk face the room around a rug.
 */
const STUDIO: InteriorDefinition = {
  id: 'studio',
  // prettier-ignore
  rows: [
    'wwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwww',
    'wfffffffffffffffw',
    'wfffffffffffffffw',
    'wfffffffffffffffw',
    'wfffffffffffffffw',
    'wfffffffffffffffw',
    'wfffffffffffffffw',
    'wfffffffffffffffw',
    'wfffffffffffffffw',
    'wfffffffffffffffw',
    'wwwwwwwwdwwwwwwww',
  ],
  furniture: [
    { kind: 'certificates', x: 2, y: 1 },
    { kind: 'phone_wall', x: 5, y: 1 },
    { kind: 'timeline_board', x: 12, y: 1 },
    // A small fireplace between the phones and the timeline.
    { kind: 'fireplace_small', x: 11, y: 2 },
    { kind: 'plant', x: 1, y: 2 },
    { kind: 'floor_lamp', x: 15, y: 2 },
    { kind: 'tech_shelf', x: 1, y: 4 },
    { kind: 'trophy_shelf', x: 14, y: 4 },
    { kind: 'rug', x: 7, y: 5 },
    { kind: 'chair', x: 4, y: 6 },
    { kind: 'desk_laptop', x: 3, y: 7 },
    { kind: 'post_desk', x: 12, y: 7 },
    { kind: 'plant', x: 1, y: 10 },
    { kind: 'plant', x: 15, y: 10 },
  ],
  entry: { x: 8, y: 10, facing: 'up' },
};

export const INTERIORS: Readonly<Record<string, InteriorDefinition>> = {
  cottage: COTTAGE,
  studio: STUDIO,
  bakery: BAKERY,
  inn: INN,
  tea_house: TEA_HOUSE,
  post_office: POST_OFFICE,
  farmhouse: FARMHOUSE,
  family_house: FAMILY_HOUSE,
  windmill: MILL,
  gardener_house: GARDENER_HOUSE,
  brams_cabin: BRAMS_CABIN,
  guest_room: GUEST_ROOM,
};

/** Builds a walkable world from an interior's rows and furniture. */
export function buildInteriorWorld(definition: InteriorDefinition): World {
  const height = definition.rows.length;
  const width = definition.rows[0]?.length ?? 0;
  const size = { width, height };
  const terrain = new Uint8Array(
    definition.rows.flatMap((row) =>
      [...row].map((char) => {
        const id = tileIdForMapChar(char);
        if (id === undefined)
          throw new Error(`Interior "${definition.id}": unknown tile "${char}"`);
        return id;
      }),
    ),
  );
  const objects: WorldObject[] = definition.furniture.map((item, id) => ({ id, ...item }));
  const occupancy = new Int32Array(cellCount(size)).fill(NO_OBJECT);
  for (const object of objects) {
    const { footprint } = OBJECT_REGISTRY[object.kind];
    for (let dy = 0; dy < footprint.height; dy++) {
      for (let dx = 0; dx < footprint.width; dx++) {
        occupancy[toIndex(size, object.x + dx, object.y + dy)] = object.id;
      }
    }
  }
  return {
    seed: 0,
    generationSeed: 0,
    width,
    height,
    terrain,
    objects,
    occupancy,
    blocked: computeBlockedMask(size, terrain, objects),
    cabin: null,
    spawn: { x: definition.entry.x, y: definition.entry.y },
    village: null,
    indoor: true,
    ...(definition.walls && { walls: definition.walls }),
    ...(definition.leadsTo && { leadsTo: definition.leadsTo }),
  };
}
