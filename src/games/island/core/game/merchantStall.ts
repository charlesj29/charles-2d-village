// The travelling merchant in the game: the pack coming off and the stall going up on the plaza, a
// stage at a time, what you see on it, and all of it back into the pack again before the boat.
import type { TilePoint } from '@/shared/engine/grid';
import type { IslandConfig } from '../config';
import { MERCHANT_GREETINGS, STALL_COMING_DOWN, STALL_GOING_UP, WARES } from '../content/merchant';
import type { Player } from '../entities/player';
import type { Errand, Villager } from '../entities/villager';
import type { Spot } from '../systems/bodies';
import { duringTimes } from '../systems/dayNight';
import {
  keepKeen,
  merchantDay,
  merchantSeason,
  type Lookers,
  type MerchantPlan,
  type MerchantSeason,
  type MerchantStall,
} from '../systems/merchant';
import type { GameState } from './gameState';
import { ISLAND_MAP } from './mapTravel';

export interface Merchant {
  /** Where they go (null: no boat, or no room for a stall on this island). */
  readonly plan: MerchantPlan | null;
  /** How far the stall is up (0: all still in the pack; 1: open). */
  setUp: number;
  readonly lookers: Lookers;
}

/** This near (map px) the middle of one of its tiles, somebody is in the way of putting it up. */
const IN_THE_WAY_PX = 15;

export const merchantOf = (state: GameState): Villager | null =>
  state.villagers.find((v) => v.role === 'merchant') ?? null;

/** The merchant comes today (or is here already). */
export function merchantHere(state: GameState, config: IslandConfig): boolean {
  return state.merchant.plan !== null && merchantDay(state.day, state.seasonStart, config);
}

/** ...and is up and about: somebody not here by packing time doesn't come up for nothing. */
export function merchantAbout(state: GameState, time: number, config: IslandConfig): boolean {
  const missedIt = merchantOf(state)?.hidden === true && time >= config.merchant.sells[1];
  return merchantHere(state, config) && !missedIt;
}

/** The stall, while any of it stands on the plaza. */
export function merchantStallNow(state: GameState): MerchantStall | null {
  return state.merchant.setUp > 0 ? (state.merchant.plan?.stall ?? null) : null;
}

/** Open: all of it up, and not yet time to pack. */
export function stallOpen(state: GameState, time: number, config: IslandConfig): boolean {
  return state.merchant.setUp >= 1 && time < config.merchant.sells[1];
}

/** What today's goods are. */
export function waresNow(state: GameState, config: IslandConfig): MerchantSeason {
  // (Never winter while the stall is up; the start of spring, should the days be skipped.)
  return merchantSeason(state.day, state.seasonStart, config) ?? 'spring';
}

/** Where the merchant goes now: to the counter; or to the shore, beside a visitor waiting there. */
export function merchantErrand(
  merchant: Villager,
  plan: MerchantPlan,
  visitorToday: boolean,
): Errand | null {
  if (merchant.activity === 'trade') return plan.stall.counter;
  if (merchant.activity !== 'leave') return null;
  return visitorToday ? plan.waitBeside : plan.landing;
}

/** At the counter until the last of it is packed. */
export const packingUp = (state: GameState, merchant: Villager): boolean =>
  merchant.activity === 'trade' && state.merchant.setUp > 0;

/** One step of the stall going up or coming down (nobody stands where it goes: it waits for them). */
export function stepMerchantStall(
  state: GameState,
  bodies: readonly Spot[],
  time: number,
  stepSeconds: number,
  config: IslandConfig,
): void {
  const { merchant } = state;
  const { plan } = merchant;
  const trader = merchantOf(state);
  if (!plan || !trader) return;
  keepKeen(merchant.lookers);
  const today = merchantHere(state, config);
  const [opens, packs] = config.merchant.sells;
  const tileSizePx = config.map.tileSizePx;
  if (trader.hidden) {
    merchant.setUp = 0;
    merchant.lookers.done.clear();
    // (Off the boat onto the landing, once nobody stands there.)
    trader.indoorsAt = plan.landing.goal;
    const underWay = today && duringTimes(time, [opens, packs]);
    const all = [...plan.stall.tiles, plan.stall.counter.goal];
    if (!underWay || !isClear(all, bodies, tileSizePx)) return;
    settleIn(trader, plan.stall.counter, tileSizePx);
    merchant.setUp = 1;
    return;
  }
  // (There, and not still on the shore: the step they land, that is where their errand is.)
  const there = trader.activity === 'trade' && trader.atErrand;
  if (trader.talking || !there || trader.errand !== plan.stall.counter) return;
  const step = stepSeconds / Math.max(stepSeconds, config.merchant.setUpSeconds);
  if (!today || time >= packs) merchant.setUp = Math.max(0, merchant.setUp - step);
  else if (merchant.setUp > 0 || isClear(plan.stall.tiles, bodies, tileSizePx)) {
    merchant.setUp = Math.min(1, merchant.setUp + step);
  }
}

function isClear(
  tiles: readonly TilePoint[],
  bodies: readonly Spot[],
  tileSizePx: number,
): boolean {
  return tiles.every((tile) => {
    const x = (tile.x + 0.5) * tileSizePx;
    const y = (tile.y + 0.5) * tileSizePx;
    return bodies.every((b) => Math.max(Math.abs(b.x - x), Math.abs(b.y - y)) >= IN_THE_WAY_PX);
  });
}

/** Behind the counter at once (the visit began in the middle of the merchant's day). */
function settleIn(trader: Villager, counter: Errand, tileSizePx: number): void {
  trader.hidden = false;
  trader.indoorsAt = null;
  trader.x = (counter.goal.x + 0.5) * tileSizePx;
  trader.y = (counter.goal.y + 0.5) * tileSizePx;
  trader.previousX = trader.x;
  trader.previousY = trader.y;
  trader.facing = counter.facing;
  trader.activity = 'trade';
  trader.errand = counter;
  trader.atErrand = true;
  trader.route = [];
}

/** The pack is on their back: whenever none of it is on the plaza. */
export function carriesPack(state: GameState, trader: Player & { hidden: boolean }): boolean {
  return !trader.hidden && state.merchant.setUp <= 0;
}

/** What you see on the stall, if it stands on this tile (null: it doesn't). */
export function waresPagesAt(
  state: GameState,
  tile: TilePoint,
  time: number,
  config: IslandConfig,
): readonly string[] | null {
  const stall = state.mapId === ISLAND_MAP ? merchantStallNow(state) : null;
  if (!stall?.tiles.some((t) => t.x === tile.x && t.y === tile.y)) return null;
  if (stallOpen(state, time, config)) return WARES[waresNow(state, config)];
  return [time >= config.merchant.sells[1] ? STALL_COMING_DOWN : STALL_GOING_UP];
}

/** The merchant's own hello, for where they are in their day (undefined: it's somebody else). */
export function merchantGreeting(
  state: GameState,
  villager: Villager,
  time: number,
  config: IslandConfig,
): string | undefined {
  if (villager.role !== 'merchant') return undefined;
  if (villager.activity === 'leave') return MERCHANT_GREETINGS.leaving;
  if (stallOpen(state, time, config)) return MERCHANT_GREETINGS.open;
  if (time >= config.merchant.sells[1]) return MERCHANT_GREETINGS.packing;
  return villager.atErrand ? MERCHANT_GREETINGS.settingUp : MERCHANT_GREETINGS.arriving;
}
