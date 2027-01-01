// The chicken coop's hen house: a little hut of sun-bleached boards standing on stones, with a red tiled
// roof, a round doorway, straw spilling out of it, a cleated ramp down to the run, a
// nesting box with eggs under a lid of its own, and a rooster weathervane on the ridge. 32×48 over a 2×2
// footprint (the roof and vane rise above it). Light from the top-left, like everything else.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  hexToRgba,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';
import { stamp } from './paint';
import { PALETTE } from './palette';
import { softenEdge } from './paintHouseParts';
import { shadeWall } from './paintHouseTouches';
import { layRoof, ridgeTiles } from './roofing';
import { rngFor } from './roomTones';
import { board } from './timber';

export const COOP_KEY = 'chicken_coop';

const W = 32;
const H = 48;
/** The dark inside the hen house. */
const INSIDE = hexToRgba('#2e1c10');
const EGG = { shine: hexToRgba('#ffffff'), base: hexToRgba('#fbf0dc'), dark: hexToRgba('#d8c0a0') };
const BOARDS = PALETTE.heartwood;
const TRIM = PALETTE.dock;
const STRAW = PALETTE.thatch;
const ROOF = PALETTE.roof;
const IRON = PALETTE.charcoal;

/** The roof's rows (its ridge, its eaves), and how far its ridge reaches from the middle. */
const ROOF_ROWS = { top: 13, bottom: 26 } as const;
const RIDGE_HALF = 6;
/** The walls and the round doorway (its middle and radius). */
const WALL = { left: 3, right: 28, top: 27, bottom: 42 } as const;
const DOOR = { x: 11, y: 35, r: 4.2 } as const;

/** Boards of every shade, a nail at the head of each, on a sill, standing on four flat stones. */
function walls(c: PixelCanvas): void {
  const rng = rngFor('hen house');
  fillRect(c, WALL.left - 1, WALL.top, 28, 17, BOARDS.outline);
  for (let x: number = WALL.left; x <= WALL.right;) {
    const width = Math.min(rng.int(4, 6), WALL.right - x + 1);
    // Each board bleached a little differently, one dark joint between it and the next.
    const [face, edge] = rng.chance(0.4)
      ? [BOARDS.light, BOARDS.highlight]
      : [BOARDS.base, BOARDS.light];
    fillRect(c, x, WALL.top, width, 16, face);
    fillRect(c, x, WALL.top, 1, 16, edge);
    fillRect(c, x + width - 1, WALL.top, 1, 16, BOARDS.dark);
    fillRect(c, x + 1, WALL.top + rng.int(5, 12), 1, rng.int(1, 2), BOARDS.dark); // the grain
    x += width;
  }
  shadeWall(c, WALL);
  fillRect(c, WALL.left - 1, WALL.bottom, 28, 3, TRIM.outline);
  board(c, WALL.left, WALL.bottom, 26, 2, TRIM, rng);
  // The gap under it, and its feet.
  fillRect(c, WALL.left, 45, 26, 2, INSIDE);
  const { outline, dark, base, light } = PALETTE.rock;
  for (const x of [2, 24]) {
    fillRect(c, x, 44, 6, 4, outline);
    fillRect(c, x + 1, 44, 4, 3, base);
    fillRect(c, x + 1, 44, 3, 1, light);
    fillRect(c, x + 1, 46, 4, 1, dark);
  }
}

/** The round doorway in its ring of wood and straw spilling out over its lower edge. */
function doorway(c: PixelCanvas): void {
  for (let y = DOOR.y - 6; y <= WALL.bottom; y++) {
    for (let x = DOOR.x - 6; x <= DOOR.x + 6; x++) {
      const out = Math.hypot(x - DOOR.x, y - DOOR.y);
      if (out <= DOOR.r) setPixel(c, x, y, INSIDE);
      else if (out <= DOOR.r + 1.2)
        setPixel(c, x, y, x + y < DOOR.x + DOOR.y ? TRIM.base : TRIM.dark);
    }
  }
  stamp(c, DOOR.x - 5, 38, ['..s.l...s..', '.lbslbsbl..', 'slblsblbsls'], {
    s: STRAW.highlight,
    l: STRAW.light,
    b: STRAW.base,
  });
}

/** The ramp down to the run, seen from the front: boards with a cleat across each. */
function ramp(c: PixelCanvas): void {
  for (let i = 0; i < 6; i++) {
    const y = 42 + i;
    const x = DOOR.x - 3 + Math.floor(i / 3);
    fillRect(c, x - 1, y, 9, 1, TRIM.outline);
    fillRect(c, x, y, 7, 1, i % 2 === 0 ? TRIM.highlight : BOARDS.dark);
    setPixel(c, x + 6, y, TRIM.base);
  }
  for (const [x, y] of [[7, 43], [16, 45], [6, 46]] as const) fillRect(c, x, y, 2, 1, STRAW.light); // prettier-ignore
}

/** The nesting box on the wall: a sloping lid, straw, and three eggs. */
function nestingBox(c: PixelCanvas): void {
  const rng = rngFor('nesting box');
  fillRect(c, 18, 32, 10, 9, TRIM.outline);
  fillRect(c, 19, 35, 8, 3, INSIDE);
  stamp(c, 19, 35, ['..we.we.', 'lwee.eel', 'slbslbsl'], {
    w: EGG.shine,
    e: EGG.base,
    s: STRAW.highlight,
    l: STRAW.light,
    b: STRAW.base,
  });
  setPixel(c, 22, 36, EGG.dark);
  board(c, 19, 38, 8, 2, TRIM, rng);
  fillRect(c, 17, 32, 12, 3, TRIM.outline);
  fillRect(c, 18, 32, 10, 1, ROOF.light);
  fillRect(c, 18, 33, 10, 1, ROOF.base);
  setPixel(c, 27, 32, ROOF.base);
  // Straws poking out over its front.
  for (const [x, y] of [[20, 38], [24, 38], [24, 39]] as const) setPixel(c, x, y, STRAW.light); // prettier-ignore
}

/** The iron rooster turning on its pole over the ridge. */
function weathervane(c: PixelCanvas): void {
  fillRect(c, 14, 6, 1, 6, IRON.base);
  stamp(
    c,
    10,
    0,
    [
      '.......r..',
      '.tt...rkr.',
      'tkkt..kkky',
      'kk.kkkkk..',
      '.kkkkkkk..',
      '..kkkkk...',
      '....k.....',
      'k...k...k.',
      'kkkkkkkkkk',
      'k...k...k.',
    ],
    { k: IRON.base, t: IRON.light, r: ROOF.base, y: PALETTE.gold.base },
  );
}

function henHouse(): PixelCanvas {
  const c = createPixelCanvas(W, H);
  walls(c);
  doorway(c);
  nestingBox(c);
  ramp(c);
  const { top, bottom } = ROOF_ROWS;
  const slope = (y: number): readonly [number, number] => {
    const down = Math.max(0, y - top) / (bottom - top);
    const half = RIDGE_HALF + down * (W / 2 - RIDGE_HALF);
    return [Math.max(0, Math.round(15.5 - half)), Math.min(W - 1, Math.round(15.5 + half))];
  };
  weathervane(c);
  layRoof(c, top, bottom, slope, ROOF, 'round');
  ridgeTiles(c, 10, 21, top, ROOF);
  softenEdge(c);
  return c;
}

export function paintCoopSprites(): SpriteSource[] {
  return [{ key: COOP_KEY, frames: [henHouse()] }];
}
