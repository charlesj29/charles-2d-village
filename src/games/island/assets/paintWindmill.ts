// Old Tom's windmill (core/world/windmill.ts has its measures): a round, limewashed tower on a footing of
// field stones, ivy climbing its sunny side, an arched door with flour sacks
// beside it, two small windows (their glass lights up at night, see paintLights.ts) and a cap of thick
// thatch (it gathers snow in winter, see paintRoofSnow.ts). Lit from the top left. The sails are painted
// apart (paintWindmillSails.ts), so render/WindmillSails can turn them.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  hexToRgba,
  setPixel,
  type PixelCanvas,
  type Rgba,
} from '@/shared/render/pixelCanvas';
import { WINDMILL_HUB_AT, WINDMILL_SPRITE } from '../core/world/windmill';
import { stoneBase } from './masonry';
import { stamp } from './paint';
import { PALETTE } from './palette';
import { softenEdge } from './paintHouseParts';
import { eaveShadow, ivy } from './paintHouseTouches';
import { paintSailSprites } from './paintWindmillSails';
import { roofTones } from './roofing';
import { rngFor } from './roomTones';

const O = PALETTE.wall.outline;
/** Limewash, from the lit side round to the shaded one. */
const LIME = ['#f6ead0', '#fffaee', '#fdf2dc', '#f4e6c8', '#e6d4b0', '#d2bc94', '#b89e78'].map(
  (c) => hexToRgba(c),
);
const WOOD = PALETTE.dock;
const SACK = PALETTE.fence;
const GOLD = PALETTE.gold;
/** The cap is roofing: only it is thatch-coloured, so only it gathers snow. */
const THATCH = PALETTE.thatch;

const CX = WINDMILL_HUB_AT.x;
const FOOTING = { top: 68, bottom: 76, half: 19 } as const;
const TOWER_TOP = 27;
const CAP = { top: 6, bottom: 28, half: 15 } as const;
const COAT_PX = 6;

/** Half the tower's width at a row: it tapers, flaring a little at its foot. */
const towerHalf = (y: number): number => {
  const down = (y - TOWER_TOP) / (FOOTING.top - TOWER_TOP);
  return Math.round(11 + 4.4 * down + 1.8 * down ** 4);
};

function tower(c: PixelCanvas): void {
  const rng = rngFor('windmill');
  for (let y = TOWER_TOP; y < FOOTING.top; y++) {
    const half = towerHalf(y);
    for (let x = CX - half; x < CX + half; x++) {
      const across = (x + 0.5 - (CX - half)) / (2 * half);
      // Round: brightest a third of the way in; the bands' edges broken up like brushed lime.
      const brushed = (((x * 5 + y * 3) % 4) - 1.5) * 0.018;
      const band = Math.min(6, Math.max(0, Math.floor((across + brushed) * 7.2)));
      setPixel(c, x, y, x === CX - half || x === CX + half - 1 ? O : (LIME[band] ?? O));
    }
  }
  // Trowel marks.
  for (let i = 0; i < 16; i++) {
    const y = rng.int(31, 65);
    const x = CX + rng.int(-towerHalf(y) + 3, towerHalf(y) - 7);
    fillRect(c, x, y, rng.int(2, 3), 1, LIME[x < CX ? 3 : 5] ?? O);
  }
  eaveShadow(c, CX - 10, CX + 9, CAP.bottom + 1);
}

/** A small arched window in a wooden frame, on a stone sill: glass behind glazing bars, a glint in it. */
function window(c: PixelCanvas, x: number, y: number): void {
  stamp(c, x - 1, y - 1, ['..oooo..', '.owwwwo.', 'owgbggdo', 'owgbggdo', 'owbbbbdo', 'owgbggdo', 'owgbggdo', 'llllllls', '.oooooo.'], {
    o: O,
    w: WOOD.light,
    b: WOOD.base,
    d: WOOD.dark,
    g: PALETTE.cabin.glass,
    l: PALETTE.rock.highlight,
    s: PALETTE.rock.base,
  }); // prettier-ignore
  setPixel(c, x + 1, y + 1, PALETTE.cabin.shine);
}

/** The door: arched boards on iron hinges, in a ring of stones. */
function door(c: PixelCanvas): void {
  const { top, bottom } = { top: FOOTING.bottom - 17, bottom: FOOTING.bottom };
  const { highlight, light, base, dark, outline } = PALETTE.rock;
  for (let y = top - 3; y <= bottom; y++) {
    for (let x = CX - 9; x < CX + 9; x++) {
      const dx = x + 0.5 - CX;
      const out = Math.hypot(dx, Math.min(0, y + 0.5 - (top + 6)));
      if (out > 8.6) continue;
      const turn = y < top + 6 ? Math.floor(((Math.atan2(y + 0.5 - top - 6, dx) + Math.PI) / Math.PI) * 7) : Math.floor(y / 4) + (dx < 0 ? 0 : 1); // prettier-ignore
      if (out > 7.7) setPixel(c, x, y, outline);
      else if (out > 5.6)
        setPixel(c, x, y, turn % 2 === 0 ? (dx < 0 ? highlight : light) : dx < 0 ? light : base); // prettier-ignore
      else if (out > 4.9) setPixel(c, x, y, O);
      else {
        const seam = (x - CX + 9) % 3 === 0;
        setPixel(c, x, y, seam ? PALETTE.cabin.doorDark : x < CX ? WOOD.base : WOOD.dark);
      }
    }
  }
  fillRect(c, CX - 7, top + 10, 2, 1, dark);
  for (const y of [top + 7, bottom - 4]) {
    fillRect(c, CX - 4, y, 5, 1, PALETTE.charcoal.dark);
    setPixel(c, CX - 3, y, PALETTE.charcoal.highlight);
  }
  setPixel(c, CX + 3, top + 11, GOLD.light);
  // A worn step before it.
  fillRect(c, CX - 8, bottom + 1, 16, 3, outline);
  fillRect(c, CX - 7, bottom + 1, 14, 1, highlight);
  fillRect(c, CX - 7, bottom + 2, 14, 1, base);
}

