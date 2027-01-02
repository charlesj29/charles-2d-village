// Interacting with things: the player reaches a little way past their feet in
// the direction they face; whatever interactive thing or villager is there can
// be checked / talked to with Space, which opens a message of one or more pages
// (no reply choices).
import { isInBounds, toIndex, type TilePoint } from '@/shared/engine/grid';
import { hitboxAt, type HitboxSize, type Player } from '../entities/player';
import type { Villager } from '../entities/villager';
import type { Animal } from './animals';
import type { FishId } from '../content/fish';
import type { PanelId } from '../content/portfolio';
import type { ShoreFindId } from '../content/shore';
import type { ShoreFind } from './shoreFinds';
import { OBJECT_REGISTRY } from '../world/objects';
import { NO_OBJECT, type World, type WorldObject } from '../world/world';

/** A part of the portfolio to show in the panel, opened at a page. */
export interface PanelOpen {
  readonly id: PanelId;
  readonly page: number;
}

/** The village cat or the puppy, to stroke: who, and where its feet are (it may be moving). */
export interface PetTarget {
  readonly who: 'cat' | 'puppy';
  readonly at: {
    readonly x: number;
    readonly y: number;
    readonly previousX: number;
    readonly previousY: number;
  };
}

/** Something the player can interact with right now: a message (pages) or a panel. */
export type InteractTarget =
  | {
      readonly kind: 'object';
      readonly object: WorldObject;
      readonly pages: readonly string[];
      readonly panel?: PanelOpen;
      /** A bench: sit down on it. */
      readonly sit?: boolean;
      /** The bed: off to sleep. */
      readonly sleep?: boolean;
      /** Stairs: up to that room. */
      readonly leadsTo?: string;
      /** The table: a cup of tea. */
      readonly tea?: boolean;
      /** The bakery's counter: a warm bun. */
      readonly bun?: boolean;
      /** An apple tree: pick one, if they are ripe. */
      readonly apple?: boolean;
    }
  | { readonly kind: 'villager'; readonly villager: Villager; readonly pages: readonly string[] }
  | { readonly kind: 'animal'; readonly animal: Animal; readonly pages: readonly string[] }
  /** The cat or the puppy: stroke it. */
  | { readonly kind: 'pet'; readonly pet: PetTarget; readonly pages: readonly string[] }
  /** The lake, from its shore: crumbs for the ducks (`landing`: the water tile they land on). */
  | {
      readonly kind: 'crumbs';
      readonly tile: TilePoint;
      readonly landing: number;
      readonly pages: readonly string[];
    }
  /** Something on the beach to pick up (in front of you, or at your feet). */
  | { readonly kind: 'find'; readonly find: ShoreFind; readonly pages: readonly string[] }
  /** The cocoa stand by the rink: take a cup. */
  | { readonly kind: 'cocoa'; readonly tile: TilePoint; readonly pages: readonly string[] }
  /** The travelling merchant's stall: a look at what's on it. */
  | { readonly kind: 'wares'; readonly tile: TilePoint; readonly pages: readonly string[] }
  /** The picnic blanket: sit down with them. */
  | { readonly kind: 'picnic'; readonly pages: readonly string[] }
  /** A place kept for you on the ground (a rug, a towel): sit down there. */
  | { readonly kind: 'ground'; readonly seat: TilePoint; readonly pages: readonly string[] }
  /** Something to pick in the woods (the `patch`th of them), on this tile. */
  | {
      readonly kind: 'patch';
      readonly patch: number;
      readonly tile: TilePoint;
      readonly pages: readonly string[];
    }
  /** The painter's easel: a look at the picture. */
  | { readonly kind: 'easel'; readonly tile: TilePoint; readonly pages: readonly string[] }
  /** The harvest table: sit down with them. */
  | { readonly kind: 'harvest'; readonly pages: readonly string[] }
  /** Open water off the dock: cast a line into it. */
  | { readonly kind: 'water'; readonly tile: TilePoint; readonly pages: readonly string[] };

/** Who or what a message comes from (none: just words, like a thing you look at). */
export type DialogFrom =
  | { readonly kind: 'villager'; readonly villager: Villager }
  | { readonly kind: 'catch'; readonly id: FishId; readonly isNew: boolean }
  | { readonly kind: 'find'; readonly id: ShoreFindId; readonly isNew: boolean }
  | { readonly kind: 'sign' };

/** An open message box: its pages and the one showing. */
export interface Dialog {
  readonly pages: readonly string[];
  page: number;
  readonly from?: DialogFrom;
}

