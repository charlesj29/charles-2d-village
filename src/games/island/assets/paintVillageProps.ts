// Village decorations: the well (`paintWell.ts`), haystacks, crates, lamp posts (their lantern
// glass glows at night, like windows) and vegetable-patch tiles.
import { createRng, hashString, type Rng } from '@/shared/engine/random';
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';
import { fillShape, insideEllipse, TILE_PX } from './paint';
import { paintWell } from './paintWell';
import { PALETTE } from './palette';
import { board, rimAround, upright } from './timber';

const rngFor = (key: string): Rng => createRng(hashString(key));

/** 16×20: a haystack, combed downwards, with loose straw round its foot. */
function haystack(): PixelCanvas {
  const canvas = createPixelCanvas(TILE_PX, TILE_PX + 4);
  const straw = PALETTE.thatch;
  // A broad foot under a round top.
  const inside = (x: number, y: number): boolean =>
    y <= 18 && Math.abs(x + 0.5 - 8) <= 6.9 * Math.sqrt(Math.min(1, (y - 0.4) / 11));
  for (let x = 1; x < 15; x++) {
    for (let y = 1; y < 19; y++) {
      if (!inside(x, y)) continue;
      const light = 0.8 - (x - 2) / 14 - (y - 5) / 40;
      // Straw hangs in short strokes, each row of them starting a little lower than the last one.
      const stroke = (y + ((x * 7) % 5)) % 5;
      const tone =
        stroke === 0
          ? light > 0.45
            ? straw.base
            : straw.dark
          : stroke === 1 && light > 0.3
            ? straw.highlight
            : light > 0.36
              ? straw.light
              : straw.base;
      setPixel(canvas, x, y, x > 11 && stroke < 3 ? straw.dark : tone);
    }
  }
  // Raggedy at the foot, and what fell off.
  for (const x of [3, 6, 7, 11, 13]) setPixel(canvas, x, 18, straw.dark);
  rimAround(canvas);
  for (const [x, y] of [
    [0, 18],
    [1, 19],
    [14, 19],
    [15, 18],
    [4, 19],
    [10, 19],
  ] as const) {
    setPixel(canvas, x, y, straw.light);
  }
  return canvas;
}

/** A wooden crate: boards in a nailed frame with a brace across, its lid lit from above. */
function crate(): PixelCanvas {
  const canvas = createPixelCanvas(TILE_PX, TILE_PX);
  const wood = PALETTE.dock;
  const rng = rngFor('crate');
  for (const y of [2, 4]) board(canvas, 2, y, 12, 2, { ...wood, base: wood.light }, rng);
  fillRect(canvas, 2, 6, 12, 9, wood.dark);
  for (const y of [8, 10, 12]) fillRect(canvas, 4, y, 8, 1, wood.outline);
  for (let i = 0; i < 6; i++) {
    setPixel(canvas, 4 + i, 13 - i, wood.light);
    setPixel(canvas, 5 + i, 13 - i, wood.base);
    setPixel(canvas, 6 + i, 13 - i, wood.outline);
  }
  board(canvas, 2, 6, 12, 2, wood, rng);
  board(canvas, 2, 13, 12, 2, wood, rng);
  upright(canvas, 2, 6, 2, 9, { ...wood, dark: wood.base }, rng);
  upright(canvas, 12, 6, 2, 9, wood, rng);
  for (const [x, y] of [
    [3, 7],
    [12, 7],
    [3, 13],
    [12, 13],
  ] as const) {
    setPixel(canvas, x, y, wood.outline);
  }
  rimAround(canvas);
  return canvas;
}

