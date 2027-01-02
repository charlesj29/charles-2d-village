// The red squirrels in the woods. Each has its own corner: it comes down a trunk head first, dashes from
// spot to spot, sits up, digs, finds a nut and nibbles it or carries it up a tree. Anybody near, and it is up the
// nearest trunk; in the rain and at night it stays among the leaves. It never vanishes in view: the
// crown hides it. Its own dice, so nothing else on the island changes because of it. Pure.
import { approach } from '@/shared/engine/math';
import { createRng, type Rng } from '@/shared/engine/random';
import type { IslandConfig } from '../config';
import type { World } from '../world/world';
import type { Spot } from './bodies';
import { duringTimes } from './dayNight';
import type { ForestHour } from './forestVisitors';
import type { VisitorFacing } from './shyVisitor';
import {
  beforeTrunk,
  clearDash,
  squirrelHomes,
  type ClimbTree,
  type SquirrelHome,
} from './squirrelTrees';

type SquirrelSettings = IslandConfig['squirrels'];
export type SquirrelPause = 'look' | 'sit' | 'nibble' | 'dig';

export interface Squirrel {
  readonly id: number;
  readonly place: SquirrelHome;
  readonly rng: Rng;
  x: number;
  y: number;
  previousX: number;
  previousY: number;
  facing: VisitorFacing;
  /** Out of sight among the leaves, on a trunk (`down` or `up`), or on the ground. */
  mode: 'leaves' | 'down' | 'up' | 'ground';
  /** The tree it is in, on, or came down from. */
  tree: ClimbTree;
  /** How far up the trunk it is (px), now and a step ago. */
  climbPx: number;
  previousClimbPx: number;
  /** Seconds left among the leaves. */
  hiddenSeconds: number;
  pause: { kind: SquirrelPause; seconds: number } | null;
  /** Where it is dashing to, and the tree it will run up there (if that is why). */
  dash: { readonly to: Spot; readonly tree: ClimbTree | null } | null;
  speedPx: number;
  /** Map px covered so far (its legs keep time with the ground). */
  stridePx: number;
  /** Stops left before it goes up again. */
  stopsLeft: number;
  hasNut: boolean;
  /** Running for it. */
  fleeing: boolean;
}

export interface Squirrels {
  readonly all: readonly Squirrel[];
  /** How long you have kept still (seconds). */
  stillSeconds: number;
}

export interface SquirrelScene {
  readonly world: World;
  readonly hour: ForestHour;
  readonly player: (Spot & { readonly moving: boolean }) | null;
  readonly people: readonly Spot[];
  readonly animals: readonly Spot[];
}

/** Somebody to keep clear of, by this much (px). */
interface Scare extends Spot {
  readonly px: number;
}

const DICE_SALT = 0x59a1;
/** Up to speed at once, and a quick stop (per second). */
const DASH_EASE = 16;
const BRAKE_PER_SECOND = 9;
const SLOWEST_TILES_PER_SECOND = 1.2;
/** It comes down only when everybody is this much further off than would scare it. */
const CALM_FACTOR = 1.5;
/** Running past somebody this near (px) is no way out, if there is any other. */
const TOO_NEAR_PX = 22;
/** Each of them on the way counts as this much further to run (px). */
const PAST_SOMEBODY_PX = 400;
/** It looks this far ahead as it runs, and stops short of anybody within this much of its way (px). */
const LOOK_AHEAD_PX = 28;
const BUMP_PX = 13;
/** So many looks round for the next spot. */
const TRIES = 12;
/** Mostly it turns its nut over in its paws for this many times as long as another stop. */
const NIBBLE_FACTOR = 1.6;

export function createSquirrels(
  world: World,
  depth: Float32Array,
  keepOff: ReadonlySet<number>,
  settings: SquirrelSettings,
  tileSizePx: number,
): Squirrels {
  const homes = squirrelHomes(world, depth, keepOff, settings, tileSizePx);
  const all = homes.map((place, id): Squirrel => {
    const rng = createRng((world.generationSeed ^ DICE_SALT) + id);
    const { x, y } = beforeTrunk(place.home);
    const { leavesPx } = place.home;
    return {
      id,
      place,
      rng,
      x,
      y,
      previousX: x,
      previousY: y,
      facing: 'down',
      mode: 'leaves',
      tree: place.home,
      climbPx: leavesPx,
      previousClimbPx: leavesPx,
      hiddenSeconds: rng.range(0, settings.hiddenSeconds.min),
      pause: null,
      dash: null,
      speedPx: 0,
      stridePx: 0,
      stopsLeft: 0,
      hasNut: false,
      fleeing: false,
    };
  });
  return { all, stillSeconds: 0 };
}

