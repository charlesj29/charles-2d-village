// What hangs on the bakery's walls: the chalkboard with the day's prices, and the rail of copper pans.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  hexToRgba,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';
import { fillShape, insideEllipse, stamp } from './paint';
import { dab, ROOM, rngFor } from './roomTones';
import { board, rimAround, upright } from './timber';

const { oak, linen, iron } = ROOM;
const RED = hexToRgba('#c04a4c');

/** 32×32 over the 2×1 wall tiles: a chalkboard: a loaf, the day's prices, a cup of tea, a heart. */
function menuBoard(): PixelCanvas {
  const c = createPixelCanvas(32, 32);
  const rng = rngFor('menu board');
  const chalk = { w: linen.highlight, s: hexToRgba('#b9c6b6') } as const;
  fillRect(c, 4, 6, 24, 17, hexToRgba('#2f463d'));
  // Where yesterday's prices were wiped off.
  for (const [x, y] of [
    [8, 12],
    [20, 18],
  ] as const) {
    // prettier-ignore
    fillShape(c, (px, py) => insideEllipse(px, py, x, y, 6, 3) && (px + py) % 2 === 0, hexToRgba('#3a5348')); // prettier-ignore
  }
  board(c, 2, 4, 28, 2, oak, rng);
  board(c, 2, 23, 28, 2, oak, rng);
  for (const x of [2, 28]) upright(c, x, 4, 2, 21, oak, rng);
  // prettier-ignore
  stamp(c, 6, 8, ['.www.', 'w.w.w', 'w...w', 'wwwww'], chalk);
  stamp(c, 13, 8, ['ww.www.w.www'], chalk);
  stamp(c, 13, 10, ['sssss.sss'], chalk);
  for (const [y, length] of [
    [14, 8],
    [17, 10],
    [20, 7],
  ] as const) {
    // prettier-ignore
    for (let x = 0; x < length; x++) if (x % 4 !== 3) setPixel(c, 6 + x, y, chalk.s);
    fillRect(c, 17, y, 2, 1, hexToRgba('#f2cb58'));
  }
  // prettier-ignore
  stamp(c, 21, 13, ['.s.s.', 's.s..', 'wwww.', 'w..ww', 'w..w.', '.ww..'], chalk);
  stamp(c, 23, 20, ['r.r', 'rrr', '.r.'], { r: hexToRgba('#ee8a86') });
  // The ledge: a stub of chalk and the cloth.
  fillRect(c, 7, 22, 3, 1, linen.highlight);
  fillRect(c, 20, 22, 4, 1, RED);
  rimAround(c);
  return c;
}

/** A copper pan hanging by its handle, polished so the light runs round it. */
function pan(c: PixelCanvas, cx: number, r: number, drop: number): void {
  const copper = ROOM.clay;
  fillRect(c, cx - 1, 6, 2, drop + 2, iron.base);
  setPixel(c, cx - 1, 6, iron.highlight);
  const cy = 7 + drop + r;
  const inside = (x: number, y: number, grow: number): boolean =>
    insideEllipse(x, y, cx, cy, r + grow, r + grow);
  fillShape(c, (x, y) => inside(x, y, 0), copper.dark);
  fillShape(c, (x, y) => inside(x, y, 0) && insideEllipse(x, y, cx - 1, cy - 1, r, r), copper.base);
  fillShape(c, (x, y) => insideEllipse(x, y, cx, cy, r - 1.6, r - 1.6), copper.light);
  fillShape(c, (x, y) => insideEllipse(x, y, cx + 0.8, cy + 0.8, r - 2.2, r - 2.2), copper.base);
  dab(c, [[cx - 2, cy - r + 1], [cx - 3, cy - r + 2], [cx - 1, cy - r + 1]], copper.highlight); // prettier-ignore
}

/** 32×28 over the 2×1 wall tiles: copper pans, a bunch of herbs and a whisk hung from a rail. */
function copperPans(): PixelCanvas {
  const c = createPixelCanvas(32, 28);
  board(c, 1, 4, 30, 2, oak, rngFor('pan rail'));
  pan(c, 6, 5, 3);
  pan(c, 16, 4, 2);
  // Herbs drying, tied with red thread.
  // prettier-ignore
  stamp(c, 21, 6, ['.g.', '.g.', 'rrr', 'lgd', 'lggd', 'lgdg', '.lgd', '.gd.', '..g.'], {
    g: ROOM.leaf.base,
    l: ROOM.leaf.light,
    d: ROOM.leaf.dark,
    r: RED,
  });
  // The whisk.
  fillRect(c, 27, 6, 2, 6, oak.light);
  fillRect(c, 28, 6, 1, 6, oak.dark);
  // prettier-ignore
  stamp(c, 25, 12, ['..w..', '.www.', 'w.w.w', 'w.w.w', 'w.w.w', '.www.'], { w: iron.highlight });
  rimAround(c);
  return c;
}

export function paintBakeryWallSprites(): SpriteSource[] {
  return [
    { key: 'menu_board', frames: [menuBoard()] },
    { key: 'copper_pans', frames: [copperPans()] },
  ];
}
