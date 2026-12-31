// The village inn, the Sleepy Fox (96×112 over a 6×3 footprint: the island's only two-storey house):
// a stone ground floor with an arched door and a big leaded window, a timber-framed floor jutting out
// over it, a steep plum roof with a gable at the front, and the sign with the sleeping fox on its
// iron bracket. Glass glows at night. Light from the top-left, like everything else.
import {
  createPixelCanvas,
  fillRect,
  hexToRgba,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';
import { stamp } from './paint';
import {
  O,
  paintedWall,
  roundWindow,
  shingleRows,
  stoneBase,
  stoneChimney,
  stoneWall,
  wallEdges,
  windowAt,
  type Box,
} from './paintHouseParts';
import {
  curtainsIn,
  door,
  doormat,
  eaveShadow,
  pottedPlant,
  shadeWall,
  tones,
  wallLantern,
} from './paintHouseTouches';
import { PALETTE } from './palette';

const WIDTH = 96;
const HEIGHT = 112;
/** Over the door's tile (the third), matching the registry's door. */
const DOOR_X = 40;
const DOOR_HEIGHT = 18;
const WALL_BOTTOM = HEIGHT - 7;
const BASE = { top: HEIGHT - 6, bottom: HEIGHT - 3 } as const;
const C = PALETTE.cottage;
const ROOF = PALETTE.plum;
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

const LOOK = {
  door: tones('#5c8a76', '#3f6b5a', '#28483e'),
  curtains: tones('#f0b06a', '#d88a4a', '#a85e2c'),
};
const IRON = hexToRgba('#2c2a30');
const SIGN = { board: hexToRgba('#2f4a42'), rim: PALETTE.gold.base } as const;

const RIDGE = { y: 24, left: 8, right: 87 } as const;
const EAVE = { y: 57, left: 1, right: 94 } as const;
const UPPER: Box = { left: 3, right: 92, top: 58, bottom: 79 };
const LOWER: Box = { left: 6, right: 89, top: 84, bottom: WALL_BOTTOM };
/** The gable at the front, right of the door: its top, its foot and half its width there. */
const GABLE = { x: 68, top: 21, foot: 61, half: 25 } as const;
/** How thick its slopes of shingles are. */
const SLOPE_PX = 7;

/** A dark timber, two pixels thick, lit along its top or left edge. */
function timber(c: PixelCanvas, x: number, y: number, width: number, height: number): void {
  fillRect(c, x, y, width, height, C.beamDark);
  if (width >= height) fillRect(c, x, y, width, 1, C.beam);
  else fillRect(c, x, y, 1, height, C.beam);
}

/** A slanting brace between two points, two pixels thick. */
function brace(c: PixelCanvas, x0: number, y0: number, x1: number, y1: number): void {
  const steps = Math.abs(y1 - y0);
  for (let i = 0; i <= steps; i++) {
    const x = Math.round(lerp(x0, x1, i / steps));
    const y = y0 + Math.sign(y1 - y0) * i;
    setPixel(c, x, y, C.beam);
    setPixel(c, x + 1, y, C.beamDark);
  }
}

/** The timbered gable: plaster and beams between two slopes of shingles, a round window at the top. */
function gable(c: PixelCanvas): void {
  const { x: cx, top, foot, half } = GABLE;
  const halfAt = (y: number): number => Math.round(((y - top) / (foot - top)) * half);
  for (let y = top; y <= foot; y++) {
    const w = halfAt(y);
    for (let x = cx - w; x <= cx + w; x++) {
      const inside = w - Math.abs(x - cx); // px in from the slope's outer edge
      if (inside === 0) setPixel(c, x, y, ROOF.outline);
      else if (inside < SLOPE_PX) {
        // Courses run down the slope; the left one is lit, the right one in shade.
        const course = (y + Math.abs(x - cx)) % 5;
        const lit = x < cx;
        const tone = inside === 1 ? 'light' : course === 4 ? 'dark' : lit ? 'base' : 'dark';
        setPixel(c, x, y, tone === 'light' ? (lit ? ROOF.light : ROOF.base) : ROOF[tone]);
      } else if (inside === SLOPE_PX) setPixel(c, x, y, ROOF.outline);
      else setPixel(c, x, y, (x * 5 + y * 11) % 37 === 0 ? C.plaster : C.plasterLight);
    }
  }
  setPixel(c, cx, top - 1, ROOF.outline);
  // The shadow of the slopes on the plaster.
  for (let y = top; y <= foot; y++) {
    const w = halfAt(y) - SLOPE_PX - 1;
    if (w < 1) continue;
    for (const d of [w, w - 1]) setPixel(c, cx - d, y, C.plaster);
  }
  // Beams: across at two heights, a king post between them, braces either side.
  const across = (y: number): void => {
    const w = halfAt(y) - SLOPE_PX - 1;
    timber(c, cx - w, y, w * 2 + 1, 2);
  };
  across(50);
  timber(c, cx - 1, 51, 2, 9);
  brace(c, cx - 4, 52, cx - 11, 59);
  brace(c, cx + 3, 52, cx + 10, 59);
  roundWindow(c, cx, 43, 4);
}

/** The timber-framed floor upstairs: posts, corner braces, three guest-room windows with flowers. */
function upstairs(c: PixelCanvas): void {
  const { left, right, top, bottom } = UPPER;
  paintedWall(c, UPPER, C.plasterLight, C.plaster);
  wallEdges(c, UPPER);
  shadeWall(c, UPPER);
  for (const x of [left, 22, 42, 52, 82, right - 1]) timber(c, x, top, 2, bottom - top + 1);
  brace(c, left + 2, top + 9, left + 8, top + 1);
  brace(c, right - 3, top + 9, right - 8, top + 2);
  for (const x of [8, 28, 62]) {
    windowAt(c, x, 64, 9, { flowers: true, curtains: LOOK.curtains });
  }
  // The beam it all rests on, its joists poking out over the ground floor.
  fillRect(c, left - 1, 79, right - left + 3, 5, O);
  fillRect(c, left, 80, right - left + 1, 1, C.beam);
  fillRect(c, left, 81, right - left + 1, 2, C.beamDark);
  for (let x = left + 2; x < right - 1; x += 6) {
    fillRect(c, x, 82, 3, 3, O);
    setPixel(c, x + 1, 83, C.beam);
  }
}

/** The big window of the tap room, leaded in small panes, a candle on its sill. */
function bigWindow(c: PixelCanvas, box: Box): void {
  const w = box.right - box.left + 1;
  const h = box.bottom - box.top + 1;
  fillRect(c, box.left - 1, box.top - 1, w + 2, h + 2, O);
  fillRect(c, box.left, box.top, w, h, PALETTE.cabin.glass);
  curtainsIn(c, box.left, box.top, w, h, LOOK.curtains);
  for (let x = box.left + 6; x < box.right; x += 7) fillRect(c, x, box.top, 1, h, C.frame);
  fillRect(c, box.left, box.top, w, 1, C.frame);
  fillRect(c, box.left, box.top + 5, w, 1, C.frame);
  setPixel(c, box.left + 8, box.top + 2, PALETTE.cabin.shine);
  setPixel(c, box.left + 9, box.top + 2, PALETTE.cabin.shine);
  setPixel(c, box.left + 8, box.top + 3, PALETTE.cabin.shine);
  fillRect(c, box.left - 2, box.bottom + 1, w + 4, 2, C.stoneLight);
  fillRect(c, box.left - 2, box.bottom + 3, w + 4, 1, C.stoneDark);
}

/** The sign: a fox curled up asleep, its tail round it, on a dark green board under its bracket. */
function sign(c: PixelCanvas, x: number, y: number): void {
  fillRect(c, x - 1, y - 3, 19, 1, IRON);
  setPixel(c, x + 17, y - 4, IRON);
  for (const dx of [2, 13]) fillRect(c, x + dx, y - 2, 1, 2, IRON);
  fillRect(c, x, y, 16, 13, O);
  fillRect(c, x + 1, y + 1, 14, 11, SIGN.rim);
  fillRect(c, x + 2, y + 2, 12, 9, SIGN.board);
  stamp(
    c,
    x + 2,
    y + 3,
    [
      '.d.d........',
      '.fff.ffff...',
      'ffffffffff..',
      'wkffffffffd.',
      '.wwfddffffd.',
      '..wwwwwffd..',
    ],
    {
      f: hexToRgba('#e88a3c'),
      d: hexToRgba('#b45c22'),
      w: hexToRgba('#fff0d8'),
      k: O,
    },
  );
}

export function inn(): {
  canvas: PixelCanvas;
  chimneyTop: { x: number; y: number };
  door: { x: number; top: number; bottom: number };
} {
  const c = createPixelCanvas(WIDTH, HEIGHT);
  const chimneyTop = stoneChimney(c, 17, 8, 26);
  shingleRows(
    c,
    RIDGE.y,
    EAVE.y,
    (y) => {
      const t = (y - RIDGE.y) / (EAVE.y - RIDGE.y);
      return [
        Math.round(lerp(RIDGE.left, EAVE.left, t)),
        Math.round(lerp(RIDGE.right, EAVE.right, t)),
      ];
    },
    ROOF,
    true,
  );
  fillRect(c, RIDGE.left, RIDGE.y - 1, RIDGE.right - RIDGE.left + 1, 1, ROOF.highlight);
  upstairs(c);
  gable(c);
  stoneWall(c, LOWER);
  wallEdges(c, LOWER);
  shadeWall(c, LOWER);
  eaveShadow(c, LOWER.left, LOWER.right, 84, 3);
  for (let x = UPPER.left + 2; x < UPPER.right - 1; x += 6) {
    fillRect(c, x, 82, 3, 3, O);
    setPixel(c, x + 1, 83, C.beam);
  }
  door(c, DOOR_X, BASE.top, LOOK.door, 'arched', DOOR_HEIGHT);
  bigWindow(c, { left: 56, right: 82, top: 88, bottom: 99 });
  sign(c, 11, 88);
  wallLantern(c, 28, 92);
  wallLantern(c, 49, 92);
  pottedPlant(c, 28, WALL_BOTTOM, PALETTE.flowers.white.petal);
  pottedPlant(c, 48, WALL_BOTTOM, PALETTE.flowers.red.petal);
  stoneBase(c, 5, 90, BASE.top, BASE.bottom, DOOR_X);
  doormat(c, DOOR_X, BASE.top);
  return {
    canvas: c,
    chimneyTop,
    door: { x: DOOR_X, top: BASE.top - DOOR_HEIGHT, bottom: BASE.top },
  };
}
