// The flowers round the village square: a stone-edged bed two tiles wide, and a big terracotta pot.
// Painted as in summer; `seasonColours` turns the year by exact colours (`BED_FLOWERS`): tulips in
// spring, chrysanthemums in autumn, evergreens with red berries under the snow in winter.
import { createRng, hashString, type Rng } from '@/shared/engine/random';
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  hexToRgba,
  setPixel,
  type PixelCanvas,
  type Rgba,
} from '@/shared/render/pixelCanvas';
import { paintLeafCrown, type Clump } from './foliage';
import { PALETTE } from './palette';

export const BED_KEYS = { bed: 'flower_bed', pot: 'big_pot' } as const;

/** The flowers' painted (summer) colours, each its own so the seasons can tell them apart. */
export const BED_FLOWERS = {
  first: '#ee5a6e',
  firstLight: '#ffb2ba',
  second: '#fac63a',
  secondLight: '#fff2aa',
  third: '#a878e4',
  thirdLight: '#dabcfa',
  /** The stones' lit top, where the snow lies in winter. */
  rimTop: '#f6eacc',
} as const;
const FLOWERS = [
  [BED_FLOWERS.first, BED_FLOWERS.firstLight],
  [BED_FLOWERS.second, BED_FLOWERS.secondLight],
  [BED_FLOWERS.third, BED_FLOWERS.thirdLight],
] as const;
/** A bloom: L lit, B the petals, S its shaded side (the leaves' dark), seen a little from above. */
const BLOOM = ['.LL.', 'LBBB', 'BBBS', '.BS.'] as const;

/** A flower head: round, lit from the top left. */
function flower(canvas: PixelCanvas, x: number, y: number, colour: number): void {
  const [base, light] = FLOWERS[colour % FLOWERS.length] ?? FLOWERS[0];
  const tones: Readonly<Record<string, Rgba>> = {
    L: hexToRgba(light),
    B: hexToRgba(base),
    S: PALETTE.leafy.outline,
  };
  BLOOM.forEach((row, dy) =>
    [...row].forEach((mark, dx) => {
      const tone = tones[mark];
      if (tone) setPixel(canvas, x + dx, y + dy, tone);
    }),
  );
}

function leaves(canvas: PixelCanvas, clumps: readonly Clump[]): void {
  paintLeafCrown(
    canvas,
    [...clumps],
    { cx: canvas.width / 2, cy: 8, rx: canvas.width * 0.6, ry: 8 },
    PALETTE.leafy,
  );
}

const BED = { width: 32, height: 24, rim: 8 } as const;

/** The bed's edge: blocks of the square's own honey stone, no two alike, rounding off at the ends. */
const BLOCKS = [5, 6, 4, 6, 5, 4] as const;
function rim(canvas: PixelCanvas): void {
  const { outline, dark, base } = PALETTE.path;
  const top = BED.height - BED.rim;
  const dip = (x: number): number => (x < 2 || x >= BED.width - 2 ? 1 : 0);
  for (let x = 0; x < BED.width; x++) {
    fillRect(canvas, x, top + dip(x), 1, BED.rim - dip(x) * 2, outline);
  }
  let x = 1;
  for (const width of BLOCKS) {
    for (let i = 0; i < width && x + i < BED.width - 1; i++) {
      const at = top + 1 + dip(x + i);
      const foot = BED.height - 2 - dip(x + i);
      fillRect(canvas, x + i, at, 1, foot - at + 1, base);
      fillRect(canvas, x + i, at, 1, 2, hexToRgba(BED_FLOWERS.rimTop));
      setPixel(canvas, x + i, foot, dark);
    }
    x += width + 1;
  }
}

function flowerBed(rng: Rng): PixelCanvas {
  const canvas = createPixelCanvas(BED.width, BED.height);
  const clumps: Clump[] = [];
  for (const [cy, step, from] of [
    [8, 5, 5],
    [13, 5, 3.5],
  ] as const) {
    for (let x = from; x <= BED.width - from + 0.5; x += step) {
      clumps.push({ cx: x, cy: cy + rng.range(-0.8, 0.8), r: 3.4 });
    }
  }
  leaves(canvas, clumps);
  rim(canvas);
  // Two rows of flowers, the front one between the back one's.
  for (let i = 0; i < 5; i++) flower(canvas, 3 + i * 6, 4 + (i % 2), i);
  for (let i = 0; i < 5; i++) flower(canvas, 1 + i * 6, 10 + ((i + 1) % 2), i + 2);
  return canvas;
}

const POT = { width: 16, height: 26 } as const;

function bigPot(rng: Rng): PixelCanvas {
  const canvas = createPixelCanvas(POT.width, POT.height);
  const { outline, dark, base, light, highlight } = PALETTE.terracotta;
  leaves(canvas, [
    { cx: 5, cy: 7, r: 3.6 },
    { cx: 10.5, cy: 6.5, r: 3.8 },
    { cx: 3.6, cy: 11, r: 3.2 },
    { cx: 8, cy: 10.5, r: 3.6 },
    { cx: 12.4, cy: 11, r: 3.2 },
  ]);
  // A wide lip over a body that narrows to its foot.
  fillRect(canvas, 1, 13, 14, 4, outline);
  fillRect(canvas, 2, 14, 12, 2, base);
  fillRect(canvas, 2, 14, 12, 1, hexToRgba(BED_FLOWERS.rimTop));
  fillRect(canvas, 2, 14, 1, 2, highlight);
  for (let y = 17; y < POT.height; y++) {
    const inset = 2 + Math.floor((y - 17) / 3);
    fillRect(canvas, inset, y, POT.width - inset * 2, 1, outline);
    if (y === POT.height - 1) continue;
    const inner = POT.width - inset * 2 - 2;
    fillRect(canvas, inset + 1, y, inner, 1, y === 17 ? dark : base);
    fillRect(canvas, inset + 1, y, 2, 1, light);
    fillRect(canvas, inset + inner - 1, y, 2, 1, dark);
  }
  const heads: readonly (readonly [x: number, y: number])[] = [
    [3, 4],
    [9, 3],
    [6, 8],
    [1, 9],
    [11, 9],
  ];
  heads.forEach(([x, y], i) => flower(canvas, x, y, i + rng.int(0, 2)));
  return canvas;
}

const VARIANTS = 2;

export function paintFlowerBedSprites(): SpriteSource[] {
  return [
    ...Array.from({ length: VARIANTS }, (_, i) => {
      const key = `${BED_KEYS.bed}.${String(i)}`;
      return { key, frames: [flowerBed(createRng(hashString(key)))] };
    }),
    ...Array.from({ length: VARIANTS }, (_, i) => {
      const key = `${BED_KEYS.pot}.${String(i)}`;
      return { key, frames: [bigPot(createRng(hashString(key)))] };
    }),
  ];
}
