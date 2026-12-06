// The post office just outside the village (80×80 over a 5×3 footprint, like the
// village houses): cream walls with navy trim under a red hipped roof, a gable
// with an envelope on it, a navy-and-white awning over a navy door with a brass
// letter slot, an orange letterbox and a few parcels. Glass glows at night. Light
// from the top-left, like everything else.
import { fillRect, hexToRgba, setPixel, createPixelCanvas } from '@/shared/render/pixelCanvas';
import type { PixelCanvas } from '@/shared/render/pixelCanvas';
import { O, paintedWall, shingleRows, stoneBase, stoneChimney, wallEdges } from './paintHouseParts';
import { curtainsIn, door, doormat, shadeWall, tones, wallLantern } from './paintHouseTouches';
import { PALETTE } from './palette';

const SIZE = 80;
/** The front door is on the footprint's middle tile, matching the registry's door. */
const DOOR_X = 40;
const RIDGE = { y: 18, left: 17, right: 62 } as const;
const EAVE = { y: 44, left: 1, right: 78 } as const;
const WALL = { left: 4, right: 75, top: 45, bottom: 73 } as const;
const GABLE = { top: 24, bottom: 46, half: 15 } as const;
const DOOR_HEIGHT = 18;

const NAVY = {
  dark: hexToRgba('#22305a'),
  base: hexToRgba('#33477c'),
  light: hexToRgba('#5a74ac'),
};
const ORANGE = {
  dark: hexToRgba('#b24c16'),
  base: hexToRgba('#ec7426'),
  light: hexToRgba('#ff9c50'),
};
const PAPER = { base: hexToRgba('#fff8e6'), shade: hexToRgba('#d8cba8') };
const CURTAINS = tones('#fff0b0', '#f4dc8a', '#cdb35e');

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** A window with navy frame and shutters, and a flower box. */
function shutteredWindow(c: PixelCanvas, left: number, top: number): void {
  fillRect(c, left - 1, top - 1, 12, 12, O);
  fillRect(c, left, top, 10, 10, PALETTE.cabin.glass);
  curtainsIn(c, left, top, 10, 10, CURTAINS);
  fillRect(c, left, top, 10, 1, NAVY.base);
  fillRect(c, left + 5, top, 1, 10, NAVY.base);
  fillRect(c, left, top + 5, 10, 1, NAVY.base);
  setPixel(c, left + 1, top + 1, PALETTE.cabin.shine);
  setPixel(c, left + 2, top + 1, PALETTE.cabin.shine);
  for (const x of [left - 4, left + 11]) {
    fillRect(c, x, top - 1, 3, 12, NAVY.base);
    fillRect(c, x, top - 1, 3, 1, NAVY.light);
    fillRect(c, x + 1, top + 1, 1, 8, NAVY.dark);
  }
  fillRect(c, left - 1, top + 11, 12, 3, PALETTE.cottage.box);
  fillRect(c, left - 1, top + 13, 12, 1, PALETTE.cottage.boxDark);
  for (let x = left; x < left + 10; x += 3) {
    setPixel(c, x + 1, top + 10, PALETTE.grass.dark);
    setPixel(c, x, top + 10, x % 2 ? ORANGE.base : PAPER.base);
  }
}

/** An envelope with an orange seal. */
function envelope(c: PixelCanvas, x: number, y: number, w: number, h: number): void {
  fillRect(c, x - 1, y - 1, w + 2, h + 2, O);
  fillRect(c, x, y, w, h, PAPER.base);
  for (let i = 0; i < w / 2; i++) {
    const d = Math.round((i / (w / 2)) * (h * 0.6));
    setPixel(c, x + i, y + d, PAPER.shade);
    setPixel(c, x + w - 1 - i, y + d, PAPER.shade);
  }
  fillRect(c, x + Math.floor(w / 2) - 1, y + Math.round(h * 0.45), 2, 2, ORANGE.base);
}

function parcel(c: PixelCanvas, x: number, y: number, w: number, h: number): void {
  const box = PALETTE.dock;
  fillRect(c, x - 1, y - 1, w + 2, h + 2, O);
  fillRect(c, x, y, w, h, box.light);
  fillRect(c, x, y, w, 1, box.highlight);
  fillRect(c, x + w - 1, y, 1, h, box.base);
  fillRect(c, x + Math.floor(w / 2) - 1, y, 2, h, ORANGE.base);
  fillRect(c, x, y + Math.floor(h / 2), w, 1, ORANGE.dark);
}

