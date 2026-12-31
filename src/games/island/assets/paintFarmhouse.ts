// Old Tom's farmhouse by the chicken run (80×80 over a 5×3 footprint, like the
// village houses): barn-red board walls with white trim under a gambrel roof (a
// barn's two-pitch roof), a wide barn door with a white cross-brace, the front
// door, a window, a stone chimney and a little hay by the wall. Glass glows at
// night. Light from the top-left, like everything else.
import { createPixelCanvas, fillRect, hexToRgba, setPixel } from '@/shared/render/pixelCanvas';
import { chimney, stoneBase } from './masonry';
import { layRoof, ridgeTiles } from './roofing';
import { O, rafterEnds, wallEdges, windowAt, type Box } from './paintHouseParts';
import { hayloft } from './paintHouseShapes';
import { door, doormat, milkChurn, shadeWall, tones, wallLantern } from './paintHouseTouches';
import { PALETTE } from './palette';
import { rngFor } from './roomTones';
import type { PixelCanvas } from '@/shared/render/pixelCanvas';

const SIZE = 80;
/** The front door is on the footprint's middle tile, matching the registry's door. */
const DOOR_X = 40;
const WALL_BOTTOM = 73;
const BASE = { top: 74, bottom: 77 } as const;
const DOOR_HEIGHT = 18;

const BARN = {
  wall: hexToRgba('#a8402e'),
  board: hexToRgba('#8f3324'),
  shade: hexToRgba('#6e2419'),
  fleck: hexToRgba('#bc5440'),
  trim: hexToRgba('#f4eee0'),
  trimShade: hexToRgba('#cfc6b2'),
} as const;

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** A mustard stable door, and red curtains, against the barn red. */
const FARM_LOOK = {
  door: tones('#e8c060', '#d0a040', '#a07a28'),
  curtains: tones('#f4eee0', '#d8574a', '#a83a30'),
  shutters: tones('#fffaf0', '#ece4d2', '#b9ae98'),
  frame: tones('#fffaf0', '#ece4d2', '#b9ae98'),
};

/** A white-framed barn door with a cross-brace. */
function barnDoor(c: PixelCanvas, box: Box): void {
  const w = box.right - box.left + 1;
  const h = box.bottom - box.top + 1;
  fillRect(c, box.left - 1, box.top - 1, w + 2, h + 2, O);
  fillRect(c, box.left, box.top, w, h, BARN.board);
  for (let x = box.left + 2; x < box.right; x += 3) fillRect(c, x, box.top, 1, h, BARN.wall);
  // The white frame and the X across it.
  fillRect(c, box.left, box.top, w, 1, BARN.trim);
  fillRect(c, box.left, box.bottom, w, 1, BARN.trimShade);
  fillRect(c, box.left, box.top, 1, h, BARN.trim);
  fillRect(c, box.right, box.top, 1, h, BARN.trimShade);
  for (let i = 0; i < h; i++) {
    const t = i / (h - 1);
    setPixel(c, Math.round(lerp(box.left, box.right, t)), box.top + i, BARN.trim);
    setPixel(c, Math.round(lerp(box.right, box.left, t)), box.top + i, BARN.trim);
  }
}

/** Upright boards, each weathered a little differently, nailed at the top and foot. */
function boards(c: PixelCanvas, b: Box): void {
  const rng = rngFor('barn boards');
  const reds = ['#a8402e', '#b34a36', '#9d3929', '#ad4532'].map((hex) => hexToRgba(hex));
  const h = b.bottom - b.top + 1;
  for (let x = b.left; x <= b.right; x += 5) {
    const w = Math.min(5, b.right - x + 1);
    fillRect(c, x, b.top, w, h, reds[rng.int(0, reds.length - 1)] ?? BARN.wall);
    fillRect(c, x, b.top, 1, h, BARN.fleck);
    if (w < 5) break;
    fillRect(c, x + 4, b.top, 1, h, BARN.shade);
    for (let n = rng.int(1, 3); n > 0; n--) {
      fillRect(c, x + rng.int(1, 3), rng.int(b.top, b.bottom - 5), 1, rng.int(3, 5), BARN.board);
    }
    for (const y of [b.top + 5, b.bottom - 3]) setPixel(c, x + 2, y, BARN.shade);
  }
}

export function farmhouse(): {
  canvas: PixelCanvas;
  chimneyTop: { x: number; y: number };
  door: { x: number; top: number; bottom: number };
} {
  const c = createPixelCanvas(SIZE, SIZE);
  const chimneyTop = chimney(c, 60, 12, 18, { build: 'brick' });
  // The gambrel roof: steep at the eaves, gentler near the ridge.
  const ridge = { y: 20, left: 22, right: 57 };
  const knee = { y: 30, left: 6, right: 73 };
  const eave = { y: 44, left: 1, right: 78 };
  layRoof(
    c,
    ridge.y,
    eave.y,
    (y) => {
      if (y <= knee.y) {
        const t = (y - ridge.y) / (knee.y - ridge.y);
        return [
          Math.round(lerp(ridge.left, knee.left, t)),
          Math.round(lerp(ridge.right, knee.right, t)),
        ];
      }
      const t = (y - knee.y) / (eave.y - knee.y);
      return [
        Math.round(lerp(knee.left, eave.left, t)),
        Math.round(lerp(knee.right, eave.right, t)),
      ];
    },
    PALETTE.charcoal,
    'shake',
  );
  ridgeTiles(c, ridge.left, ridge.right, ridge.y - 1, PALETTE.charcoal);
  fillRect(c, knee.left, knee.y, knee.right - knee.left + 1, 1, PALETTE.charcoal.light);
  // The hayloft high in the roof, its hoist above it.
  hayloft(c, DOOR_X, 23, { light: BARN.trim, shade: BARN.trimShade });
  // Red board walls with white corner trim.
  const wall = { left: 4, right: 75, top: 45, bottom: WALL_BOTTOM };
  boards(c, wall);
  wallEdges(c, wall);
  for (const x of [wall.left, wall.right - 1]) {
    fillRect(c, x, wall.top, 2, wall.bottom - wall.top + 1, BARN.trim);
  }
  shadeWall(c, wall);
  rafterEnds(c, wall.left, wall.right, wall.top);
  // A wide barn door on the left, the front door in the middle, a window on the right.
  barnDoor(c, { left: 9, top: 53, right: 27, bottom: WALL_BOTTOM });
  door(c, DOOR_X, BASE.top, FARM_LOOK.door, 'stable', DOOR_HEIGHT);
  windowAt(c, 59, 55, 9, {
    shutters: FARM_LOOK.shutters,
    frame: FARM_LOOK.frame,
    flowers: true,
    curtains: FARM_LOOK.curtains,
  });
  // A little hay against the wall by the barn door.
  for (let x = 28; x < 33; x++) {
    setPixel(c, x, WALL_BOTTOM, PALETTE.thatch.light);
    if (x % 2 === 0) setPixel(c, x, WALL_BOTTOM - 1, PALETTE.thatch.base);
  }
  // A lantern by the door, a milk churn waiting to be fetched.
  wallLantern(c, 50, 55);
  milkChurn(c, 70, WALL_BOTTOM);
  stoneBase(c, 3, 76, BASE.top, BASE.bottom, DOOR_X);
  doormat(c, DOOR_X, BASE.top);
  return {
    canvas: c,
    chimneyTop,
    door: { x: DOOR_X, top: BASE.top - DOOR_HEIGHT, bottom: BASE.top },
  };
}
