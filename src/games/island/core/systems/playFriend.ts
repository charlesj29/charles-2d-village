// The kid's friend, from another house in the village: out to play and home again with the kid, and
// joining in whatever they do. Near by while the kid rests or throws the ball for the puppy
// (cheering when it comes back), running about in a chase, splashing in the next puddle, patting the
// other side of the snowman, watching the kite. (Tag, hide-and-seek and running down to the boat
// move both children: `playGames.ts`.) Pure.
import type { Rng } from '@/shared/engine/random';
import type { IslandConfig } from '../config';
import { facingTowards, routeTo, stepAlong, tileDistance, tileOf } from './playmateMotion';
import type { PlayMode, Playmates } from './playmates';
import {
  backToField,
  byTurns,
  goIndoors,
  pickField,
  routePast,
  say,
  type Friend,
} from './playTeam';

type PlaySettings = IslandConfig['playmates'];

/** How near the friend keeps to the kid (tiles): not right beside them, that is the puppy's place. */
const NEAR = { min: 1.4, max: 2.3 } as const;
const NEAR_REACH = 2;
/** A spot outside their field counts as this much further (tiles). */
const OFF_FIELD_TILES = 3;
/** Runs a touch slower than the kid in a chase, so the two don't keep step. */
const CHASE_PACE = 1.25;
const HOP_SECONDS = 0.35;
const PAT_SECONDS = 0.4;
/** Watching the kite: a cheer of a second every so many seconds. */
const KITE_CHEER_EVERY = 6;
/** Both children are moved by the game itself. */
const GAMES_FOR_TWO: ReadonlySet<PlayMode> = new Set<PlayMode>(['tag', 'hide', 'boat']);
const CHAT = ['smile', 'note', 'dots'] as const;

/** Where the friend stands by the kid: the nearest free tile a step or two off. */
function spotNearKid(p: Playmates, friend: Friend): number | null {
  const { ground } = p;
  const { width, height } = ground.world;
  const kidTile = tileOf(p.kid, ground);
  const here = tileOf(friend, ground);
  const kx = kidTile % width;
  const ky = Math.floor(kidTile / width);
  let best: { tile: number; cost: number } | null = null;
  for (let y = ky - NEAR_REACH; y <= ky + NEAR_REACH; y++) {
    for (let x = kx - NEAR_REACH; x <= kx + NEAR_REACH; x++) {
      if (x < 0 || y < 0 || x >= width || y >= height) continue;
      const tile = y * width + x;
      const gap = Math.hypot(x - kx, y - ky);
      if (gap < NEAR.min || gap > NEAR.max || !ground.walkable.has(tile)) continue;
      if (ground.occupied.has(tile) || ground.keepClear.has(tile) || friend.avoid.includes(tile)) {
        continue;
      }
      const cost =
        tileDistance(here, tile, ground) + (p.playground.includes(tile) ? 0 : OFF_FIELD_TILES);
      if (!best || cost < best.cost) best = { tile, cost };
    }
  }
  return best?.tile ?? null;
}

/** Keeps the kid company (true while standing near by). */
function keepNear(p: Playmates, friend: Friend, stepSeconds: number): boolean {
  const { ground } = p;
  const far = (): boolean =>
    tileDistance(tileOf(friend, ground), tileOf(p.kid, ground), ground) > NEAR.max;
  // (Once the kid has got to where they are going: not under their feet on the way.)
  if (friend.route.length === 0 && p.kid.route.length === 0 && far()) {
    const spot = spotNearKid(p, friend);
    if (spot !== null) routePast(friend, spot, ground);
  }
  if (!stepAlong(friend, stepSeconds, ground)) return false;
  friend.facing = facingTowards(friend, p.kid);
  return !far();
}

/** The puddle nearest the friend that isn't the kid's. */
function otherPuddle(p: Playmates, friend: Friend): number | null {
  const here = tileOf(friend, p.ground);
  return p.puddles
    .filter((t) => t !== p.splashAt)
    .reduce<number | null>(
      (best, t) =>
        best === null || tileDistance(t, here, p.ground) < tileDistance(best, here, p.ground)
          ? t
          : best,
      null,
    );
}

