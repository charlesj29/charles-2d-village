// The games it takes two for. Tag: one is "it" and runs after the other; caught, they swap and the
// one who was "it" gets a head start. Hide-and-seek: one counts with their back turned while the
// other slips behind a tree near the field; then a look here and there, until the puppy sits down
// wagging by the right tree and gives it away. Both return true once the game is over. Pure.
import { findPath } from '@/shared/engine/pathfinding';
import type { Rng } from '@/shared/engine/random';
import type { IslandConfig } from '../config';
import type { ObjectKind } from '../world/objects';
import { OBJECT_REGISTRY } from '../world/objects';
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
import {
  byTurns,
  dogChases,
  dogTo,
  facingTile,
  pickField,
  pxBetween,
  say,
  type Child,
  type ChildMate,
  type Friend,
} from './playTeam';

type PlaySettings = IslandConfig['playmates'];

export interface TagGame {
  it: Child;
  /** Seconds the new "it" still waits before running (the other's head start). */
  pause: number;
  /** Seconds until "it" aims for the other again. */
  aim: number;
}

export interface HideGame {
  seeker: Child;
  /** The tile behind the tree. */
  spot: number;
  phase: 'count' | 'look' | 'found';
  /** Seconds left of the count, of looking round a tree, or of the cheering. */
  timer: number;
  /** Other hiding places to look in first. */
  looks: number[];
}

/** Paces in tag (against their stroll): "it" is a little faster, so they do catch the other. */
const IT_PACE = 1.75;
const RUN_PACE = 1.5;
const HEAD_START_SECONDS = 1.4;
const AIM_SECONDS = 0.4;
/** Caught within this many tiles. */
const CAUGHT_TILES = 1.3;
/** Running off: the furthest of this many spots of the field. */
const ESCAPE_PICKS = 6;
/** The puppy looks again for whoever it runs after this often (seconds). */
const DOG_AIM_SECONDS = 0.5;

const HIDE_PACE = 1.5;
const LOOK_PACE = 1.25;
/** At least this far off (tiles), or it would be no fun. */
const HIDE_FROM_TILES = 3;
const LOOKS = { min: 1, max: 2 } as const;
const LOOK_SECONDS = 1.1;
const FOUND_TILES = 1.7;
const FOUND_SECONDS = 1.8;
const HOP_SECONDS = 0.3;
/** No hiding place more than this many steps from the field. */
const HIDE_WALK_STEPS = 18;
/** Trees tall enough to stand behind. */
const HIDE_BEHIND: ReadonlySet<ObjectKind> = new Set<ObjectKind>([
  'tree_oak',
  'tree_pine',
  'tree_giant',
  'tree_small',
  'tree_blossom',
  'tree_apple',
]);

const childOf = (p: Playmates, friend: Friend, who: Child): ChildMate =>
  who === 'kid' ? p.kid : friend;
const otherChild = (who: Child): Child => (who === 'kid' ? 'friend' : 'kid');
const strollPx = (p: Playmates, settings: PlaySettings): number =>
  settings.kidSpeedTilesPerSecond * p.ground.tileSizePx;
/** Did this many seconds of the countdown just go by? */
const ticked = (timer: number, stepSeconds: number, everySeconds: number): boolean =>
  Math.floor((timer + stepSeconds) / everySeconds) !== Math.floor(timer / everySeconds);

export function startTag(p: Playmates, rng: Rng, settings: PlaySettings): void {
  p.timer = settings.tagSeconds;
  p.tag = { it: rng.chance(0.5) ? 'kid' : 'friend', pause: HEAD_START_SECONDS, aim: 0 };
}

function runOff(p: Playmates, runner: ChildMate, from: ChildMate, rng: Rng): void {
  const chaser = tileOf(from, p.ground);
  let best = pickField(p, rng);
  for (let i = 1; i < ESCAPE_PICKS; i++) {
    const tile = pickField(p, rng);
    if (tileDistance(tile, chaser, p.ground) > tileDistance(best, chaser, p.ground)) best = tile;
  }
  routeTo(runner, best, p.ground);
}

