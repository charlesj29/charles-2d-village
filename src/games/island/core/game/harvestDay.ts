// The harvest table in the game: two of the village carry the boards out and put it up (trestles, boards,
// the cloth), then everyone comes with a dish and sits down. When it is over (or the rain comes) the
// dishes go with those who brought them, and the table is folded up again.
import type { TilePoint } from '@/shared/engine/grid';
import type { IslandConfig } from '../config';
import type { Errand, Villager, VillagerRole } from '../entities/villager';
import type { Spot } from '../systems/bodies';
import {
  atHarvestTable,
  harvestDay,
  harvestHours,
  HARVESTERS,
  harvestTiles,
  isAtHarvest,
  type HarvestPlace,
} from '../systems/harvest';
import { sitHere } from '../systems/seat';
import type { GameState } from './gameState';
import { ISLAND_MAP } from './mapTravel';

export interface Harvest {
  /** Where the table stands on the day (null: no room near this village). */
  readonly place: HarvestPlace | null;
  /** How far it is up (0: not there; 1: laid). */
  setUp: number;
  /** Who puts it up (their ids; at most two). */
  helpers: number[];
  /** Whose dishes are on it. */
  readonly dishes: Set<VillagerRole>;
}

export const createHarvest = (place: HarvestPlace | null): Harvest => ({
  place,
  setUp: 0,
  helpers: [],
  dishes: new Set(),
});

/** From this far up the boards are on, and the benches out: things to walk round. */
export const HARVEST_BOARDS_FROM = 1 / 3;
/** This near (map px) the middle of one of its tiles, somebody is in the way of putting it up. */
const IN_THE_WAY_PX = 15;

/** The table comes out today (whatever the weather). */
export function harvestToday(state: GameState, config: IslandConfig): boolean {
  return state.harvest.place !== null && harvestDay(state.day, state.seasonStart, config);
}

/** The day, the hour and the weather for it. */
export function harvestOn(
  state: GameState,
  time: number,
  raining: boolean,
  config: IslandConfig,
): boolean {
  const [from, to] = harvestHours(state.day, config);
  return !raining && time >= from && time < to && harvestToday(state, config);
}

/** What stands there now: the table's tiles, and the benches' too unless you're sitting down to it. */
export function harvestThings(state: GameState, benches: boolean): readonly TilePoint[] {
  const { place, setUp } = state.harvest;
  if (!place || setUp <= 0) return [];
  return benches && setUp >= HARVEST_BOARDS_FROM ? harvestTiles(place) : place.table;
}

/** Bringing something, or in the middle of it: that comes first. */
const FIRST_FINISH: ReadonlySet<string> = new Set(['firewood', 'eggRun']);
const BUSY: ReadonlySet<string> = new Set(['laundry', 'deliver', 'hay', 'milk', 'browse']);

function busy(state: GameState, villager: Villager): boolean {
  const { activity } = villager;
  if (BUSY.has(activity)) return true;
  if (FIRST_FINISH.has(activity)) return !villager.atErrand;
  // (The baker sees to the last in the line; the line itself holds the others.)
  const { queue } = state.market;
  return activity === 'bake' ? queue.length > 0 : queue.includes(villager.id);
}

/**
 * Where this villager goes for the harvest now: the first two free to the ends of the table, to put it
 * up (and, when it is over, to fold it up again); everyone to their places once it stands. Null: not now.
 */
export function harvestErrand(
  state: GameState,
  villager: Villager,
  time: number,
  raining: boolean,
  config: IslandConfig,
): Errand | null {
  const { harvest } = state;
  const { place } = harvest;
  const seat = place?.seats[HARVESTERS.indexOf(villager.role)];
  if (!place || !seat) return null;
  const { clearBy, lastCall } = config.harvest;
  const [, to] = harvestHours(state.day, config);
  const helper = harvest.helpers.indexOf(villager.id);
  const end = helper < 0 ? null : (place.ends[helper] ?? null);
  if (!harvestOn(state, time, raining, config)) {
    const clearing = !raining && harvest.setUp > 0 && time >= to && time < to + clearBy;
    return clearing && villager.activity === 'harvest' ? end : null;
  }
  if (villager.activity === 'harvest') return harvest.setUp >= 1 ? seat : end;
  if (busy(state, villager) || time > to - lastCall) return null;
  if (harvest.setUp >= 1) return seat;
  if (helper < 0 && harvest.helpers.length < place.ends.length) {
    harvest.helpers.push(villager.id);
    return place.ends[harvest.helpers.length - 1] ?? null;
  }
  return end;
}