const FACING_STEP = {
  up: { dx: 0, dy: -1 },
  down: { dx: 0, dy: 1 },
  left: { dx: -1, dy: 0 },
  right: { dx: 1, dy: 0 },
} as const;

/**
 * Around a villager's feet, the part of them you can reach: their whole
 * body above the feet, a little to each side and just below.
 */
const TALK_ZONE = { side: 8, above: 14, below: 6 };

/** The map point just in front of the player's feet. */
export function reachPoint(
  player: Player,
  size: HitboxSize,
  reachPx: number,
): { x: number; y: number } {
  const box = hitboxAt(player.x, player.y, size);
  const step = FACING_STEP[player.facing];
  return {
    x: player.x + step.dx * ((box.right - box.left) / 2 + reachPx),
    y: player.y + step.dy * ((box.bottom - box.top) / 2 + reachPx),
  };
}

function villagerAt(
  villagers: readonly Villager[],
  point: { x: number; y: number },
): Villager | null {
  return (
    villagers.find(
      (v) =>
        Math.abs(point.x - v.x) <= TALK_ZONE.side &&
        point.y >= v.y - TALK_ZONE.above &&
        point.y <= v.y + TALK_ZONE.below,
    ) ?? null
  );
}

export interface InteractionSettings extends HitboxSize {
  readonly reachPx: number;
  /** What a villager says right now. */
  readonly villagerPages: (villager: Villager) => readonly string[];
  /** What a signpost says (it points to this island's landmarks). */
  readonly signPages: (sign: WorldObject) => readonly string[];
  /**
   * What a thing says right now, if it changes through the day (the hen house); null: as usual;
   * no pages: nothing just now (a door you can walk straight in at).
   */
  readonly livePages?: (object: WorldObject) => readonly string[] | null;
  /** Who stands behind this counter just now, to talk to across it (the innkeeper). */
  readonly behindCounter?: (object: WorldObject) => Villager | null;
  /** Animals you can look at (the pasture's, over its fence), and what you see. */
  readonly animals?: readonly Animal[];
  readonly animalPages?: (animal: Animal) => readonly string[];
  /** How far from an animal's feet you can look at it (across a fence, so a tile and a bit). */
  readonly animalReachPx?: number;
  /** The cat and the puppy, when about, and how near the point they must be (map pixels). */
  readonly pets?: readonly PetTarget[];
  readonly petReachPx?: number;
  /** Where crumbs thrown from this shore tile over the one faced would land, if the ducks would come. */
  readonly crumbsAt?: (stand: TilePoint, faced: TilePoint) => number | null;
  /** Whether a line can go in from the tile stood on into the tile faced (off the dock). */
  readonly canFish?: (stand: TilePoint, water: TilePoint) => boolean;
  /** A find lying on the beach at this tile, to pick up. */
  readonly findAt?: (tile: TilePoint) => ShoreFind | null;
  /** What the cocoa stand says, if it is on this tile. */
  readonly cocoaAt?: (tile: TilePoint) => readonly string[] | null;
  /** What you see on the merchant's stall, if it stands on this tile. */
  readonly waresAt?: (tile: TilePoint) => readonly string[] | null;
  /** Whether you could sit down on the picnic blanket from this tile of it. */
  readonly picnicAt?: (tile: TilePoint) => boolean;
  /** The place kept for you on the rug or towel this tile belongs to. */
  readonly groundSeatAt?: (tile: TilePoint) => TilePoint | null;
  /** What is there to pick on this tile (the nth patch). */
  readonly patchAt?: (tile: TilePoint) => number | null;
  /** What the easel shows, if it stands on this tile. */
  readonly easelAt?: (tile: TilePoint) => readonly string[] | null;
  /** Whether you could sit down to the harvest table at this tile of it. */
  readonly harvestAt?: (tile: TilePoint) => boolean;
}

/** The animal nearest the point, if its feet are within `reachPx` of it. */
function animalAt(
  animals: readonly Animal[],
  point: { x: number; y: number },
  reachPx: number,
): Animal | null {
  let best: Animal | null = null;
  let bestDistance = reachPx;
  for (const animal of animals) {
    const distance = Math.max(Math.abs(point.x - animal.x), Math.abs(point.y - animal.y));
    if (distance <= bestDistance) {
      best = animal;
      bestDistance = distance;
    }
  }
  return best;
}

