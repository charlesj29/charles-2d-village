// The bakery you can walk into: when its door is open, the baker at work in there whenever they are
// indoors on the island, and the warm bun you take from the counter and carry off with you.
import { createRng, type Rng } from '@/shared/engine/random';
import type { TilePoint } from '@/shared/engine/grid';
import type { IslandConfig } from '../config';
import {
  BAKER_AFTER_HOURS,
  BAKER_AT_WORK,
  BUN_CALLED,
  BUN_ENOUGH,
  BUN_NOTE,
  BUN_SERVED,
  MENU_ALWAYS,
  MENU_TODAY,
} from '../content/bakery';
import { createVillager, type Villager } from '../entities/villager';
import { bakerJob, stepBaker, stepBakerUnseen, type BakerShift } from '../systems/bakerShift';
import { duringTimes } from '../systems/dayNight';
import { tookBun } from '../systems/noticing';
import type { Season } from '../systems/seasons';
import { BAKERY_DOOR, BAKERY_MAP } from '../world/bakery';
import { getDoorFrontTile, type World, type WorldObject } from '../world/world';
import type { GameState } from './gameState';

export interface BakeryRoom {
  /** The baker's work in here (null: no baker lives in this island's bakery). */
  readonly shift: BakerShift | null;
  /** The baker as the island knows them: in here whenever they are at home. */
  readonly resident: Villager | null;
  /** How much longer your bun lasts (seconds; 0: none). */
  bunSeconds: number;
  readonly rng: Rng;
}

const BAKERY_SEED_SALT = 0xba4e;

export function createBakeryRoom(
  island: World,
  room: World | undefined,
  villagers: readonly Villager[],
  config: IslandConfig,
): BakeryRoom {
  const house = island.objects.find((o) => o.kind === 'house_bakery');
  const door = house && getDoorFrontTile(house);
  const resident =
    villagers.find((v) => v.role === 'baker' && v.door.x === door?.x && v.door.y === door.y) ??
    null;
  let shift: BakerShift | null = null;
  if (resident && room) {
    const floor = [...room.blocked.keys()].filter((i) => room.blocked[i] === 0);
    const tile = config.map.tileSizePx;
    const baker = createVillager(resident.id, resident.look, BAKERY_DOOR, floor, tile, 'baker');
    baker.hidden = true;
    shift = { baker, station: 0, secondsLeft: config.bakery.workSeconds.knead };
  }
  return {
    shift,
    resident,
    bunSeconds: 0,
    rng: createRng(island.generationSeed ^ BAKERY_SEED_SALT),
  };
}

/** Is the shop's door open at this time? */
export const bakeryOpen = (time: number, settings: IslandConfig['bakery']): boolean =>
  duringTimes(time, settings.open);

/** Everyone in the room with you (the baker, if in), when you are in the bakery. */
export function bakeryPeople(state: GameState): Villager[] {
  const baker = state.bakery.shift?.baker;
  return state.mapId === BAKERY_MAP && baker && !baker.hidden ? [baker] : [];
}

/** One step of the bakery: the baker's work, and your bun. */
export function stepBakery(state: GameState, stepSeconds: number, config: IslandConfig): void {
  const { shift, resident, rng } = state.bakery;
  if (shift && resident) {
    const onDuty = resident.hidden && resident.indoorsAt === null;
    const room = state.mapId === BAKERY_MAP ? state.world : null;
    if (room) stepBaker(shift, onDuty, room, state.player, rng, stepSeconds, config);
    else stepBakerUnseen(shift, onDuty, stepSeconds, config.bakery, config.map.tileSizePx);
  }
  // Both hands on the rod, or round a cup of cocoa: the last of the bun goes down in one bite.
  const handsFull = state.fishing.line !== null || state.cocoa.cupSeconds > 0;
  if (handsFull) state.bakery.bunSeconds = 0;
  else if (!state.dialog) {
    state.bakery.bunSeconds = Math.max(0, state.bakery.bunSeconds - stepSeconds);
  }
}

/** A warm bun from the counter, unless you still have one. */
export function takeBun(state: GameState, config: IslandConfig): void {
  if (state.bakery.bunSeconds > 0) return;
  state.bakery.bunSeconds = config.bakery.bunSeconds;
  tookBun(state.deeds, state.day + state.timeOfDay);
}

/**
 * What the bakery's own things say now: nothing at the door while you can walk in (null: as usual,
 * locked), the counter, the chalkboard. Null for everything else.
 */
export function bakeryPages(
  state: GameState,
  object: WorldObject,
  time: number,
  season: Season,
  config: IslandConfig,
): readonly string[] | null {
  if (object.kind === 'house_bakery') return bakeryOpen(time, config.bakery) ? [] : null;
  if (object.kind === 'menu_board') return [MENU_ALWAYS, MENU_TODAY[season]];
  if (object.kind !== 'bakery_counter') return null;
  if (state.bakery.bunSeconds > 0) return [BUN_ENOUGH];
  const { shift } = state.bakery;
  if (!shift || shift.baker.hidden) return BUN_NOTE;
  return bakerJob(shift) === 'counter' && shift.baker.atErrand ? BUN_SERVED : BUN_CALLED;
}

/** The baker's hello in here (undefined: this isn't them, in here). */
export function bakerGreeting(
  state: GameState,
  villager: Villager,
  time: number,
  config: IslandConfig,
): string | undefined {
  const { shift } = state.bakery;
  if (!shift || villager !== shift.baker) return undefined;
  return bakeryOpen(time, config.bakery) ? BAKER_AT_WORK[bakerJob(shift)] : BAKER_AFTER_HOURS;
}

/** Where on the island someone is, for pointing the way: the baker in here is at the bakery's door. */
export function islandTileOf(state: GameState, villager: Villager, tileSizePx: number): TilePoint {
  if (villager === state.bakery.shift?.baker && state.bakery.resident) {
    return state.bakery.resident.door;
  }
  return { x: Math.floor(villager.x / tileSizePx), y: Math.floor(villager.y / tileSizePx) };
}
