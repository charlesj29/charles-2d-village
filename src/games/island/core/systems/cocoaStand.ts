// Cocoa by the rink: while the lake is frozen a little stand with a big steaming pot waits on the
// bank, and the day's skaters stop there for a cup when they come off the ice. Here: where it
// stands (near where they step off, with open ground all round it, so it is in nobody's way) and
// who goes to it when. Pure.
import { floodFill, isInBounds, toIndex, type TilePoint } from '@/shared/engine/grid';
import type { IslandConfig } from '../config';
import type { Errand, Villager, VillagerRole } from '../entities/villager';
import { TileId } from '../world/tiles';
import type { World } from '../world/world';
import { duringTimes } from './dayNight';

export interface CocoaStand {
  readonly tile: TilePoint;
  /** Either side of it, and before it: where they stand with their cups. */
  readonly spots: readonly Errand[];
}

/** How far from where they step off the ice it stands (tiles; nearest first). */
const FROM_THE_ICE = { min: 2, max: 8 } as const;

/**
 * The stand's place, on grass near `entry` (where the skaters step on and off), or null where there
 * is no room: every tile round it open to walk, none of them (nor its own) in `keepClear`.
 */
export function cocoaStand(
  world: World,
  roam: ReadonlySet<number>,
  entry: TilePoint,
  keepClear: ReadonlySet<number>,
): CocoaStand | null {
  // (Only ground they can walk to from the ice: not across the brook or the lake.)
  const reached = floodFill(world, [toIndex(world, entry.x, entry.y)], (i) => roam.has(i));
  const free = (x: number, y: number): boolean => {
    if (!isInBounds(world, x, y)) return false;
    const i = toIndex(world, x, y);
    return reached[i] === 1 && world.blocked[i] === 0 && !keepClear.has(i);
  };
  let best: { tile: TilePoint; distance: number } | null = null;
  for (let y = entry.y - FROM_THE_ICE.max; y <= entry.y + FROM_THE_ICE.max; y++) {
    for (let x = entry.x - FROM_THE_ICE.max; x <= entry.x + FROM_THE_ICE.max; x++) {
      const distance = Math.hypot(x - entry.x, y - entry.y);
      const apart = Math.max(Math.abs(x - entry.x), Math.abs(y - entry.y));
      if (apart < FROM_THE_ICE.min || distance > FROM_THE_ICE.max) continue;
      if (best && distance >= best.distance) continue;
      if (!free(x, y) || !around(x, y).every((t) => free(t.x, t.y))) continue;
      // (On the snow, and nobody's cup stop is on a path.)
      const row = [x - 1, x, x + 1].map((tx) => world.terrain[toIndex(world, tx, y)]);
      if (row.every((terrain) => terrain === TileId.Grass)) best = { tile: { x, y }, distance };
    }
  }
  if (!best) return null;
  const { tile } = best;
  const beside = (dx: number, dy: number, facing: 'left' | 'right'): Errand => ({
    goal: { x: tile.x + dx, y: tile.y + dy },
    facing,
    bench: null,
    goInside: false,
  });
  return {
    tile,
    spots: [
      beside(-1, 0, 'right'),
      beside(1, 0, 'left'),
      beside(-1, 1, 'right'),
      beside(1, 1, 'left'),
    ],
  };
}

function around(x: number, y: number): TilePoint[] {
  return [-1, 0, 1].flatMap((dy) =>
    [-1, 0, 1].flatMap((dx) => (dx === 0 && dy === 0 ? [] : [{ x: x + dx, y: y + dy }])),
  );
}

/** Who comes to watch the skating over a cup, in this order, as far as there is a place. */
const WATCHERS: readonly VillagerRole[] = ['mother', 'grandmother', 'postman'];

/** Who comes for a cup today, and from when (the island clock); in the order of their places. */
export interface CocoaGuest {
  readonly id: number;
  readonly from: number;
  readonly until: number;
}

/**
 * Today's guests: the skaters once the skating is over (`skatingEnds`), and in the places that leaves
 * those who come to watch (the neighbours, and the postman, his round done; not on an evening with a
 * `party` they'd miss the start of).
 */
export function cocoaGuests(
  stand: CocoaStand,
  skaters: ReadonlySet<number>,
  villagers: readonly Villager[],
  party: boolean,
  skatingEnds: number,
  settings: IslandConfig['cocoa'],
  /** There is a campfire this evening: it is all over sooner. */
  campfire = false,
): readonly CocoaGuest[] {
  const [from, until] = campfire ? settings.beforeCampfire : [settings.from, settings.until];
  const watchers = WATCHERS.flatMap((role) => villagers.find((v) => v.role === role) ?? []);
  return [
    ...[...skaters].map((id) => ({ id, from: skatingEnds, until })),
    ...(party ? [] : watchers.map(({ id }) => ({ id, from, until }))),
  ].slice(0, stand.spots.length);
}

/** Is the pot hot just now? */
export const cocoaIsHot = (time: number, settings: IslandConfig['cocoa']): boolean =>
  duringTimes(time, settings.hours);

/** Over to the stand for a cup (null: not one of the `guests`, or not the time). */
export function cocoaErrand(
  stand: CocoaStand | null,
  villager: Villager,
  guests: readonly CocoaGuest[],
  time: number,
  raining: boolean,
): Errand | null {
  const place = guests.findIndex((guest) => guest.id === villager.id);
  const guest = guests[place];
  if (!stand || !guest || raining) return null;
  return duringTimes(time, [guest.from, guest.until]) ? (stand.spots[place] ?? null) : null;
}

/** Standing there with a cup in hand. */
export const hasCocoa = (villager: Villager): boolean =>
  villager.activity === 'cocoa' && villager.atErrand && !villager.hidden && !villager.moving;
