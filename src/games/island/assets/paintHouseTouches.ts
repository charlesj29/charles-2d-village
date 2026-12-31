// What gives the village houses their character, beyond walls and a roof: light and depth (the
// roof's shadow on the wall, walls darker low down and on the shaded side), a door of each house's
// own colour and shape, curtains in the windows, and a few lived-in things at the doorstep (a mat,
// pots, a lantern whose glass glows at night like the windows, a rain barrel, churns, a
// chalkboard, roses). Light comes from the top-left.
import {
  fillRect,
  getPixel,
  hexToRgba,
  setPixel,
  type PixelCanvas,
  type Rgba,
} from '@/shared/render/pixelCanvas';
import { PALETTE } from './palette';

const O = PALETTE.wall.outline;
const BRASS = PALETTE.flowers.centerWarm;

interface Wall {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

/** Three tones of a colour (lit, middle, shaded). */
export interface Tones {
  readonly light: Rgba;
  readonly base: Rgba;
  readonly dark: Rgba;
}

export const tones = (light: string, base: string, dark: string): Tones => ({
  light: hexToRgba(light),
  base: hexToRgba(base),
  dark: hexToRgba(dark),
});

/** Darkens a pixel already painted (leaves empty pixels alone). */
function darken(c: PixelCanvas, x: number, y: number, factor: number): void {
  const [r, g, b, a] = getPixel(c, x, y);
  if (a === 0) return;
  setPixel(c, x, y, [Math.round(r * factor), Math.round(g * factor), Math.round(b * factor), a]);
}

/** Under the eave the roof's shadow falls deepest, fading over these rows. */
const EAVE_SHADE = [0.62, 0.74, 0.86] as const;
/** Low down the wall darkens towards the ground, and on its shaded (right) side. */
const FOOT_SHADE = [0.9, 0.82] as const;
const SIDE_SHADE = 0.9;
const SIDE_COLUMNS = 3;

/**
 * Light and depth on a wall (paint it before the windows and doors, so the glass keeps its
 * colour and still glows at night): the roof's shadow under the eave, the foot of the wall and
 * its right-hand side a little darker.
 */
export function shadeWall(c: PixelCanvas, wall: Wall, eaveRows: number = EAVE_SHADE.length): void {
  eaveShadow(c, wall.left, wall.right, wall.top, eaveRows);
  for (let x = wall.left; x <= wall.right; x++) {
    FOOT_SHADE.forEach((f, i) => darken(c, x, wall.bottom - FOOT_SHADE.length + 1 + i, f));
  }
  for (let y = wall.top + eaveRows; y <= wall.bottom - FOOT_SHADE.length; y++) {
    for (let i = 0; i < SIDE_COLUMNS; i++) darken(c, wall.right - i, y, SIDE_SHADE);
  }
}

/** The shadow something overhead (a roof, a beam, an awning) casts on the wall below it. */
export function eaveShadow(
  c: PixelCanvas,
  left: number,
  right: number,
  top: number,
  rows: number = EAVE_SHADE.length,
): void {
  for (let x = left; x <= right; x++) {
    for (let i = 0; i < rows; i++) {
      darken(c, x, top + i, EAVE_SHADE[i] ?? EAVE_SHADE[EAVE_SHADE.length - 1] ?? 1);
    }
  }
}

export type DoorShape = 'plank' | 'arched' | 'stable' | 'glazed';

const IRON = { light: hexToRgba('#7c7a86'), dark: hexToRgba('#2c2a30') };
const FRAME = tones('#c08a52', '#8a5a34', '#5a361d');

/** A door (12 wide) in a wooden frame, standing on `bottom`: boards, iron strap hinges, a brass handle. */
export function door(
  c: PixelCanvas,
  centerX: number,
  bottom: number,
  colour: Tones,
  shape: DoorShape = 'plank',
  height = 18,
): void {
  const left = centerX - 6;
  const right = left + 11;
  const top = bottom - height;
  fillRect(c, left - 3, top - 3, 18, height + 3, O);
  fillRect(c, left - 2, top - 2, 16, height + 2, FRAME.base);
  fillRect(c, left - 2, top - 2, 16, 1, FRAME.light);
  fillRect(c, left - 2, top - 1, 1, height + 1, FRAME.light);
  fillRect(c, right + 2, top - 1, 1, height + 1, FRAME.dark);
  fillRect(c, left - 1, top - 1, 14, height + 1, O);
  fillRect(c, left, top, 12, height, colour.base);
  // The boards: a dark joint, and the light along the edge beside it.
  for (const x of [left + 3, left + 6, left + 9]) {
    fillRect(c, x, top + 1, 1, height - 1, colour.dark);
  }
  fillRect(c, left + 4, top + 2, 1, 4, colour.light);
  fillRect(c, left + 7, top + height - 6, 1, 4, colour.light);
  fillRect(c, left, top, 12, 1, colour.light);
  fillRect(c, left, top, 1, height, colour.light);
  fillRect(c, right, top + 1, 1, height - 1, colour.dark);
  fillRect(c, left, bottom - 1, 12, 1, colour.dark);
  if (shape !== 'glazed') {
    for (const y of [top + 3, bottom - 4]) {
      fillRect(c, left, y, 5, 1, IRON.dark);
      setPixel(c, left + 5, y, IRON.light);
      setPixel(c, left + 1, y, IRON.light);
    }
  }
  if (shape === 'arched') {
    for (const [dx, dy] of [
      [0, 0],
      [1, 0],
      [2, 0],
      [0, 1],
      [0, 2],
      [1, 1],
    ] as const) {
      setPixel(c, left + dx, top + dy, O);
      setPixel(c, right - dx, top + dy, O);
    }
    // A brass knocker in the middle.
    fillRect(c, centerX - 1, top + 6, 2, 1, BRASS);
    fillRect(c, centerX - 1, top + 7, 2, 1, O);
  }
  if (shape === 'stable') {
    // Split across the middle, a ledge on the lower half.
    const split = top + Math.floor(height / 2) - 1;
    fillRect(c, left, split, 12, 1, O);
    fillRect(c, left, split + 1, 12, 1, colour.light);
  }
  if (shape === 'glazed') {
    // A pane in the top half (glass glows at night like the windows), a panel below it.
    fillRect(c, left + 2, top + 2, 8, 6, O);
    fillRect(c, left + 3, top + 3, 6, 4, PALETTE.cabin.glass);
    setPixel(c, left + 4, top + 4, PALETTE.cabin.shine);
    setPixel(c, left + 5, top + 3, PALETTE.cabin.shine);
    const foot = bottom - 3;
    fillRect(c, left + 2, top + 10, 8, 1, colour.dark);
    fillRect(c, left + 2, top + 10, 1, foot - top - 10, colour.dark);
    fillRect(c, left + 3, foot, 7, 1, colour.light);
  }
  const handle = top + Math.floor(height / 2) + 1;
  setPixel(c, right - 2, handle, BRASS);
  setPixel(c, right - 2, handle + 1, hexToRgba('#a8741c'));
}

/** Curtains drawn back either side of a pane (inside the glass at x..x+w-1, y..y+h-1), tied low. */
export function curtainsIn(
  c: PixelCanvas,
  x: number,
  y: number,
  w: number,
  h: number,
  colour: Pick<Tones, 'base' | 'dark'>,
): void {
  const tie = y + Math.round(h * 0.6);
  for (let row = y; row < y + h; row++) {
    const reach = row === tie ? 1 : 2;
    for (let i = 0; i < reach; i++) {
      // The inner edge of each curtain is its fold, a shade darker.
      const fold = i === reach - 1 && reach > 1;
      setPixel(c, x + i, row, fold ? colour.dark : colour.base);
      setPixel(c, x + w - 1 - i, row, fold ? colour.dark : colour.base);
    }
  }
  // A rail across the top.
  fillRect(c, x, y, w, 1, colour.dark);
}

/** A bristly doormat on the step in front of a door. */
export function doormat(c: PixelCanvas, centerX: number, y: number): void {
  const mat = PALETTE.doormat;
  fillRect(c, centerX - 6, y, 12, 3, mat.dark);
  fillRect(c, centerX - 5, y, 10, 2, mat.base);
  for (let x = centerX - 5; x < centerX + 5; x += 2) setPixel(c, x, y, mat.light);
}

const POT = tones('#d88a5a', '#b4643a', '#7e4024');

/** A clay pot of flowers (or a round little bush) standing on `bottom`, 6 wide (its leaves 8). */
export function pottedPlant(
  c: PixelCanvas,
  x: number,
  bottom: number,
  bloom: Rgba | null = PALETTE.flowers.red.petal,
): void {
  fillRect(c, x, bottom - 3, 6, 4, O);
  fillRect(c, x + 1, bottom - 3, 4, 3, POT.base);
  fillRect(c, x + 1, bottom - 3, 1, 3, POT.light);
  fillRect(c, x + 4, bottom - 3, 1, 3, POT.dark);
  fillRect(c, x, bottom - 4, 6, 1, POT.light);
  setPixel(c, x + 5, bottom - 4, POT.dark);
  // The plant: a round mound of leaves, lit on the left, dotted with flowers.
  const leaf = PALETTE.oak;
  [6, 8, 8, 8, 6, 4].forEach((wide, i) => {
    const y = bottom - 5 - i;
    const from = x + 3 - wide / 2;
    fillRect(c, from, y, wide, 1, leaf.base);
    setPixel(c, from + wide - 1, y, leaf.dark);
    if (i === 0) fillRect(c, from + 1, y, wide - 1, 1, leaf.dark);
    if (i > 1) fillRect(c, from, y, 2, 1, leaf.light);
  });
  for (const [dx, dy] of [[1, 7], [4, 6], [3, 9]] as const) setPixel(c, x + dx, bottom - dy, leaf.dark); // prettier-ignore
  if (!bloom) return;
  for (const [dx, dy] of [[0, 8], [4, 8], [2, 6], [2, 10], [5, 6]] as const) setPixel(c, x + dx, bottom - dy, bloom); // prettier-ignore
}

/** A lantern on an iron bracket from the wall, its glass (glowing at night) hanging at x..x+2. */
export function wallLantern(c: PixelCanvas, x: number, y: number): void {
  fillRect(c, x - 1, y - 2, 5, 1, IRON.dark); // the bracket
  setPixel(c, x + 1, y - 1, IRON.dark);
  fillRect(c, x, y, 3, 1, IRON.light); // the cap, wider below
  fillRect(c, x - 1, y + 1, 5, 4, IRON.dark);
  fillRect(c, x, y + 1, 3, 3, PALETTE.cabin.glass);
  setPixel(c, x, y + 1, PALETTE.cabin.shine);
  fillRect(c, x, y + 5, 3, 1, IRON.dark);
}

const BARREL = tones('#a8784a', '#7c5430', '#523418');

/** A rain barrel (7 wide) standing on `bottom`, a downpipe from the eave at `pipeTop` into it. */
export function rainBarrel(c: PixelCanvas, x: number, bottom: number, pipeTop: number): void {
  const pipe = x + 3;
  const pipeColour = hexToRgba('#7a7c86');
  fillRect(c, pipe - 1, pipeTop, 3, bottom - 8 - pipeTop, O);
  fillRect(c, pipe, pipeTop, 1, bottom - 8 - pipeTop, pipeColour);
  fillRect(c, x, bottom - 8, 7, 9, O);
  fillRect(c, x + 1, bottom - 7, 5, 7, BARREL.base);
  fillRect(c, x + 1, bottom - 7, 1, 7, BARREL.light);
  fillRect(c, x + 5, bottom - 7, 1, 7, BARREL.dark);
  for (const y of [bottom - 6, bottom - 2]) fillRect(c, x + 1, y, 5, 1, PALETTE.cabin.stoneDark);
  fillRect(c, x + 1, bottom - 8, 5, 1, hexToRgba('#4a78a8')); // rainwater at the brim
}

/** A milk churn (5 wide), standing on `bottom`. */
export function milkChurn(c: PixelCanvas, x: number, bottom: number): void {
  const tin = tones('#e4e8ee', '#b4bcc8', '#7c8494');
  fillRect(c, x + 1, bottom - 9, 3, 1, O);
  fillRect(c, x, bottom - 8, 5, 9, O);
  fillRect(c, x + 1, bottom - 8, 3, 1, tin.base);
  fillRect(c, x + 1, bottom - 6, 3, 6, tin.base);
  fillRect(c, x + 1, bottom - 6, 1, 6, tin.light);
  fillRect(c, x + 3, bottom - 6, 1, 6, tin.dark);
  fillRect(c, x + 1, bottom - 3, 3, 1, tin.dark);
}

/** A shop's chalkboard on an A-frame (7 wide), a loaf and a price scribbled on it. */
export function chalkboard(c: PixelCanvas, x: number, bottom: number): void {
  const board = hexToRgba('#2e3a34');
  const chalk = hexToRgba('#eef0e6');
  const wood = PALETTE.dock;
  fillRect(c, x, bottom - 9, 7, 8, wood.dark);
  fillRect(c, x + 1, bottom - 8, 5, 6, board);
  fillRect(c, x + 2, bottom - 7, 3, 1, chalk);
  setPixel(c, x + 2, bottom - 5, chalk);
  setPixel(c, x + 4, bottom - 5, chalk);
  fillRect(c, x + 2, bottom - 4, 3, 1, hexToRgba('#9aa49c'));
  setPixel(c, x, bottom, wood.dark);
  setPixel(c, x + 6, bottom, wood.dark);
  setPixel(c, x, bottom - 1, wood.dark);
  setPixel(c, x + 6, bottom - 1, wood.dark);
}

/** A climbing rose up the wall from `bottom`, `height` tall, about 6 wide. */
export function climbingRose(c: PixelCanvas, x: number, bottom: number, height: number): void {
  const leaf = PALETTE.oak;
  const { red, white } = PALETTE.flowers;
  for (let y = bottom; y > bottom - height; y--) {
    const up = bottom - y;
    const sway = Math.round(Math.sin(up * 0.55) * 1.3);
    const wide = up > height - 3 ? 2 : up % 5 === 0 ? 5 : 4;
    fillRect(c, x + 1 + sway, y, wide, 1, up % 3 === 0 ? leaf.dark : leaf.base);
    if (up % 2 === 0) setPixel(c, x + 1 + sway, y, leaf.light);
  }
  for (let up = 2; up < height; up += 4) {
    const at = x + (up % 8 === 2 ? 1 : 4) + Math.round(Math.sin(up * 0.55));
    const bloom = up % 12 === 6 ? white : red;
    fillRect(c, at, bottom - up, 2, 1, bloom.petal);
    setPixel(c, at + 1, bottom - up + 1, bloom.shade);
  }
}

/** Ivy up a wall from its foot, thinning as it climbs (left edge at `x`). */
export function ivy(c: PixelCanvas, x: number, bottom: number, height: number): void {
  const leaf = PALETTE.oak;
  for (let up = 0; up < height; up++) {
    const wide = Math.max(1, Math.round(7 - (up / height) * 6 + Math.sin(up * 0.9) * 1.4));
    for (let i = 0; i < wide; i++) {
      const spot = (i * 5 + up * 3) % 7;
      if (spot === 6 && up > 3) continue;
      setPixel(c, x + i, bottom - up, spot < 2 ? leaf.light : spot < 5 ? leaf.base : leaf.dark);
    }
  }
}
