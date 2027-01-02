// The village houses (80×80 over a 5×3 footprint; roofs rise up to two tiles
// above it). Each has its own shape, so the village feels lived-in rather than
// built from one plan: a low stone farmhouse under a hipped slate roof, a log
// cabin with a porch, a round thatched cottage, and the baker's shop. A
// village picks three of them per island. Glass glows at night.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  hexToRgba,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';
import {
  logWall,
  rafterEnds,
  O,
  paintedWall,
  roundWindow,
  softenEdge,
  wallEdges,
  windowAt,
} from './paintHouseParts';
import { chimney, stoneBase, stoneWall } from './masonry';
import { layRoof, ridgeTiles } from './roofing';
import { paintThatch } from './paintThatch';
import { farmhouse } from './paintFarmhouse';
import { awning, carvedGable, dormer, stovepipe } from './paintHouseShapes';
import {
  climbingRose,
  chalkboard,
  door,
  doormat,
  eaveShadow,
  ivy,
  pottedPlant,
  rainBarrel,
  shadeWall,
  tones,
  wallLantern,
} from './paintHouseTouches';
import { inn } from './paintInn';
import { postOffice } from './paintPostOffice';
import { woodcutterCabin } from './paintWoodcutter';
import { teaHouse, teaStool } from './paintTeaHouse';
import { PALETTE } from './palette';

const SIZE = 80;
/** The door is on the footprint's middle tile, matching the registry's door. */
const DOOR_X = 40;
const WALL_BOTTOM = 73;
const BASE = { top: 74, bottom: 77 } as const;
const C = PALETTE.cottage;
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** Each house's own door and curtains. */
const STONE_LOOK = {
  door: tones('#8fb688', '#6f9a6a', '#4c7350'),
  curtains: tones('#fffaf0', '#f6efe0', '#d8ccb4'),
};
const LOG_LOOK = {
  door: tones('#c4604e', '#a8463a', '#7a2e26'),
  curtains: tones('#e06a5a', '#c8483a', '#94302a'),
};
const THATCH_LOOK = {
  door: tones('#7aa0cc', '#5a82b4', '#3e5f8c'),
  curtains: tones('#c4dcf2', '#a8c8e8', '#7a9cc4'),
};
const BAKERY_LOOK = {
  door: { light: PALETTE.teal.base, base: PALETTE.teal.dark, dark: PALETTE.teal.outline },
  curtains: tones('#ffffff', '#fff8ec', '#e0d4bc'),
};

/** A house's front door: its middle, its top and the step it stands on (sprite pixels). */
export interface HouseDoor {
  readonly x: number;
  readonly top: number;
  readonly bottom: number;
  /** Set in stone: its boards are only this far from the middle, and round from `spring` up. */
  readonly arch?: { readonly radius: number; readonly spring: number };
}

interface Painted {
  readonly canvas: PixelCanvas;
  /** Where chimney smoke leaves (sprite pixels). */
  readonly chimneyTop: { x: number; y: number };
  /** The front door: its middle and its top (sprite pixels), for what hangs on it by season. */
  readonly door: HouseDoor;
}

/** Doors stand on the base's top row. */
const doorAt = (height: number): HouseDoor => ({
  x: DOOR_X,
  top: BASE.top - height,
  bottom: BASE.top,
});
const DOOR_HEIGHT = 18;
const LOW_DOOR_HEIGHT = 16;