export function updateTag(
  p: Playmates,
  friend: Friend,
  rng: Rng,
  stepSeconds: number,
  settings: PlaySettings,
): boolean {
  const { tag, ground } = p;
  const it = childOf(p, friend, tag.it);
  const runner = childOf(p, friend, otherChild(tag.it));
  p.timer -= stepSeconds;
  it.pose = 'stand';
  runner.pose = 'stand';
  it.speedPx = strollPx(p, settings) * IT_PACE;
  runner.speedPx = strollPx(p, settings) * RUN_PACE;
  if (stepAlong(runner, stepSeconds, ground)) runOff(p, runner, it, rng);
  dogChases(p, runner, ticked(p.timer, stepSeconds, DOG_AIM_SECONDS), stepSeconds);
  if (tag.pause > 0) {
    tag.pause -= stepSeconds;
    it.route = [];
    it.moving = false;
    it.facing = facingTowards(it, runner);
    // (Over between two catches, never in the middle of a run.)
    return p.timer <= 0;
  }
  tag.aim -= stepSeconds;
  if (tag.aim <= 0) {
    tag.aim = AIM_SECONDS;
    routeTo(it, tileOf(runner, ground), ground);
  }
  stepAlong(it, stepSeconds, ground);
  if (pxBetween(it, runner) > CAUGHT_TILES * ground.tileSizePx) {
    // (Nobody caught for a long while: enough of this.)
    return p.timer <= -settings.tagSeconds;
  }
  say(p, tag.it, 'smile');
  runner.route = [];
  it.route = [];
  tag.it = otherChild(tag.it);
  tag.pause = HEAD_START_SECONDS;
  tag.aim = 0;
  return false;
}

/** Free ground right behind the trees near the field, a short walk from it. */
export function hidingPlaces(
  ground: Ground,
  playground: readonly number[],
  keepOff: ReadonlySet<number>,
  settings: PlaySettings,
): number[] {
  const { world, walkable } = ground;
  const start = playground[Math.floor(playground.length / 2)];
  if (start === undefined) return [];
  const cost = (tile: number): number => (walkable.has(tile) ? 1 : Infinity);
  const places: number[] = [];
  for (const object of world.objects) {
    if (!HIDE_BEHIND.has(object.kind) || object.y < 1) continue;
    const { width } = OBJECT_REGISTRY[object.kind].footprint;
    const behind = Array.from(
      { length: width },
      (_, i) => (object.y - 1) * world.width + object.x + i,
    ).find((t) => walkable.has(t) && !keepOff.has(t) && !ground.keepClear.has(t));
    if (behind === undefined || playground.includes(behind)) continue;
    if (!playground.some((t) => tileDistance(t, behind, ground) <= settings.hideReachTiles)) {
      continue;
    }
    const way = findPath(world, start, behind, cost);
    if (way && way.length <= HIDE_WALK_STEPS) places.push(behind);
  }
  return places;
}

/** Up to `count` of the items, each once, in a random order. */
function draw(items: readonly number[], count: number, rng: Rng): number[] {
  const left = [...items];
  const drawn: number[] = [];
  while (left.length > 0 && drawn.length < count) {
    drawn.push(...left.splice(rng.int(0, left.length - 1), 1));
  }
  return drawn;
}

