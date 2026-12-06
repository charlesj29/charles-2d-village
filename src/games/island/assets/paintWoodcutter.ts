// The lumberjack's things: his cabin by the forest (96×80 over a 6×3 footprint: log
// walls under a steep roof of dark cedar shakes, a stone chimney, a woodshed stacked
// with logs on its right), his chopping block, stumps to sit on, and what he carries:
// the axe (stuck in the block, raised or coming down), a bundle of logs, a log on the
// block. Light from the top-left, like everything else.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  hexToRgba,
  setPixel,
  type PixelCanvas,
  type Rgba,
} from '@/shared/render/pixelCanvas';
import { fillShape, insideEllipse } from './paint';
import { logWall, O, shingleRows, stoneBase, stoneChimney, windowAt } from './paintHouseParts';
import { door, doormat, shadeWall, tones } from './paintHouseTouches';
import { PALETTE } from './palette';

export const WOODCUTTER_KEYS = {
  block: 'chopping_block',
  stump: 'stump_seat',
  axeStuck: 'axe_stuck',
  axeRaised: 'axe_raised',
  axeDown: 'axe_down',
  bundle: 'log_bundle',
  billet: 'log_billet',
  chips: 'wood_chips',
} as const;

/** The dark cedar shakes of his roof. */
const SHAKES = {
  outline: hexToRgba('#2a1a10'),
  dark: hexToRgba('#4a3020'),
  base: hexToRgba('#6a4630'),
  light: hexToRgba('#8a6040'),
};
const SHED_DARK = hexToRgba('#2a1a10');
const SAW = { blade: hexToRgba('#b8bcc4'), teeth: hexToRgba('#8c8c94') };
/** The cabin's door (its middle, sprite pixels): on the footprint's third tile, like the registry's. */
const DOOR_X = 36;
const DOOR_HEIGHT = 18;

const C: Readonly<Record<string, Rgba>> = {
  o: hexToRgba('#3a2416'),
  m: hexToRgba('#8c8c94'), // axe head
  w: hexToRgba('#d8dce4'), // its edge
  h: hexToRgba('#7a4a28'), // handle
  d: hexToRgba('#6a4420'), // block rim
  a: hexToRgba('#d8b07a'), // cut wood
  A: hexToRgba('#b88a52'),
  b: hexToRgba('#5c3a1c'), // bark
  B: hexToRgba('#3a2410'),
  r: hexToRgba('#c8a868'), // rope
  u: hexToRgba('#e6cc98'), // a chip
};

function fromRows(rows: readonly string[]): PixelCanvas {
  const canvas = createPixelCanvas(rows[0]?.length ?? 0, rows.length);
  rows.forEach((row, y) => {
    [...row].forEach((letter, x) => {
      const color = C[letter];
      if (color) setPixel(canvas, x, y, color);
    });
  });
  return canvas;
}

// prettier-ignore
/** A wide round of oak on end, its top cut flat (16×16). */
const BLOCK = [
  '................', '................', '................', '................',
  '................', '................',
  '...oooooooooo...',
  '..oddddddddddo..',
  '.odaaaaaaaaaado.',
  '.odaAaaAAaaAado.',
  '.odaaaaaaaaaado.',
  '..oddddddddddo..',
  '..obbbbbbbbbbo..',
  '..obBbbBbbBbbo..',
  '..obbbbbbbbbbo..',
  '...oooooooooo...',
];
// prettier-ignore
/** The axe stuck in the block (drawn over it, the blade buried in the top). */
const AXE_STUCK = [
  '..ooo...',
  '.omwmo..',
  'ommwmo..',
  '.omoo...',
  '..oho...',
  '..oho...',
  '..oho...',
  '..ooo...',
];
// prettier-ignore
/** Raised over the shoulder, facing right: the hands hold the foot of the handle. */
const AXE_RAISED = [
  '..oooo..',
  '.ommmwo.',
  '.ommmo..',
  '..oho...',
  '..oho...',
  '..oho...',
  '..oho...',
  '..oho...',
  '..ooo...',
];
// prettier-ignore
/** Coming down, facing right: the handle out in front, the blade biting down. */
const AXE_DOWN = [
  '..........ooo.',
  'oooooooooomwmo',
  'ohhhhhhhhhmmmo',
  'oooooooooommo.',
  '..........oo..',
];
// prettier-ignore
/** Two logs tied with rope, carried under the arm. */
const BUNDLE = [
  'oooooooooooo',
  'obbbbrbbbbao',
  'obBbbrbbBbAo',
  'oooooooooooo',
  'obbbbrbbbbao',
  'obBbbrbbBbAo',
  'oooooooooooo',
];
// prettier-ignore
/** A log stood on the block, ready to split. */
const BILLET = ['.oooo.', 'oaaAAo', 'obbbbo', 'obBbbo', 'obbbbo', 'oooooo'];
// prettier-ignore
/** Chips flying off the block. */
const CHIPS = ['u....u.', '..u....', 'u...u.u'];