/** One fixed step for all of them. */
export function updateSquirrels(
  squirrels: Squirrels,
  scene: SquirrelScene,
  stepSeconds: number,
  settings: SquirrelSettings,
  tileSizePx: number,
): void {
  const { player, hour } = scene;
  squirrels.stillSeconds = player && !player.moving ? squirrels.stillSeconds + stepSeconds : 0;
  const still = squirrels.stillSeconds >= settings.stillSeconds;
  const at = (spot: Spot, tiles: number): Scare => ({
    x: spot.x,
    y: spot.y,
    px: tiles * tileSizePx,
  });
  const scares = [
    ...(player ? [at(player, still ? settings.stillShyTiles : settings.shyTiles)] : []),
    ...scene.people.map((spot) => at(spot, settings.peopleShyTiles)),
    ...scene.animals.map((spot) => at(spot, settings.animalShyTiles)),
  ];
  const out = hour.dry && duringTimes(hour.shownTime, settings.hours);
  const step = { world: scene.world, scares, out, seconds: stepSeconds, settings, tileSizePx };
  for (const squirrel of squirrels.all) stepSquirrel(squirrel, step);
}

interface Step {
  readonly world: World;
  readonly scares: readonly Scare[];
  /** Its hour and its weather. */
  readonly out: boolean;
  readonly seconds: number;
  readonly settings: SquirrelSettings;
  readonly tileSizePx: number;
}

const scaredAt = (spot: Spot, { scares }: Step, factor = 1): boolean =>
  scares.some((who) => Math.hypot(who.x - spot.x, who.y - spot.y) < who.px * factor);

function stepSquirrel(squirrel: Squirrel, step: Step): void {
  squirrel.previousX = squirrel.x;
  squirrel.previousY = squirrel.y;
  squirrel.previousClimbPx = squirrel.climbPx;
  if (squirrel.mode === 'leaves') stepHidden(squirrel, step);
  else if (squirrel.mode === 'ground') stepOnGround(squirrel, step);
  else stepClimbing(squirrel, step);
}

function stepHidden(squirrel: Squirrel, step: Step): void {
  squirrel.hiddenSeconds = Math.max(0, squirrel.hiddenSeconds - step.seconds);
  if (squirrel.hiddenSeconds > 0 || !step.out) return;
  if (!scaredAt(beforeTrunk(squirrel.tree), step, CALM_FACTOR)) squirrel.mode = 'down';
}

function stepClimbing(squirrel: Squirrel, step: Step): void {
  const { tree, rng } = squirrel;
  const { climbPxPerSecond, hiddenSeconds, stops } = step.settings;
  // (Halfway down and somebody comes: straight back up.)
  if (squirrel.mode === 'down' && (!step.out || scaredAt(squirrel, step))) squirrel.mode = 'up';
  const way = squirrel.mode === 'up' ? 1 : -1;
  const climbed = squirrel.climbPx + way * climbPxPerSecond * step.seconds;
  squirrel.climbPx = Math.min(tree.leavesPx, Math.max(0, climbed));
  squirrel.stridePx += climbPxPerSecond * step.seconds;
  if (squirrel.mode === 'up' && squirrel.climbPx >= tree.leavesPx) {
    squirrel.mode = 'leaves';
    squirrel.hiddenSeconds = rng.range(hiddenSeconds.min, hiddenSeconds.max);
    squirrel.hasNut = false;
    squirrel.fleeing = false;
  } else if (squirrel.mode === 'down' && squirrel.climbPx <= 0) {
    squirrel.mode = 'ground';
    squirrel.facing = 'down';
    squirrel.stopsLeft = rng.int(stops.min, stops.max);
    rest(squirrel, 'look', step);
  }
}

