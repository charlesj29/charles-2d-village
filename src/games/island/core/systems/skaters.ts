// Villagers skating the rink: off the bank and out along a gentle curve onto the loop, round and
// round it, and when it is time (`leaving`), on round to where the way back leaves it and in along
// that to the bank. They ease up to speed and glide to a stop, and slow down for anyone just ahead
// (the player included: they never run into you). Those on the loop go first: someone coming out
// waits for a gap before running in beside it. Pushes and glides take turns, as the player's do.
// Pure.
import type { Direction, Player } from '../entities/player';
import type { Rink } from './iceRink';
import { pointOn, type Point } from './rinkPaths';
import { stepRhythm, type SkatingSettings } from './skating';

export type SkaterStage = 'in' | 'round' | 'out' | 'off';

export interface Skater {
  stage: SkaterStage;
  /** Px along the way in (in), round the loop (round) or along the way back (out). */
  along: number;
  /** Px per second, easing towards cruising speed (or to a stop). */
  speed: number;
  /** How far they've gone round since they came out onto the loop. */
  roundPx: number;
  /** The way they glide (kept while they wait for a gap: the routine would turn them to the bank). */
  facing: Direction;
}

/** Easing up to speed (per second): a few pushes to get going. */
const EASE_PER_SECOND = 2.2;
/** Slowing down (per second): firmer, so they stop well short of whoever is ahead. */
const BRAKE_PER_SECOND = 4.5;
/** Facing turns only once the other way is this much stronger (no flicker on the diagonals). */
const TURN_BIAS = 1.25;
/** Before going back in, they skate at least this much of a lap. */
const LEAST_LAP_SHARE = 0.5;
/** Two bodies closer than this (px) would touch. */
const TOUCH_PX = 11;
/** Below this (px per second) a skater slowing to a stop has stopped. */
const STOPPED_PX_PER_SECOND = 1;
/** Coming in to the bank: no faster than this much of what's left to go per second (gliding in). */
const ARRIVE_PER_SECOND = 2.5;
/** ...but never slower than this (px per second): they do get there. */
const ARRIVING_PX_PER_SECOND = 3;
/** Getting going: pushing (not yet gliding) below this share of cruising speed. */
const GETTING_GOING = 0.85;

/** Someone else on or by the ice (map px); `waiting`: a skater still well off the loop, coming out. */
export interface Body extends Point {
  readonly waiting?: boolean;
}

export function startSkating(villager: Player): Skater {
  villager.skate = { vx: 0, vy: 0, pushing: true, rhythmPx: 0, strokes: 0 };
  return { stage: 'in', along: 0, speed: 0, roundPx: 0, facing: villager.facing };
}

/** Still on the way out and not yet close by the loop: those going round needn't mind them. */
export function isWaiting(skater: Skater, rink: Rink): boolean {
  return skater.stage === 'in' && skater.along < rink.mergeAt;
}

function placeAt(stage: SkaterStage, rink: Rink, along: number): Point {
  if (stage === 'round') return pointOn(rink.loop, along, true);
  return pointOn(stage === 'in' ? rink.wayIn : rink.wayOut, along, false);
}

/**
 * Is someone just ahead along the way (within the clearance)? Only those in front count (not
 * anyone behind, who minds them in turn); on the loop, not those still waiting to come out.
 * Coming out, near the loop, anyone going round near where they'd run in beside it holds them.
 */
function wayBlocked(
  skater: Skater,
  rink: Rink,
  others: readonly Body[],
  clearancePx: number,
): boolean {
  const here = placeAt(skater.stage, rink, skater.along);
  const on = placeAt(skater.stage, rink, skater.along + 1);
  const hx = on.x - here.x;
  const hy = on.y - here.y;
  const near = others.filter(
    (o) =>
      (o.x - here.x) * hx + (o.y - here.y) * hy > 0 && !(skater.stage === 'round' && o.waiting),
  );
  for (const ahead of [TOUCH_PX / 2, clearancePx]) {
    const p = placeAt(skater.stage, rink, skater.along + ahead);
    if (near.some((o) => Math.hypot(o.x - p.x, o.y - p.y) < TOUCH_PX)) return true;
  }
  if (!isWaiting(skater, rink) || skater.along + clearancePx < rink.mergeAt) return false;
  const merge = pointOn(rink.wayIn, rink.mergeAt, false);
  const gap = clearancePx + TOUCH_PX * 2;
  return others.some((o) => !o.waiting && Math.hypot(o.x - merge.x, o.y - merge.y) < gap);
}

