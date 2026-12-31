// The cottage cat, curled up asleep by the fire: a round ginger loaf with its
// head tucked in on the left and its tail wrapped round the front, drawn from
// soft shapes, lit and outlined like the rabbits. The strip is one
// slow loop: two gentle breaths, with a twitch of the tail tip in the second.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import { hexToRgba, type Rgba } from '@/shared/render/pixelCanvas';
import { paintCreature } from './paintCreature';
import { capsule, ellipse, outline, put, softGrid, type SoftGrid } from './softShapes';

export const SLEEPING_CAT_KEY = 'cat_sleeping';
/** How full the breath is in each frame (0 out, 2 in); the tail twitches in two frames. */
const BREATHS = [0, 1, 2, 2, 1, 0, 0, 1, 2, 2, 1, 0] as const;
const TWITCH_FRAMES: ReadonlySet<number> = new Set([9, 10]);
export const SLEEPING_CAT_FRAME_COUNT = BREATHS.length;

const SIZE = 16;
/** Lays an outlined layer over the picture, so each part keeps its own outline. */
function stack(base: SoftGrid, top: SoftGrid): void {
  top.cells.forEach((row, y) => {
    row.forEach((l, x) => {
      if (l !== '.') put(base, x, y, l);
    });
  });
}

function layer(draw: (g: SoftGrid) => void): SoftGrid {
  const g = softGrid(SIZE, SIZE);
  draw(g);
  outline(g);
  return g;
}

function sleepingCat(breath: number, twitch: boolean): SoftGrid {
  const rise = breath * 0.3;
  const g = layer((body) => {
    ellipse(body, 9.2, 11 - rise, 5.2, 3.7 + rise, 'g', 'd'); // the curled body
    // Tabby stripes over the back.
    for (const x of [8.4, 10.6, 12.6]) capsule(body, x, 7.8 - rise, x + 0.6, 9.8 - rise, 0.5, 'd');
  });
  // The tail wraps round the front; its tip lifts in a twitch.
  stack(
    g,
    layer((tail) => {
      capsule(tail, 13.6, 12.6, 11, 13.8, 0.8, 'g');
      capsule(tail, 11, 13.8, 7.6, 13.8, 0.8, 'g');
      capsule(tail, 7.6, 13.8, twitch ? 6.6 : 6.4, twitch ? 12.4 : 13.6, 0.8, 'l');
      put(tail, 11, 14, 'd');
      put(tail, 9, 14, 'd');
    }),
  );
  // The head, facing us, resting on its paws: ears up, eyes shut.
  stack(
    g,
    layer((head) => {
      capsule(head, 2.6, 9, 2, 7.6, 0.6, 'g'); // ears, pink inside
      capsule(head, 6.4, 9, 7, 7.6, 0.6, 'g');
      put(head, 3, 9, 'p');
      put(head, 6, 9, 'p');
      ellipse(head, 4.5, 10.9, 3.5, 2.7, 'g', 'd');
      for (const x of [4, 5]) put(head, x, 9, 'd'); // a stripe on the brow
      for (const x of [3, 4, 5, 6]) put(head, x, 12, 'c'); // muzzle and chin
      for (const x of [4, 5]) put(head, x, 13, 'c');
      for (const x of [4, 5]) put(head, x, 12, 'n');
      for (const x of [2, 3, 6, 7]) put(head, x, 11, 'z'); // soft closed lids
    }),
  );
  return g;
}

const COAT: Readonly<Record<string, Rgba>> = {
  g: hexToRgba('#e8954a'),
  l: hexToRgba('#fbe3c0'),
  d: hexToRgba('#bd672c'),
  c: hexToRgba('#fdeacb'),
  n: hexToRgba('#e98e8e'),
  p: hexToRgba('#f2a89c'),
};

export function paintCatSprites(): SpriteSource[] {
  return [
    {
      key: SLEEPING_CAT_KEY,
      frames: BREATHS.map((breath, i) =>
        paintCreature(sleepingCat(breath, TWITCH_FRAMES.has(i)), COAT),
      ),
    },
  ];
}
