// Furniture for interiors. Sprites stand on the bottom of their footprint and may rise above it. Oak
// with grain, soft linen and wool, lit from the top-left like the village's things; the floor lamp's
// shade glows at night (paintLights). The fireplaces are in paintHearths.ts, the bookcases in
// paintBookcases.ts.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  hexToRgba,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';
import { fillShape, stamp } from './paint';
import { PALETTE } from './palette';
import { ROOM, rngFor } from './roomTones';
import { board, rimAround, upright } from './timber';

const RUG = { red: hexToRgba('#a8444a') } as const;

/** 32×40 over 2×2: an oak bed with a plump pillow and a patchwork quilt. */
function bed(): PixelCanvas {
  const c = createPixelCanvas(32, 40);
  const rng = rngFor('bed');
  // Headboard with a curved top and round knobs.
  fillShape(
    c,
    (x, y) => y >= 2 && y < 13 && x >= 2 && x <= 29 && y >= 4 - 3 * Math.cos((x - 15.5) / 9),
    ROOM.oak.base,
  );
  for (let x = 3; x < 29; x++) {
    const y = Math.ceil(Math.max(2, 4 - 3 * Math.cos((x - 15.5) / 9)));
    setPixel(c, x, y, ROOM.oak.highlight);
    setPixel(c, x, y + 1, ROOM.oak.light);
  }
  for (const x of [8, 15, 22]) fillRect(c, x, 4, 1, 8, ROOM.oak.dark);
  for (const x of [1, 28]) {
    upright(c, x, 3, 3, 36, ROOM.oak, rng);
    fillRect(c, x, 1, 3, 2, ROOM.oak.light);
    setPixel(c, x, 1, ROOM.oak.highlight);
  }
  // Sheets, a plump pillow with a dent, and the turned-down edge.
  fillRect(c, 4, 11, 24, 10, ROOM.linen.dark);
  fillShape(
    c,
    (x, y) => Math.pow(Math.abs(x - 15.5) / 10.5, 4) + Math.pow(Math.abs(y - 14) / 4, 4) <= 1,
    ROOM.linen.light,
  );
  fillRect(c, 7, 17, 18, 1, ROOM.linen.dark);
  for (const [x, y] of [
    [8, 16],
    [9, 16],
    [22, 16],
    [23, 15],
    [24, 14],
    [7, 12],
  ] as const)
    setPixel(c, x, y, ROOM.linen.dark);
  fillRect(c, 4, 19, 24, 3, ROOM.linen.base);
  fillRect(c, 4, 19, 24, 1, ROOM.linen.highlight);
  // A patchwork quilt: soft squares, each with its own cloth and stitching.
  const cloths = ['#b8434a', '#e0b070', '#5f8a72', '#d8785a', '#4f7596', '#ecd9b4'].map((h) =>
    hexToRgba(h),
  );
  for (let y = 22; y < 37; y++) {
    for (let x = 4; x < 28; x++) {
      const col = Math.floor((x - 4) / 6);
      const row = Math.floor((y - 22) / 5);
      const cloth = cloths[(col + row * 2 + (row === 2 ? 1 : 0)) % cloths.length] ?? RUG.red;
      const edge = (x - 4) % 6 === 0 || (y - 22) % 5 === 0;
      const by = (edge ? 0.8 : 1) * (x < 6 ? 1.08 : x > 25 ? 0.78 : 1) * (y > 35 ? 0.82 : 1);
      const p = (i: 0 | 1 | 2): number => Math.min(255, Math.round(cloth[i] * by));
      setPixel(c, x, y, [p(0), p(1), p(2), 255]);
      if (!edge && (x - 4) % 6 === 3 && (y - 22) % 5 === 2) setPixel(c, x, y, ROOM.linen.base);
    }
  }
  fillRect(c, 4, 22, 24, 1, ROOM.linen.dark);
  board(c, 3, 36, 26, 3, ROOM.oak, rng);
  rimAround(c);
  return c;
}