function facingFor(dx: number, dy: number, current: Direction): Direction {
  const horizontal = current === 'left' || current === 'right';
  const ax = Math.abs(dx);
  const ay = Math.abs(dy);
  if (ax === 0 && ay === 0) return current;
  const turnToSide = horizontal ? ax * TURN_BIAS >= ay : ax >= ay * TURN_BIAS;
  if (turnToSide) return dx > 0 ? 'right' : 'left';
  return dy > 0 ? 'down' : 'up';
}

/** On along the way they're on, going on to the next (round the loop, back to the bank, off). */
function advance(skater: Skater, rink: Rink, step: number, leaving: boolean): void {
  skater.along += step;
  if (skater.stage === 'in') {
    if (skater.along < rink.wayIn.length) return;
    skater.stage = 'round';
    skater.along = rink.join + (skater.along - rink.wayIn.length);
    skater.roundPx = 0;
  } else if (skater.stage === 'round') {
    skater.roundPx += step;
    // Round to where the way back leaves the loop, and time to go: off it, back to the bank.
    const lap = rink.loop.length;
    const before = skater.along - step;
    const passed =
      Math.floor((before - rink.leaveAt) / lap) !== Math.floor((skater.along - rink.leaveAt) / lap);
    if (leaving && passed && skater.roundPx >= lap * LEAST_LAP_SHARE) {
      skater.stage = 'out';
      skater.along = (((skater.along - rink.leaveAt) % lap) + lap) % lap;
    }
  } else if (skater.along >= rink.wayOut.length) {
    skater.along = rink.wayOut.length;
    skater.stage = 'off';
  }
}

/**
 * One fixed step on the rink. `others`: where everyone else on or by the ice stands (map px).
 * Talking to the player, they glide to a stop.
 */
export function stepSkater(
  villager: Player & { readonly talking: boolean },
  skater: Skater,
  rink: Rink,
  leaving: boolean,
  others: readonly Body[],
  stepSeconds: number,
  settings: SkatingSettings,
  tileSizePx: number,
): void {
  villager.previousX = villager.x;
  villager.previousY = villager.y;
  if (skater.stage === 'off') return;
  // Called back before they've set off from the bank: they needn't.
  if (leaving && skater.stage === 'in' && skater.along === 0) {
    skater.stage = 'off';
    villager.moving = false;
    return;
  }
  const blocked = villager.talking || wayBlocked(skater, rink, others, settings.clearancePx);
  const cruise = settings.villagerTilesPerSecond * tileSizePx;
  const target = blocked ? 0 : cruise;
  const rate = target < skater.speed ? BRAKE_PER_SECOND : EASE_PER_SECOND;
  skater.speed += (target - skater.speed) * (1 - Math.exp(-rate * stepSeconds));
  if (blocked && skater.speed < STOPPED_PX_PER_SECOND) skater.speed = 0;
  if (skater.stage === 'out') {
    const left = rink.wayOut.length - skater.along;
    const arriving = Math.max(ARRIVE_PER_SECOND * left, ARRIVING_PX_PER_SECOND);
    if (!blocked) skater.speed = Math.min(skater.speed, arriving);
  }
  advance(skater, rink, skater.speed * stepSeconds, leaving);
  const at = placeAt(skater.stage, rink, skater.along);
  villager.x = at.x;
  villager.y = at.y;
  const dx = villager.x - villager.previousX;
  const dy = villager.y - villager.previousY;
  const moved = Math.hypot(dx, dy);
  villager.moving = moved > 0.01;
  villager.running = false;
  if (villager.moving) skater.facing = facingFor(dx, dy, skater.facing);
  if (!villager.talking) villager.facing = skater.facing;
  const skate = villager.skate;
  if (skate) {
    skate.vx = dx / stepSeconds;
    skate.vy = dy / stepSeconds;
    stepRhythm(skate, moved, skater.speed < cruise * GETTING_GOING, settings);
  }
}