/** 16×32: an iron lantern on a wooden post set in stone; its glass lights up at night. */
function lampPost(): PixelCanvas {
  const canvas = createPixelCanvas(TILE_PX, TILE_PX * 2);
  const iron = PALETTE.charcoal;
  const { stone, stoneLight, stoneDark } = PALETTE.cottage;
  const { glass, shine } = PALETTE.cabin;
  upright(canvas, 7, 14, 3, 15, PALETTE.bark, rngFor('lamp_post'));
  fillRect(canvas, 7, 14, 3, 1, PALETTE.bark.outline);
  // The stone it stands in.
  fillRect(canvas, 5, 28, 7, 1, stoneLight);
  fillRect(canvas, 5, 29, 7, 1, stone);
  fillRect(canvas, 4, 30, 9, 1, stone);
  fillRect(canvas, 10, 29, 2, 2, stoneDark);
  // Curled brackets under the lantern.
  for (const x of [5, 11]) setPixel(canvas, x, 14, iron.light);
  fillRect(canvas, 5, 13, 7, 1, iron.base);
  // The lantern: a knob, a hipped cap, four panes, a foot.
  setPixel(canvas, 8, 0, iron.highlight);
  fillRect(canvas, 7, 1, 3, 1, iron.light);
  fillRect(canvas, 6, 2, 5, 1, iron.base);
  fillRect(canvas, 6, 2, 2, 1, iron.highlight);
  fillRect(canvas, 4, 3, 9, 1, iron.base);
  fillRect(canvas, 4, 3, 3, 1, iron.light);
  fillRect(canvas, 5, 4, 7, 9, iron.dark);
  fillRect(canvas, 6, 5, 5, 7, glass);
  fillRect(canvas, 8, 5, 1, 7, iron.dark);
  for (const [x, y] of [
    [6, 5],
    [6, 6],
    [9, 5],
    [7, 5],
  ] as const) {
    setPixel(canvas, x, y, shine);
  }
  rimAround(canvas);
  return canvas;
}

/** Soil in furrows with a row of crops (cabbages or leafy carrot tops). */
function crops(rng: Rng, cabbage: boolean): PixelCanvas {
  const canvas = createPixelCanvas(TILE_PX, TILE_PX);
  const soil = PALETTE.path;
  fillRect(canvas, 0, 0, TILE_PX, TILE_PX, soil.dark);
  for (const y of [3, 8, 13]) fillRect(canvas, 0, y, TILE_PX, 2, soil.outline);
  const leaf = PALETTE.leafy;
  for (const y of [2, 7, 12]) {
    for (const x of [3, 8, 13]) {
      const cx = x + rng.range(-0.5, 0.5);
      if (cabbage) {
        fillShape(
          canvas,
          (px, py) => insideEllipse(px, py, cx, y + 0.5, 2.2, 1.8),
          leaf.base,
          leaf.outline,
        );
        setPixel(canvas, Math.floor(cx) - 1, y - 1, leaf.highlight);
      } else {
        // A fan of carrot leaves over an orange shoulder.
        const x0 = Math.floor(cx);
        setPixel(canvas, x0 - 1, y - 2, leaf.light);
        setPixel(canvas, x0 + 1, y - 2, leaf.light);
        setPixel(canvas, x0, y - 2, leaf.highlight);
        setPixel(canvas, x0 - 1, y - 1, leaf.base);
        setPixel(canvas, x0, y - 1, leaf.light);
        setPixel(canvas, x0 + 1, y - 1, leaf.base);
        setPixel(canvas, x0, y, PALETTE.terracotta.light);
        setPixel(canvas, x0 + 1, y, PALETTE.terracotta.base);
      }
    }
  }
  return canvas;
}

export function paintVillagePropSprites(): SpriteSource[] {
  return [
    { key: 'well', frames: [paintWell()] },
    { key: 'haystack', frames: [haystack()] },
    { key: 'crate', frames: [crate()] },
    { key: 'lamp_post', frames: [lampPost()] },
    { key: 'crops.0', frames: [crops(createRng(hashString('crops.0')), true)] },
    { key: 'crops.1', frames: [crops(createRng(hashString('crops.1')), false)] },
  ];
}
