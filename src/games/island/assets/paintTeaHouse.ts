// The tea house in the village (80×80 over a 5×3 footprint, like the village houses): cream
// walls with timber corners under a jade hipped roof, striped awnings over two curtained
// windows, a glazed door under a teacup sign, potted plants either side. Its terrace stools are
// here too (the tables are the doorstep tea's). Glass glows at night. Light from the top-left.
import { createPixelCanvas, fillRect, hexToRgba, setPixel } from '@/shared/render/pixelCanvas';
import type { PixelCanvas } from '@/shared/render/pixelCanvas';
import { fillShape, insideEllipse } from './paint';
import { O, paintedWall, shingleRows, stoneBase, stoneChimney, wallEdges } from './paintHouseParts';
import { curtainsIn, door, doormat, pottedPlant, shadeWall, tones } from './paintHouseTouches';
import { PALETTE } from './palette';

const SIZE = 80;
/** The front door is on the footprint's middle tile, matching the registry's door. */
const DOOR_X = 40;
const RIDGE = { y: 20, left: 18, right: 61 } as const;
const EAVE = { y: 44, left: 1, right: 78 } as const;
const WALL = { left: 4, right: 75, top: 45, bottom: 73 } as const;
const DOOR_HEIGHT = 17;
const WINDOW = { size: 12, top: 55, lefts: [11, 57] } as const;

/** The awnings' stripes (not the roof's own colours, so no snow settles on them). */
const STRIPE = {
  jade: hexToRgba('#3c8a76'),
  cream: hexToRgba('#f6ecd2'),
  edge: hexToRgba('#28604f'),
};
const CURTAINS = tones('#f8d8c8', '#eab8a4', '#c48a78');
const DOOR_TONES = tones('#4e9a84', '#327a68', '#21584e');
const CUP = { china: hexToRgba('#fbf6ea'), band: hexToRgba('#3c8a76'), tea: hexToRgba('#a8642c') };

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** A window with a cross frame and curtains, a sill under it. */
function teaRoomWindow(c: PixelCanvas, left: number, top: number, size: number): void {
  fillRect(c, left - 1, top - 1, size + 2, size + 2, O);
  fillRect(c, left, top, size, size, PALETTE.cabin.glass);
  curtainsIn(c, left, top, size, size, CURTAINS);
  fillRect(c, left + Math.floor(size / 2), top, 1, size, PALETTE.cottage.frame);
  fillRect(c, left, top + Math.floor(size / 2), size, 1, PALETTE.cottage.frame);
  setPixel(c, left + 2, top + 1, PALETTE.cabin.shine);
  setPixel(c, left + 3, top + 1, PALETTE.cabin.shine);
  fillRect(c, left - 2, top + size + 1, size + 4, 1, PALETTE.cottage.boxDark);
}

/** A striped awning over a window, its front edge scalloped. */
function awning(c: PixelCanvas, left: number, right: number, top: number): void {
  fillRect(c, left - 1, top - 1, right - left + 3, 6, O);
  for (let x = left; x <= right; x++) {
    const jade = Math.floor((x - left) / 3) % 2 === 0;
    fillRect(c, x, top, 1, 4, jade ? STRIPE.jade : STRIPE.cream);
    setPixel(c, x, top, jade ? STRIPE.edge : STRIPE.cream);
  }
  for (let x = left; x <= right; x += 3) {
    fillRect(
      c,
      x,
      top + 4,
      2,
      1,
      Math.floor((x - left) / 3) % 2 === 0 ? STRIPE.jade : STRIPE.cream,
    );
    setPixel(c, x + 2, top + 4, O);
  }
}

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
  const chimneyTop = stoneChimney(c, 14, 12, 14);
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
    PALETTE.jade,
    true,
  );
  const ridgeWidth = RIDGE.right - RIDGE.left + 1;
  fillRect(c, RIDGE.left, RIDGE.y - 1, ridgeWidth, 1, PALETTE.jade.highlight);
  fillRect(c, RIDGE.left, RIDGE.y - 2, ridgeWidth, 1, PALETTE.jade.outline);
  // A round finial at each end of the ridge.
  for (const x of [RIDGE.left, RIDGE.right]) {
    fillShape(c, (px, py) => insideEllipse(px, py, x + 0.5, RIDGE.y - 3.5, 2.2, 2.2), O);
    fillShape(
      c,
      (px, py) => insideEllipse(px, py, x + 0.5, RIDGE.y - 3.5, 1.2, 1.2),
      PALETTE.jade.light,
    );
  }
  // Cream walls with timber corners.
  paintedWall(c, WALL, PALETTE.cottage.plaster, PALETTE.cottage.plasterLight);
  wallEdges(c, WALL);
  for (const x of [WALL.left, WALL.right - 1]) {
    fillRect(c, x, WALL.top, 2, WALL.bottom - WALL.top + 1, PALETTE.cottage.beam);
  }
  shadeWall(c, WALL);
  for (const left of WINDOW.lefts) {
    teaRoomWindow(c, left, WINDOW.top, WINDOW.size);
    awning(c, left - 2, left + WINDOW.size + 1, WINDOW.top - 7);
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
