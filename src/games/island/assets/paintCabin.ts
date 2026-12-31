// The cottage: 96×80 px, a single storey. The bottom 64 px match its 6×4-tile
// footprint; the roof rises one tile above it. Cozy 16-bit style (original design): a tiled
// back roof and side wing, a timber-framed front gable over the door, plaster
// walls, shuttered windows with flower boxes, a canopy over the door with a
// hanging basket, roses, a field-stone chimney, a stone footing and steps.
// Light comes from the top-left: left roof planes are lit, right ones shaded.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';
import { chimney, stoneBase } from './masonry';
import { TILE_PX } from './paint';
import { O, paintedWall, rafterEnds, softenEdge, wallEdges, windowAt } from './paintHouseParts';
import { climbingRose, door, eaveShadow, shadeWall, tones } from './paintHouseTouches';
import { PALETTE } from './palette';
import { gableSlopes, layRoof, ridgeTiles } from './roofing';

const WIDTH = TILE_PX * 6;
const HEIGHT = TILE_PX * 5;
/** Door tile (third from the left), matching the registry's door. */
const DOOR_X = TILE_PX * 2 + TILE_PX / 2;
const GABLE = { x: DOOR_X, top: 8, foot: 47, half: 34 } as const;
/** How thick the gable's bands of tiles are. */
const SLOPE_PX = 8;
const WALL_BOTTOM = 69;
const FOOTING = { top: 70, bottom: 77 } as const;
const FRONT = { left: 12, right: 65, top: 46, bottom: WALL_BOTTOM } as const;
const WING = { left: 66, right: 91, top: 42, bottom: WALL_BOTTOM } as const;
const WING_ROOF = { left: 60, right: 95, top: 19, eave: 41 } as const;
const BACK_ROOF = { left: 5, right: 66, top: 15, eave: 43 } as const;
const DOOR_TOP = 52;

const { roof } = PALETTE;
const C = PALETTE.cottage;
const LOOK = {
  door: tones('#a8683a', '#80481f', '#553012'),
  shutters: tones('#7fae74', '#558250', '#375a38'),
  curtains: tones('#fffaf0', '#fbeedb', '#dcc6a4'),
  frame: tones('#fffaf0', '#f0e2c6', '#a98a62'),
};

/** The cottage's front door: its middle, its top and the top step (for what hangs on it by season). */
export const CABIN_DOOR = { x: DOOR_X, top: DOOR_TOP, bottom: FOOTING.top } as const;

/** A dark timber, lit along its top or left edge. */
function timber(c: PixelCanvas, x: number, y: number, w: number, h: number): void {
  fillRect(c, x, y, w, h, C.beamDark);
  if (w >= h) fillRect(c, x, y, w, Math.max(1, h - 1), C.beam);
  else fillRect(c, x, y, Math.max(1, w - 1), h, C.beam);
}

/** The plaster inside the gable, timbered: a king post, a crossbeam and curved braces. */
function gableFace(c: PixelCanvas): void {
  const { x: cx, top, foot, half } = GABLE;
  const inner = (y: number): number => Math.round(((y - top) / (foot - top)) * half) - SLOPE_PX;
  for (let y = top; y <= foot; y++) {
    const w = inner(y);
    if (w < 1) continue;
    fillRect(c, cx - w, y, w * 2 + 1, 1, C.plasterLight);
    for (let x = cx - w; x <= cx + w; x++) if ((x * 5 + y * 11) % 41 === 0) setPixel(c, x, y, C.plaster); // prettier-ignore
    // The slopes' shade on the plaster, deeper on the right.
    for (const [dx, tone] of [[w - 3, C.plaster], [w - 4, C.plaster]] as const) if (dx > 0) setPixel(c, cx - dx, y, tone); // prettier-ignore
  }
  const beamY = foot - 13;
  timber(c, cx - 1, top + SLOPE_PX + 8, 3, foot - top - SLOPE_PX - 8);
  timber(c, cx - inner(beamY), beamY, inner(beamY) * 2 + 1, 3);
  for (let i = 0; i < 11; i++) {
    const bow = Math.round(Math.sin((i / 10) * Math.PI) * 1.4);
    for (const side of [-1, 1]) {
      const x = cx + side * (4 + i + bow);
      setPixel(c, x, beamY + 3 + i, C.beam);
      setPixel(c, x + 1, beamY + 3 + i, C.beamDark);
    }
  }
}

