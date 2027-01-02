// Market morning: villagers come to the stall while the baker minds it. They queue in
// a line before the counter (the first at the counter, the next a step behind, and so
// on), are served one at a time, and take a basket of bread home to their door. Nothing
// here moves anyone: it says where each shopper goes, and the routine takes them. Pure.
import { toIndex, type TilePoint } from '@/shared/engine/grid';
import type { IslandConfig } from '../config';
import type { Direction } from '../entities/player';
import { isNeighbour, type Errand, type Villager } from '../entities/villager';
import type { World, WorldObject } from '../world/world';
import { OBJECT_REGISTRY } from '../world/objects';
import type { Spot } from './routine';

type MarketSettings = IslandConfig['market'];

/** Where the line forms: the counter, then the places behind it, nearest first. */
export interface MarketSpots {
  readonly counter: Errand;
  readonly line: readonly Errand[];
}

export interface MarketState {
  /** Villager ids in the line, the one at the counter first. */
  queue: number[];
  /** Seconds the one at the counter has been served. */
  serving: number;
  /** Who has done their shopping, and on which day. */
  readonly served: Map<number, number>;
  /** Each shopper's way home with the basket (their own door). */
  readonly homeward: Map<number, Errand>;
}

/** Places behind the counter (the line rarely gets longer: three come shopping). */
export const MARKET_LINE_LENGTH = 3;

const errandAt = (spot: Spot): Errand => ({
  goal: spot.tile,
  facing: spot.facing,
  bench: null,
  goInside: false,
});

/**
 * The counter: before the stall (its middle first), else at one of its ends, facing it; the line
 * runs straight back from there, away from the stall. Where the ground in front is open longest.
 */
export function marketSpots(world: World, roam: ReadonlySet<number>): MarketSpots | null {
  const stall: WorldObject | undefined = world.objects.find((o) => o.kind === 'market_stall');
  if (!stall) return null;
  const { width, height } = OBJECT_REGISTRY[stall.kind].footprint;
  const open = (x: number, y: number): boolean =>
    x >= 0 && y >= 0 && x < world.width && y < world.height && roam.has(toIndex(world, x, y));
  const middle = stall.x + (width - 1) / 2;
  const front = Array.from({ length: width }, (_, i) => stall.x + i)
    .sort((a, b) => Math.abs(a - middle) - Math.abs(b - middle))
    .map((x) => ({
      tile: { x, y: stall.y + height },
      facing: 'up' as Direction,
      away: { x: 0, y: 1 },
    }));
  const ends = Array.from({ length: height }, (_, i) => stall.y + i).flatMap((y) => [
    { tile: { x: stall.x - 1, y }, facing: 'right' as Direction, away: { x: -1, y: 0 } },
    { tile: { x: stall.x + width, y }, facing: 'left' as Direction, away: { x: 1, y: 0 } },
  ]);
  let best: MarketSpots | null = null;
  for (const place of [...front, ...ends]) {
    if (!open(place.tile.x, place.tile.y)) continue;
    const line: Errand[] = [];
    for (let i = 1; i <= MARKET_LINE_LENGTH; i++) {
      const x = place.tile.x + place.away.x * i;
      const y = place.tile.y + place.away.y * i;
      if (!open(x, y)) break;
      line.push(errandAt({ tile: { x, y }, facing: place.facing }));
    }
    if (!best || line.length > best.line.length) {
      best = { counter: errandAt({ tile: place.tile, facing: place.facing }), line };
    }
    if (line.length === MARKET_LINE_LENGTH) break;
  }
  return best;
}

export function createMarket(): MarketState {
  return { queue: [], serving: 0, served: new Map(), homeward: new Map() };
}

const tileOf = (v: Villager, tileSizePx: number): TilePoint => ({
  x: Math.floor(v.x / tileSizePx),
  y: Math.floor(v.y / tileSizePx),
});

/** The `place`-th place in the line (0: the counter); a long line ends at its last place. */
function placeInLine(spots: MarketSpots, place: number): Errand {
  if (place === 0) return spots.counter;
  return spots.line[place - 1] ?? spots.line.at(-1) ?? spots.counter;
}

/** Right by their door, with somebody they live with on the step (sweeping it, say): near enough. */
function waitingOutside(
  villager: Villager,
  door: TilePoint,
  villagers: readonly Villager[],
  tileSizePx: number,
): boolean {
  const at = tileOf(villager, tileSizePx);
  if (Math.abs(at.x - door.x) + Math.abs(at.y - door.y) > 1) return false;
  return villagers.some((other) => {
    const { x, y } = tileOf(other, tileSizePx);
    return other !== villager && !other.hidden && x === door.x && y === door.y;
  });
}