/** Low and wide under a hipped slate roof, with a little porch on posts and ivy. */
function stoneFarmhouse(): Painted {
  const c = createPixelCanvas(SIZE, SIZE);
  const chimneyTop = chimney(c, 58, 15, 18, { build: 'field' });
  const ridge = { y: 28, left: 24, right: 55 };
  const eave = { y: 46, left: 1, right: 78 };
  layRoof(
    c,
    ridge.y,
    eave.y,
    (y) => {
      const t = (y - ridge.y) / (eave.y - ridge.y);
      return [
        Math.round(lerp(ridge.left, eave.left, t)),
        Math.round(lerp(ridge.right, eave.right, t)),
      ];
    },
    PALETTE.slate,
    'slate',
  );
  ridgeTiles(c, ridge.left, ridge.right, ridge.y - 1, PALETTE.slate);
  // A dormer window in the slate, over the porch.
  dormer(c, DOOR_X, 44, PALETTE.slate, STONE_LOOK.curtains);
  const wall = { left: 4, right: 75, top: 47, bottom: WALL_BOTTOM };
  stoneWall(c, wall);
  wallEdges(c, wall);
  shadeWall(c, wall);
  rafterEnds(c, wall.left, wall.right, wall.top);
  windowAt(c, 12, 57, 9, { curtains: STONE_LOOK.curtains });
  windowAt(c, 59, 57, 9, { curtains: STONE_LOOK.curtains });
  door(c, DOOR_X, BASE.top, STONE_LOOK.door, 'arched');
  // A lean-to porch over the door on two posts.
  for (const x of [28, 50]) {
    fillRect(c, x - 1, 54, 4, WALL_BOTTOM - 53, O);
    fillRect(c, x, 54, 1, WALL_BOTTOM - 54, PALETTE.bark.highlight);
    fillRect(c, x + 1, 54, 1, WALL_BOTTOM - 54, PALETTE.bark.base);
  }
  layRoof(c, 49, 54, (y) => [27 - (y - 49), 53 + (y - 49)], PALETTE.slate, 'slate');
  ivy(c, 4, WALL_BOTTOM, 24);
  // Pots either side of the porch, a rain barrel at the corner under its downpipe.
  pottedPlant(c, 22, WALL_BOTTOM, PALETTE.flowers.white.petal);
  pottedPlant(c, 53, WALL_BOTTOM, PALETTE.flowers.red.petal);
  rainBarrel(c, 71, WALL_BOTTOM, wall.top);
  stoneBase(c, 3, 76, BASE.top, BASE.bottom, DOOR_X);
  doormat(c, DOOR_X, BASE.top);
  return { canvas: c, chimneyTop, door: doorAt(DOOR_HEIGHT) };
}

/** Cut logs stacked three high, bark round pale rings (22 wide). */
function firewood(c: PixelCanvas, left: number, bottom: number): void {
  const wood = PALETTE.heartwood;
  const bark = PALETTE.bark;
  for (let row = 0; row < 3; row++) {
    for (let x = left + (row % 2) * 2; x < left + 20 - row; x += 5) {
      const y = bottom - 3 - row * 4;
      fillRect(c, x, y, 5, 4, bark.dark);
      fillRect(c, x + 1, y, 3, 4, wood.dark);
      fillRect(c, x + 1, y + 1, 3, 2, wood.base);
      setPixel(c, x + 1, y + 1, wood.light);
      setPixel(c, x + 2, y + 2, wood.dark);
      for (const dx of [0, 4]) setPixel(c, x + dx, y, bark.outline);
    }
  }
}

/** Logs under a side-gabled mossy roof, a porch with a railing and the firewood stacked on it. */
function logCabin(): Painted {
  const c = createPixelCanvas(SIZE, SIZE);
  // A tin stovepipe rather than a stone chimney.
  const chimneyTop = stovepipe(c, 16, 9, 20);
  layRoof(
    c,
    24,
    46,
    (y) => {
      const t = (y - 24) / 22;
      return [Math.round(lerp(8, 1, t)), Math.round(lerp(71, 78, t))];
    },
    PALETTE.moss,
    'shake',
  );
  ridgeTiles(c, 8, 71, 23, PALETTE.moss);
  // A carved gable over the porch steps.
  carvedGable(c, DOOR_X, 46, 13);
  const wall = { left: 4, right: 75, top: 47, bottom: WALL_BOTTOM };
  logWall(c, wall);
  wallEdges(c, wall);
  // (The porch roof covers the wall's top rows: its shadow falls below it.)
  shadeWall(c, { ...wall, top: 52 });
  windowAt(c, 11, 55, 9, { shutters: true, curtains: LOG_LOOK.curtains });
  windowAt(c, 60, 55, 9, { shutters: true, curtains: LOG_LOOK.curtains });
  door(c, DOOR_X, BASE.top, LOG_LOOK.door);
  // The porch: a plank roof edge across the front, posts and a railing either side of the door.
  fillRect(c, 1, 47, 78, 4, PALETTE.bark.light);
  fillRect(c, 1, 47, 78, 1, PALETTE.heartwood.dark);
  fillRect(c, 1, 50, 78, 1, PALETTE.bark.dark);
  for (let x = 6; x < 76; x += 9) fillRect(c, x, 48 + (x % 2), 4, 1, PALETTE.bark.base);
  fillRect(c, 1, 51, 78, 1, O);
  for (const x of [3, 30, 49, 75]) {
    fillRect(c, x - 1, 52, 4, WALL_BOTTOM - 51, O);
    fillRect(c, x, 52, 1, WALL_BOTTOM - 52, PALETTE.bark.highlight);
    fillRect(c, x + 1, 52, 1, WALL_BOTTOM - 52, PALETTE.bark.base);
  }
  // (A railing on the left; on the right the firewood, stacked dry against the wall.)
  firewood(c, 52, WALL_BOTTOM);
  for (const [from, to] of [[4, 29]] as const) {
    for (const y of [63, 68]) {
      fillRect(c, from, y, to - from + 1, 2, O);
      fillRect(c, from, y, to - from + 1, 1, PALETTE.heartwood.light);
    }
    for (let x = from + 3; x < to; x += 4) fillRect(c, x, 65, 1, 3, PALETTE.heartwood.base);
  }
  wallLantern(c, 26, 55); // on the porch post
  stoneBase(c, 3, 76, BASE.top, BASE.bottom, DOOR_X);
  doormat(c, DOOR_X, BASE.top);
  return { canvas: c, chimneyTop, door: doorAt(DOOR_HEIGHT) };
}