/** A small tiled canopy over the door on two brackets, with a hanging basket of flowers. */
function canopy(c: PixelCanvas): void {
  const [left, right, top, bottom] = [DOOR_X - 13, DOOR_X + 13, 43, 48];
  eaveShadow(c, left + 1, right - 1, bottom + 2, 2);
  layRoof(c, top, bottom, (y) => [left + bottom - y, right - bottom + y], roof);
  for (let i = 0; i < 4; i++) {
    setPixel(c, left + 1 + i, bottom + 5 - i, C.beam);
    setPixel(c, right - 1 - i, bottom + 5 - i, C.beamDark);
  }
  // The basket hangs off the left end, clear of the door and the windows.
  const [x, y] = [left + 1, bottom + 2];
  setPixel(c, x + 1, y, O);
  fillRect(c, x - 1, y + 1, 4, 3, PALETTE.oak.base);
  fillRect(c, x - 1, y + 1, 2, 1, PALETTE.oak.light);
  setPixel(c, x, y + 2, PALETTE.flowers.red.petal);
  setPixel(c, x + 2, y + 1, PALETTE.flowers.yellow.petal);
  setPixel(c, x - 1, y + 3, PALETTE.flowers.white.petal);
  fillRect(c, x, y + 4, 3, 2, C.box);
  fillRect(c, x, y + 5, 3, 1, C.boxDark);
}

/** Worn stone steps from the door down to the trail. */
function steps(c: PixelCanvas): void {
  for (let step = 0; step < 3; step++) {
    const y = FOOTING.top + step * 3;
    const half = 9 + step;
    fillRect(c, DOOR_X - half, y, half * 2, 3, C.stoneDark);
    fillRect(c, DOOR_X - half + 1, y, half * 2 - 2, 2, C.stone);
    fillRect(c, DOOR_X - half + 1, y, half * 2 - 3, 1, C.stoneLight);
  }
}

function cottage(): { canvas: PixelCanvas; chimneyTop: { x: number; y: number } } {
  const c = createPixelCanvas(WIDTH, HEIGHT);
  const flat = (box: { readonly left: number; readonly right: number }) => (): readonly [number, number] => [box.left, box.right]; // prettier-ignore
  layRoof(c, BACK_ROOF.top, BACK_ROOF.eave, flat(BACK_ROOF), roof);
  ridgeTiles(c, BACK_ROOF.left + 1, BACK_ROOF.right, BACK_ROOF.top - 1, roof);
  // The wing on the right, its chimney behind the ridge.
  paintedWall(c, WING, C.plasterLight, C.plaster);
  wallEdges(c, WING);
  shadeWall(c, WING);
  rafterEnds(c, WING.left + 6, WING.right, WING.top);
  timber(c, WING.right - 2, WING.top, 3, WING.bottom - WING.top + 1);
  const chimneyTop = chimney(c, 76, 9, 14, { build: 'field' });
  layRoof(c, WING_ROOF.top, WING_ROOF.eave, flat(WING_ROOF), roof);
  ridgeTiles(c, WING_ROOF.left + 1, WING_ROOF.right - 1, WING_ROOF.top - 1, roof);
  const window = { flowers: true, frame: LOOK.frame, curtains: LOOK.curtains, shutters: LOOK.shutters }; // prettier-ignore
  windowAt(c, 75, 53, 9, window);
  // The front, under its gable.
  paintedWall(c, FRONT, C.plasterLight, C.plaster);
  wallEdges(c, FRONT);
  shadeWall(c, { ...FRONT, top: GABLE.foot + 1 });
  for (const x of [FRONT.left, FRONT.right - 2]) timber(c, x, FRONT.top, 3, WALL_BOTTOM - FRONT.top + 1); // prettier-ignore
  gableFace(c);
  gableSlopes(c, GABLE, SLOPE_PX, roof, { light: PALETTE.wall.light, base: C.beam, dark: C.beamDark }); // prettier-ignore
  windowAt(c, 53, 53, 8, { ...window, shutters: false }, 9);
  windowAt(c, 17, 53, 8, { ...window, shutters: false }, 9);
  stoneBase(c, 11, 92, FOOTING.top, FOOTING.bottom, DOOR_X);
  door(c, DOOR_X, FOOTING.top, LOOK.door, 'arched', FOOTING.top - DOOR_TOP);
  canopy(c);
  climbingRose(c, 62, WALL_BOTTOM, 17);
  steps(c);
  softenEdge(c);
  return { canvas: c, chimneyTop };
}

/** Where smoke leaves the cottage's chimney (sprite pixels from the top-left). */
export const CABIN_CHIMNEY_TOP = cottage().chimneyTop;

export function paintCabinSprites(): SpriteSource[] {
  return [{ key: 'cabin', frames: [cottage().canvas] }];
}