function stepOnGround(squirrel: Squirrel, step: Step): void {
  if (!squirrel.fleeing && (!step.out || scaredAt(squirrel, step))) flee(squirrel, step);
  if (squirrel.pause) {
    squirrel.pause.seconds -= step.seconds;
    if (squirrel.pause.seconds > 0) return;
    const { kind } = squirrel.pause;
    squirrel.pause = null;
    if (kind === 'dig') squirrel.hasNut = squirrel.rng.chance(step.settings.nutChance);
    if (kind === 'nibble') squirrel.hasNut = false;
  }
  if (!squirrel.dash) nextDash(squirrel, step);
  if (squirrel.dash && inTheWay(squirrel, squirrel.dash.to, step)) {
    // (Somebody right there: another tree, or round them by way of some open spot, or it stays put
    // until they have passed.)
    const tree = nearestTree(squirrel, step);
    const way =
      tree && !inTheWay(squirrel, beforeTrunk(tree), step)
        ? { to: beforeTrunk(tree), tree }
        : squirrel.fleeing
          ? openSpot(squirrel, step)
          : null;
    if (!way) {
      squirrel.speedPx = 0;
      return;
    }
    squirrel.dash = way;
  }
  if (squirrel.dash) run(squirrel, squirrel.dash, step);
}

/** Up the nearest tree it can get to without running past anybody (none in a straight line: on, then up). */
function flee(squirrel: Squirrel, step: Step): void {
  const tree = nearestTree(squirrel, step);
  const way = tree ? { to: beforeTrunk(tree), tree } : openSpot(squirrel, step);
  if (!way) return;
  squirrel.fleeing = true;
  squirrel.pause = null;
  squirrel.dash = way;
}

function nearestTree(squirrel: Squirrel, { world, scares, tileSizePx }: Step): ClimbTree | null {
  let best: ClimbTree | null = null;
  let least = Infinity;
  for (const tree of squirrel.place.trees) {
    const foot = beforeTrunk(tree);
    if (!clearDash(world, squirrel, foot, tileSizePx)) continue;
    const past = scares.filter((who) => awayFromDash(who, squirrel, foot) < TOO_NEAR_PX).length;
    const cost = Math.hypot(foot.x - squirrel.x, foot.y - squirrel.y) + past * PAST_SOMEBODY_PX;
    if (cost < least) [best, least] = [tree, cost];
  }
  return best;
}

/**
 * Running from somebody between it and its trees: round them, by the spot with the shortest clear way
 * up one. None (they stand at the foot of its only tree): at least away from them.
 */
function openSpot(squirrel: Squirrel, step: Step): Squirrel['dash'] {
  const { world, scares, tileSizePx } = step;
  const clear = (from: Spot, to: Spot): boolean =>
    scares.every((who) => awayFromDash(who, from, to) >= TOO_NEAR_PX) &&
    clearDash(world, from, to, tileSizePx);
  const nearest = (from: Spot): number =>
    Math.min(...scares.map((who) => Math.hypot(who.x - from.x, who.y - from.y)));
  let best: Spot | null = null;
  let least = Infinity;
  let refuge: Spot | null = null;
  let safest = nearest(squirrel) + TOO_NEAR_PX;
  for (const spot of squirrel.place.spots) {
    const there = Math.hypot(spot.x - squirrel.x, spot.y - squirrel.y);
    if (there >= least || there < TOO_NEAR_PX || !clear(squirrel, spot)) continue;
    const away = nearest(spot);
    if (away > safest) [refuge, safest] = [spot, away];
    for (const tree of squirrel.place.trees) {
      const foot = beforeTrunk(tree);
      const way = there + Math.hypot(foot.x - spot.x, foot.y - spot.y);
      if (way < least && clear(spot, foot)) [best, least] = [spot, way];
    }
  }
  const to = best ?? refuge;
  return to && { to, tree: null };
}

