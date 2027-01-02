// Where each object's soft shadow goes. Light comes from the top-left, so
// shadows sit at the object's base, nudged right (and buildings' shadows peek
// out to the right and below). Pure, so placement is unit-tested.
import { SHADOW_KEYS, SHADOW_WIDTHS } from '../assets/paintShadows';
import { OBJECT_REGISTRY, type ObjectKind } from '../core/world/objects';
import type { World, WorldObject } from '../core/world/world';
import type { SpriteInstance } from './objectSprites';
import { SHADOW_Z, worldYFromMapPx } from './worldSpace';

export interface ShadowSpec {
  readonly key: string;
  /** Offset of the shadow's centre from the footprint's bottom-centre, in map pixels. */
  readonly offsetX: number;
  readonly offsetY: number;
}

/** Things lying flat on the ground (flowers, tufts) and thin posts cast no shadow. */
export const SHADOW_SPECS: Partial<Readonly<Record<ObjectKind, ShadowSpec>>> = {
  tree_oak: { key: SHADOW_KEYS.large, offsetX: 3, offsetY: -3 },
  tree_pine: { key: SHADOW_KEYS.large, offsetX: 3, offsetY: -3 },
  tree_giant: { key: SHADOW_KEYS.xlarge, offsetX: 4, offsetY: -4 },
  tree_blossom: { key: SHADOW_KEYS.large, offsetX: 3, offsetY: -3 },
  tree_apple: { key: SHADOW_KEYS.large, offsetX: 3, offsetY: -3 },
  beehive: { key: SHADOW_KEYS.small, offsetX: 2, offsetY: -1 },
  tree_small: { key: SHADOW_KEYS.medium, offsetX: 2, offsetY: -2 },
  bush: { key: SHADOW_KEYS.medium, offsetX: 2, offsetY: -2 },
  rock: { key: SHADOW_KEYS.small, offsetX: 2, offsetY: -2 },
  stump: { key: SHADOW_KEYS.small, offsetX: 2, offsetY: -2 },
  mailbox: { key: SHADOW_KEYS.small, offsetX: 2, offsetY: -1 },
  barrel: { key: SHADOW_KEYS.small, offsetX: 2, offsetY: -1 },
  big_pot: { key: SHADOW_KEYS.small, offsetX: 2, offsetY: -1 },
  flower_pot: { key: SHADOW_KEYS.small, offsetX: 2, offsetY: -1 },
  sign: { key: SHADOW_KEYS.small, offsetX: 2, offsetY: -1 },
  wood_pile: { key: SHADOW_KEYS.medium, offsetX: 2, offsetY: -2 },
  // The block covers the footprint, shifted right and down so it shows along those sides.
  cabin: { key: SHADOW_KEYS.cabin, offsetX: 10, offsetY: -27 },
  house_stone: { key: SHADOW_KEYS.house, offsetX: 9, offsetY: -19 },
  house_log: { key: SHADOW_KEYS.house, offsetX: 9, offsetY: -19 },
  house_thatch: { key: SHADOW_KEYS.house, offsetX: 9, offsetY: -19 },
  house_bakery: { key: SHADOW_KEYS.house, offsetX: 9, offsetY: -19 },
  lookout_left: { key: SHADOW_KEYS.house, offsetX: 5, offsetY: -19 },
  lookout_up: { key: SHADOW_KEYS.house, offsetX: 5, offsetY: -19 },
  lookout_right: { key: SHADOW_KEYS.house, offsetX: 5, offsetY: -19 },
  farmhouse: { key: SHADOW_KEYS.house, offsetX: 9, offsetY: -19 },
  post_office: { key: SHADOW_KEYS.house, offsetX: 9, offsetY: -19 },
  woodcutter_cabin: { key: SHADOW_KEYS.house, offsetX: 9, offsetY: -19 },
  chopping_block: { key: SHADOW_KEYS.small, offsetX: 2, offsetY: -2 },
  stump_seat: { key: SHADOW_KEYS.small, offsetX: 2, offsetY: -2 },
  stump_seat_up: { key: SHADOW_KEYS.small, offsetX: 2, offsetY: -2 },
  stump_seat_left: { key: SHADOW_KEYS.small, offsetX: 2, offsetY: -2 },
  stump_seat_right: { key: SHADOW_KEYS.small, offsetX: 2, offsetY: -2 },
  tea_house: { key: SHADOW_KEYS.house, offsetX: 9, offsetY: -19 },
  inn: { key: SHADOW_KEYS.cabin, offsetX: 10, offsetY: -27 },
  bar_stool: { key: SHADOW_KEYS.small, offsetX: 1, offsetY: -1 },
  armchair_right: { key: SHADOW_KEYS.small, offsetX: 1, offsetY: -1 },
  armchair_left: { key: SHADOW_KEYS.small, offsetX: 1, offsetY: -1 },
  inn_low_table: { key: SHADOW_KEYS.small, offsetX: 1, offsetY: -1 },
  inn_table: { key: SHADOW_KEYS.large, offsetX: 2, offsetY: -1 },
  inn_table_draughts: { key: SHADOW_KEYS.large, offsetX: 2, offsetY: -1 },
  tea_stove: { key: SHADOW_KEYS.large, offsetX: 2, offsetY: -1 },
  paper_lamp: { key: SHADOW_KEYS.small, offsetX: 1, offsetY: -1 },
  bonsai: { key: SHADOW_KEYS.small, offsetX: 1, offsetY: -1 },
  low_tea_table: { key: SHADOW_KEYS.large, offsetX: 2, offsetY: -1 },
  cushion_left: { key: SHADOW_KEYS.small, offsetX: 1, offsetY: -1 },
  cushion_right: { key: SHADOW_KEYS.small, offsetX: 1, offsetY: -1 },
  mail_sacks: { key: SHADOW_KEYS.large, offsetX: 2, offsetY: -1 },
  parcel_pile: { key: SHADOW_KEYS.large, offsetX: 2, offsetY: -1 },
  writing_desk: { key: SHADOW_KEYS.large, offsetX: 2, offsetY: -1 },
  farm_stool: { key: SHADOW_KEYS.small, offsetX: 1, offsetY: -1 },
  farm_crate: { key: SHADOW_KEYS.small, offsetX: 1, offsetY: -1 },
  farm_boots: { key: SHADOW_KEYS.small, offsetX: 1, offsetY: -1 },
  house_guitar: { key: SHADOW_KEYS.small, offsetX: 1, offsetY: -1 },
  rod_stand: { key: SHADOW_KEYS.small, offsetX: 1, offsetY: -1 },
  small_stool: { key: SHADOW_KEYS.small, offsetX: 1, offsetY: -1 },
  drawing_table: { key: SHADOW_KEYS.large, offsetX: 2, offsetY: -1 },
  flour_cart: { key: SHADOW_KEYS.large, offsetX: 2, offsetY: -1 },
  sieve_table: { key: SHADOW_KEYS.large, offsetX: 2, offsetY: -1 },
  grain_sacks: { key: SHADOW_KEYS.large, offsetX: 2, offsetY: -1 },
  your_pot: { key: SHADOW_KEYS.small, offsetX: 1, offsetY: -1 },
  big_leaves: { key: SHADOW_KEYS.small, offsetX: 1, offsetY: -1 },
  rocking_chair: { key: SHADOW_KEYS.small, offsetX: 1, offsetY: -1 },
  bedside: { key: SHADOW_KEYS.small, offsetX: 1, offsetY: -1 },
  washstand: { key: SHADOW_KEYS.small, offsetX: 1, offsetY: -1 },
  lost_box: { key: SHADOW_KEYS.large, offsetX: 2, offsetY: -1 },
  seedling_table: { key: SHADOW_KEYS.large, offsetX: 2, offsetY: -1 },
  carving_bench: { key: SHADOW_KEYS.large, offsetX: 2, offsetY: -1 },
  bram_table: { key: SHADOW_KEYS.large, offsetX: 2, offsetY: -1 },
  log_stack: { key: SHADOW_KEYS.large, offsetX: 2, offsetY: -1 },
  guest_desk: { key: SHADOW_KEYS.large, offsetX: 2, offsetY: -1 },
  old_suitcase: { key: SHADOW_KEYS.small, offsetX: 2, offsetY: -1 },
  toy_box: { key: SHADOW_KEYS.large, offsetX: 2, offsetY: -1 },
  hen_basket: { key: SHADOW_KEYS.small, offsetX: 1, offsetY: -1 },
  tea_table: { key: SHADOW_KEYS.small, offsetX: 2, offsetY: -1 },
  tea_stool_left: { key: SHADOW_KEYS.small, offsetX: 1, offsetY: -1 },
  tea_stool_right: { key: SHADOW_KEYS.small, offsetX: 1, offsetY: -1 },
  bicycle: { key: SHADOW_KEYS.large, offsetX: 2, offsetY: -1 },
  flower_barrow: { key: SHADOW_KEYS.large, offsetX: 2, offsetY: -1 },
  parcel_cart: { key: SHADOW_KEYS.large, offsetX: 2, offsetY: -1 },
  bird_bath: { key: SHADOW_KEYS.small, offsetX: 2, offsetY: -1 },
  watering_can: { key: SHADOW_KEYS.small, offsetX: 2, offsetY: -1 },
  milk_churns: { key: SHADOW_KEYS.small, offsetX: 2, offsetY: -1 },
  hedge: { key: SHADOW_KEYS.small, offsetX: 3, offsetY: -2 },
  well: { key: SHADOW_KEYS.large, offsetX: 3, offsetY: -3 },
  chicken_coop: { key: SHADOW_KEYS.large, offsetX: 3, offsetY: -3 },
  haystack: { key: SHADOW_KEYS.medium, offsetX: 2, offsetY: -2 },
  crate: { key: SHADOW_KEYS.small, offsetX: 2, offsetY: -1 },
  lamp_post: { key: SHADOW_KEYS.small, offsetX: 2, offsetY: -1 },
  bed: { key: SHADOW_KEYS.large, offsetX: 3, offsetY: -2 },
  table: { key: SHADOW_KEYS.large, offsetX: 2, offsetY: -1 },
  chair: { key: SHADOW_KEYS.small, offsetX: 1, offsetY: -1 },
  plant: { key: SHADOW_KEYS.small, offsetX: 1, offsetY: -1 },
  floor_lamp: { key: SHADOW_KEYS.small, offsetX: 1, offsetY: -1 },
  shell_case: { key: SHADOW_KEYS.xlarge, offsetX: 2, offsetY: -3 },
  side_table: { key: SHADOW_KEYS.small, offsetX: 1, offsetY: -1 },
  bench: { key: SHADOW_KEYS.large, offsetX: 2, offsetY: -1 },
  market_stall: { key: SHADOW_KEYS.xlarge, offsetX: 3, offsetY: -2 },
  studio: { key: SHADOW_KEYS.studio, offsetX: 10, offsetY: -27 },
  desk_laptop: { key: SHADOW_KEYS.large, offsetX: 2, offsetY: -1 },
  post_desk: { key: SHADOW_KEYS.large, offsetX: 2, offsetY: -1 },
  notice_board: { key: SHADOW_KEYS.large, offsetX: 2, offsetY: -1 },
  arch_left: { key: SHADOW_KEYS.medium, offsetX: 2, offsetY: -2 },
  arch_right: { key: SHADOW_KEYS.medium, offsetX: 2, offsetY: -2 },
  windmill: { key: SHADOW_KEYS.xlarge, offsetX: 4, offsetY: -4 },
  lighthouse: { key: SHADOW_KEYS.xlarge, offsetX: 4, offsetY: -4 },
};