/** A stump to sit on: rings on top, roots at its foot (16×16). */
function stumpSeat(): PixelCanvas {
  const c = createPixelCanvas(16, 16);
  const bark = PALETTE.bark;
  const wood = PALETTE.heartwood;
  fillRect(c, 3, 6, 10, 8, bark.outline);
  fillRect(c, 4, 7, 8, 6, bark.base);
  fillRect(c, 4, 7, 2, 6, bark.light);
  fillRect(c, 10, 7, 2, 6, bark.dark);
  for (const [x, y] of [
    [1, 13],
    [2, 12],
    [13, 12],
    [14, 13],
    [6, 14],
    [9, 14],
  ] as const) {
    fillRect(c, x - 1, y - 1, 3, 3, bark.outline);
    setPixel(c, x, y, bark.base);
  }
  fillRect(c, 2, 13, 12, 2, bark.outline);
  fillRect(c, 3, 13, 10, 1, bark.base);
  fillShape(c, (x, y) => insideEllipse(x, y, 8, 6, 5.2, 3), bark.outline);
  fillShape(c, (x, y) => insideEllipse(x, y, 8, 6, 4.2, 2.1), wood.base);
  fillShape(c, (x, y) => insideEllipse(x, y, 8, 6, 2.6, 1.2), wood.light);
  setPixel(c, 8, 6, wood.dark);
  setPixel(c, 6, 6, wood.dark);
  return c;
}

function logEnd(c: PixelCanvas, x: number, y: number, r: number): void {
  const wood = PALETTE.heartwood;
  fillShape(c, (px, py) => insideEllipse(px, py, x, y, r + 0.6, r + 0.6), PALETTE.bark.outline);
  fillShape(c, (px, py) => insideEllipse(px, py, x, y, r, r), wood.base);
  fillShape(c, (px, py) => insideEllipse(px, py, x, y, r * 0.5, r * 0.5), wood.light);
  setPixel(c, Math.round(x), Math.round(y), wood.dark);
}

/** The woodshed on the right: a lean-to roof on two posts, stacked full of logs. */
function woodshed(c: PixelCanvas): void {
  const shed = { left: 64, right: 93 };
  for (let y = 40; y <= 47; y++) {
    const right = Math.round(88 + ((y - 40) / 7) * 6);
    const color = y === 40 ? SHAKES.light : y === 47 ? SHAKES.dark : SHAKES.base;
    fillRect(c, 60, y, right - 60, 1, color);
    setPixel(c, right, y, SHAKES.outline);
  }
  fillRect(c, 60, 39, 29, 1, SHAKES.outline);
  fillRect(c, 60, 48, 35, 1, SHAKES.outline);
  fillRect(c, shed.left, 49, shed.right - shed.left + 1, 25, SHED_DARK);
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 5; col++) {
      const x = shed.left + 4 + col * 6 + (row % 2) * 3;
      if (x > shed.right - 3) continue;
      logEnd(c, x, 70 - row * 5, 2.3);
    }
  }
  for (const x of [shed.left, shed.right - 1]) {
    fillRect(c, x - 1, 49, 3, 26, O);
    fillRect(c, x, 49, 1, 25, PALETTE.bark.light);
  }
}