/** Where the thatch arches over the door: its half-width, and its top (the wall's top row). */
const ARCH = { half: 11, top: 51 } as const;

/** A little window peeping out of the thatch, the straw swelling over it like an eyebrow. */
function eyebrowWindow(c: PixelCanvas, cx: number, top: number, t: typeof PALETTE.thatch): void {
  const glass = { left: cx - 4, right: cx + 4, top: top + 1, bottom: top + 5 };
  fillRect(c, glass.left - 1, top, glass.right - glass.left + 3, glass.bottom - top + 2, t.outline);
  fillRect(
    c,
    glass.left,
    glass.top,
    glass.right - glass.left + 1,
    glass.bottom - glass.top + 1,
    PALETTE.cabin.glass,
  );
  fillRect(c, cx, glass.top, 1, glass.bottom - glass.top + 1, C.frame);
  setPixel(c, glass.left + 1, glass.top, PALETTE.cabin.shine);
  // The swell of straw over it: lit on top, its underside in shadow.
  for (let x = cx - 9; x <= cx + 9; x++) {
    const rise = Math.round(Math.sqrt(Math.max(0, 1 - ((x - cx) / 9.5) ** 2)) * 4);
    setPixel(c, x, top - rise - 1, t.outline);
    setPixel(c, x, top - rise, t.light);
    for (let y = top - rise + 1; y < top; y++) setPixel(c, x, y, x < cx ? t.base : t.dark);
    if (Math.abs(x - cx) > 5) setPixel(c, x, top, t.dark);
  }
}

/** Whitewashed walls under a big rounded straw roof, a round window and a limewashed chimney. */
function thatchedCottage(): Painted {
  const c = createPixelCanvas(SIZE, SIZE);
  const chimneyTop = chimney(c, 57, 8, 22, { build: 'lime' });
  const wall = { left: 7, right: 72, top: 50, bottom: WALL_BOTTOM };
  paintedWall(c, wall, C.plasterLight, C.plaster);
  wallEdges(c, wall);
  // (The thatch hangs low over the wall's top: its shadow falls below the eave.)
  shadeWall(c, { ...wall, top: 57 });
  eaveShadow(c, DOOR_X - ARCH.half, DOOR_X + ARCH.half, ARCH.top, 2);
  roundWindow(c, 17, 63, 5);
  windowAt(c, 59, 60, 8, { flowers: true, curtains: THATCH_LOOK.curtains });
  door(c, DOOR_X, BASE.top, THATCH_LOOK.door, 'stable', LOW_DOOR_HEIGHT);
  // Roses climbing by the door, a lantern on the other side.
  climbingRose(c, 25, WALL_BOTTOM, 15);
  wallLantern(c, 50, 59);
  paintThatch(c, { doorX: DOOR_X, archHalf: ARCH.half, archTop: ARCH.top });
  eyebrowWindow(c, DOOR_X, 34, PALETTE.thatch);
  stoneBase(c, 6, 73, BASE.top, BASE.bottom, DOOR_X);
  doormat(c, DOOR_X, BASE.top);
  return { canvas: c, chimneyTop, door: doorAt(LOW_DOOR_HEIGHT) };
}

const BAKERY = {
  wall: hexToRgba('#f2d58a'),
  fleck: hexToRgba('#f8e4ae'),
  bread: hexToRgba('#c98a46'),
  crust: hexToRgba('#8e5a2a'),
} as const;

const AWNING = {
  red: tones('#e8776a', '#cf4c48', '#9a2f34'),
  cream: tones('#fffaf0', '#f6ead2', '#d3c2a2'),
};