/** The player's shadow, relative to the bottom of the feet. */
export const PLAYER_SHADOW: ShadowSpec = { key: SHADOW_KEYS.small, offsetX: 1, offsetY: -1 };

/** A room's floor, from its left wall to its right (map px; undefined: outdoors, where nothing is in the way). */
export const floorSpan = (
  { indoor, width }: Pick<World, 'indoor' | 'width'>,
  tileSizePx: number,
): readonly [number, number] | undefined =>
  indoor ? [tileSizePx, (width - 1) * tileSizePx] : undefined;

/** Shadow instances grouped by sprite key (one instanced mesh each); indoors they stay on the floor. */
export function placeObjectShadows(
  objects: readonly WorldObject[],
  tileSizePx: number,
  floor?: readonly [from: number, to: number],
): Map<string, SpriteInstance[]> {
  const groups = new Map<string, SpriteInstance[]>();
  for (const object of objects) {
    const spec = SHADOW_SPECS[object.kind];
    if (!spec) continue;
    const { footprint } = OBJECT_REGISTRY[object.kind];
    const wanted = (object.x + footprint.width / 2) * tileSizePx + spec.offsetX;
    const half = (SHADOW_WIDTHS[spec.key] ?? 0) / 2;
    const centerX = floor ? Math.max(floor[0] + half, Math.min(floor[1] - half, wanted)) : wanted;
    const footY = (object.y + footprint.height) * tileSizePx + spec.offsetY;
    const group = groups.get(spec.key) ?? [];
    group.push({ x: centerX, y: worldYFromMapPx(footY), z: SHADOW_Z });
    groups.set(spec.key, group);
  }
  return groups;
}
