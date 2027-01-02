// Skating on the frozen lake. Once winter is far enough in the lake freezes over, and it thaws
// again only when nobody is out on it (nor somewhere only the ice leads to). Out on the ice the
// player glides instead of walking; and on a dry winter afternoon two villagers (by turns, not
// those having tea) go down to the bank and skate the rink, coming off again when it's time.
import { toIndex } from '@/shared/engine/grid';
import type { IslandConfig } from '../config';
import type { Errand, Villager, VillagerRole } from '../entities/villager';
import { skatingUntil } from '../systems/campfire';
import type { MovementIntent } from '../systems/controls';
import { iceRink, iceSheet, isIceAt, type IceSheet, type Rink } from '../systems/iceRink';
import { movePlayer } from '../systems/movement';
import { isWaiting, startSkating, stepSkater, type Body, type Skater } from '../systems/skaters';
import { glide, stepOntoIce } from '../systems/skating';
import type { World } from '../world/world';
import type { GameState } from './gameState';
import { ISLAND_MAP } from './mapTravel';

export interface LakeIce {
  /** The island's ice (null without a lake), and where the villagers skate (null: no room). */
  readonly sheet: IceSheet | null;
  readonly rink: Rink | null;
  frozen: boolean;
  /** The villagers out on the rink just now (by id). */
  readonly skaters: Map<number, Skater>;
}

/** Who goes skating, in turn (a day each, round the list). */
const SKATER_ROLES: readonly VillagerRole[] = ['keeper', 'baker', 'lumberjack', 'owl'];

export function createLakeIce(
  island: World,
  roam: ReadonlySet<number>,
  config: IslandConfig,
): LakeIce {
  const sheet = iceSheet(island);
  const rink = sheet
    ? iceRink(sheet, island, roam, config.player, config.skating, config.map.tileSizePx)
    : null;
  return { sheet, rink, frozen: false, skaters: new Map() };
}

/** Someone out on the ice (or somewhere only the ice leads to): it holds. */
function someoneOnIce(state: GameState, tileSizePx: number): boolean {
  const { sheet, skaters } = state.lakeIce;
  if (skaters.size > 0) return true;
  if (!sheet || state.mapId !== ISLAND_MAP) return false;
  const tx = Math.floor(state.player.x / tileSizePx);
  const ty = Math.floor(state.player.y / tileSizePx);
  const i = toIndex(sheet.world, tx, ty);
  return sheet.ice[i] === 1 || sheet.onFoot[i] !== 1;
}

/** Freezes once winter is far enough in (`wintry`, 0..1); thaws only with nobody out on it. */
export function updateLakeIce(state: GameState, wintry: number, config: IslandConfig): void {
  const ice = state.lakeIce;
  if (!ice.sheet) return;
  if (wintry >= config.skating.fromWinter) ice.frozen = true;
  else if (ice.frozen && !someoneOnIce(state, config.map.tileSizePx)) ice.frozen = false;
}

/** What the player moves over: the island with its ice while the lake is frozen. */
export function groundUnderfoot(state: GameState): World {
  const { sheet, frozen } = state.lakeIce;
  return sheet && frozen && state.mapId === ISLAND_MAP ? sheet.world : state.world;
}

/** Is this spot (map px) out on the frozen lake? */
export function onTheIce(state: GameState, x: number, y: number, tileSizePx: number): boolean {
  const { sheet, frozen } = state.lakeIce;
  return sheet !== null && frozen && state.mapId === ISLAND_MAP && isIceAt(sheet, x, y, tileSizePx);
}

/**
 * One step of the player's moving: gliding out on the ice (`walkLeftPx`: on a walk to a tap, how far
 * it still goes; null on the keys), walking anywhere else.
 */
export function movePlayerOver(
  state: GameState,
  intent: MovementIntent,
  walkLeftPx: number | null,
  stepSeconds: number,
  config: IslandConfig,
): void {
  const { player } = state;
  const tile = config.map.tileSizePx;
  const ground = groundUnderfoot(state);
  if (!onTheIce(state, player.x, player.y, tile)) {
    player.skate = null;
    movePlayer(player, intent, ground, stepSeconds, config.player, tile);
    return;
  }
  const pace = intent.run
    ? config.player.runSpeedTilesPerSecond
    : config.player.walkSpeedTilesPerSecond;
  player.skate ??= stepOntoIce(intent, pace * tile);
  glide(
    player,
    player.skate,
    intent,
    ground,
    stepSeconds,
    config.skating,
    config.player,
    tile,
    walkLeftPx,
  );
}

/** Who skates today (`count` of them, by turns), leaving out anyone `busy` (at tea). */
export function skatersToday(
  day: number,
  villagers: readonly Villager[],
  busy: ReadonlySet<number>,
  count: number,
): ReadonlySet<number> {
  const able = SKATER_ROLES.flatMap((role) => {
    const villager = villagers.find((v) => v.role === role);
    return villager && !busy.has(villager.id) ? [villager.id] : [];
  });
  const first = able.length > 0 ? day % able.length : 0;
  const turn = [...able.slice(first), ...able.slice(0, first)];
  return new Set(turn.slice(0, count));
}

/** Where skating takes this villager now (null: not theirs, not the time, too wet, or no ice). */
export function skateErrand(
  state: GameState,
  villager: Villager,
  time: number,
  raining: boolean,
  skaters: ReadonlySet<number>,
  config: IslandConfig,
): Errand | null {
  const { rink, frozen } = state.lakeIce;
  if (!rink || !frozen || raining || !skaters.has(villager.id)) return null;
  const t = time - Math.floor(time);
  if (t < config.skating.from || t >= skatingUntil(state.day, config)) return null;
  return { goal: rink.entry, facing: rink.facing, bench: null, goInside: false };
}

/** Out on the rink (till they're back on the bank, nothing else comes first). */
export function skatingNow(state: GameState, villager: Villager): boolean {
  return state.lakeIce.skaters.has(villager.id);
}

/**
 * One step for a villager at the rink: out onto the ice, round it, and back to the bank once
 * `leaving` (then they stand on the bank again, done).
 */
export function stepRinkSkater(
  state: GameState,
  villager: Villager,
  leaving: boolean,
  stepSeconds: number,
  config: IslandConfig,
): void {
  const { rink, skaters } = state.lakeIce;
  let skater = skaters.get(villager.id);
  // (One at a time onto the ice: the next stays on the bank until the last has got going.)
  const queueing =
    !skater && rink !== null && [...skaters.values()].some((other) => isWaiting(other, rink));
  if (!rink || (!skater && leaving) || queueing) {
    villager.previousX = villager.x;
    villager.previousY = villager.y;
    villager.moving = false;
    return;
  }
  if (!skater) {
    skater = startSkating(villager);
    skaters.set(villager.id, skater);
  }
  const others: Body[] = [];
  if (state.mapId === ISLAND_MAP) others.push({ x: state.player.x, y: state.player.y });
  for (const v of state.villagers) {
    if (v === villager || v.hidden) continue;
    const other = skaters.get(v.id);
    // (Whoever queues on the bank is waiting too, or the one ahead would wait for them in turn.)
    const waiting = other ? isWaiting(other, rink) : v.activity === 'skate' && v.atErrand;
    others.push({ x: v.x, y: v.y, waiting });
  }
  stepSkater(
    villager,
    skater,
    rink,
    leaving,
    others,
    stepSeconds,
    config.skating,
    config.map.tileSizePx,
  );
  if (skater.stage === 'off') {
    skaters.delete(villager.id);
    villager.skate = null;
    villager.moving = false;
  }
}
