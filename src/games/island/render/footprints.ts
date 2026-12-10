// Footprints in the snow: where a step leaves its print, and how far it has filled in again.
// Pure (the component keeps the prints and ages them by the frame time).
import type { Direction } from '../core/entities/player';
import { TileId } from '../core/world/tiles';
import type { World } from '../core/world/world';

export interface Footprint {
  /** Map pixels: the print's centre. */
  readonly x: number;
  readonly y: number;
  /** Walking up or down the screen (else across it). */
  readonly along: boolean;
  /** Seconds since it was made (faster while it snows: fresh snow fills it in). */
  age: number;
}

/** The print sits a little below the middle of the feet box (where the soles are). */
const SOLE_BELOW_PX = 2;

/**
 * The print a step leaves: under the feet (`x`, `y`: the middle of the feet box), the left or right
 * foot (`foot` 0 or 1) a little to one side of the way they walk.
 */
export function stepPrint(
  x: number,
  y: number,
  facing: Direction,
  foot: number,
  feetApartPx: number,
): Footprint {
  const along = facing === 'up' || facing === 'down';
  const side = (foot % 2 === 0 ? -1 : 1) * (feetApartPx / 2);
  return {
    x: Math.round(along ? x + side : x),
    y: Math.round(y + SOLE_BELOW_PX + (along ? 0 : side / 2)),
    along,
    age: 0,
  };
}

/** Which of the print's frames shows at an age (fresh, older, faint), or null once it's gone. */
export function printFrame(age: number, fadeSeconds: number, frameCount: number): number | null {
  if (age < 0 || age >= fadeSeconds) return null;
  return Math.min(frameCount - 1, Math.floor((age / fadeSeconds) * frameCount));
}

/** Snow lies here in winter (the grass; the paths are trodden slush, the beach frost). */
export function takesPrints(world: World, x: number, y: number, tileSizePx: number): boolean {
  const tx = Math.floor(x / tileSizePx);
  const ty = Math.floor(y / tileSizePx);
  if (tx < 0 || ty < 0 || tx >= world.width || ty >= world.height) return false;
  return world.terrain[ty * world.width + tx] === TileId.Grass;
}
