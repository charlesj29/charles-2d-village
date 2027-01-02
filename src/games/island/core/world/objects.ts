// Object registry. Adding an object type = add a kind + a definition here (and
// a sprite in the atlas); placement steps refer to kinds and categories.
import { LIGHTHOUSE_DOOR, LIGHTHOUSE_FOOTPRINT, LIGHTHOUSE_RISES_TILES } from './lighthouse';
import { LOOKOUT_DOOR, LOOKOUT_FOOTPRINT, LOOKOUT_RISES_TILES } from './lookout';
import { INN_DOOR_TILE, INN_FOOTPRINT, INN_RISES_TILES } from './innHouse';
import { NOTICE_BOARD_FOOTPRINT } from './noticeBoard';
import { WINDMILL_DOOR, WINDMILL_FOOTPRINT, WINDMILL_RISES_TILES } from './windmill';
import type { TilePoint } from '@/shared/engine/grid';
import type { Direction } from '../entities/player';
import type { PanelId } from '../content/portfolio';

import { GARDEN_LOOK } from '../content/gardens';
import { INN_CLOSED, INN_THINGS } from '../content/inn';
import { KEEPSAKES_BARE } from '../content/keepsakes';
import { HIVE_LOOK } from '../content/orchard';
import { POST_OFFICE_CLOSED, POST_THINGS } from '../content/postOffice';
import { STUDIO_PANELS, type StudioPiece } from '../content/studio';
import { MILL_THINGS, ROPE_PULLED, STONES_STILL } from '../content/mill';
import { benchWords, CABIN_ASLEEP, CABIN_THINGS, shelfWords } from '../content/bramsCabin';
import {
  GARDENER_THINGS,
  gardenerThings,
  LANTERNS_LIT,
  lostBox,
  mapWords,
  POT_WATERED,
} from '../content/gardenerHouse';
import { GUEST_BOOK, GUEST_ROOM_THINGS } from '../content/innRoom';
import { CRAYONS, FAMILY_THINGS, guitarWords, rodWords, toyBox } from '../content/familyHouse';
import { FARM_THINGS, FARMHOUSE_CLOSED } from '../content/farmhouse';
import { TEA_HOUSE_CLOSED, TEA_THINGS } from '../content/teaHouse';

export const OBJECT_KINDS = [
  'tree_oak',
  'tree_pine',
  'tree_giant',
  'tree_small',
  'bush',
  'flower_red',
  'flower_yellow',
  'flower_blue',
  'flower_white',
  'grass_tuft',
  'rock',
  'stump',
  'branch',
  'fence',
  'mailbox',
  'barrel',
  'flower_pot',
  'sign',
  'wood_pile',
  'stepping_stone',
  'well',
  'haystack',
  'crate',
  'lamp_post',
  'crops',
  'bench',
  'market_stall',
  'string_lights',
  'bed',
  'table',
  'chair',
  'chair_right',
  'chair_left',
  'bookshelf',
  'fireplace',
  'fireplace_small',
  'rug',
  'plant',
  'floor_lamp',
  'cat_sleeping',
  'kitchen_stove',
  'wall_shelf',
  'fish_plaque',
  'photo_board',
  'shell_case',
  'side_table',
  'rug_round',
  'brick_oven',
  'oven_hearth',
  'dough_table',
  'flour_sacks',
  'bread_shelf',
  'baguette_basket',
  'bakery_counter',
  'menu_board',
  'copper_pans',
  'laundry_line',
  'chicken_coop',
  'fence_gate',
  'feed_trough',
  'water_dish',
  'straw_patch',
  'field_shelter',
  'pasture_trough',
  'pasture_gate',
  'hot_spring',
  'stone_lantern',
  'campfire',
  'lookout_left',
  'lookout_up',
  'lookout_right',
  'log_bench',
  'log_stool_right',
  'log_stool_left',
  'desk_laptop',
  'phone_wall',
  'tech_shelf',
  'timeline_board',
  'trophy_shelf',
  'certificates',
  'post_desk',
  'cabin',
  'studio',
  'house_stone',
  'house_log',
  'house_thatch',
  'house_bakery',
  'farmhouse',
  'post_office',
  'woodcutter_cabin',
  'chopping_block',
  'stump_seat',
  'stump_seat_up',
  'stump_seat_left',
  'stump_seat_right',
  'brook',
  'brook_inlet',
  'brook_spring',
  'footbridge',
  'lighthouse',
  'notice_board',
  'windmill',
  'tea_house',
  'tea_table',
  'tea_stool_left',
  'tea_stool_right',
  'arch_left',
  'arch_top',
  'arch_right',
  'tree_blossom',
  'flower_bed',
  'big_pot',
  'tree_apple',
  'beehive',
  'inn',
  'inn_hearth',
  'inn_stairs',
  'inn_shelf',
  'inn_bar',
  'bar_stool',
  'armchair_right',
  'armchair_left',
  'inn_low_table',
  'inn_table',
  'inn_table_draughts',
  'inn_rug',
  'key_rack',
  'painting_fox',
  'hedge',
  'bicycle',
  'flower_barrow',
  'bird_bath',
  'parcel_cart',
  'watering_can',
  'milk_churns',
  'tea_stove',
  'tea_shelf',
  'tea_counter',
  'paper_lamp',
  'tea_scroll',
  'paper_screen',
  'bonsai',
  'tea_mat',
  'low_tea_table',
  'cushion_right',
  'cushion_left',
  'pigeonholes',
  'sorting_table',
  'parcel_shelf',
  'post_counter',
  'mail_sacks',
  'route_map',
  'writing_desk',
  'parcel_pile',
  'farm_range',
  'farm_dresser',
  'farm_worktable',
  'farm_table',
  'farm_stool',
  'farm_clock',
  'farm_pantry',
  'farm_crate',
  'farm_boots',
  'rag_rug',
  'hen_basket',
  'toy_bench',
  'kids_drawings',
  'vase_table',
  'bunk_bed',
  'family_table',
  'house_guitar',
  'rod_stand',
  'small_stool',
  'drawing_table',
  'toy_box',
  // ...and inside the windmill
  'mill_gears',
  'millstones',
  'mill_rope',
  'mill_ladder',
  'flour_cart',
  'sieve_table',
  'grain_sacks',
  'flour_spill',
  // ...inside Poppy and Nell's house
  'broom_rack',
  'village_map',
  'neat_bed',
  'lantern_bench',
  'lost_box',
  'seedling_table',
  'your_pot',
  'hanging_ferns',
  'big_leaves',
  'hammock',
  'jungle_pots',
  'house_line',
  'halves_table',
  // ...inside Bram's cabin
  'log_bed',
  'carved_shelf',
  'iron_stove',
  'log_stack',
  'snowshoes',
  'bear_rug',
  'rocking_chair',
  'carving_bench',
  'wood_curls',
  'bram_table',
  // ...and upstairs at the inn
  'guest_bed',
  'bedside',
  'lake_window',
  'window_seat',
  'washstand',
  'guest_desk',
  'old_suitcase',
] as const;

