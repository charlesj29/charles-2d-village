// The kid's snowman: in winter the kid builds it in the play field, a bit at a time between games
// (a ball for the base, a body, a head, then the hat, the eyes and the carrot), and it stands
// there all winter; once winter is over it melts away. Where it stands and how far along it is.
// Pure.
import type { IslandConfig } from '../config';
import { tileDistance, type Ground } from './playmateMotion';

type PlaySettings = IslandConfig['playmates'];

export interface Snowman {
  /** Its tile in the field, and the tile beside it (on its left) where the kid stands to build. */
  readonly spot: number;
  readonly stand: number;
  /** How far built it is (0: not there at all, 1: finished). */
  size: number;
}

/**
 * Where the kid builds it: a field tile with another field tile on its left to stand on (neither a
 * puddle nor the kid's door), as near the middle of the field as can be. Null if none.
 */
export function snowmanSpot(
  playground: readonly number[],
  puddles: readonly number[],
  door: number,
  ground: Ground,
  /** Where villagers stand for their errands: the snowman and the kid keep a tile off these. */
  keepClear: readonly { readonly x: number; readonly y: number }[] = [],
): Snowman | null {
  const width = ground.world.width;
  const field = new Set(playground);
  const avoid = new Set([...puddles, door]);
  const middle = {
    x: playground.reduce((sum, t) => sum + (t % width), 0) / Math.max(1, playground.length),
    y:
      playground.reduce((sum, t) => sum + Math.floor(t / width), 0) /
      Math.max(1, playground.length),
  };
  let best: { spot: number; distance: number } | null = null;
  for (const spot of playground) {
    const stand = spot - 1;
    if (spot % width === 0 || !field.has(stand) || avoid.has(spot) || avoid.has(stand)) continue;
    // (and a little way from the door, so the way out stays clear)
    if (tileDistance(spot, door, ground) < 2) continue;
    const near = (tile: number): boolean =>
      keepClear.some(
        (k) =>
          Math.max(Math.abs(k.x - (tile % width)), Math.abs(k.y - Math.floor(tile / width))) <= 1,
      );
    if (near(spot) || near(stand)) continue;
    const distance = Math.hypot((spot % width) - middle.x, Math.floor(spot / width) - middle.y);
    if (!best || distance < best.distance) best = { spot, distance };
  }
  return best ? { spot: best.spot, stand: best.spot - 1, size: 0 } : null;
}

/** Building for a step: true once it is finished. */
export function buildSnowman(
  snowman: Snowman,
  stepSeconds: number,
  settings: PlaySettings,
): boolean {
  snowman.size = Math.min(1, snowman.size + stepSeconds / settings.snowmanSeconds);
  return snowman.size >= 1;
}

/** After winter it melts away (in winter it stays as it is). */
export function meltSnowman(
  snowman: Snowman,
  winter: boolean,
  stepSeconds: number,
  settings: PlaySettings,
): void {
  if (winter || snowman.size <= 0) return;
  snowman.size = Math.max(0, snowman.size - stepSeconds / settings.snowmanMeltSeconds);
}
