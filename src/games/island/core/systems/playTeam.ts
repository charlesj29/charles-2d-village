// What the games share: who plays (the kid, their friend and the puppy), a spot of the field to run
// to, a word bubble, the puppy at somebody's side, and going indoors. Pure.
import type { Rng } from '@/shared/engine/random';
import type { BubbleKind } from '../entities/villager';
import {
  besideTile,
  centreOf,
  facingTowards,
  routeTo,
  stepAlong,
  stepHome,
  tileDistance,
  tileOf,
  type Ground,
  type Mate,
} from './playmateMotion';
import type { KidPose, PlayMode, Playmates } from './playmates';

/** The two children: the kid (whose puppy it is) and the friend from another house. */
export type Child = 'kid' | 'friend';

export interface ChildMate extends Mate {
  pose: KidPose;
  /** Indoors. */
  hidden: boolean;
}

export interface Friend extends ChildMate {
  /** Their own front door (a tile). */
  readonly door: number;
  /** The game they last joined in with (so a new one starts afresh). */
  doing: PlayMode | null;
}

const BUBBLE_SECONDS = 1.6;

export function say(p: Playmates, who: Child | 'dog', kind: BubbleKind): void {
  p.bubble = { who, kind, seconds: BUBBLE_SECONDS };
}

/** A tile of their field to run to or throw to (never where the snowman stands, or will). */
export function pickField(p: Playmates, rng: Rng): number {
  const snowman = p.snowman && (p.winter || p.snowman.size > 0) ? p.snowman.spot : null;
  const tile = rng.pick(p.playground);
  if (tile !== snowman) return tile;
  return p.playground.find((t) => t !== snowman) ?? tile;
}

/** Off to the field, if they are away from it and not on their way already. */
export function backToField(p: Playmates, mate: Mate, rng: Rng): void {
  if (mate.route.length > 0 || p.playground.includes(tileOf(mate, p.ground))) return;
  routeTo(mate, pickField(p, rng), p.ground);
}

/** The puppy goes to sit beside a child (true once there). */
export function dogTo(p: Playmates, child: ChildMate, stepSeconds: number): boolean {
  const childTile = tileOf(child, p.ground);
  const dogTile = tileOf(p.dog, p.ground);
  const apart = tileDistance(dogTile, childTile, p.ground);
  // (Nor on the very tile they stand on: whoever stopped where it was heading has it move over.)
  if (p.dog.route.length === 0 && (apart > 1.01 || apart === 0)) {
    const spot = besideTile(childTile, p.dog, p.ground, p.dog.avoid);
    if (spot !== null) routeTo(p.dog, spot, p.ground);
  }
  const there =
    stepAlong(p.dog, stepSeconds, p.ground) &&
    tileDistance(tileOf(p.dog, p.ground), childTile, p.ground) <= 1.01;
  if (there) p.dog.facing = facingTowards(p.dog, child);
  return there;
}

/** The puppy at a running child's heels: it aims for them again now and then (`again`). */
export function dogChases(
  p: Playmates,
  child: ChildMate,
  again: boolean,
  stepSeconds: number,
): void {
  if (again) {
    const spot = besideTile(tileOf(child, p.ground), p.dog, p.ground, p.dog.avoid);
    if (spot !== null) routeTo(p.dog, spot, p.ground);
  }
  stepAlong(p.dog, stepSeconds, p.ground);
}

/** Home for the night, or out of the rain: to the door and in. */
export function goIndoors(
  child: ChildMate,
  door: number,
  ground: Ground,
  stepSeconds: number,
): void {
  if (child.hidden) return;
  if (child.route.length === 0 && tileOf(child, ground) !== door) {
    routeTo(child, door, ground, true);
  }
  if (stepHome(child, stepSeconds, ground) && tileOf(child, ground) === door) child.hidden = true;
}

/** Off for a tile; if somebody is in the only way, up to them (they may well move on). */
export function routePast(child: ChildMate, goal: number, ground: Ground): boolean {
  return routeTo(child, goal, ground) || routeTo(child, goal, ground, true);
}

export const pxBetween = (a: Mate, b: Mate): number => Math.hypot(a.x - b.x, a.y - b.y);

/** Hands up and down again, by turns (a wave, a pat, a hop). */
export const byTurns = (seconds: number, everySeconds: number, offset = 0): boolean =>
  (((Math.floor(seconds / everySeconds) + offset) % 2) + 2) % 2 === 0;

/** The middle of a tile, for facing it. */
export const facingTile = (child: Mate, tile: number, ground: Ground): Mate['facing'] =>
  facingTowards(child, centreOf(tile, ground));
