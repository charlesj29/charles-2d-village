// Who stands where, so nobody walks through anybody: the player, the
// villagers, the rabbits, the kid and the puppy each take up the tile under
// their feet. Walkers plan round those tiles and wait (then go round) when
// someone steps into their way; the player bumps into them. Pure.
import { toIndex } from '@/shared/engine/grid';
import { hitboxAt, type HitboxSize, type Player } from '../entities/player';
import { overlaps } from '../entities/villager';
import type { World } from '../world/world';

/** Somebody's feet, in map pixels. */
export interface Spot {
  readonly x: number;
  readonly y: number;
}

/** A small animal's (or the kid's) solid footprint round its feet (map pixels). */
export const SMALL_BODY = { width: 10, height: 6 } as const;

interface BodySize {
  readonly width: number;
  readonly height: number;
}

/**
 * How far apart two small bodies are, in body sizes (they are wider than they are tall): below 1
 * they overlap.
 */
export function bodyGap(a: Spot, b: Spot, body: BodySize = SMALL_BODY): number {
  return Math.max(Math.abs(a.x - b.x) / body.width, Math.abs(a.y - b.y) / body.height);
}

export function tileUnder(spot: Spot, world: World, tileSizePx: number): number {
  return toIndex(world, Math.floor(spot.x / tileSizePx), Math.floor(spot.y / tileSizePx));
}

/** The tiles these spots stand on. */
export function tilesUnder(spots: readonly Spot[], world: World, tileSizePx: number): Set<number> {
  return new Set(spots.map((spot) => tileUnder(spot, world, tileSizePx)));
}

/** Jammed (blocked by somebody) for this long, a walker squeezes past, for a moment. Never past the player. */
export const SQUEEZE_AFTER_SECONDS = 3;
export const SQUEEZE_SECONDS = 1.2;

/**
 * True if a character's step takes their feet box into any of these small bodies: overlapping,
 * and more so than before the step (so anyone who does overlap can always walk out of it).
 */
export function bumpsIntoSmall(
  body: Player,
  spots: readonly Spot[],
  size: HitboxSize,
  small: BodySize = SMALL_BODY,
): boolean {
  const box = hitboxAt(body.x, body.y, size);
  const before = { x: body.previousX, y: body.previousY };
  return spots.some(
    (spot) =>
      overlaps(box, {
        left: spot.x - small.width / 2,
        right: spot.x + small.width / 2,
        top: spot.y - small.height / 2,
        bottom: spot.y + small.height / 2,
      }) && bodyGap(spot, body, small) < bodyGap(spot, before, small),
  );
}