/** One counts, the other is off to hide (false: nowhere to hide just now). */
export function startHide(p: Playmates, friend: Friend, rng: Rng, settings: PlaySettings): boolean {
  // (They take turns.)
  const seeker = p.nextSeeker;
  const from = tileOf(childOf(p, friend, seeker), p.ground);
  const hider = childOf(p, friend, otherChild(seeker));
  const [spot, ...looks] = draw(
    p.hideouts.filter(
      (t) => !p.ground.occupied.has(t) && tileDistance(t, from, p.ground) >= HIDE_FROM_TILES,
    ),
    1 + rng.int(LOOKS.min, LOOKS.max),
    rng,
  );
  if (spot === undefined) return false;
  hider.speedPx = strollPx(p, settings) * HIDE_PACE;
  childOf(p, friend, seeker).speedPx = strollPx(p, settings) * LOOK_PACE;
  if (!routeTo(hider, spot, p.ground)) return false;
  p.nextSeeker = otherChild(seeker);
  p.hide = {
    seeker,
    spot,
    phase: 'count',
    timer: settings.hideCountSeconds,
    looks,
  };
  p.timer = settings.hideMostSeconds;
  return true;
}

export function updateHide(p: Playmates, friend: Friend, stepSeconds: number): boolean {
  const { hide, ground } = p;
  if (!hide) return true;
  const seeker = childOf(p, friend, hide.seeker);
  const hider = childOf(p, friend, otherChild(hide.seeker));
  p.timer -= stepSeconds;
  hide.timer -= stepSeconds;
  const over = (): boolean => {
    p.hide = null;
    seeker.pose = 'stand';
    hider.pose = 'stand';
    return true;
  };
  if (p.timer <= 0) return over();
  if (hide.phase === 'found') {
    hider.pose = byTurns(hide.timer, HOP_SECONDS) ? 'cheer' : 'stand';
    seeker.pose = byTurns(hide.timer, HOP_SECONDS, 1) ? 'cheer' : 'stand';
    if (dogTo(p, hider, stepSeconds)) p.dog.pose = 'wag';
    return hide.timer <= 0 ? over() : false;
  }
  const hidden = stepAlong(hider, stepSeconds, ground);
  if (hidden) hider.facing = 'down';
  if (hide.phase === 'count') {
    // Back turned, no peeping; the puppy sits by.
    seeker.route = [];
    seeker.moving = false;
    seeker.pose = 'stand';
    seeker.facing = 'up';
    dogTo(p, seeker, stepSeconds);
    if (hide.timer > 0 || !hidden) return false;
    // (Someone stood in the way? Wherever they got to will do.)
    hide.spot = tileOf(hider, ground);
    hide.phase = 'look';
    hide.timer = 0;
    lookNext(p, hide, seeker);
    return false;
  }
  const [place] = hide.looks;
  if (place === undefined) {
    // The puppy has sat down by the right tree.
    if (dogTo(p, hider, stepSeconds)) p.dog.pose = 'wag';
  } else stepAlong(p.dog, stepSeconds, ground);
  const there = stepAlong(seeker, stepSeconds, ground);
  if (pxBetween(seeker, hider) <= FOUND_TILES * ground.tileSizePx) {
    seeker.route = [];
    seeker.moving = false;
    seeker.facing = facingTowards(seeker, hider);
    hider.facing = facingTowards(hider, seeker);
    say(p, hide.seeker, 'bite');
    hide.phase = 'found';
    hide.timer = FOUND_SECONDS;
    return false;
  }
  if (!there) {
    hide.timer = LOOK_SECONDS;
    return false;
  }
  if (place === undefined) {
    // (Couldn't get near: try again from here.)
    if (hide.timer <= 0) lookNext(p, hide, seeker);
    return false;
  }
  // Nobody here?
  seeker.facing = facingTile(seeker, place, ground);
  if (!p.bubble) say(p, hide.seeker, 'dots');
  if (hide.timer <= 0) {
    hide.looks.shift();
    lookNext(p, hide, seeker);
  }
  return false;
}

/** On to the next place to look in, or (none left) to the right one. */
function lookNext(p: Playmates, hide: HideGame, seeker: ChildMate): void {
  const goal = besideTile(hide.looks[0] ?? hide.spot, seeker, p.ground, seeker.avoid);
  if (goal !== null) routeTo(seeker, goal, p.ground);
  hide.timer = LOOK_SECONDS;
}
