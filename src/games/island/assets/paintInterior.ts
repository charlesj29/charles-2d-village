// Interior tiles (16×16): plank floor, walls and the doormat. A wall tile is
// drawn by what's below it (render/tileLayers.ts picks the piece): the upper
// back wall (striped wallpaper, sometimes a window), the lower back wall (wood
// panelling with a skirting board) or the dark top of a side/front wall.
import { createRng, hashString, type Rng } from '@/shared/engine/random';
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  hexToRgba,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';
import { fill, TILE_PX } from './paint';
import { PALETTE } from './palette';
import { dab, ROOM } from './roomTones';

export const WALL_PIECES = {
  upper: 'tile_wall_upper',
  lower: 'tile_wall_lower',
  top: 'tile_wall',
} as const;

/** The night sky in a window: laid over the glass of the window wall piece after dark. */
export const WINDOW_NIGHT_KEY = 'window_night';

const PLANK_HEIGHT = 4;

/** Long boards, each its own shade, with fine grain and a peg by the odd end. */
function floor(rng: Rng): PixelCanvas {
  const canvas = createPixelCanvas(TILE_PX, TILE_PX);
  const shades = ['#b07a48', '#a87242', '#b8824e', '#ab7645'].map((h) => hexToRgba(h));
  const grain = hexToRgba('#98653a');
  const gap = hexToRgba('#855430');
  const lit = hexToRgba('#c4905a');
  for (let row = 0; row < TILE_PX / PLANK_HEIGHT; row++) {
    const y = row * PLANK_HEIGHT;
    fillRect(canvas, 0, y, TILE_PX, PLANK_HEIGHT, shades[row] ?? grain);
    fillRect(canvas, 0, y + PLANK_HEIGHT - 1, TILE_PX, 1, gap);
    for (let n = rng.int(1, 2); n > 0; n--)
      fillRect(canvas, rng.int(0, 10), y, rng.int(3, 5), 1, lit);
    if (rng.chance(0.7))
      fillRect(canvas, rng.int(0, 11), y + rng.int(1, 2), rng.int(2, 5), 1, grain);
    if (rng.chance(0.45)) {
      const seam = rng.int(2, 13);
      fillRect(canvas, seam, y, 1, PLANK_HEIGHT - 1, gap);
      setPixel(canvas, seam + 1, y + 1, grain);
    }
  }
  return canvas;
}

const CURTAINS = {
  red: ['#8c2f38', '#b8434a', '#d97a6c'],
  green: ['#2c5a3c', '#3f7d50', '#74ab78'],
} as const;

/**
 * A window in an upper wall: oak round the glass, a deep sill, and curtains drawn back either side (or
 * none). The panes are always in the same place: the night sky is laid over them.
 */
export function paintWindow(canvas: PixelCanvas, curtains: keyof typeof CURTAINS | null): void {
  const wood = ROOM.oak;
  fillRect(canvas, 3, 4, 10, 10, wood.dark);
  fillRect(canvas, 3, 4, 10, 1, wood.light);
  fillRect(canvas, 4, 5, 8, 8, PALETTE.cabin.glass);
  fillRect(canvas, 7, 5, 2, 8, wood.dark);
  fillRect(canvas, 7, 5, 1, 8, wood.base);
  fillRect(canvas, 4, 8, 8, 1, wood.dark);
  for (const [x, y] of [[5, 6], [4, 7], [10, 6], [9, 7]] as const) setPixel(canvas, x, y, PALETTE.cabin.shine); // prettier-ignore
  fillRect(canvas, 2, 13, 12, 2, wood.light);
  fillRect(canvas, 2, 14, 12, 1, wood.dark);
  const [fold, cloth, sheen] = curtains ? CURTAINS[curtains].map((hex) => hexToRgba(hex)) : [];
  if (fold && cloth && sheen) {
    for (let y = 4; y < 13; y++) {
      const wide = y < 6 ? 3 : y < 9 ? 2 : 1 + (y > 10 ? 1 : 0);
      fillRect(canvas, 1, y, wide, 1, cloth);
      fillRect(canvas, 15 - wide, y, wide, 1, cloth);
      setPixel(canvas, 1, y, sheen);
      setPixel(canvas, 14, y, fold);
    }
    fillRect(canvas, 1, 3, 14, 1, wood.dark); // the rail
    for (const x of [1, 14]) setPixel(canvas, x, 9, PALETTE.gold.light); // the ties
  }
}

