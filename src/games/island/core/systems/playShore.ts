// Boat mornings: the children and the puppy run down to the dock, hop and wave as the boat comes in,
// watch the unloading, and wave again as it sails. Where they stand (off everybody's places), and
// the run itself. Pure.
import { toIndex, type TilePoint } from '@/shared/engine/grid';
import type { IslandConfig } from '../config';
import { TileId } from '../world/tiles';
import type { BoatPlaces } from './boat';
import {
  besideTile,
  facingTowards,
  routeTo,
  stepAlong,
  tileDistance,
  tileOf,
  type Ground,
} from './playmateMotion';
import type { Playmates } from './playmates';
import { byTurns, dogTo, type ChildMate, type Friend } from './playTeam';

type PlaySettings = IslandConfig['playmates'];

/** The boat in sight: where (map pixels), and whether it is under way. */
export interface BoatInSight {
  readonly x: number;
  readonly y: number;
  readonly sailing: boolean;
}

export interface ShoreSpots {
  readonly kid: number;
  readonly friend: number;
}

/** How far along the shore they stand from where the dock starts (tiles). */
const SHORE_REACH = 5;
/** The two stand this far apart: the puppy fits in between. */
const APART = { min: 1.4, max: 3 } as const;
/** Running down (against their stroll); each a little slower than the one before, so they string out. */
const RUN_PACE = { kid: 1.7, friend: 1.6, dog: 1.5 } as const;
const HOP_SECONDS = 0.3;
/** After a run is cut short by somebody in the way, off again after this long. */
const TRY_AGAIN_SECONDS = 1.5;

/**
 * Two spots on the shore near the dock with a view of where the boat moors: open land, clear of the
 * way ashore and of everybody's places there. (The puppy keeps off those places too.)
 */
export function shoreSpots(
  ground: Ground,
  boat: BoatPlaces | null,
  errands: readonly TilePoint[],
): ShoreSpots | null {
  if (!boat) return null;
  const { world, walkable } = ground;
  const places = [
    boat.meet.goal,
    ...(boat.meetElse ? [boat.meetElse.goal] : []),
    ...(boat.landing ? [boat.landing.tile] : []),
    ...(boat.watch ? [boat.watch.tile] : []),
    ...boat.crates,
  ];
  const taken = new Set([...places, ...errands].map((t) => toIndex(world, t.x, t.y)));
  for (const t of places) ground.keepClear.add(toIndex(world, t.x, t.y));
  const from = boat.landing?.tile ?? boat.meet.goal;
  // (Right in front of the dock they'd stand in the way of whoever comes ashore.)
  const inTheWay = (x: number, y: number): boolean =>
    Math.max(Math.abs(x - from.x), Math.abs(y - from.y)) <= 1;
  const toMoor = (tile: number): number =>
    Math.hypot((tile % world.width) - boat.moor.x, Math.floor(tile / world.width) - boat.moor.y);
  const open: number[] = [];
  for (let y = from.y - SHORE_REACH; y <= from.y + SHORE_REACH; y++) {
    for (let x = from.x - SHORE_REACH; x <= from.x + SHORE_REACH; x++) {
      if (x < 0 || y < 0 || x >= world.width || y >= world.height || inTheWay(x, y)) continue;
      const tile = toIndex(world, x, y);
      const land = world.terrain[tile] !== TileId.Dock && world.terrain[tile] !== TileId.Path;
      if (land && walkable.has(tile) && !taken.has(tile)) open.push(tile);
    }
  }
  open.sort((a, b) => toMoor(a) - toMoor(b));
  const [kid] = open;
  if (kid === undefined) return null;
  const friend = open.find((t) => {
    const gap = tileDistance(t, kid, ground);
    return gap >= APART.min && gap <= APART.max;
  });
  return friend === undefined ? null : { kid, friend };
}

export function startBoatRun(p: Playmates, friend: Friend, settings: PlaySettings): void {
  if (!p.shore) return;
  const stroll = settings.kidSpeedTilesPerSecond * p.ground.tileSizePx;
  p.metBoat = true;
  p.timer = 0;
  p.kid.speedPx = stroll * RUN_PACE.kid;
  friend.speedPx = stroll * RUN_PACE.friend;
  p.dog.speedPx = stroll * RUN_PACE.dog;
  routeTo(p.kid, p.shore.kid, p.ground);
  routeTo(friend, p.shore.friend, p.ground);
  const spot = besideTile(p.shore.kid, p.dog, p.ground, [p.shore.friend]);
  if (spot !== null) routeTo(p.dog, spot, p.ground);
}

/** Down to the shore and watching the boat, until it has gone (then true). */
export function updateBoatRun(
  p: Playmates,
  friend: Friend,
  boat: BoatInSight | null,
  stepSeconds: number,
): boolean {
  const { shore, ground } = p;
  p.kid.pose = 'stand';
  friend.pose = 'stand';
  if (!shore || !boat) {
    p.kid.route = [];
    return true;
  }
  p.timer += stepSeconds;
  const again =
    Math.floor(p.timer / TRY_AGAIN_SECONDS) !==
    Math.floor((p.timer - stepSeconds) / TRY_AGAIN_SECONDS);
  const watch = (child: ChildMate, spot: number, turn: number): void => {
    if (!stepAlong(child, stepSeconds, ground)) return;
    if (tileOf(child, ground) !== spot && again) routeTo(child, spot, ground);
    if (child.route.length > 0) return;
    child.facing = facingTowards(child, boat);
    if (boat.sailing && byTurns(p.timer, HOP_SECONDS, turn)) child.pose = 'cheer';
  };
  watch(p.kid, shore.kid, 0);
  watch(friend, shore.friend, 1);
  if (p.kid.route.length > 0) stepAlong(p.dog, stepSeconds, ground);
  else if (dogTo(p, p.kid, stepSeconds)) p.dog.pose = 'wag';
  return false;
}