/** 32×24 over 2×1: an oak table with a linen runner and a jug of flowers. */
function table(): PixelCanvas {
  const c = createPixelCanvas(32, 24);
  const rng = rngFor('table');
  for (const x of [3, 26]) upright(c, x, 14, 3, 9, ROOM.oak, rng);
  fillRect(c, 6, 15, 20, 2, ROOM.oak.dark);
  for (let i = 0; i < 3; i++) board(c, 1, 5 + i * 3, 30, 3, ROOM.oak, rng);
  fillRect(c, 1, 13, 30, 1, ROOM.oak.base);
  fillRect(c, 1, 14, 30, 1, ROOM.oak.outline);
  // A linen runner with a jug of flowers (the ends stay clear: the tea things go there).
  fillRect(c, 11, 5, 10, 9, ROOM.linen.base);
  fillRect(c, 11, 5, 1, 9, ROOM.linen.light);
  for (const x of [12, 19]) for (let y = 5; y < 14; y += 2) setPixel(c, x, y, hexToRgba('#d0635e'));
  fillRect(c, 14, 6, 4, 5, hexToRgba('#4f7fa8'));
  fillRect(c, 14, 6, 1, 4, hexToRgba('#8fc0dc'));
  fillRect(c, 17, 7, 1, 4, hexToRgba('#355c80'));
  rimAround(c);
  // The posy, painted last so its petals stay bright.
  stamp(c, 12, 0, ['...r.w..', '.yrrwwy.', 'yygrgwyy', '.gwgrgg.', '..wgrr..', '...gg...'], {
    r: hexToRgba('#e0605a'),
    w: ROOM.linen.highlight,
    y: hexToRgba('#f2cb58'),
    g: ROOM.leaf.base,
  });
  return c;
}

/** 16×20: a chair with a slatted back and a red cushion. */
function chair(): PixelCanvas {
  const c = createPixelCanvas(16, 20);
  const oak = ROOM.oak;
  const rng = rngFor('chair');
  for (const x of [3, 11]) upright(c, x, 2, 2, 9, oak, rng);
  for (const x of [6, 9]) fillRect(c, x, 4, 1, 6, oak.base);
  board(c, 3, 1, 10, 3, oak, rng); // the top rail
  setPixel(c, 3, 1, oak.light);
  fillRect(c, 4, 7, 8, 1, oak.dark);
  for (const x of [3, 11]) upright(c, x, 13, 2, 6, oak, rng);
  fillRect(c, 5, 15, 6, 1, oak.dark); // the stretcher
  fillRect(c, 2, 12, 12, 2, oak.base); // the seat's edge
  fillRect(c, 2, 13, 12, 1, oak.dark);
  // The cushion.
  fillRect(c, 2, 9, 12, 3, hexToRgba('#b8434a'));
  fillRect(c, 3, 9, 10, 1, hexToRgba('#d97a6c'));
  fillRect(c, 2, 11, 12, 1, hexToRgba('#8c2f38'));
  rimAround(c);
  return c;
}

function rug(): PixelCanvas {
  const c = createPixelCanvas(48, 32);
  const wine = hexToRgba('#7a2f3c');
  const { red } = RUG;
  const deep = hexToRgba('#983b44');
  const sand = hexToRgba('#e6c391');
  const teal = hexToRgba('#3f7478');
  fillRect(c, 1, 2, 46, 28, wine);
  fillRect(c, 2, 3, 44, 26, sand);
  fillRect(c, 3, 4, 42, 24, wine);
  fillRect(c, 8, 8, 32, 16, sand);
  for (let y = 9; y < 23; y++)
    for (let x = 9; x < 39; x++) setPixel(c, x, y, (x + y) % 4 === 0 ? deep : red);
  const diamond = (cx: number, cy: number, size: number, colour: typeof wine, squash = 1): void =>
    fillShape(c, (x, y) => Math.abs(x - cx) * squash + Math.abs(y - cy) <= size, colour);
  for (let x = 6; x < 44; x += 5) for (const y of [6, 25]) diamond(x, y, 1, x % 2 ? teal : sand);
  for (let y = 11; y < 24; y += 5) for (const x of [5, 42]) diamond(x, y, 1, sand);
  diamond(23.5, 15.5, 6.5, sand, 0.55);
  diamond(23.5, 15.5, 5.2, teal, 0.55);
  diamond(23.5, 15.5, 3, sand, 0.6);
  diamond(23.5, 15.5, 1.5, red, 0.6);
  for (const x of [13, 34]) diamond(x, 15.5, 2, sand);
  for (const x of [13, 34]) diamond(x, 15.5, 0.6, teal);
  for (let x = 2; x < 47; x += 2)
    for (const y of [0, 1, 30, 31])
      setPixel(c, x, y, y === 0 || y === 31 ? hexToRgba('#c9a676') : sand);
  return c;
}