/** The baker's: a butter-yellow shop under a tiled roof, a striped awning and bread in the window. */
function bakery(): Painted {
  const c = createPixelCanvas(SIZE, SIZE);
  // A brick chimney: the bread oven's.
  const chimneyTop = chimney(c, 53, 8, 16, { build: 'brick', width: 12, pots: 2 });
  layRoof(
    c,
    22,
    40,
    (y) => {
      const t = (y - 22) / 18;
      return [Math.round(lerp(7, 1, t)), Math.round(lerp(72, 78, t))];
    },
    PALETTE.terracotta,
    'pantile',
  );
  ridgeTiles(c, 7, 72, 21, PALETTE.terracotta);
  const wall = { left: 4, right: 75, top: 41, bottom: WALL_BOTTOM };
  paintedWall(c, wall, BAKERY.wall, BAKERY.fleck);
  wallEdges(c, wall);
  for (const y of [41, 55]) {
    fillRect(c, wall.left, y, wall.right - wall.left + 1, 2, C.beam);
    fillRect(c, wall.left, y + 1, wall.right - wall.left + 1, 1, C.beamDark);
  }
  // (Under the beam; and the awning shades the shop front.)
  shadeWall(c, { ...wall, top: 43 }, 2);
  eaveShadow(c, wall.left, wall.right, 62, 2);
  windowAt(c, 13, 45, 8, { flowers: true, curtains: BAKERY_LOOK.curtains }, 7);
  windowAt(c, 43, 45, 8, { flowers: true, curtains: BAKERY_LOOK.curtains }, 7);
  // The display window, with loaves on a shelf.
  fillRect(c, 7, 59, 24, 13, O);
  fillRect(c, 8, 60, 22, 11, PALETTE.cabin.glass);
  fillRect(c, 8, 68, 22, 1, C.frame);
  for (const x of [10, 16, 22]) {
    fillRect(c, x, 65, 5, 3, BAKERY.bread);
    fillRect(c, x, 67, 5, 1, BAKERY.crust);
    setPixel(c, x + 1, 65, BAKERY.fleck);
  }
  setPixel(c, 9, 61, PALETTE.cabin.shine);
  door(c, DOOR_X, BASE.top, BAKERY_LOOK.door, 'glazed', LOW_DOOR_HEIGHT);
  windowAt(c, 60, 63, 9, {}, 7);
  awning(c, 5, 74, 56, { stripe: AWNING.red, cloth: AWNING.cream });
  // A hanging sign with a loaf on it, on a bracket at the right.
  fillRect(c, 63, 42, 14, 1, O);
  for (const x of [65, 74]) setPixel(c, x, 43, O);
  fillRect(c, 63, 44, 14, 9, O);
  fillRect(c, 64, 45, 12, 7, PALETTE.heartwood.light);
  fillRect(c, 66, 48, 8, 3, BAKERY.crust);
  fillRect(c, 67, 47, 6, 3, BAKERY.bread);
  for (const x of [68, 70, 72]) setPixel(c, x, 47, BAKERY.fleck);
  // Today's bread, chalked on a board by the door.
  chalkboard(c, 48, WALL_BOTTOM);
  stoneBase(c, 3, 76, BASE.top, BASE.bottom, DOOR_X);
  doormat(c, DOOR_X, BASE.top);
  return { canvas: c, chimneyTop, door: doorAt(LOW_DOOR_HEIGHT) };
}

const PAINTERS: Readonly<Record<string, () => Painted>> = {
  house_stone: stoneFarmhouse,
  house_log: logCabin,
  house_thatch: thatchedCottage,
  house_bakery: bakery,
  // Old Tom's, by the chicken run (outside the village: see paintFarmhouse.ts).
  farmhouse,
  // The postman's, just outside the village (see paintPostOffice.ts).
  post_office: postOffice,
  // The lumberjack's, by the forest (see paintWoodcutter.ts).
  woodcutter_cabin: woodcutterCabin,
  // The village tea house (see paintTeaHouse.ts).
  tea_house: teaHouse,
  // The village inn (see paintInn.ts).
  inn,
};

/** Where smoke leaves each house's chimney (sprite pixels from the top-left). */
export const HOUSE_CHIMNEY_TOPS: Readonly<Record<string, { x: number; y: number }>> =
  Object.fromEntries(Object.entries(PAINTERS).map(([key, paint]) => [key, paint().chimneyTop]));

/** Each house's front door (sprite pixels from the top-left): what hangs on it by season. */
export const HOUSE_DOORS: Readonly<Record<string, HouseDoor>> = Object.fromEntries(
  Object.entries(PAINTERS).map(([key, paint]) => [key, paint().door]),
);

/** The outline round it softened, last of all. */
function finished(canvas: PixelCanvas): PixelCanvas {
  softenEdge(canvas);
  return canvas;
}

export function paintHouseSprites(): SpriteSource[] {
  return [
    ...Object.entries(PAINTERS).map(([key, paint]) => ({
      key,
      frames: [finished(paint().canvas)],
    })),
    // The tea house terrace's stools (both ways they face).
    { key: 'tea_stool', frames: [teaStool()] },
  ];
}
