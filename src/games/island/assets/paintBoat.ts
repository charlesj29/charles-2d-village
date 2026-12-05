// The little cargo sailboat that comes to the dock some mornings, with its sailor in the stern:
// from the side (facing right, mirrored for left) and end on (coming towards you or going away),
// each under sail, moored with the sail furled, and the sailor lifting a crate ashore. Plus the
// crate and the sack it leaves on the shore.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  hexToRgba,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';

export const BOAT_KEYS = {
  side: 'boat_side',
  end: 'boat_end',
  crate: 'boat_crate',
  sack: 'boat_sack',
} as const;
/** Both views' frames: under sail, moored (sail furled), lifting a crate. */
export const BOAT_FRAMES = { sailing: 0, moored: 1, lifting: 2 } as const;

const C = {
  outline: '#3a2416',
  hull: '#9a6438',
  hullDark: '#6e4426',
  stripe: '#e8d8b8',
  mast: '#5c4430',
  sail: '#f4ecda',
  sailShade: '#d6c8a8',
  furled: '#e0d4b8',
  coat: '#3c4f86',
  coatDark: '#2a3866',
  skin: '#f0c49c',
  cap: '#f4f0e6',
  capBand: '#2a3866',
  crate: '#c08a52',
  crateDark: '#8a5c32',
  sack: '#d8c49a',
  sackDark: '#a89068',
  rope: '#8a6a48',
} as const;

type Paint = (x: number, y: number, hex: string) => void;

function painter(canvas: PixelCanvas): Paint {
  return (x, y, hex) => {
    if (x >= 0 && y >= 0 && x < canvas.width && y < canvas.height) {
      setPixel(canvas, x, y, hexToRgba(hex));
    }
  };
}

function rect(paint: Paint, x: number, y: number, w: number, h: number, hex: string): void {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) paint(x + i, y + j, hex);
}

const SIDE = { width: 28, height: 26, mast: 15, deck: 18 } as const;

/** The sailor, side on: cap, face, coat (`arms` up: holding a crate over the side). */
function sailorSide(paint: Paint, x: number, top: number, lifting: boolean): void {
  rect(paint, x, top, 4, 1, C.cap);
  rect(paint, x, top + 1, 4, 1, C.capBand);
  rect(paint, x, top + 2, 4, 2, C.skin);
  paint(x + 3, top + 2, C.outline); // eye, looking ahead
  rect(paint, x - 1, top + 4, 5, 3, C.coat);
  rect(paint, x - 1, top + 6, 5, 1, C.coatDark);
  if (lifting) {
    // Arms up over the gunwale with a crate.
    rect(paint, x + 4, top + 1, 2, 3, C.coat);
    rect(paint, x + 5, top - 4, 5, 5, C.crate);
    rect(paint, x + 5, top - 4, 5, 1, C.crateDark);
    rect(paint, x + 5, top, 5, 1, C.crateDark);
    paint(x + 7, top - 2, C.crateDark);
  } else {
    rect(paint, x + 3, top + 5, 2, 1, C.coat);
  }
}

function paintSide(frame: number): PixelCanvas {
  const canvas = createPixelCanvas(SIDE.width, SIDE.height);
  const paint = painter(canvas);
  const { mast, deck } = SIDE;
  // The mast.
  for (let y = 1; y < deck; y++) paint(mast, y, C.mast);
  if (frame === BOAT_FRAMES.sailing) {
    // The mainsail behind the mast, filling towards the bow; a small jib before it.
    for (let y = 2; y < deck - 2; y++) {
      const reach = Math.min(9, Math.floor((y - 1) * 0.75));
      for (let i = 1; i <= reach; i++) paint(mast - i, y, i === reach ? C.sailShade : C.sail);
    }
    rect(paint, mast - 9, deck - 2, 9, 1, C.mast); // the boom
    for (let y = 4; y < deck - 3; y++) {
      const reach = Math.floor((y - 3) * 0.5);
      for (let i = 1; i <= reach; i++) paint(mast + i, y, i === reach ? C.sailShade : C.sail);
    }
  } else {
    // Furled along the boom, tied with rope.
    rect(paint, mast - 9, deck - 3, 9, 2, C.furled);
    rect(paint, mast - 9, deck - 2, 9, 1, C.mast);
    paint(mast - 3, deck - 3, C.rope);
    paint(mast - 7, deck - 3, C.rope);
  }
  // The sailor in the stern.
  sailorSide(paint, 4, deck - 7, frame === BOAT_FRAMES.lifting);
  // The hull: a gunwale, sides curving in to the keel, a pale stripe, the bow rising a little.
  const hullRows = 6;
  for (let r = 0; r < hullRows; r++) {
    const left = 1 + Math.floor(r * 0.6);
    const right = SIDE.width - 2 - Math.floor(r * 1.1);
    for (let x = left; x <= right; x++) {
      const edge = x === left || x === right || r === 0 || r === hullRows - 1;
      paint(x, deck + r, edge ? C.outline : r === 2 ? C.stripe : r >= 4 ? C.hullDark : C.hull);
    }
  }
  // The bow's prow and the stern post.
  paint(SIDE.width - 1, deck - 1, C.outline);
  paint(SIDE.width - 2, deck - 1, C.outline);
  paint(1, deck - 1, C.outline);
  return canvas;
}