/** One step of the table going up or down, and of what is on it. */
export function stepHarvest(
  state: GameState,
  bodies: readonly Spot[],
  time: number,
  raining: boolean,
  stepSeconds: number,
  config: IslandConfig,
): void {
  const { harvest } = state;
  const { place } = harvest;
  if (!place) return;
  const on = harvestOn(state, time, raining, config);
  for (const villager of state.villagers) {
    if (isAtHarvest(villager) && on) harvest.dishes.add(villager.role);
    else if (!on) harvest.dishes.delete(villager.role);
  }
  const tileSizePx = config.map.tileSizePx;
  const atEnds = state.villagers.filter(
    (v) => v.activity === 'harvest' && v.atErrand && place.ends.some((e) => e === v.errand),
  ).length;
  // (Two put it up twice as fast as one.)
  const step = stepSeconds / Math.max(stepSeconds, config.harvest.setUpSeconds);
  if (on) {
    if (
      harvest.setUp < 1 &&
      atEnds > 0 &&
      (harvest.setUp > 0 || isClear(place, bodies, tileSizePx))
    ) {
      harvest.setUp = Math.min(1, harvest.setUp + step * atEnds);
    }
    return;
  }
  if (harvest.setUp <= 0) {
    harvest.helpers = [];
    return;
  }
  // (It stays as long as you sit at it.)
  if (youSitThere(state, place, tileSizePx)) return;
  const [, to] = harvestHours(state.day, config);
  const waiting = !raining && time >= to && time < to + config.harvest.clearBy;
  if (waiting && atEnds === 0) return;
  harvest.setUp = Math.max(0, harvest.setUp - step * Math.max(1, atEnds));
}

const isClear = (place: HarvestPlace, bodies: readonly Spot[], tileSizePx: number): boolean =>
  harvestTiles(place).every((tile) => {
    const x = (tile.x + 0.5) * tileSizePx;
    const y = (tile.y + 0.5) * tileSizePx;
    return bodies.every((b) => Math.max(Math.abs(b.x - x), Math.abs(b.y - y)) >= IN_THE_WAY_PX);
  });

const youSitThere = (state: GameState, place: HarvestPlace, tileSizePx: number): boolean =>
  state.mapId === ISLAND_MAP &&
  state.player.sitting !== null &&
  Math.floor(state.player.x / tileSizePx) === place.yours.x &&
  Math.floor(state.player.y / tileSizePx) === place.yours.y;

/** May the player sit down to it from here (a tile of the table, or of a bench)? */
export function canJoinHarvest(state: GameState, tile: TilePoint): boolean {
  const { place, setUp } = state.harvest;
  return state.mapId === ISLAND_MAP && place !== null && setUp >= 1 && atHarvestTable(place, tile);
}

/** Down you sit, in the place they kept for you. */
export function joinHarvest(state: GameState, tileSizePx: number): void {
  const { place } = state.harvest;
  if (!place) return;
  const { player } = state;
  sitHere(player, 'down');
  player.x = (place.yours.x + 0.5) * tileSizePx;
  player.y = (place.yours.y + 0.5) * tileSizePx;
  player.previousX = player.x;
  player.previousY = player.y;
}

/** What somebody on the way there has in their arms (null: they aren't, or their arms are full). */
export function harvestCarried(state: GameState, villager: Villager): 'boards' | 'dish' | null {
  if (villager.activity !== 'harvest' || villager.hidden || villager.sitting) return null;
  if (villager.groceries || villager.carrying || villager.atErrand) return null;
  const atEnd = state.harvest.place?.ends.some((end) => end === villager.errand) === true;
  if (!atEnd) return 'dish';
  // (To the table to put it up; not when they get up from it to fold it.)
  return state.harvest.setUp < 1 ? 'boards' : null;
}
