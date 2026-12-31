// The post office just outside the village (80×80 over a 5×3 footprint, like the
// village houses): cream walls with navy trim under a red hipped roof, a gable
// with an envelope on it, a navy-and-white awning over a navy door with a brass
// letter slot, an orange letterbox and a few parcels. Glass glows at night. Light
// from the top-left, like everything else.
import { fillRect, hexToRgba, setPixel, createPixelCanvas } from '@/shared/render/pixelCanvas';
import type { PixelCanvas } from '@/shared/render/pixelCanvas';
import { chimney, stoneBase } from './masonry';
import { O, paintedWall, wallEdges, windowAt } from './paintHouseParts';
import { awning } from './paintHouseShapes';
import { door, doormat, shadeWall, tones, wallLantern } from './paintHouseTouches';
import { gableSlopes, layRoof, ridgeTiles } from './roofing';
import { PALETTE } from './palette';

const SIZE = 80;
/** The front door is on the footprint's middle tile, matching the registry's door. */
const DOOR_X = 40;
const RIDGE = { y: 18, left: 17, right: 62 } as const;
const EAVE = { y: 44, left: 1, right: 78 } as const;
const WALL = { left: 4, right: 75, top: 45, bottom: 73 } as const;
const GABLE = { x: DOOR_X, top: 22, foot: 46, half: 19 } as const;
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
const PAPER_CLOTH = tones('#ffffff', '#fff4dc', '#d8cba8');
const CREAM_FRAME = tones('#ffffff', '#f4ead4', '#b3a688');
const CURTAINS = tones('#fff0b0', '#f4dc8a', '#cdb35e');

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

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
  const { x: cx, top, foot, half } = GABLE;
  for (let y = top + 6; y <= foot; y++) {
    const w = Math.round(((y - top) / (foot - top)) * half) - 4;
    fillRect(c, cx - w, y, w * 2 + 1, 1, PALETTE.cottage.plasterLight);
  }
  gableSlopes(c, GABLE, 4, PALETTE.roof, NAVY);
  fillRect(c, cx - half, foot + 1, half * 2 + 1, 1, O);
  envelope(c, 35, 37, 11, 8);
  awning(c, 28, 52, 48, { stripe: NAVY, cloth: PAPER_CLOTH, deep: 5 });
}

export function postOffice(): {
  canvas: PixelCanvas;
  chimneyTop: { x: number; y: number };
  door: { x: number; top: number; bottom: number };
} {
  const c = createPixelCanvas(SIZE, SIZE);
  const chimneyTop = chimney(c, 61, 11, 16, { build: 'lime' });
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
    PALETTE.roof,
    'round',
  );
  ridgeTiles(c, RIDGE.left, RIDGE.right, RIDGE.y - 1, PALETTE.roof);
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
  windowAt(c, 11, 54, 10, {
    shutters: NAVY,
    frame: CREAM_FRAME,
    curtains: CURTAINS,
    flowers: true,
  });
  wallLantern(c, 27, 56);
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