export type ObjectKind = (typeof OBJECT_KINDS)[number];

/**
 * `ground` = flat things lying on the ground (drawn under everything standing); `water` = the brook,
 * flat in the ground too.
 */
export type ObjectCategory =
  | 'tree'
  | 'bush'
  | 'flower'
  | 'grass'
  | 'ground'
  | 'water'
  | 'rock'
  | 'deadwood'
  | 'structure'
  | 'building';

export interface ObjectDefinition {
  readonly kind: ObjectKind;
  readonly name: string;
  readonly category: ObjectCategory;
  /**
   * Tiles that block movement / are occupied, from the object's top-left tile.
   * Sprites may be taller: they stand on the footprint's bottom edge and extend
   * upwards (a big tree's crown covers the row above its footprint).
   */
  readonly footprint: { readonly width: number; readonly height: number };
  readonly blocksMovement: boolean;
  readonly spriteKey: string;
  /** Flat colour for map previews / minimaps. */
  readonly mapColor: string;
  /** Door tile, relative to the top-left of the footprint (buildings; the lookout: its steps). */
  readonly door?: TilePoint;
  /**
   * What pressing Space while facing it shows: one message box, page by page
   * (no reply choices). For buildings (things with a door) only the door answers.
   */
  readonly interaction?: Interaction;
  /** Hangs on an interior's back wall (its footprint is wall); you face it from the floor below. */
  readonly wallMounted?: boolean;
  /** A signpost: its message points to the island's landmarks (worked out per island). */
  readonly signpost?: boolean;
  /** Walking into the door leads into this interior (see core/world/interiors.ts). */
  readonly interior?: string;
  /** Glows at night: lit window panes / lantern glass get a warm overlay. */
  readonly litAtNight?: boolean;
  /**
   * A flat sprite bigger than its tile, centred on it and drawn over the decals round it (the
   * footbridge reaches over the brook's banks).
   */
  readonly centredOnTile?: boolean;
  /**
   * How many tiles its sprite rises above its footprint (the lighthouse's tower, the lookout's
   * deck): a tap there counts as a tap on it.
   */
  readonly risesTiles?: number;
}

/**
 * What Space does: show a message of one or more pages, open a part of the
 * portfolio in the panel, or sit down (benches; `soak`: step into the hot spring and sit in the
 * water; `faces`: the way a sitter faces, if not towards the viewer). `pagePerTile`: each tile of the object opens its own page (the phones on the shelf: one
 * project per phone).
 */
export type Interaction =
  | { readonly pages: readonly string[] }
  | { readonly panel: PanelId; readonly pagePerTile?: boolean }
  /** The bed: sleep until morning (in the evening and at night). */
  | { readonly sleep: true }
  /** Stairs: up to that room. */
  | { readonly leadsTo: string }
  /** A table: sit down to a cup of tea. */
  | { readonly tea: true }
  /** The bakery's counter: take a warm bun. */
  | { readonly bun: true }
  /** An apple tree: pick an apple when they are ripe. */
  | { readonly apple: true }
  | {
      readonly sit: true;
      readonly soak?: true;
      readonly climb?: true;
      /** What the view becomes up there: the night sky (the lookout) or the sea (the lighthouse). */
      readonly view?: 'sky' | 'sea';
      readonly faces?: Direction;
    };

const SINGLE_TILE = { width: 1, height: 1 } as const;

/** A message of one or more pages. */
const says = (...pages: string[]): { readonly pages: readonly string[] } => ({ pages });

/** A portfolio piece in the studio: solid furniture that opens its part of the portfolio. */
function studioPiece(
  kind: StudioPiece,
  name: string,
  mapColor: string,
  width: number,
  wallMounted = false,
  pagePerTile = false,
): ObjectDefinition {
  return {
    ...solid(kind, name, 'structure', mapColor, { width, height: 1 }),
    interaction: { panel: STUDIO_PANELS[kind], ...(pagePerTile ? { pagePerTile } : {}) },
    ...(wallMounted ? { wallMounted } : {}),
  };
}
function lookout(kind: ObjectKind): ObjectDefinition {
  return {
    ...solid(kind, 'Lookout', 'structure', '#a87038', LOOKOUT_FOOTPRINT),
    door: LOOKOUT_DOOR,
    risesTiles: LOOKOUT_RISES_TILES,
    litAtNight: true,
    interaction: { sit: true, climb: true },
  };
}

/** Village houses: 5×3 tiles, door in the middle of the bottom row (each its own style). */
const HOUSE_FOOTPRINT = { width: 5, height: 3 } as const;
const HOUSE_DOOR = { x: 2, y: 2 } as const;

function house(
  kind: ObjectKind,
  name: string,
  mapColor: string,
  message = "It's locked. Someone lives here.",
): ObjectDefinition {
  return {
    kind,
    name,
    category: 'building',
    footprint: HOUSE_FOOTPRINT,
    blocksMovement: true,
    spriteKey: kind,
    mapColor,
    door: HOUSE_DOOR,
    litAtNight: true,
    interaction: says(message),
  };
}

/** A stump to sit on that faces one way (by the campfire, towards the fire). */
function stumpSeat(kind: ObjectKind, faces: Direction): ObjectDefinition {
  return {
    ...solid(kind, 'Tree stump', 'structure', '#80542c'),
    spriteKey: 'stump_seat',
    interaction: { sit: true, faces },
  };
}

/** A tea house terrace stool, facing its table. */
function teaStool(kind: ObjectKind, faces: Direction): ObjectDefinition {
  return {
    ...solid(kind, 'Stool', 'structure', '#3c8a76'),
    spriteKey: 'tea_stool',
    interaction: { sit: true, faces },
  };
}

/** Big trees: 2 tiles wide at the trunk; the crown (drawn above) is walk-behind. */
const BIG_TREE_FOOTPRINT = { width: 2, height: 1 } as const;

function solid(
  kind: ObjectKind,
  name: string,
  category: ObjectCategory,
  mapColor: string,
  footprint: ObjectDefinition['footprint'] = SINGLE_TILE,
): ObjectDefinition {
  return { kind, name, category, footprint, blocksMovement: true, spriteKey: kind, mapColor };
}

function decoration(
  kind: ObjectKind,
  name: string,
  category: ObjectCategory,
  mapColor: string,
): ObjectDefinition {
  return {
    kind,
    name,
    category,
    footprint: SINGLE_TILE,
    blocksMovement: false,
    spriteKey: kind,
    mapColor,
  };
}

