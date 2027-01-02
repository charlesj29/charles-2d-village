// Back walls of rooms that aren't papered (see `core/world/wallStyle.ts`): the windmill's limewashed stone,
// the logs of a cabin. Each has the pieces the papered one has (paintInterior.ts): an upper wall, sometimes
// with a window, and a lower one that meets the floor.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  hexToRgba,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';
import type { WallStyle } from '../core/world/wallStyle';
import { fill, TILE_PX } from './paint';
import { paintWindow, WALL_PIECES } from './paintInterior';
import { PALETTE } from './palette';
import { dab, ROOM, rngFor } from './roomTones';

export interface WallPieces {
  readonly upper: string;
  readonly lower: string;
}

/** The sprites of a wall of that sort. */
export const wallPieces = (style: WallStyle = 'paper'): WallPieces =>
  style === 'paper'
    ? WALL_PIECES
    : { upper: `${WALL_PIECES.upper}_${style}`, lower: `${WALL_PIECES.lower}_${style}` };

const LIME = ['#d8c6a2', '#e6d7b6', '#f1e6cb', '#faf3e0'].map((hex) => hexToRgba(hex));
const [LIME_DARK, LIME_BASE, LIME_LIGHT, LIME_BRIGHT] = LIME;
const STONE = ROOM.hearth;
const PINE = PALETTE.heartwood;
const MOSS = ['#8c8f5a', '#a8a86e'].map((hex) => hexToRgba(hex));

/** Trowelled lime, uneven, with a bare stone showing here and there. */
function limed(c: PixelCanvas, piece: string, stones: number): void {
  const rng = rngFor(piece);
  if (!LIME_DARK || !LIME_BASE || !LIME_LIGHT || !LIME_BRIGHT) return;
  fill(c, LIME_LIGHT);
  for (let i = 0; i < 7; i++) {
    const [x, y] = [rng.int(0, 11), rng.int(0, 15)];
    fillRect(c, x, y, rng.int(3, 5), 1, rng.chance(0.5) ? LIME_BRIGHT : LIME_BASE);
  }
  for (let i = 0; i < stones; i++) {
    const [x, y] = [rng.int(1, 9), 3 + ((i * 7 + rng.int(0, 2)) % 9)];
    const width = rng.int(4, 6);
    fillRect(c, x, y, width, 3, LIME_DARK);
    fillRect(c, x, y, width - 1, 2, STONE.light);
    fillRect(c, x + 1, y, width - 3, 1, STONE.highlight);
  }
}

function limeUpper(variant: number): PixelCanvas {
  const c = createPixelCanvas(TILE_PX, TILE_PX);
  limed(c, `lime upper ${String(variant)}`, variant === 1 ? 1 : 0);
  // The ring beam the floor above lies on.
  fillRect(c, 0, 0, TILE_PX, 3, ROOM.walnut.base);
  fillRect(c, 0, 0, TILE_PX, 1, ROOM.walnut.light);
  fillRect(c, 0, 2, TILE_PX, 1, ROOM.walnut.dark);
  if (LIME_DARK) fillRect(c, 0, 3, TILE_PX, 1, LIME_DARK);
  if (variant === 0) paintWindow(c, null);
  return c;
}

/** The footing: lime above, field stones along the floor. */
function limeLower(variant: number): PixelCanvas {
  const c = createPixelCanvas(TILE_PX, TILE_PX);
  limed(c, `lime lower ${String(variant)}`, 1);
  const rng = rngFor(`lime footing ${String(variant)}`);
  fillRect(c, 0, 8, TILE_PX, 8, STONE.dark);
  for (const [y, shift] of [
    [9, 0],
    [12, 5],
  ] as const) {
    // prettier-ignore
    for (let x = -shift; x < TILE_PX; x += 8) {
      const tone = rng.pick([STONE.base, STONE.light, STONE.base]);
      fillRect(c, x, y, 7, 2, tone);
      fillRect(c, x + 1, y, 4, 1, STONE.highlight);
    }
  }
  const [moss, mossLit] = MOSS;
  if (moss && mossLit && variant === 1) dab(c, [[2, 14], [3, 15], [4, 14]], moss); // prettier-ignore
  fillRect(c, 0, 15, TILE_PX, 1, STONE.outline);
  return c;
}

const LOG_HEIGHT = 5;
/** Logs lying one on another, pale chinking between them. */
function logs(c: PixelCanvas, piece: string, from: number): void {
  const rng = rngFor(piece);
  for (let y = from; y < TILE_PX; y += LOG_HEIGHT) {
    fillRect(c, 0, y, TILE_PX, LOG_HEIGHT, PINE.base);
    fillRect(c, 0, y, TILE_PX, 1, PINE.light);
    fillRect(c, rng.int(0, 9), y, rng.int(3, 6), 1, PINE.highlight);
    fillRect(c, 0, y + 3, TILE_PX, 1, PINE.dark);
    fillRect(c, 0, y + 4, TILE_PX, 1, hexToRgba('#6a452a'));
    for (let n = 0; n < 2; n++)
      fillRect(c, rng.int(0, 11), y + rng.int(1, 2), rng.int(2, 4), 1, PINE.dark);
    if (rng.chance(0.35)) {
      const x = rng.int(2, 12);
      dab(c, [[x, y + 1], [x + 1, y + 2]], ROOM.oak.dark); // prettier-ignore
    }
  }
}

function logUpper(variant: number): PixelCanvas {
  const c = createPixelCanvas(TILE_PX, TILE_PX);
  logs(c, `log upper ${String(variant)}`, 1);
  fillRect(c, 0, 0, TILE_PX, 1, ROOM.walnut.dark);
  if (variant === 0) paintWindow(c, 'green');
  return c;
}

function logLower(variant: number): PixelCanvas {
  const c = createPixelCanvas(TILE_PX, TILE_PX);
  logs(c, `log lower ${String(variant)}`, 0);
  fillRect(c, 0, 13, TILE_PX, 3, ROOM.oak.dark);
  fillRect(c, 0, 13, TILE_PX, 1, ROOM.oak.light);
  setPixel(c, 3, 14, ROOM.oak.base);
  return c;
}

export function paintRoomWallSprites(): SpriteSource[] {
  const pieces = (
    style: WallStyle,
    upper: (variant: number) => PixelCanvas,
    lower: (variant: number) => PixelCanvas,
  ): SpriteSource[] => [
    // (Variant 0 has the window, as in the papered rooms: see `render/Sunbeams`.)
    ...[0, 1, 2].map((i) => ({
      key: `${wallPieces(style).upper}.${String(i)}`,
      frames: [upper(i)],
    })),
    ...[0, 1].map((i) => ({ key: `${wallPieces(style).lower}.${String(i)}`, frames: [lower(i)] })),
  ];
  return [...pieces('limewash', limeUpper, limeLower), ...pieces('logs', logUpper, logLower)];
}
