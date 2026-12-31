// The tea house in the village (80×80 over a 5×3 footprint, like the village houses): cream
// walls with timber corners under a jade hipped roof, striped awnings over two curtained
// windows, a glazed door under a teacup sign, potted plants either side. Its terrace stools are
// here too (the tables are the doorstep tea's). Glass glows at night. Light from the top-left.
import {
  createPixelCanvas,
  fillRect,
  hexToRgba,
  setPixel,
  TRANSPARENT,
} from '@/shared/render/pixelCanvas';
import type { PixelCanvas } from '@/shared/render/pixelCanvas';
import { fillShape, insideEllipse } from './paint';
import { chimney, stoneBase } from './masonry';
import { O, paintedWall, wallEdges, windowAt } from './paintHouseParts';
import { awning } from './paintHouseShapes';
import { layRoof, ridgeTiles } from './roofing';
import { door, doormat, pottedPlant, shadeWall, tones } from './paintHouseTouches';
import { PALETTE } from './palette';

const SIZE = 80;
/** The front door is on the footprint's middle tile, matching the registry's door. */
const DOOR_X = 40;
const RIDGE = { y: 20, left: 18, right: 61 } as const;
const EAVE = { y: 44, left: 1, right: 78 } as const;
const WALL = { left: 4, right: 75, top: 45, bottom: 73 } as const;
const DOOR_HEIGHT = 17;
const WINDOW = { size: 12, top: 56, lefts: [11, 57] } as const;

/** The awnings' stripes (not the roof's own colours, so no snow settles on them). */
const STRIPE = {
  jade: hexToRgba('#3c8a76'),
};
const AWNING = {
  stripe: tones('#57a68f', '#3c8a76', '#28604f'),
  cloth: tones('#fffaf0', '#f6ecd2', '#cfc2a2'),
  wide: 4,
};
const FRAME = tones('#dcb27a', '#a06c3c', '#5f3a1e');
const CURTAINS = tones('#f8d8c8', '#eab8a4', '#c48a78');
const DOOR_TONES = tones('#4e9a84', '#327a68', '#21584e');
const CUP = { china: hexToRgba('#fbf6ea'), band: hexToRgba('#3c8a76'), tea: hexToRgba('#a8642c') };

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** The sign over the door: a teacup on a wooden board, hung from two little chains. */
function teacupSign(c: PixelCanvas): void {
  const wood = PALETTE.heartwood;
  for (const x of [DOOR_X - 6, DOOR_X + 5]) setPixel(c, x, 45, O);
  fillRect(c, DOOR_X - 9, 46, 19, 9, O);
  fillRect(c, DOOR_X - 8, 47, 17, 7, wood.base);
  fillRect(c, DOOR_X - 8, 47, 17, 1, wood.light);
  // The cup, its handle to the right, a wisp of steam above.
  fillRect(c, DOOR_X - 4, 49, 7, 4, O);
  fillRect(c, DOOR_X - 3, 49, 5, 3, CUP.china);
  fillRect(c, DOOR_X - 3, 49, 5, 1, CUP.tea);
  fillRect(c, DOOR_X - 3, 51, 5, 1, CUP.band);
  setPixel(c, DOOR_X + 3, 50, O);
  setPixel(c, DOOR_X - 1, 48, CUP.china);
  setPixel(c, DOOR_X, 47, CUP.china);
}

export function teaHouse(): {
  canvas: PixelCanvas;
  chimneyTop: { x: number; y: number };
  door: { x: number; top: number; bottom: number };
} {
  const c = createPixelCanvas(SIZE, SIZE);
  const chimneyTop = chimney(c, 23, 9, 14, { build: 'lime', width: 9 });
  layRoof(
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
    PALETTE.jade,
    'pantile',
  );
  ridgeTiles(c, RIDGE.left, RIDGE.right, RIDGE.y - 1, PALETTE.jade);
  // A round finial at each end of the ridge.
  for (const x of [RIDGE.left, RIDGE.right]) {
    fillRect(c, x - 2, RIDGE.y - 7, 5, 5, PALETTE.jade.outline);
    fillRect(c, x - 1, RIDGE.y - 6, 3, 3, PALETTE.jade.light);
    setPixel(c, x - 1, RIDGE.y - 6, PALETTE.jade.highlight);
    setPixel(c, x + 1, RIDGE.y - 4, PALETTE.jade.base);
    for (const [dx, dy] of [[-2, -7], [2, -7]] as const) setPixel(c, x + dx, RIDGE.y + dy, TRANSPARENT); // prettier-ignore
  }
  // Cream walls with timber corners.
  paintedWall(c, WALL, PALETTE.cottage.plaster, PALETTE.cottage.plasterLight);
  wallEdges(c, WALL);
  for (const x of [WALL.left, WALL.right - 1]) {
    fillRect(c, x, WALL.top, 2, WALL.bottom - WALL.top + 1, PALETTE.cottage.beam);
  }
  shadeWall(c, WALL);
  for (const left of WINDOW.lefts) {
    windowAt(c, left, WINDOW.top, WINDOW.size, { frame: FRAME, curtains: CURTAINS }, 12);
    awning(c, left - 2, left + WINDOW.size + 1, WINDOW.top - 6, AWNING);
  }
  door(c, DOOR_X, WALL.bottom + 1, DOOR_TONES, 'glazed', DOOR_HEIGHT);
  teacupSign(c);
  pottedPlant(c, DOOR_X - 15, WALL.bottom, PALETTE.flowers.white.petal);
  pottedPlant(c, DOOR_X + 9, WALL.bottom, PALETTE.flowers.red.petal);
  stoneBase(c, 3, 76, WALL.bottom + 1, 77, DOOR_X);
  doormat(c, DOOR_X, WALL.bottom + 1);
  return {
    canvas: c,
    chimneyTop,
    door: { x: DOOR_X, top: WALL.bottom + 1 - DOOR_HEIGHT, bottom: WALL.bottom + 1 },
  };
}

/** A round wooden stool with a jade cushion (the terrace's; the same both ways it faces). */
export function teaStool(): PixelCanvas {
  const c = createPixelCanvas(16, 16);
  const wood = PALETTE.bark;
  for (const x of [4, 10]) {
    fillRect(c, x, 9, 2, 6, wood.outline);
    setPixel(c, x, 10, wood.light);
  }
  fillRect(c, 7, 10, 2, 4, wood.outline);
  fillShape(c, (x, y) => insideEllipse(x, y, 8, 8, 5.5, 2.6), wood.outline);
  fillShape(c, (x, y) => insideEllipse(x, y, 8, 7.6, 4.6, 1.9), STRIPE.jade);
  fillShape(c, (x, y) => insideEllipse(x, y, 7.2, 7, 2.6, 0.9), PALETTE.jade.highlight);
  return c;
}