/** Flour sacks by the door, tied at the neck, one slumped against the other. */
function sacks(c: PixelCanvas): void {
  const colours = { o: SACK.outline, h: SACK.highlight, l: SACK.light, b: SACK.base, d: SACK.dark, t: PALETTE.roof.base }; // prettier-ignore
  const sack = [
    '..ohlo..',
    '...tt...',
    '.ohllbo.',
    'ohhllbbo',
    'ohllllbo',
    'olllbbdo',
    'obbbbddo',
    '.oooooo.',
  ];
  stamp(
    c,
    CX + 14,
    FOOTING.bottom - 6,
    sack.map((row) => row),
    colours,
  );
  stamp(c, CX + 9, FOOTING.bottom - 4, sack, colours);
}

/** The cap: a dome of thatch laid in ragged coats, a stitched band round its crown, a gilded finial. */
function cap(c: PixelCanvas): void {
  const tones = roofTones(THATCH);
  const at = (level: number): Rgba =>
    tones[Math.min(6, Math.max(0, Math.round(level)))] ?? THATCH.base;
  const rng = rngFor('windmill cap');
  const straws = Array.from(
    { length: 2 * CAP.half },
    () => [rng.range(-1, 1), rng.int(0, 2)] as const,
  );
  for (let y = CAP.top; y <= CAP.bottom; y++) {
    const down = (y - CAP.top) / (CAP.bottom - CAP.top);
    const half = Math.max(3, Math.round(CAP.half * Math.sqrt(1 - (1 - down) ** 2.2)));
    for (let x = CX - half; x < CX + half; x++) {
      const out = (x + 0.5 - CX) / half;
      if (y === CAP.top || x === CX - half || x === CX + half - 1) {
        setPixel(c, x, y, THATCH.outline);
        continue;
      }
      const [own, ragged] = straws[x - CX + CAP.half] ?? [0, 0];
      const along = y - CAP.top + ragged - Math.round(out * out * 3);
      const v = ((along % COAT_PX) + COAT_PX) % COAT_PX;
      let level = 3.3 - out * 1.9 - down * 0.7 + own * 0.8;
      if (v === 0) level = 0.6;
      else if (v === COAT_PX - 1) level += 1;
      // The band stitched round the crown.
      if (along >= 5 && along <= 7) level = along === 6 && (x + y) % 3 === 0 ? 0 : 4.6 - out * 1.8;
      setPixel(c, x, y, at(level));
    }
  }
  // The eave, thick and cut straight, a few straws hanging below it.
  fillRect(c, CX - CAP.half, CAP.bottom - 1, CAP.half * 2, 1, at(1));
  fillRect(c, CX - CAP.half, CAP.bottom, CAP.half * 2, 1, THATCH.outline);
  for (const x of [-15, 14]) setPixel(c, CX + x, CAP.bottom - 1, THATCH.outline);
  fillRect(c, CX - 1, CAP.top - 3, 2, 4, WOOD.outline);
  stamp(c, CX - 2, CAP.top - 6, ['.oo.', 'ohgo', '.oo.'], { o: GOLD.outline, h: GOLD.highlight, g: GOLD.base }); // prettier-ignore
  // Where the sails' shaft comes out of the cap: a boarded housing.
  stamp(c, CX - 5, WINDMILL_HUB_AT.y - 5, ['..oooooo..', '.ohhhllbo.', 'ohlbbbbbdo', 'olbooooddo', 'olboooobdo', 'olboooobdo', 'olbbbbbbdo', 'oddddddddo', '.oooooooo.'], {
    o: WOOD.outline,
    h: WOOD.highlight,
    l: WOOD.light,
    b: WOOD.base,
    d: WOOD.dark,
  }); // prettier-ignore
}

function paintTower(): PixelCanvas {
  const c = createPixelCanvas(WINDMILL_SPRITE.width, WINDMILL_SPRITE.height);
  tower(c);
  const { top, bottom, half } = FOOTING;
  fillRect(c, CX - half, top - 1, half * 2, bottom - top + 2, O);
  stoneBase(c, CX - half + 1, CX + half - 2, top, bottom - 1, CX);
  // Shade round the footing's far side.
  eaveShadow(c, CX + 12, CX + half - 2, top, 3);
  ivy(c, CX - 15, top, 19);
  window(c, CX - 3, 33);
  window(c, CX + 5, 46);
  door(c);
  sacks(c);
  cap(c);
  softenEdge(c);
  return c;
}

export function paintWindmillSprites(): SpriteSource[] {
  return [{ key: 'windmill', frames: [paintTower()] }, ...paintSailSprites()];
}