/** Papered in soft stripes with a small sprig here and there, under a wooden cornice. */
function upperWall(withWindow: boolean, sprigAt: number): PixelCanvas {
  const canvas = createPixelCanvas(TILE_PX, TILE_PX);
  const paper = PALETTE.wallpaper;
  const wood = ROOM.oak;
  fill(canvas, paper.base);
  for (let x = 2; x < TILE_PX; x += 8) {
    fillRect(canvas, x, 0, 4, TILE_PX, hexToRgba('#f5e9cd'));
    fillRect(canvas, x + 3, 0, 1, TILE_PX, paper.stripe);
  }
  fillRect(canvas, 0, 0, TILE_PX, 2, wood.dark); // the cornice, and its shade on the paper
  fillRect(canvas, 0, 1, TILE_PX, 1, wood.base);
  fillRect(canvas, 0, 2, TILE_PX, 1, paper.stripe);
  if (!withWindow) {
    const [leaf, bud] = ['#b9c08c', '#d99a84'].map((hex) => hexToRgba(hex));
    for (const [x, y] of [
      [3, sprigAt],
      [11, (sprigAt + 6) % 12],
    ] as const) {
      if (!leaf || !bud) continue;
      setPixel(canvas, x + 1, y + 3, bud);
      dab(canvas, [[x, y + 4], [x + 2, y + 4], [x + 1, y + 5]], leaf); // prettier-ignore
    }
    return canvas;
  }
  paintWindow(canvas, 'red');
  return canvas;
}

/** Just the window's panes (as `upperWall` lays them out), a deep night blue with a star or two. */
function windowNight(): PixelCanvas {
  const canvas = createPixelCanvas(TILE_PX, TILE_PX);
  const sky = {
    deep: hexToRgba('#1c2648'),
    high: hexToRgba('#2c3a66'),
    star: hexToRgba('#f4ecc0'),
  };
  fillRect(canvas, 4, 5, 3, 3, sky.high);
  fillRect(canvas, 9, 5, 3, 3, sky.high);
  fillRect(canvas, 4, 9, 3, 4, sky.deep);
  fillRect(canvas, 9, 9, 3, 4, sky.deep);
  setPixel(canvas, 5, 6, sky.star);
  setPixel(canvas, 10, 10, sky.star);
  return canvas;
}

/** Oak panelling: a rail along the top, two sunk panels, a skirting board. */
function lowerWall(): PixelCanvas {
  const canvas = createPixelCanvas(TILE_PX, TILE_PX);
  const wood = PALETTE.wainscot;
  const rail = ROOM.oak;
  fill(canvas, wood.base);
  fillRect(canvas, 0, 0, TILE_PX, 1, rail.highlight);
  fillRect(canvas, 0, 1, TILE_PX, 1, rail.light);
  fillRect(canvas, 0, 2, TILE_PX, 1, wood.dark);
  for (const x of [1, 9]) {
    fillRect(canvas, x, 4, 6, 8, hexToRgba('#7a5030'));
    fillRect(canvas, x, 4, 6, 1, wood.dark);
    fillRect(canvas, x, 4, 1, 8, wood.dark);
    fillRect(canvas, x + 1, 11, 5, 1, wood.light);
    fillRect(canvas, x + 5, 5, 1, 7, wood.light);
    setPixel(canvas, x + 2, 7, wood.base);
    setPixel(canvas, x + 3, 8, wood.base);
  }
  fillRect(canvas, 0, 13, TILE_PX, 3, wood.dark);
  fillRect(canvas, 0, 13, TILE_PX, 1, wood.light);
  return canvas;
}

function wallTop(rng: Rng): PixelCanvas {
  const canvas = createPixelCanvas(TILE_PX, TILE_PX);
  fill(canvas, PALETTE.wallTop.base);
  for (let i = 0; i < 4; i++)
    setPixel(canvas, rng.int(0, 15), rng.int(0, 15), PALETTE.wallTop.light);
  return canvas;
}

function doormat(rng: Rng): PixelCanvas {
  const canvas = floor(rng);
  const mat = PALETTE.doormat;
  fillRect(canvas, 2, 3, 12, 10, mat.dark);
  fillRect(canvas, 3, 4, 10, 8, mat.base);
  fillRect(canvas, 5, 6, 6, 4, mat.light);
  for (let x = 2; x < 14; x += 2) {
    setPixel(canvas, x, 2, mat.dark);
    setPixel(canvas, x, 13, mat.dark);
  }
  return canvas;
}

function variants(
  key: string,
  count: number,
  paint: (rng: Rng, i: number) => PixelCanvas,
): SpriteSource[] {
  return Array.from({ length: count }, (_, i) => {
    const variantKey = `${key}.${String(i)}`;
    return { key: variantKey, frames: [paint(createRng(hashString(variantKey)), i)] };
  });
}

export function paintInteriorSprites(): SpriteSource[] {
  return [
    ...variants('tile_floor', 3, (rng) => floor(rng)),
    // One window in every few wall tiles (variant 0 has one; the picker spreads them).
    ...variants(WALL_PIECES.upper, 3, (_rng, i) => upperWall(i === 0, i * 4)),
    ...variants(WALL_PIECES.lower, 1, () => lowerWall()),
    ...variants(WALL_PIECES.top, 2, (rng) => wallTop(rng)),
    ...variants('tile_doormat', 1, (rng) => doormat(rng)),
    { key: WINDOW_NIGHT_KEY, frames: [windowNight()] },
  ];
}