/** The other side of the snowman from the kid, if that is open ground. */
function snowmanSide(p: Playmates): number | null {
  if (!p.snowman) return null;
  const side = p.snowman.spot + 1;
  const { ground } = p;
  const open = side % ground.world.width !== 0 && ground.walkable.has(side);
  return open && !ground.keepClear.has(side) ? side : null;
}

function begin(p: Playmates, friend: Friend, settings: PlaySettings): void {
  friend.doing = p.mode;
  if (p.mode !== 'home') friend.hidden = false;
  // (A game for two has already set them off.)
  if (GAMES_FOR_TWO.has(p.mode)) return;
  friend.route = [];
  friend.pose = 'stand';
  const pace = p.mode === 'chase' ? CHASE_PACE : 1;
  friend.speedPx = settings.kidSpeedTilesPerSecond * p.ground.tileSizePx * pace;
  const goal =
    p.mode === 'splash' ? otherPuddle(p, friend) : p.mode === 'snowman' ? snowmanSide(p) : null;
  if (goal !== null) routeTo(friend, goal, p.ground);
}

/** One step of joining in. */
export function updateFriend(
  p: Playmates,
  rng: Rng,
  stepSeconds: number,
  settings: PlaySettings,
): void {
  const { friend, ground } = p;
  if (!friend) return;
  if (friend.doing !== p.mode) begin(p, friend, settings);
  switch (p.mode) {
    case 'tag':
    case 'hide':
    case 'boat':
      return;
    case 'home':
      goIndoors(friend, friend.door, ground, stepSeconds);
      return;
    case 'chase':
      if (stepAlong(friend, stepSeconds, ground)) routeTo(friend, pickField(p, rng), ground);
      return;
    case 'splash': {
      const puddle = otherPuddle(p, friend);
      if (puddle === null || (friend.route.length === 0 && tileOf(friend, ground) !== puddle)) {
        // (No puddle of their own: they cheer the kid on.)
        friend.pose = 'stand';
        if (keepNear(p, friend, stepSeconds) && p.kid.pose === 'cheer') friend.pose = 'cheer';
        return;
      }
      if (!stepAlong(friend, stepSeconds, ground)) return;
      friend.pose = byTurns(p.timer, HOP_SECONDS, 1) ? 'cheer' : 'stand';
      return;
    }
    case 'snowman': {
      const side = snowmanSide(p);
      if (side === null || (friend.route.length === 0 && tileOf(friend, ground) !== side)) {
        keepNear(p, friend, stepSeconds);
        return;
      }
      if (!stepAlong(friend, stepSeconds, ground)) return;
      friend.facing = 'left';
      const building = (p.snowman?.size ?? 0) > 0 && !p.kid.moving;
      friend.pose = building && byTurns(p.timer, PAT_SECONDS, 1) ? 'throw' : 'stand';
      return;
    }
    case 'kite': {
      friend.pose = 'stand';
      if (!keepNear(p, friend, stepSeconds) || p.kite.height < 1) return;
      friend.facing = p.kite.side;
      if (Math.floor(p.timer) % KITE_CHEER_EVERY === 0) friend.pose = 'cheer';
      return;
    }
    case 'fetch':
      friend.pose =
        keepNear(p, friend, stepSeconds) && p.phase === 'cheer' && !friend.moving
          ? 'cheer'
          : 'stand';
      return;
    case 'rest':
    case 'greet': {
      // (Back from the dock or the trees with the kid.)
      if (!p.playground.includes(tileOf(p.kid, ground)) && p.mode === 'rest') {
        backToField(p, friend, rng);
      }
      const near = keepNear(p, friend, stepSeconds);
      // Half-way through a rest, a few words.
      const half = settings.restSeconds / 2;
      const now = p.timer <= half && p.timer + stepSeconds > half;
      if (near && now && p.mode === 'rest' && !p.bubble) say(p, 'friend', rng.pick(CHAT));
    }
  }
}