/** Is somebody standing (or walking) right where it would run next? */
function inTheWay(squirrel: Squirrel, to: Spot, { scares }: Step): boolean {
  const away = Math.hypot(to.x - squirrel.x, to.y - squirrel.y);
  const share = away > LOOK_AHEAD_PX ? LOOK_AHEAD_PX / away : 1;
  const ahead = {
    x: squirrel.x + (to.x - squirrel.x) * share,
    y: squirrel.y + (to.y - squirrel.y) * share,
  };
  return scares.some((who) => {
    const passes = awayFromDash(who, squirrel, ahead);
    // (Running away from somebody at its heels is fine.)
    return passes < BUMP_PX && passes < Math.hypot(who.x - squirrel.x, who.y - squirrel.y);
  });
}

/** How near a dash passes somebody (px). */
function awayFromDash(who: Spot, from: Spot, to: Spot): number {
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  const along = ((who.x - from.x) * dx + (who.y - from.y) * dy) / (dx * dx + dy * dy || 1);
  const t = Math.min(1, Math.max(0, along));
  return Math.hypot(who.x - from.x - dx * t, who.y - from.y - dy * t);
}

/** On to another spot nearby, or (its stops over) up a tree, nut and all. */
function nextDash(squirrel: Squirrel, step: Step): void {
  const { rng, place } = squirrel;
  const { world, tileSizePx, settings } = step;
  if (squirrel.stopsLeft > 0) {
    squirrel.stopsLeft -= 1;
    for (let i = 0; i < TRIES; i++) {
      const to = rng.pick(place.spots);
      const tiles = Math.hypot(to.x - squirrel.x, to.y - squirrel.y) / tileSizePx;
      if (tiles < settings.dashTiles.min || tiles > settings.dashTiles.max) continue;
      if (scaredAt(to, step, CALM_FACTOR) || !clearDash(world, squirrel, to, tileSizePx)) continue;
      squirrel.dash = { to, tree: null };
      return;
    }
  }
  const tree = nearestTree(squirrel, step);
  if (tree) squirrel.dash = { to: beforeTrunk(tree), tree };
}

/** A short straight dash; there, up the trunk, or a stop. */
function run(squirrel: Squirrel, { to, tree }: NonNullable<Squirrel['dash']>, step: Step): void {
  const { settings, tileSizePx, seconds } = step;
  const [dx, dy] = [to.x - squirrel.x, to.y - squirrel.y];
  const away = Math.hypot(dx, dy);
  const pace = approach(
    squirrel.speedPx,
    settings.dashTilesPerSecond * tileSizePx,
    DASH_EASE,
    seconds,
  );
  const brake = tree ? Infinity : away * BRAKE_PER_SECOND;
  squirrel.speedPx = Math.max(SLOWEST_TILES_PER_SECOND * tileSizePx, Math.min(pace, brake));
  const reach = squirrel.speedPx * seconds;
  if (away > 0) {
    if (Math.abs(dx) >= Math.abs(dy)) squirrel.facing = dx < 0 ? 'left' : 'right';
    else squirrel.facing = dy < 0 ? 'up' : 'down';
  }
  if (away > reach) {
    squirrel.x += (dx / away) * reach;
    squirrel.y += (dy / away) * reach;
    squirrel.stridePx += reach;
    return;
  }
  squirrel.x = to.x;
  squirrel.y = to.y;
  squirrel.stridePx += away;
  squirrel.speedPx = 0;
  squirrel.dash = null;
  if (tree) {
    squirrel.tree = tree;
    squirrel.climbPx = 0;
    squirrel.previousClimbPx = 0;
    squirrel.mode = 'up';
    return;
  }
  // (Still running from somebody: it looks for a tree from here.)
  if (squirrel.fleeing) squirrel.fleeing = false;
  else rest(squirrel, stopKind(squirrel, settings), step);
}

function stopKind({ rng, hasNut }: Squirrel, settings: SquirrelSettings): SquirrelPause {
  if (hasNut) return rng.chance(settings.nibbleChance) ? 'nibble' : 'look';
  return rng.pick(['dig', 'dig', 'sit', 'look'] as const);
}

function rest(squirrel: Squirrel, kind: SquirrelPause, { settings }: Step): void {
  const { min, max } = settings.pauseSeconds;
  const longer = kind === 'nibble' ? NIBBLE_FACTOR : 1;
  squirrel.pause = { kind, seconds: squirrel.rng.range(min, max) * longer };
}
