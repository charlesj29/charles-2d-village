// Man-made bits around the cabin: a picket fence that connects to its
// neighbours (one sprite per connection pattern) and a mailbox.
import { createRng, hashString } from '@/shared/engine/random';
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';
import { TILE_PX } from './paint';
import { PALETTE } from './palette';
import { rimAround, upright } from './timber';

/** Sprite key for a fence piece connected towards the given sides, e.g. `fence_ew`, `fence_ns`. */
export function fenceSpriteKey(
  north: boolean,
  east: boolean,
  south: boolean,
  west: boolean,
): string {
  const sides = `${north ? 'n' : ''}${east ? 'e' : ''}${south ? 's' : ''}${west ? 'w' : ''}`;
  return sides === '' ? 'fence' : `fence_${sides}`;
}

const POST = { left: 6, width: 4, top: 3, bottom: 14 } as const;
const RAIL_ROWS = [5, 9] as const;

/** Two rails across: a lit top edge, the round of the wood, and shade underneath. */
function paintRailH(canvas: PixelCanvas, fromX: number, toX: number): void {
  const { outline, dark, base, highlight } = PALETTE.fence;
  for (const y of RAIL_ROWS) {
    fillRect(canvas, fromX, y, toX - fromX, 1, highlight);
    fillRect(canvas, fromX, y + 1, toX - fromX, 1, base);
    fillRect(canvas, fromX, y + 2, toX - fromX, 1, outline);
    // Grain, clear of the ends so the pieces still join.
    setPixel(canvas, fromX + 2, y + 1, dark);
    setPixel(canvas, fromX + 3, y + 1, dark);
  }
}

function paintRailV(canvas: PixelCanvas, fromY: number, toY: number): void {
  const { outline, base, highlight } = PALETTE.fence;
  fillRect(canvas, POST.left, fromY, 1, toY - fromY, PALETTE.fence.dark);
  fillRect(canvas, POST.left + 1, fromY, 1, toY - fromY, highlight);
  fillRect(canvas, POST.left + 2, fromY, 1, toY - fromY, base);
  fillRect(canvas, POST.left + 3, fromY, 1, toY - fromY, outline);
}

/** A round post with a bevelled cap, darker where it goes into the ground. */
function paintPost(canvas: PixelCanvas): void {
  const { outline, dark, base, light, highlight } = PALETTE.fence;
  const { left, width, top, bottom } = POST;
  const right = left + width;
  fillRect(canvas, left - 1, top + 1, 1, bottom - top, dark);
  fillRect(canvas, right, top + 1, 1, bottom - top + 1, outline);
  fillRect(canvas, left, bottom + 1, width, 1, outline);
  fillRect(canvas, left, top, width, bottom - top + 1, base);
  fillRect(canvas, left, top + 2, 1, bottom - top - 1, light);
  fillRect(canvas, right - 1, top + 2, 1, bottom - top - 1, dark);
  fillRect(canvas, left, top, width, 2, highlight);
  fillRect(canvas, left, top + 2, width, 1, dark); // under the cap
  fillRect(canvas, left, top - 1, width, 1, dark);
  // Grain, and the damp foot.
  fillRect(canvas, left + 2, top + 5, 1, 3, dark);
  fillRect(canvas, left + 1, bottom, width - 1, 1, dark);
}

function fencePiece(north: boolean, east: boolean, south: boolean, west: boolean): PixelCanvas {
  const canvas = createPixelCanvas(TILE_PX, TILE_PX);
  if (west) paintRailH(canvas, 0, POST.left - 1);
  if (east) paintRailH(canvas, POST.left + POST.width + 1, TILE_PX);
  if (north) paintRailV(canvas, 0, POST.top - 1);
  if (south) paintRailV(canvas, POST.bottom + 1, TILE_PX);
  paintPost(canvas);
  return canvas;
}

/** The mailbox with a letter in it: drawn over the usual one (see `render/MailboxFlag`). */
export const MAILBOX_FULL_KEY = 'mailbox_full';

/**
 * 16×24: a red mailbox on a wooden post. Its yellow flag is down against its side; up once
 * there is a letter in it, which peeks out of the slot.
 */
function mailbox(hasLetter: boolean): PixelCanvas {
  const canvas = createPixelCanvas(TILE_PX, TILE_PX + 8);
  const { body, dark, light, flag } = PALETTE.mailbox;
  const rng = createRng(hashString('mailbox'));
  upright(canvas, 6, 12, 3, 12, PALETTE.bark, rng);
  fillRect(canvas, 6, 12, 3, 1, PALETTE.bark.outline);
  // A round-topped tin box: bright along the curve of its lid, darker towards its foot.
  fillRect(canvas, 4, 3, 8, 1, light);
  fillRect(canvas, 3, 4, 10, 1, light);
  fillRect(canvas, 2, 5, 12, 6, body);
  fillRect(canvas, 2, 5, 11, 1, light);
  fillRect(canvas, 2, 10, 12, 1, dark);
  fillRect(canvas, 13, 5, 1, 6, dark);
  fillRect(canvas, 5, 4, 4, 1, PALETTE.roof.highlight);
  // Its little door, with a brass knob.
  fillRect(canvas, 7, 5, 1, 5, dark);
  setPixel(canvas, 6, 7, PALETTE.gold.light);
  rimAround(canvas);
  if (hasLetter) {
    fillRect(canvas, 2, 5, 5, 4, PALETTE.wall.outline);
    fillRect(canvas, 1, 4, 5, 4, PALETTE.foam.bright);
    fillRect(canvas, 1, 7, 5, 1, PALETTE.foam.soft);
    setPixel(canvas, 4, 5, PALETTE.paper.seal);
    fillRect(canvas, 11, 1, 1, 6, PALETTE.wall.outline);
    fillRect(canvas, 12, 0, 3, 3, flag);
    fillRect(canvas, 12, 3, 3, 1, PALETTE.gold.dark);
  } else {
    // The flag, down against its side.
    fillRect(canvas, 9, 8, 3, 1, PALETTE.wall.outline);
    fillRect(canvas, 9, 6, 2, 2, flag);
    setPixel(canvas, 10, 7, PALETTE.gold.dark);
  }
  return canvas;
}

export function paintStructureSprites(): SpriteSource[] {
  const sources: SpriteSource[] = [];
  for (let mask = 0; mask < 16; mask++) {
    const [north, east, south, west] = [1, 2, 4, 8].map((bit) => (mask & bit) !== 0) as [
      boolean,
      boolean,
      boolean,
      boolean,
    ];
    sources.push({
      key: fenceSpriteKey(north, east, south, west),
      frames: [fencePiece(north, east, south, west)],
    });
  }
  sources.push({ key: 'mailbox', frames: [mailbox(false)] });
  sources.push({ key: MAILBOX_FULL_KEY, frames: [mailbox(true)] });
  return sources;
}