export const OBJECT_REGISTRY: Readonly<Record<ObjectKind, ObjectDefinition>> = {
  // The flower arch over the path into the village: two solid sides, and a top you walk under.
  arch_left: solid('arch_left', 'Flower arch', 'structure', '#d878a0'),
  arch_top: {
    ...decoration('arch_top', 'Flower arch', 'structure', '#d878a0'),
    litAtNight: true,
  },
  arch_right: solid('arch_right', 'Flower arch', 'structure', '#d878a0'),
  tree_oak: solid('tree_oak', 'Oak tree', 'tree', '#2f6b2a', BIG_TREE_FOOTPRINT),
  tree_pine: solid('tree_pine', 'Pine tree', 'tree', '#1c4a2c', BIG_TREE_FOOTPRINT),
  // A wide forest tree: same trunk footprint, a crown that spreads well past it.
  tree_giant: solid('tree_giant', 'Great tree', 'tree', '#2a5f28', BIG_TREE_FOOTPRINT),
  tree_small: solid('tree_small', 'Small tree', 'tree', '#3d7f35'),
  tree_blossom: solid('tree_blossom', 'Cherry tree', 'tree', '#d87c9c'),
  tree_apple: {
    ...solid('tree_apple', 'Apple tree', 'tree', '#6f9c3a'),
    interaction: { apple: true },
    risesTiles: 1,
  },
  beehive: {
    ...solid('beehive', 'Beehive', 'structure', '#e0b04a'),
    interaction: says(HIVE_LOOK.summer),
  },
  bush: solid('bush', 'Bush', 'bush', '#4c8f3e'),
  flower_red: decoration('flower_red', 'Red flowers', 'flower', '#d64545'),
  flower_yellow: decoration('flower_yellow', 'Yellow flowers', 'flower', '#f2d03b'),
  flower_blue: decoration('flower_blue', 'Blue flowers', 'flower', '#5b7fe0'),
  flower_white: decoration('flower_white', 'White flowers', 'flower', '#f4f4f4'),
  grass_tuft: decoration('grass_tuft', 'Grass tuft', 'grass', '#86c46c'),
  rock: solid('rock', 'Rock', 'rock', '#8d8f94'),
  stump: solid('stump', 'Tree stump', 'deadwood', '#7a5430'),
  branch: decoration('branch', 'Fallen branch', 'ground', '#6c4a28'),
  fence: solid('fence', 'Wooden fence', 'structure', '#d8bc8c'),
  mailbox: {
    ...solid('mailbox', 'Mailbox', 'structure', '#d04040'),
    interaction: says("It's empty."),
  },
  barrel: solid('barrel', 'Barrel', 'structure', '#9a6436'),
  // Round the village square.
  flower_bed: solid('flower_bed', 'Flower bed', 'structure', '#d878a0', { width: 2, height: 1 }),
  big_pot: solid('big_pot', 'Big flower pot', 'structure', '#cc6c3c'),
  flower_pot: solid('flower_pot', 'Flower pot', 'structure', '#cc6c3c'),
  sign: { ...solid('sign', 'Signpost', 'structure', '#b8844c'), signpost: true },
  wood_pile: solid('wood_pile', 'Wood pile', 'structure', '#8a5a30'),
  stepping_stone: decoration('stepping_stone', 'Stepping stones', 'ground', '#a8a8b0'),
  // The village green's well: two tiles wide, its little roof rises above.
  well: solid('well', 'Well', 'structure', '#8c8c94', { width: 2, height: 1 }),
  haystack: solid('haystack', 'Haystack', 'structure', '#d8b85a'),
  crate: solid('crate', 'Crate', 'structure', '#a87a44'),
  lamp_post: { ...solid('lamp_post', 'Lamp post', 'structure', '#5a4630'), litAtNight: true },
  crops: solid('crops', 'Vegetable patch', 'structure', '#6a8a3a'),
  // The village plaza.
  bench: {
    ...solid('bench', 'Bench', 'structure', '#9a6436', { width: 2, height: 1 }),
    // Space (or a tap) sits down on it; any key stands up again.
    interaction: { sit: true },
  },
  market_stall: {
    ...solid('market_stall', 'Market stall', 'structure', '#c84848', { width: 3, height: 1 }),
    // (The game says what is on it today, by season, and adds Old Tom's eggs once he brings them:
    // see MARKET_STALL_LINES and MARKET_STALL_TODAY.)
    interaction: says('Fresh fruit and veg from the village gardens.', 'Today: pumpkins!'),
  },
  // Strung over the plaza between two thin posts: you walk under it; the bulbs glow at night.
  string_lights: {
    ...decoration('string_lights', 'String lights', 'structure', '#f2e2b4'),
    footprint: { width: 3, height: 1 },
    litAtNight: true,
  },
  // Furniture (interiors). Wall pieces stand on the row in front of the back wall.
  bed: {
    ...solid('bed', 'Bed', 'structure', '#c84848', { width: 2, height: 2 }),
    interaction: { sleep: true },
  },
  table: {
    ...solid('table', 'Table', 'structure', '#9a6436', { width: 2, height: 1 }),
    interaction: { tea: true },
  },
  chair: {
    ...solid('chair', 'Chair', 'structure', '#9a6436'),
    // Like a bench: Space (or a tap) sits down, Space stands up again.
    interaction: { sit: true },
  },
  // The cottage's chairs, either side of the table: sitting, you face it.
  chair_right: {
    ...solid('chair_right', 'Chair', 'structure', '#9a6436'),
    spriteKey: 'chair',
    interaction: { sit: true, faces: 'right' },
  },
  chair_left: {
    ...solid('chair_left', 'Chair', 'structure', '#9a6436'),
    spriteKey: 'chair',
    interaction: { sit: true, faces: 'left' },
  },
  bookshelf: {
    ...solid('bookshelf', 'Bookshelf', 'structure', '#7a4a28', { width: 2, height: 1 }),
    interaction: says('Rows of well-thumbed books.'),
  },
  fireplace_small: {
    ...solid('fireplace_small', 'Small fireplace', 'structure', '#8c8c94'),
    interaction: says('A small fire keeps the workspace warm.'),
    litAtNight: true,
  },
  fireplace: {
    ...solid('fireplace', 'Fireplace', 'structure', '#8c8c94', { width: 2, height: 1 }),
    interaction: says('The fire crackles softly.'),
    litAtNight: true,
  },
  rug: { ...decoration('rug', 'Rug', 'ground', '#b04a3a'), footprint: { width: 3, height: 2 } },
  plant: solid('plant', 'Potted plant', 'structure', '#4c8f3e'),
  // A washing line between two posts, three tiles long; you can walk under it.
  laundry_line: {
    ...decoration('laundry_line', 'Washing line', 'structure', '#d8d0c0'),
    footprint: { width: 3, height: 1 },
    interaction: says('Fresh laundry, drying in the breeze.'),
  },
  // The hen house in the chicken run (a fence round it): 2×2, the roof rising above.
  chicken_coop: {
    ...solid('chicken_coop', 'Hen house', 'structure', '#c44434', { width: 2, height: 2 }),
    interaction: says('The hens cluck softly. There might be an egg in the straw tomorrow.'),
  },
  // A warm pool ringed with rocks, lying flat in the grass (people soak in it, so it is drawn
  // under them; HotSpring.tsx adds its near rim in front). You can't walk through it.
  hot_spring: {
    ...decoration('hot_spring', 'Hot spring', 'ground', '#7fd0d8'),
    footprint: { width: 4, height: 3 },
    blocksMovement: true,
    interaction: { sit: true, soak: true },
  },
  // Beside the hot spring: its window glows after dark.
  stone_lantern: {
    ...solid('stone_lantern', 'Stone lantern', 'structure', '#a8a49c'),
    litAtNight: true,
    interaction: says('A little stone lantern. Someone lights it every evening.'),
  },
  // The stargazing lookout, by where the sea is (its telescope points there): solid, and only its
  // steps answer.
  lookout_left: lookout('lookout_left'),
  lookout_up: lookout('lookout_up'),
  lookout_right: lookout('lookout_right'),
  // The beach campfire: a ring of stones round the fire bed (Campfire.tsx adds the flames at dusk).
  campfire: {
    ...solid('campfire', 'Campfire', 'structure', '#c8663a', { width: 2, height: 2 }),
    interaction: says('A ring of stones for the evening fire. Someone lights it at dusk.'),
  },
  // Seats round the campfire: a log facing the viewer, and a stool on each side facing the fire.
  log_bench: {
    ...solid('log_bench', 'Log seat', 'structure', '#80542c', { width: 2, height: 1 }),
    interaction: { sit: true },
  },
  log_stool_right: {
    ...solid('log_stool_right', 'Log stool', 'structure', '#80542c'),
    spriteKey: 'log_stool',
    interaction: { sit: true, faces: 'right' },
  },
  log_stool_left: {
    ...solid('log_stool_left', 'Log stool', 'structure', '#80542c'),
    spriteKey: 'log_stool',
    interaction: { sit: true, faces: 'left' },
  },
  // In the chicken run: a gate in the fence, a trough, a dish, straw.
  pasture_gate: {
    ...solid('pasture_gate', 'Gate', 'structure', '#d8bc8c'),
    interaction: says('The pasture gate. Only Old Tom knows the trick with the latch.'),
  },
  fence_gate: {
    ...solid('fence_gate', 'Gate', 'structure', '#d8bc8c'),
    interaction: says('A little gate, latched so the hens stay in.'),
  },
  feed_trough: decoration('feed_trough', 'Feed trough', 'ground', '#a87038'),
  water_dish: decoration('water_dish', 'Water dish', 'ground', '#8d8f94'),
  straw_patch: decoration('straw_patch', 'Straw', 'ground', '#e0c070'),
  // The pasture: an open shelter with a hay rack (the animals come in the rain and sleep here)
  // and a stone water trough.
  field_shelter: {
    ...solid('field_shelter', 'Field shelter', 'structure', '#7c5028', { width: 3, height: 1 }),
    interaction: says('A little shelter with a hay rack. The animals come in here when it rains.'),
  },
  pasture_trough: {
    ...solid('pasture_trough', 'Water trough', 'structure', '#8d8f94', { width: 2, height: 1 }),
    interaction: says('Fresh water for the animals.'),
  },
  cat_sleeping: {
    ...solid('cat_sleeping', 'Sleeping cat', 'structure', '#e0893a'),
    interaction: says('Fast asleep by the fire, purring softly.'),
  },
  floor_lamp: { ...solid('floor_lamp', 'Floor lamp', 'structure', '#e0c070'), litAtNight: true },
  // The cottage's kitchen corner: the counter and stove (with the kettle), a shelf above it.
  kitchen_stove: {
    ...solid('kitchen_stove', 'Stove', 'structure', '#4a4852', { width: 2, height: 1 }),
    interaction: says('The kettle sits on the stove, ready for tea.'),
  },
  wall_shelf: {
    ...solid('wall_shelf', 'Shelf', 'structure', '#a87038', { width: 2, height: 1 }),
    wallMounted: true,
  },
  // Your cottage's keepsakes: bare here; render/Keepsakes and core/game/keepsakes.ts fill them.
  fish_plaque: {
    ...solid('fish_plaque', 'Your best catch', 'structure', '#77462a', { width: 2, height: 1 }),
    wallMounted: true,
    interaction: says(KEEPSAKES_BARE.plaque),
  },
  photo_board: {
    ...solid('photo_board', 'Photo board', 'structure', '#c99a62', { width: 5, height: 1 }),
    wallMounted: true,
    interaction: says(KEEPSAKES_BARE.photos),
  },
  shell_case: {
    ...solid('shell_case', 'Case of beach finds', 'structure', '#3f6672', { width: 3, height: 1 }),
    interaction: says(KEEPSAKES_BARE.shells),
  },
  side_table: {
    ...solid('side_table', 'Side table', 'structure', '#77462a'),
    interaction: says(KEEPSAKES_BARE.apples),
  },
  rug_round: {
    ...decoration('rug_round', 'Round rug', 'ground', '#c8a064'),
    footprint: { width: 3, height: 2 },
  },
  // The bakery (core/world/bakery.ts). (The board and the counter say what's fresh: content/bakery.ts.)
  brick_oven: {
    ...solid('brick_oven', 'Bread oven', 'structure', '#b8603f', { width: 4, height: 1 }),
    litAtNight: true,
    interaction: says('The big bread oven. It has not gone cold in thirty years, they say.'),
  },
  oven_hearth: {
    ...decoration('oven_hearth', 'Hearth', 'ground', '#c8663a'),
    footprint: { width: 4, height: 1 },
  },
  dough_table: {
    ...solid('dough_table', 'Kneading table', 'structure', '#c48c4c', { width: 3, height: 1 }),
    interaction: says('Dough, resting under a dusting of flour. No poking!'),
  },
  flour_sacks: {
    ...solid('flour_sacks', 'Sacks of flour', 'structure', '#ecd6b0', { width: 2, height: 1 }),
    interaction: says("Flour from Old Tom's windmill, still smelling of the fields."),
  },
  bread_shelf: {
    ...solid('bread_shelf', 'Bread shelves', 'structure', '#a87038', { width: 3, height: 1 }),
    interaction: says('Round loaves, tin loaves, croissants, cherry pies. Which one first?'),
  },
  baguette_basket: {
    ...solid('baguette_basket', 'Basket of baguettes', 'structure', '#dcb86a'),
    interaction: says('Baguettes, so fresh they still crackle.'),
  },
  bakery_counter: {
    ...solid('bakery_counter', 'Counter', 'structure', '#c48c4c', { width: 4, height: 1 }),
    interaction: { bun: true },
  },
  menu_board: {
    ...solid('menu_board', 'Chalkboard', 'structure', '#33463e', { width: 2, height: 1 }),
    wallMounted: true,
    interaction: says("Today's bread, in chalk."),
  },
  copper_pans: {
    ...solid('copper_pans', 'Copper pans', 'structure', '#c8663a', { width: 2, height: 1 }),
    wallMounted: true,
  },
  // The Developer's Studio: each portfolio piece opens a part of the portfolio.
  desk_laptop: studioPiece('desk_laptop', 'Desk with laptop', '#9a6436', 2),
  phone_wall: studioPiece('phone_wall', 'Phones on a shelf', '#3a3a48', 6, true, true),
  tech_shelf: studioPiece('tech_shelf', 'Tech bookshelf', '#7a4a28', 2),
  timeline_board: studioPiece('timeline_board', 'Timeline board', '#c89a5c', 3, true),
  trophy_shelf: studioPiece('trophy_shelf', 'Trophy shelf', '#d8b040', 2),
  certificates: studioPiece('certificates', 'Framed certificates', '#e8dcc0', 2, true),
  post_desk: studioPiece('post_desk', 'Post desk', '#a8484a', 2),
  cabin: {
    kind: 'cabin',
    name: 'Cottage',
    category: 'building',
    footprint: { width: 6, height: 4 },
    blocksMovement: true,
    spriteKey: 'cabin',
    mapColor: '#8b5a2b',
    door: { x: 2, y: 3 },
    interior: 'cottage',
    litAtNight: true,
  },
  // A big workshop near the cottage, where Charles shows his work (interior: studio).
  studio: {
    kind: 'studio',
    name: "Charles's Workspace",
    category: 'building',
    footprint: { width: 7, height: 4 },
    blocksMovement: true,
    spriteKey: 'studio',
    mapColor: '#3c6a78',
    door: { x: 3, y: 3 },
    interior: 'studio',
    litAtNight: true,
  },
  house_stone: house('house_stone', 'Stone house', '#7c8496'),
  house_log: house('house_log', 'Log cabin', '#7a5230'),
  house_thatch: house('house_thatch', 'Thatched house', '#c8a050'),
  // Old Tom's, by the chicken run (outside the village, so not one of the village houses).
  // (You can walk in, but not at night: core/game/farmhouseRoom.ts.)
  farmhouse: {
    ...house('farmhouse', "Old Tom's farmhouse", '#a8402e', FARMHOUSE_CLOSED),
    interior: 'farmhouse',
  },
  // The postman's, just outside the village.
  // (You can walk in, but not at night: core/game/postOfficeRoom.ts.)
  post_office: {
    ...house('post_office', 'Post office', '#c44434', POST_OFFICE_CLOSED),
    interior: 'post_office',
  },
  // The lumberjack's, at the edge of a forest: wider, with its woodshed.
  woodcutter_cabin: {
    ...house('woodcutter_cabin', "Lumberjack's cabin", '#6a4630', CABIN_ASLEEP),
    footprint: { width: 6, height: 3 },
    interior: 'brams_cabin',
  },
  chopping_block: {
    ...solid('chopping_block', 'Chopping block', 'structure', '#b88a52'),
    interaction: says(
      'A well-used chopping block. The firewood for the whole island is split here.',
    ),
  },
  // Stumps to sit on: by the lumberjack's cabin, and his own at the campfire.
  stump_seat: {
    ...solid('stump_seat', 'Tree stump', 'structure', '#80542c'),
    interaction: { sit: true },
  },
  stump_seat_up: stumpSeat('stump_seat_up', 'up'),
  stump_seat_left: stumpSeat('stump_seat_left', 'left'),
  stump_seat_right: stumpSeat('stump_seat_right', 'right'),
  // (You can walk in, but not at night: see core/game/bakeryDoor.ts.)
  house_bakery: {
    ...house(
      'house_bakery',
      "Baker's shop",
      '#e8c060',
      'Closed for the night. The baker is up again before the sun: come back early!',
    ),
    interior: 'bakery',
  },
  // The brook (see carveStream.ts): one tile of running water, its sprite picked by the way it
  // runs; where it runs into the lake (over the lake's first tile, which blocks already); the
  // spring it rises from (a pool ringed with boulders); the plank bridge where a trail crosses it.
  // (Each picks its sprite by its neighbours, see objectSpriteKeys.ts; `spriteKey` is one of them.)
  brook: {
    ...solid('brook', 'Brook', 'water', '#54b0d0'),
    spriteKey: 'brook_tile',
    interaction: says('A clear little brook, chattering over the stones on its way to the lake.'),
  },
  brook_inlet: {
    ...decoration('brook_inlet', 'Brook', 'water', '#54b0d0'),
    spriteKey: 'brook_tile',
  },
  brook_spring: {
    ...solid('brook_spring', 'Spring', 'rock', '#3894b8', { width: 2, height: 1 }),
    spriteKey: 'brook_spring_w',
    interaction: says(
      'Cold, clear water wells up between the mossy stones. This is where the brook begins.',
    ),
  },
  footbridge: {
    ...decoration('footbridge', 'Footbridge', 'ground', '#a87038'),
    spriteKey: 'footbridge_ns',
    centredOnTile: true,
  },
  // The lighthouse on the shore: only its door answers. By day it's locked (gameState gives the
  // line); at night you go in and up, and the view becomes the sea.
  lighthouse: {
    ...solid('lighthouse', 'Lighthouse', 'structure', '#e4e2ec', LIGHTHOUSE_FOOTPRINT),
    door: LIGHTHOUSE_DOOR,
    risesTiles: LIGHTHOUSE_RISES_TILES,
    litAtNight: true,
    interaction: { sit: true, climb: true, view: 'sea' },
  },
  // The plaza's notice board: what's on in the village (gameState writes today's notices).
  notice_board: {
    ...solid('notice_board', 'Notice board', 'structure', '#b88250', NOTICE_BOARD_FOOTPRINT),
    interaction: says('The village notice board. Nothing pinned up today.'),
  },
  // Old Tom's windmill by the farm: its sails turn with the wind (render/WindmillSails). Only its
  // door answers (gameState adds a line on blustery days).
  windmill: {
    kind: 'windmill',
    name: 'Windmill',
    category: 'building',
    footprint: WINDMILL_FOOTPRINT,
    blocksMovement: true,
    spriteKey: 'windmill',
    mapColor: '#f0dfbc',
    door: WINDMILL_DOOR,
    risesTiles: WINDMILL_RISES_TILES,
    litAtNight: true,
    interior: 'windmill',
  },
  // The tea house in the village, and its terrace out front: two laid tables, a stool either side
  // of each (villagers drop in for tea in the afternoon; anyone may sit).
  // You can walk in by day (core/game/teaHouseRoom.ts).
  tea_house: {
    ...house('tea_house', 'Tea house', '#2f7868', TEA_HOUSE_CLOSED),
    interior: 'tea_house',
  },
  // The village inn: you can walk in from the morning until late (core/game/innRoom.ts), and what
  // stands in there (core/world/inn.ts).
  inn: {
    ...house('inn', 'The Sleepy Fox', '#8c4a3c', INN_CLOSED),
    footprint: INN_FOOTPRINT,
    door: INN_DOOR_TILE,
    risesTiles: INN_RISES_TILES,
    interior: 'inn',
  },
  inn_hearth: {
    ...solid('inn_hearth', 'Fireplace', 'structure', '#8c8c94', { width: 3, height: 1 }),
    litAtNight: true,
    interaction: says(INN_THINGS.hearth),
  },
  inn_stairs: {
    ...solid('inn_stairs', 'Stairs', 'structure', '#8a5a30', { width: 3, height: 1 }),
    // (To the room over the lake, core/world/innRoom.ts.)
    interaction: { leadsTo: 'guest_room' },
  },
  inn_shelf: {
    ...solid('inn_shelf', 'Shelves', 'structure', '#7a4a28', { width: 4, height: 1 }),
    interaction: says(INN_THINGS.shelf),
  },
  inn_bar: {
    ...solid('inn_bar', 'Counter', 'structure', '#8a5a30', { width: 4, height: 1 }),
    interaction: says(INN_THINGS.bar),
  },
  bar_stool: {
    ...solid('bar_stool', 'Stool', 'structure', '#9a6436'),
    interaction: { sit: true, faces: 'up' },
  },
  armchair_right: {
    ...solid('armchair_right', 'Armchair', 'structure', '#a8484a'),
    interaction: { sit: true, faces: 'right' },
  },
  armchair_left: {
    ...solid('armchair_left', 'Armchair', 'structure', '#a8484a'),
    interaction: { sit: true, faces: 'left' },
  },
  inn_low_table: solid('inn_low_table', 'Little table', 'structure', '#9a6436'),
  inn_table: {
    ...solid('inn_table', 'Table', 'structure', '#8a5a30', { width: 2, height: 1 }),
    interaction: says(INN_THINGS.table),
  },
  inn_table_draughts: {
    ...solid('inn_table_draughts', 'Table', 'structure', '#8a5a30', { width: 2, height: 1 }),
    interaction: says(...INN_THINGS.draughts),
  },
  inn_rug: {
    ...decoration('inn_rug', 'Rug', 'ground', '#8a3a44'),
    footprint: { width: 5, height: 2 },
  },
  key_rack: {
    ...solid('key_rack', 'Room keys', 'structure', '#a87038'),
    wallMounted: true,
    interaction: says(INN_THINGS.keys),
  },
  painting_fox: {
    ...solid('painting_fox', 'Painting', 'structure', '#c8763a', { width: 2, height: 1 }),
    wallMounted: true,
    interaction: says(...INN_THINGS.painting),
  },
  // Inside the tea house (core/world/teaHouse.ts).
  tea_stove: {
    ...solid('tea_stove', 'Stove', 'structure', '#8a7f78', { width: 2, height: 1 }),
    litAtNight: true,
    interaction: says('The kettle hums on the stove.'),
  },
  tea_shelf: {
    ...solid('tea_shelf', 'Tea shelf', 'structure', '#7a4a28', { width: 3, height: 1 }),
    interaction: says(...TEA_THINGS.shelf),
  },
  tea_counter: {
    ...solid('tea_counter', 'Counter', 'structure', '#2f7868', { width: 4, height: 1 }),
    interaction: says(TEA_THINGS.counter),
  },
  paper_lamp: { ...solid('paper_lamp', 'Paper lamp', 'structure', '#f2e2b4'), litAtNight: true },
  tea_scroll: {
    ...solid('tea_scroll', 'Scroll', 'structure', '#f4ecd4'),
    wallMounted: true,
    interaction: says(TEA_THINGS.scroll),
  },
  paper_screen: {
    ...solid('paper_screen', 'Paper screen', 'structure', '#ece4d4', { width: 3, height: 1 }),
    interaction: says(TEA_THINGS.screen),
  },
  bonsai: {
    ...solid('bonsai', 'Bonsai', 'structure', '#3a8a4a'),
    interaction: says(TEA_THINGS.bonsai),
  },
  tea_mat: {
    ...decoration('tea_mat', 'Straw mat', 'ground', '#b9b878'),
    footprint: { width: 6, height: 3 },
  },
  low_tea_table: {
    ...solid('low_tea_table', 'Low table', 'structure', '#77462a', { width: 2, height: 1 }),
    interaction: says(TEA_THINGS.table),
  },
  cushion_right: {
    ...solid('cushion_right', 'Cushion', 'structure', '#3c8a76'),
    spriteKey: 'tea_cushion',
    interaction: { sit: true, faces: 'right' },
  },
  cushion_left: {
    ...solid('cushion_left', 'Cushion', 'structure', '#3c8a76'),
    spriteKey: 'tea_cushion',
    interaction: { sit: true, faces: 'left' },
  },
  // Inside Old Tom's farmhouse (core/world/farmhouse.ts).
  farm_range: {
    ...solid('farm_range', 'Range', 'structure', '#4a4852', { width: 3, height: 1 }),
    litAtNight: true,
    interaction: says('The big pot bubbles on the range.'),
  },
  farm_dresser: {
    ...solid('farm_dresser', 'Dresser', 'structure', '#4c7690', { width: 3, height: 1 }),
    interaction: says(...FARM_THINGS.dresser),
  },
  farm_worktable: {
    ...solid('farm_worktable', 'Worktable', 'structure', '#d8b07a', { width: 4, height: 1 }),
    interaction: says(FARM_THINGS.worktable),
  },
  farm_table: {
    ...solid('farm_table', 'Long table', 'structure', '#c4483c', { width: 5, height: 1 }),
    interaction: says(FARM_THINGS.table),
  },
  farm_stool: {
    ...solid('farm_stool', 'Stool', 'structure', '#a3683a'),
    interaction: { sit: true, faces: 'up' },
  },
  farm_clock: {
    ...solid('farm_clock', 'Clock', 'structure', '#77462a'),
    interaction: says(FARM_THINGS.clock),
  },
  farm_pantry: {
    ...solid('farm_pantry', 'Onions and herbs', 'structure', '#d0924a', { width: 2, height: 1 }),
    wallMounted: true,
    interaction: says(FARM_THINGS.pantry),
  },
  farm_crate: {
    ...solid('farm_crate', 'Crate', 'structure', '#d8b07a'),
    interaction: says(FARM_THINGS.crate),
  },
  farm_boots: {
    ...solid('farm_boots', 'Boots', 'structure', '#4c7690'),
    interaction: says(FARM_THINGS.boots),
  },
  rag_rug: {
    ...decoration('rag_rug', 'Rag rug', 'ground', '#c4483c'),
    footprint: { width: 4, height: 2 },
  },
  hen_basket: {
    ...solid('hen_basket', 'Hen', 'structure', '#b0652e'),
    interaction: says(...FARM_THINGS.hen),
  },
  // Inside the kid's family's house (core/world/familyHouse.ts; core/game/familyHouse.ts says more).
  toy_bench: {
    ...solid('toy_bench', "Bruno's bench", 'structure', '#a3683a', { width: 3, height: 1 }),
    interaction: says(FAMILY_THINGS.bench),
  },
  kids_drawings: {
    ...solid('kids_drawings', 'Drawings', 'structure', '#f8f3e8', { width: 2, height: 1 }),
    wallMounted: true,
    interaction: says(...FAMILY_THINGS.drawings),
  },
  vase_table: {
    ...solid('vase_table', 'Flowers', 'structure', '#62b05a', { width: 2, height: 1 }),
    interaction: says(FAMILY_THINGS.flowers),
  },
  bunk_bed: {
    ...solid('bunk_bed', 'Bunk bed', 'structure', '#4c7690', { width: 2, height: 1 }),
    interaction: says(...FAMILY_THINGS.bunk),
  },
  family_table: {
    ...solid('family_table', 'Table', 'structure', '#c08a52', { width: 3, height: 1 }),
    interaction: says(FAMILY_THINGS.table),
  },
  house_guitar: {
    ...solid('house_guitar', 'Guitar', 'structure', '#d08a44'),
    interaction: says(...guitarWords(false)),
  },
  rod_stand: {
    ...solid('rod_stand', 'Fishing rods', 'structure', '#77462a'),
    interaction: says(rodWords(false)),
  },
  small_stool: {
    ...solid('small_stool', 'Little stool', 'structure', '#c4483c'),
  },
  drawing_table: {
    ...solid('drawing_table', 'Crayons', 'structure', '#ecd078', { width: 2, height: 1 }),
    interaction: says(...CRAYONS),
  },
  toy_box: {
    ...solid('toy_box', 'Toy box', 'structure', '#4c7690', { width: 2, height: 1 }),
    interaction: says(toyBox(0)),
  },
  // Inside the windmill (core/world/millRoom.ts; core/game/mill.ts says more).
  mill_gears: {
    ...solid('mill_gears', 'Gears', 'structure', '#a3683a', { width: 4, height: 1 }),
    interaction: says(...MILL_THINGS.gears),
  },
  millstones: {
    ...solid('millstones', 'Millstones', 'structure', '#b8b4b0', { width: 3, height: 1 }),
    interaction: says(STONES_STILL),
  },
  mill_rope: {
    ...solid('mill_rope', 'Rope', 'structure', '#d8b450'),
    wallMounted: true,
    interaction: says(...ROPE_PULLED),
  },
  mill_ladder: {
    ...solid('mill_ladder', 'Ladder', 'structure', '#c08a52'),
    interaction: says(MILL_THINGS.ladder),
  },
  flour_cart: {
    ...solid('flour_cart', 'Handcart', 'structure', '#4c7690', { width: 3, height: 1 }),
    interaction: says(MILL_THINGS.cart),
  },
  sieve_table: {
    ...solid('sieve_table', 'Sieve', 'structure', '#c08a52', { width: 2, height: 1 }),
    interaction: says(MILL_THINGS.table),
  },
  flour_spill: {
    ...decoration('flour_spill', 'Flour', 'ground', '#ece4d4'),
    footprint: { width: 3, height: 1 },
  },
  grain_sacks: {
    ...solid('grain_sacks', 'Grain', 'structure', '#c49c62', { width: 2, height: 1 }),
    interaction: says(...MILL_THINGS.sacks),
  },
  // Inside Poppy and Nell's house (core/world/gardenerHouse.ts; core/game/gardenerHouse.ts says more).
  broom_rack: {
    ...solid('broom_rack', 'Brooms', 'structure', '#a3683a', { width: 2, height: 1 }),
    interaction: says(gardenerThings(true).brooms),
  },
  village_map: {
    ...solid('village_map', 'Map', 'structure', '#f1e6cb', { width: 2, height: 1 }),
    wallMounted: true,
    interaction: says(...mapWords([])),
  },
  neat_bed: {
    ...solid('neat_bed', 'Bed', 'structure', '#4c7690', { width: 2, height: 2 }),
    interaction: says(gardenerThings(true).bed),
  },
  lantern_bench: {
    ...solid('lantern_bench', 'Lanterns', 'structure', '#d8a82c', { width: 3, height: 1 }),
    interaction: says(LANTERNS_LIT),
  },
  lost_box: {
    ...solid('lost_box', 'Lost and found', 'structure', '#b88a52', { width: 2, height: 1 }),
    interaction: says(...lostBox(0)),
  },
  seedling_table: {
    ...solid('seedling_table', 'Seedlings', 'structure', '#62b05a', { width: 2, height: 1 }),
    interaction: says(GARDENER_THINGS.seedlings),
  },
  your_pot: {
    ...solid('your_pot', 'Your pot', 'structure', '#c9663c'),
    interaction: says(...POT_WATERED),
  },
  hanging_ferns: {
    ...solid('hanging_ferns', 'Ferns', 'structure', '#3a8a4a', { width: 2, height: 1 }),
    wallMounted: true,
    interaction: says(GARDENER_THINGS.ferns),
  },
  big_leaves: {
    ...solid('big_leaves', 'Big leaves', 'structure', '#3a8a4a'),
    interaction: says(GARDENER_THINGS.bigLeaves),
  },
  hammock: {
    ...solid('hammock', 'Hammock', 'structure', '#dc6a54', { width: 3, height: 1 }),
    interaction: says(...GARDENER_THINGS.hammock),
  },
  jungle_pots: {
    ...solid('jungle_pots', 'Potted jungle', 'structure', '#3a8a4a', { width: 3, height: 1 }),
    interaction: says(GARDENER_THINGS.pots),
  },
  house_line: {
    ...decoration('house_line', 'Chalk line', 'ground', '#f8f3e8'),
    footprint: { width: 1, height: 5 },
  },
  halves_table: {
    ...solid('halves_table', 'Table', 'structure', '#c08a52', { width: 3, height: 1 }),
    interaction: says(GARDENER_THINGS.table),
  },
  // Inside Bram's cabin (core/world/bramsCabin.ts; core/game/bramsCabin.ts says more).
  log_bed: {
    ...solid('log_bed', 'Bed', 'structure', '#77462a', { width: 2, height: 2 }),
    interaction: says(...CABIN_THINGS.bed),
  },
  carved_shelf: {
    ...solid('carved_shelf', 'Carvings', 'structure', '#d8b07a', { width: 3, height: 1 }),
    wallMounted: true,
    interaction: says(...shelfWords(0)),
  },
  iron_stove: {
    ...solid('iron_stove', 'Stove', 'structure', '#4a4852', { width: 2, height: 1 }),
    interaction: says(CABIN_THINGS.stove),
    litAtNight: true,
  },
  log_stack: {
    ...solid('log_stack', 'Firewood', 'structure', '#b88a52', { width: 2, height: 1 }),
    interaction: says(CABIN_THINGS.logs),
  },
  snowshoes: {
    ...solid('snowshoes', 'Snowshoes', 'structure', '#c08a52'),
    wallMounted: true,
    interaction: says(CABIN_THINGS.snowshoes),
  },
  bear_rug: {
    ...decoration('bear_rug', 'Knitted bear', 'ground', '#96603a'),
    footprint: { width: 3, height: 2 },
  },
  rocking_chair: {
    ...solid('rocking_chair', 'Rocking chair', 'structure', '#a3683a'),
    interaction: { sit: true, faces: 'left' },
  },
  carving_bench: {
    ...solid('carving_bench', 'Carving', 'structure', '#a3683a', { width: 2, height: 1 }),
    interaction: says(...benchWords(0, false)),
  },
  wood_curls: {
    ...decoration('wood_curls', 'Wood shavings', 'ground', '#ead09e'),
    footprint: { width: 4, height: 1 },
  },
  bram_table: {
    ...solid('bram_table', 'Table', 'structure', '#77462a', { width: 2, height: 1 }),
    interaction: says(CABIN_THINGS.table),
  },
  // Upstairs at the inn (core/world/innRoom.ts).
  guest_bed: {
    ...solid('guest_bed', 'Bed', 'structure', '#4f7fa8', { width: 2, height: 2 }),
    interaction: { sleep: true },
  },
  bedside: {
    ...solid('bedside', 'Bedside table', 'structure', '#a3683a'),
    interaction: says(GUEST_ROOM_THINGS.bedside),
    litAtNight: true,
  },
  lake_window: {
    ...solid('lake_window', 'Window', 'structure', '#8fc0dc', { width: 3, height: 1 }),
    wallMounted: true,
  },
  window_seat: {
    ...solid('window_seat', 'Window seat', 'structure', '#a3683a', { width: 3, height: 1 }),
    interaction: { sit: true, faces: 'up' },
  },
  washstand: {
    ...solid('washstand', 'Washstand', 'structure', '#ece4d4'),
    interaction: says(GUEST_ROOM_THINGS.washstand),
  },
  guest_desk: {
    ...solid('guest_desk', 'Guest book', 'structure', '#a3683a', { width: 2, height: 1 }),
    interaction: says(...GUEST_BOOK),
  },
  old_suitcase: {
    ...solid('old_suitcase', 'Suitcase', 'structure', '#96603a'),
    interaction: says(...GUEST_ROOM_THINGS.suitcase),
  },
  // Inside the post office (core/world/postOffice.ts). The desk opens the contact page.
  pigeonholes: {
    ...solid('pigeonholes', 'Pigeonholes', 'structure', '#a3683a', { width: 4, height: 1 }),
    interaction: says('A box for everyone on the island.'),
  },
  sorting_table: {
    ...solid('sorting_table', 'Sorting table', 'structure', '#a3683a', { width: 3, height: 1 }),
    interaction: says(POST_THINGS.sorting),
  },
  parcel_shelf: {
    ...solid('parcel_shelf', 'Parcel shelf', 'structure', '#7a4a28', { width: 3, height: 1 }),
    interaction: says(...POST_THINGS.parcels),
  },
  post_counter: {
    ...solid('post_counter', 'Counter', 'structure', '#33477c', { width: 4, height: 1 }),
    interaction: says('A brass bell, and a pair of scales.'),
  },
  mail_sacks: {
    ...solid('mail_sacks', 'Mail sacks', 'structure', '#dcc094', { width: 2, height: 1 }),
    interaction: says(POST_THINGS.sacks),
  },
  route_map: {
    ...solid('route_map', 'Map of the round', 'structure', '#b88250', { width: 2, height: 1 }),
    wallMounted: true,
    interaction: says("Pip's round, in red wool on a map of the island."),
  },
  writing_desk: {
    ...solid('writing_desk', 'Writing desk', 'structure', '#77462a', { width: 2, height: 1 }),
    interaction: { panel: 'contact' },
  },
  parcel_pile: {
    ...solid('parcel_pile', 'Parcels', 'structure', '#c48c4c', { width: 2, height: 1 }),
    interaction: says(POST_THINGS.pile),
  },
  // The gardens (generation/steps/dressGardens.ts). A hedge's pieces join up (objectSpriteKeys).
  hedge: {
    ...solid('hedge', 'Hedge', 'structure', '#459548'),
    spriteKey: 'hedge_',
    interaction: says(GARDEN_LOOK.hedge),
  },
  bicycle: {
    ...solid('bicycle', "Baker's bicycle", 'structure', '#c44434', { width: 2, height: 1 }),
    interaction: says(GARDEN_LOOK.bicycle),
  },
  flower_barrow: {
    ...solid('flower_barrow', 'Wheelbarrow', 'structure', '#a48c6e', { width: 2, height: 1 }),
    interaction: says(GARDEN_LOOK.flowerBarrow),
  },
  bird_bath: {
    ...solid('bird_bath', 'Bird bath', 'structure', '#918a82'),
    interaction: says(GARDEN_LOOK.birdBath),
  },
  parcel_cart: {
    ...solid('parcel_cart', 'Post cart', 'structure', '#a87038', { width: 2, height: 1 }),
    interaction: says(GARDEN_LOOK.parcelCart),
  },
  watering_can: {
    ...solid('watering_can', 'Watering can', 'structure', '#a8a6ac'),
    interaction: says(GARDEN_LOOK.wateringCan),
  },
  milk_churns: {
    ...solid('milk_churns', 'Milk churns', 'structure', '#cfcdd2'),
    interaction: says(GARDEN_LOOK.milkChurns),
  },
  tea_table: {
    ...solid('tea_table', 'Tea table', 'structure', '#c84444'),
    spriteKey: 'chore_tea_table',
    interaction: says('A teapot and a cup, still warm. Pull up a stool.'),
  },
  tea_stool_left: teaStool('tea_stool_left', 'left'),
  tea_stool_right: teaStool('tea_stool_right', 'right'),
};

export function kindsInCategory(category: ObjectCategory): readonly ObjectKind[] {
  return OBJECT_KINDS.filter((kind) => OBJECT_REGISTRY[kind].category === category);
}

export const TREE_KINDS: readonly ObjectKind[] = kindsInCategory('tree');
export const FLOWER_KINDS: readonly ObjectKind[] = kindsInCategory('flower');