/** Out shopping and not served yet today. */
const shopping = (market: MarketState, v: Villager, day: number): boolean =>
  !v.hidden && v.activity === 'shop' && market.served.get(v.id) !== day;

/**
 * Whoever stands in the line already goes before somebody still on the way to the counter, if they
 * are nearer to it (they would stand in each other's way for good: the line is the only way there).
 */
function stepUp(
  market: MarketState,
  spots: MarketSpots,
  byId: ReadonlyMap<number, Villager>,
  tileSizePx: number,
): void {
  const [first, second] = market.queue.map((id) => byId.get(id));
  if (!first || !second || first.atErrand || !second.atErrand) return;
  const { goal } = spots.counter;
  const away = (v: Villager): number => {
    const at = tileOf(v, tileSizePx);
    return Math.abs(at.x - goal.x) + Math.abs(at.y - goal.y);
  };
  if (away(second) < away(first)) market.queue.splice(0, 2, second.id, first.id);
}

/**
 * One step of the market, before the routine moves anyone: the line, and serving whoever is at the
 * counter (when the baker is behind it). Nothing goes on while the one served talks.
 */
export function updateMarket(
  market: MarketState,
  spots: MarketSpots,
  villagers: readonly Villager[],
  day: number,
  stepSeconds: number,
  settings: MarketSettings,
  tileSizePx: number,
): void {
  const byId = new Map(villagers.map((v) => [v.id, v]));
  // Whoever has gone (the clock moved on) leaves the line; whoever is near enough joins its end.
  market.queue = market.queue.filter((id) => {
    const v = byId.get(id);
    return v !== undefined && shopping(market, v, day);
  });
  for (const v of villagers) {
    if (!shopping(market, v, day) || market.queue.includes(v.id)) continue;
    const at = tileOf(v, tileSizePx);
    const end = placeInLine(spots, market.queue.length);
    const near = Math.abs(at.x - end.goal.x) + Math.abs(at.y - end.goal.y) <= settings.joinTiles;
    if (near) market.queue.push(v.id);
  }
  stepUp(market, spots, byId, tileSizePx);
  // Baskets go down at home (or once they have gone on to something else; to tea, they come along).
  for (const v of villagers) {
    if (!v.groceries) continue;
    const home = market.homeward.get(v.id);
    const atDoor =
      home !== undefined &&
      v.errand === home &&
      (v.atErrand || waitingOutside(v, home.goal, villagers, tileSizePx));
    const goneOn = v.activity !== 'shop' && (v.activity !== 'tea' || v.atErrand);
    if (v.hidden || atDoor || goneOn) v.groceries = false;
  }
  const baker = villagers.find((v) => v.role === 'baker');
  const minding = baker !== undefined && baker.activity === 'bake' && baker.atErrand;
  // The stall shut for the day: whoever is still waiting goes on with their day.
  if (baker && baker.activity !== 'bake') market.queue = [];
  const front = byId.get(market.queue[0] ?? -1);
  const ready =
    front !== undefined &&
    minding &&
    front.atErrand &&
    front.errand === spots.counter &&
    !front.talking &&
    // (A word with the baker meanwhile is part of it.)
    (!front.chat || front.chat.partner === baker.id);
  if (!ready) {
    market.serving = 0;
    return;
  }
  if (market.serving === 0 && baker) {
    baker.bubble = { kind: 'bread', seconds: settings.serveSeconds / 2 };
  }
  market.serving += stepSeconds;
  if (market.serving >= settings.serveSeconds / 2 && !front.bubble) {
    front.bubble = { kind: 'smile', seconds: settings.serveSeconds / 2 };
  }
  if (market.serving < settings.serveSeconds) return;
  market.served.set(front.id, day);
  front.groceries = true;
  market.queue.shift();
  market.serving = 0;
}

/** Where a shopper goes now: their place in the line (where it ends, until they join), or home. */
export function marketErrand(
  market: MarketState,
  spots: MarketSpots,
  villager: Villager,
  day: number,
): Errand {
  if (market.served.get(villager.id) === day) {
    let home = market.homeward.get(villager.id);
    if (!home) {
      // (A neighbour lives with somebody: in with the bread, off the step.)
      const goInside = isNeighbour(villager.role);
      home = { goal: villager.door, facing: 'up', bench: null, goInside };
      market.homeward.set(villager.id, home);
    }
    return home;
  }
  const place = market.queue.indexOf(villager.id);
  return placeInLine(spots, place >= 0 ? place : market.queue.length);
}