/** Cushions of moss on the old shakes, mostly low down where the roof stays damp: [x, y, width]. */
const MOSS: readonly (readonly [x: number, y: number, width: number])[] = [
  [8, 38, 5],
  [20, 30, 4],
  [30, 21, 3],
  [36, 40, 6],
  [52, 34, 4],
  [57, 43, 5],
  [3, 44, 4],
];

/** Each cushion: a light top, the green, a dark underside. */
function moss(c: PixelCanvas): void {
  const green = PALETTE.moss;
  for (const [x, y, width] of MOSS) {
    fillRect(c, x + 1, y - 1, width - 2, 1, green.light);
    fillRect(c, x, y, width, 1, green.base);
    fillRect(c, x, y + 1, width, 1, green.dark);
    setPixel(c, x + 1, y, green.light);
  }
}

/** A weathered wooden door and green check curtains. */
const CABIN_LOOK = {
  door: tones('#a0703e', '#7a5028', '#523418'),
  curtains: tones('#9ccc84', '#6aa04e', '#477a34'),
};

export function woodcutterCabin(): {
  canvas: PixelCanvas;
  chimneyTop: { x: number; y: number };
  door: { x: number; top: number; bottom: number };
} {
  const c = createPixelCanvas(96, 80);
  woodshed(c);
  const chimneyTop = stoneChimney(c, 46, 8, 18);
  shingleRows(
    c,
    16,
    46,
    (y) => {
      const t = (y - 16) / 30;
      return [Math.round(16 - t * 15), Math.round(48 + t * 15)];
    },
    SHAKES,
    true,
  );
  fillRect(c, 16, 15, 33, 1, SHAKES.light);
  fillRect(c, 16, 14, 33, 1, SHAKES.outline);
  moss(c);
  const wall = { left: 3, right: 61, top: 47, bottom: 73 };
  logWall(c, wall);
  fillRect(c, wall.left - 1, wall.top, 1, wall.bottom - wall.top + 1, O);
  fillRect(c, wall.right + 1, wall.top, 1, wall.bottom - wall.top + 1, O);
  shadeWall(c, wall);
  windowAt(c, 12, 54, 9, { shutters: true, curtains: CABIN_LOOK.curtains });
  // A bucksaw on the wall.
  fillRect(c, 49, 54, 9, 1, PALETTE.bark.dark);
  fillRect(c, 49, 55, 1, 6, PALETTE.bark.dark);
  fillRect(c, 57, 55, 1, 6, PALETTE.bark.dark);
  fillRect(c, 49, 61, 9, 1, SAW.blade);
  for (let x = 50; x < 57; x += 2) setPixel(c, x, 62, SAW.teeth);
  door(c, DOOR_X, 74, CABIN_LOOK.door, 'plank', DOOR_HEIGHT);
  stoneBase(c, 2, 62, 74, 77, DOOR_X);
  doormat(c, DOOR_X, 74);
  return { canvas: c, chimneyTop, door: { x: DOOR_X, top: 74 - DOOR_HEIGHT, bottom: 74 } };
}

/** What he works with and carries (the cabin is painted with the houses: see paintHouses.ts). */
export function paintWoodcutterSprites(): SpriteSource[] {
  return [
    { key: WOODCUTTER_KEYS.block, frames: [fromRows(BLOCK)] },
    { key: WOODCUTTER_KEYS.stump, frames: [stumpSeat()] },
    { key: WOODCUTTER_KEYS.axeStuck, frames: [fromRows(AXE_STUCK)] },
    { key: WOODCUTTER_KEYS.axeRaised, frames: [fromRows(AXE_RAISED)] },
    { key: WOODCUTTER_KEYS.axeDown, frames: [fromRows(AXE_DOWN)] },
    { key: WOODCUTTER_KEYS.bundle, frames: [fromRows(BUNDLE)] },
    { key: WOODCUTTER_KEYS.billet, frames: [fromRows(BILLET)] },
    { key: WOODCUTTER_KEYS.chips, frames: [fromRows(CHIPS)] },
  ];
}