/** The orange pillar letterbox, right of the door. */
function letterbox(c: PixelCanvas): void {
  fillRect(c, 60, 55, 10, 22, O);
  fillRect(c, 59, 54, 12, 3, O);
  fillRect(c, 61, 53, 8, 1, O);
  fillRect(c, 61, 54, 8, 2, ORANGE.light);
  fillRect(c, 61, 57, 8, 18, ORANGE.base);
  fillRect(c, 61, 57, 2, 18, ORANGE.light);
  fillRect(c, 67, 57, 2, 18, ORANGE.dark);
  fillRect(c, 62, 60, 6, 2, O); // the slot
  fillRect(c, 62, 65, 6, 5, PAPER.base); // the collection times
  fillRect(c, 63, 66, 4, 1, NAVY.base);
  fillRect(c, 63, 68, 3, 1, NAVY.base);
  fillRect(c, 60, 74, 10, 3, NAVY.dark);
}

/** The gable over the door, with the envelope on it, and the awning under it. */
function gableAndAwning(c: PixelCanvas): void {
  for (let y = GABLE.top; y <= GABLE.bottom; y++) {
    const half = Math.min(GABLE.half, Math.round((y - GABLE.top) * 0.75));
    fillRect(c, DOOR_X - half - 2, y, half * 2 + 4, 1, O);
    fillRect(c, DOOR_X - half - 1, y, half * 2 + 2, 1, PALETTE.roof.light);
    if (y > GABLE.top + 3) {
      const inside = Math.max(0, half * 2 - 4);
      fillRect(c, DOOR_X - half + 2, y, inside, 1, PALETTE.cottage.plaster);
    }
  }
  fillRect(c, DOOR_X - 16, GABLE.bottom, 33, 1, O);
  envelope(c, 34, 35, 12, 8);
  fillRect(c, 28, 47, 25, 6, O);
  for (let x = 29; x < 52; x++) {
    const stripe = Math.floor((x - 29) / 4) % 2 === 0;
    fillRect(c, x, 48, 1, 4, stripe ? NAVY.base : PAPER.base);
    setPixel(c, x, 48, stripe ? NAVY.light : PAPER.base);
    setPixel(c, x, 51, stripe ? ORANGE.base : ORANGE.light);
  }
}

export function postOffice(): {
  canvas: PixelCanvas;
  chimneyTop: { x: number; y: number };
  door: { x: number; top: number; bottom: number };
} {
  const c = createPixelCanvas(SIZE, SIZE);
  const chimneyTop = stoneChimney(c, 62, 9, 16);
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
    PALETTE.roof,
    true,
  );
  const ridgeWidth = RIDGE.right - RIDGE.left + 1;
  fillRect(c, RIDGE.left, RIDGE.y - 1, ridgeWidth, 1, PALETTE.roof.highlight);
  fillRect(c, RIDGE.left, RIDGE.y - 2, ridgeWidth, 1, PALETTE.roof.outline);
  // Cream walls with navy corner trim.
  paintedWall(c, WALL, PALETTE.cottage.plaster, PALETTE.cottage.plasterLight);
  wallEdges(c, WALL);
  for (const x of [WALL.left, WALL.right - 1]) {
    fillRect(c, x, WALL.top, 2, WALL.bottom - WALL.top + 1, NAVY.base);
  }
  shadeWall(c, WALL);
  gableAndAwning(c);
  door(c, DOOR_X, WALL.bottom + 1, NAVY, 'plank', DOOR_HEIGHT);
  fillRect(c, 37, 65, 6, 2, PALETTE.flowers.centerWarm); // the letter slot
  fillRect(c, 38, 65, 4, 1, PALETTE.cabin.doorDark);
  shutteredWindow(c, 14, 53);
  wallLantern(c, 29, 55);
  stoneBase(c, 3, 76, WALL.bottom + 1, 77, DOOR_X);
  doormat(c, DOOR_X, WALL.bottom + 1);
  letterbox(c);
  parcel(c, 47, 68, 8, 8);
  parcel(c, 49, 61, 6, 6);
  return {
    canvas: c,
    chimneyTop,
    door: { x: DOOR_X, top: WALL.bottom + 1 - DOOR_HEIGHT, bottom: WALL.bottom + 1 },
  };
}