function plant(): PixelCanvas {
  const c = createPixelCanvas(16, 24);
  // Leaves (centre, half-length, half-width, lean), the back ones first.
  const leaves: readonly [number, number, number, number, number][] = [
    [7.5, 4.5, 3.6, 1.8, 1.57],
    [3.6, 7, 3.4, 1.8, 0.75],
    [11.6, 6.6, 3.4, 1.8, 2.4],
    [3.4, 11.6, 3, 1.6, 0.1],
    [12, 11.4, 3, 1.6, 3.05],
    [6, 10, 3, 1.8, 0.95],
    [9.6, 10.4, 3, 1.8, 2.1],
  ];
  fillRect(c, 7, 8, 2, 8, ROOM.leaf.dark);
  leaves.forEach(([cx, cy, long, wide, lean], n) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 1; x < 15; x++) {
        const dx = x - cx;
        const dy = y - cy;
        const along = (dx * Math.cos(lean) + dy * Math.sin(lean)) / long;
        const across = (dy * Math.cos(lean) - dx * Math.sin(lean)) / wide;
        const reach = Math.abs(across) + along * along;
        if (reach > 1.25) continue;
        const up = dy * 0.7 + dx * 0.3 < 0;
        const tone =
          reach > 0.95
            ? up
              ? ROOM.leaf.base
              : ROOM.leaf.outline
            : Math.abs(across) < 0.22
              ? ROOM.leaf.dark
              : up
                ? n > 2
                  ? ROOM.leaf.highlight
                  : ROOM.leaf.light
                : ROOM.leaf.base;
        setPixel(c, x, y, tone);
      }
    }
  });
  for (let y = 15; y < 23; y++) {
    const half = y < 17 ? 4.5 : 4.2 - (y - 17) * 0.28;
    for (let x = 0; x < 16; x++) {
      const at = (x - 7.5) / half;
      if (Math.abs(at) > 1) continue;
      setPixel(c, x, y, at < -0.55 ? ROOM.clay.light : at < 0.35 ? ROOM.clay.base : ROOM.clay.dark);
    }
  }
  fillRect(c, 4, 15, 5, 1, ROOM.clay.highlight);
  fillRect(c, 4, 17, 8, 1, ROOM.clay.dark);
  rimAround(c);
  return c;
}

/** 16×32: a reading lamp on a turned oak stand; the shade glows at night. */
function floorLamp(): PixelCanvas {
  const c = createPixelCanvas(16, 32);
  const oak = ROOM.oak;
  for (let y = 2; y < 11; y++) {
    const half = 3 + Math.floor((y - 1) / 3);
    fillRect(c, 8 - half, y, half * 2, 1, PALETTE.lampShade);
    setPixel(c, 7 + half, y, hexToRgba('#d8bf86'));
  }
  fillRect(c, 5, 2, 6, 1, PALETTE.thatch.dark);
  fillRect(c, 2, 11, 12, 1, PALETTE.thatch.dark);
  for (let x = 2; x < 14; x += 2) setPixel(c, x, 12, PALETTE.thatch.base); // the fringe
  fillRect(c, 7, 12, 2, 17, oak.base);
  fillRect(c, 7, 12, 1, 17, oak.light);
  for (const y of [15, 21, 26]) {
    fillRect(c, 6, y, 4, 1, oak.light);
    fillRect(c, 6, y + 1, 4, 1, oak.dark);
  }
  fillRect(c, 5, 28, 6, 1, oak.light);
  fillRect(c, 4, 29, 8, 2, oak.base);
  fillRect(c, 4, 30, 8, 1, oak.dark);
  rimAround(c);
  return c;
}

export function paintFurnitureSprites(): SpriteSource[] {
  return [
    { key: 'bed', frames: [bed()] },
    { key: 'table', frames: [table()] },
    { key: 'chair', frames: [chair()] },
    { key: 'rug', frames: [rug()] },
    { key: 'plant', frames: [plant()] },
    { key: 'floor_lamp', frames: [floorLamp()] },
  ];
}