const END = { width: 16, height: 26, mast: 8, deck: 18 } as const;

function paintEnd(frame: number): PixelCanvas {
  const canvas = createPixelCanvas(END.width, END.height);
  const paint = painter(canvas);
  const { mast, deck } = END;
  for (let y = 1; y < deck; y++) paint(mast, y, C.mast);
  if (frame === BOAT_FRAMES.sailing) {
    // The sail nearly edge on: a bellied sliver beside the mast.
    for (let y = 2; y < deck - 2; y++) {
      const belly = y > 4 && y < deck - 4 ? 3 : 2;
      for (let i = 1; i <= belly; i++) paint(mast + i, y, i === belly ? C.sailShade : C.sail);
    }
    rect(paint, mast + 1, deck - 2, 3, 1, C.mast);
  } else {
    rect(paint, mast - 1, deck - 3, 3, 2, C.furled);
    paint(mast, deck - 3, C.rope);
  }
  // The sailor beside the mast.
  const sx = 3;
  const top = deck - 7;
  rect(paint, sx, top, 4, 1, C.cap);
  rect(paint, sx, top + 1, 4, 1, C.capBand);
  rect(paint, sx, top + 2, 4, 2, C.skin);
  paint(sx + 1, top + 2, C.outline);
  paint(sx + 2, top + 2, C.outline);
  rect(paint, sx - 1, top + 4, 6, 3, C.coat);
  if (frame === BOAT_FRAMES.lifting) {
    rect(paint, sx - 1, top - 5, 6, 5, C.crate);
    rect(paint, sx - 1, top - 5, 6, 1, C.crateDark);
    rect(paint, sx - 1, top - 1, 6, 1, C.crateDark);
  }
  // The hull end on: a rounded U.
  const hullRows = 6;
  for (let r = 0; r < hullRows; r++) {
    const inset = r < 3 ? 0 : r - 2;
    const left = 1 + inset;
    const right = END.width - 2 - inset;
    for (let x = left; x <= right; x++) {
      const edge = x === left || x === right || r === 0 || r === hullRows - 1;
      paint(x, deck + r, edge ? C.outline : r === 2 ? C.stripe : r >= 4 ? C.hullDark : C.hull);
    }
  }
  return canvas;
}

function paintCrate(): PixelCanvas {
  const canvas = createPixelCanvas(10, 9);
  const paint = painter(canvas);
  rect(paint, 0, 0, 10, 9, C.outline);
  rect(paint, 1, 1, 8, 7, C.crate);
  rect(paint, 1, 3, 8, 1, C.crateDark);
  rect(paint, 1, 6, 8, 1, C.crateDark);
  for (let i = 1; i < 8; i++) paint(i + 1, 8 - i, C.crateDark); // the brace
  return canvas;
}

function paintSack(): PixelCanvas {
  const canvas = createPixelCanvas(9, 9);
  const paint = painter(canvas);
  const rows = [
    '...ooo...',
    '..oror...',
    '.osssso..',
    'osssssso.',
    'osssssSo.',
    'ossssSSo.',
    'osssSSSo.',
    '.oSSSSo..',
    '..oooo...',
  ];
  const hex: Readonly<Record<string, string>> = {
    o: C.outline,
    r: C.rope,
    s: C.sack,
    S: C.sackDark,
  };
  rows.forEach((row, y) => {
    [...row].forEach((letter, x) => {
      const colour = hex[letter];
      if (colour) paint(x, y, colour);
    });
  });
  return canvas;
}

export function paintBoatSprites(): SpriteSource[] {
  const frames = [BOAT_FRAMES.sailing, BOAT_FRAMES.moored, BOAT_FRAMES.lifting];
  return [
    { key: BOAT_KEYS.side, frames: frames.map(paintSide) },
    { key: BOAT_KEYS.end, frames: frames.map(paintEnd) },
    { key: BOAT_KEYS.crate, frames: [paintCrate()] },
    { key: BOAT_KEYS.sack, frames: [paintSack()] },
  ];
}