/** The villager or interactive object in front of the player, if any. */
export function findInteractTarget(
  world: World,
  player: Player,
  villagers: readonly Villager[],
  settings: InteractionSettings,
  tileSizePx: number,
): InteractTarget | null {
  const point = reachPoint(player, settings, settings.reachPx);
  const villager = villagerAt(villagers, point);
  if (villager) return { kind: 'villager', villager, pages: settings.villagerPages(villager) };
  const animal = animalAt(settings.animals ?? [], point, settings.animalReachPx ?? 0);
  if (animal && settings.animalPages) {
    return { kind: 'animal', animal, pages: settings.animalPages(animal) };
  }

  const petReach = settings.petReachPx ?? 0;
  const pet = (settings.pets ?? []).find(
    ({ at }) => Math.max(Math.abs(point.x - at.x), Math.abs(point.y - at.y)) <= petReach,
  );
  if (pet) return { kind: 'pet', pet, pages: [] };

  const tileX = Math.floor(point.x / tileSizePx);
  const tileY = Math.floor(point.y / tileSizePx);
  const feet = { x: Math.floor(player.x / tileSizePx), y: Math.floor(player.y / tileSizePx) };
  // (Finds lie on open sand, never under a thing: the one in front first, then at your feet.)
  const find = settings.findAt?.({ x: tileX, y: tileY }) ?? settings.findAt?.(feet);
  if (find) return { kind: 'find', find, pages: [] };
  const cocoa = settings.cocoaAt?.({ x: tileX, y: tileY });
  if (cocoa) return { kind: 'cocoa', tile: { x: tileX, y: tileY }, pages: cocoa };
  const wares = settings.waresAt?.({ x: tileX, y: tileY });
  if (wares) return { kind: 'wares', tile: { x: tileX, y: tileY }, pages: wares };
  if (settings.picnicAt?.({ x: tileX, y: tileY }) || settings.picnicAt?.(feet)) {
    return { kind: 'picnic', pages: [] };
  }
  for (const tile of [{ x: tileX, y: tileY }, feet]) {
    const patch = settings.patchAt?.(tile) ?? null;
    if (patch !== null) return { kind: 'patch', patch, tile, pages: [] };
  }
  const picture = settings.easelAt?.({ x: tileX, y: tileY });
  if (picture) return { kind: 'easel', tile: { x: tileX, y: tileY }, pages: picture };
  const seat = settings.groundSeatAt?.({ x: tileX, y: tileY }) ?? settings.groundSeatAt?.(feet);
  if (seat) return { kind: 'ground', seat, pages: [] };
  if (settings.harvestAt?.({ x: tileX, y: tileY })) return { kind: 'harvest', pages: [] };
  if (!isInBounds(world, tileX, tileY)) return null;
  const id = world.occupancy[toIndex(world, tileX, tileY)] ?? NO_OBJECT;
  const object = id === NO_OBJECT ? undefined : world.objects[id];
  if (!object) {
    const water = { x: tileX, y: tileY };
    if (settings.canFish?.(feet, water)) return { kind: 'water', tile: water, pages: [] };
    const landing = settings.crumbsAt?.(feet, water) ?? null;
    return landing === null ? null : { kind: 'crumbs', tile: water, landing, pages: [] };
  }
  const { interaction, door, signpost } = OBJECT_REGISTRY[object.kind];
  if (signpost) return { kind: 'object', object, pages: settings.signPages(object) };
  // A building answers only at its door, not when you face one of its walls.
  const atDoor = !door || (tileX === object.x + door.x && tileY === object.y + door.y);
  if (!interaction || !atDoor) return null;
  const server = settings.behindCounter?.(object);
  if (server) {
    return { kind: 'villager', villager: server, pages: settings.villagerPages(server) };
  }
  const live = settings.livePages?.(object);
  if (live?.length === 0) return null;
  if ('bun' in interaction) return { kind: 'object', object, pages: live ?? [], bun: true };
  if ('apple' in interaction) return { kind: 'object', object, pages: live ?? [], apple: true };
  if (live) return { kind: 'object', object, pages: live };
  if ('sit' in interaction) return { kind: 'object', object, pages: [], sit: true };
  if ('sleep' in interaction) return { kind: 'object', object, pages: [], sleep: true };
  if ('leadsTo' in interaction) {
    return { kind: 'object', object, pages: [], leadsTo: interaction.leadsTo };
  }
  if ('tea' in interaction) return { kind: 'object', object, pages: [], tea: true };
  if ('panel' in interaction) {
    const page = interaction.pagePerTile ? tileX - object.x : 0;
    return { kind: 'object', object, pages: [], panel: { id: interaction.panel, page } };
  }
  return { kind: 'object', object, pages: interaction.pages };
}
