// The lighthouse on the shore (core/world/lighthouse.ts has its measures): a round white tower, tapering,
// with two red bands curving round it, a blue door in a ring of stones on a footing of field stones, mossy
// boulders at its foot, an iron gallery, the lamp room (window glass and a lamp-shade lamp: both light up at
// night, see paintLights.ts) and a ribbed red dome with a gold ball on top. Lit from the top left. Also its
// lamp's soft glow.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  getPixel,
  hexToRgba,
  isOpaqueAt,
  setPixel,
  type PixelCanvas,
  type Rgba,
} from '@/shared/render/pixelCanvas';
import { LIGHTHOUSE_SPRITE } from '../core/world/lighthouse';
import { stoneBase } from './masonry';
import { stamp } from './paint';
import { softenEdge } from './paintHouseParts';
import { eaveShadow, tones } from './paintHouseTouches';
import { roundRow, stoneDoor, towerWindow } from './paintTowerParts';
import { PALETTE } from './palette';
import { roofTones } from './roofing';
import { rngFor } from './roomTones';
import { paintStone, type Lump } from './stonework';
import { rimAround } from './timber';

const ramp = (...hexes: readonly string[]): readonly Rgba[] => hexes.map((hex) => hexToRgba(hex));
/** Whitewash and red paint, from the lit side round to the shaded one. */
const WHITE = ramp('#eceaf2', '#ffffff', '#fbfafd', '#efedf4', '#dedae8', '#c6c2d4', '#a8a4ba');
/** (A shade apart from the dome's tiles, which gather snow in winter: see paintRoofSnow.ts.) */
const BAND = ramp('#dc6a56', '#ee8c76', '#e07260', '#ce5240', '#b64234', '#9a3428', '#7e2a20');
const OUTLINE = hexToRgba('#4a4656');
const BLUE = tones('#4a8cae', '#33708f', '#1f4c66');
const RED = PALETTE.roof;
const IRON = PALETTE.charcoal;
const GOLD = PALETTE.gold;
const GLASS = PALETTE.cabin.glass;
const SHINE = PALETTE.cabin.shine;

/** Atlas key of the glow round its lamp at night. */
export const LIGHTHOUSE_GLOW_KEY = 'glow_lighthouse';

const CX = 24;
const FOOT = { top: 81, bottom: 89, half: 18 } as const;
const TOWER_TOP = 33;
const GALLERY_Y = 30;
const LANTERN_TOP = 18;
const DOME = { top: 10, rows: 8, half: 12 } as const;
/** The bands: where each starts, and how deep they are. */
const BANDS = { from: [41, 65], deep: 9, bulge: 2.6 } as const;

function tower(c: PixelCanvas): void {
  const rng = rngFor('lighthouse');
  for (let y = TOWER_TOP; y < FOOT.top; y++) {
    const down = (y - TOWER_TOP) / (FOOT.top - TOWER_TOP);
    const half = Math.round(10 + 3.4 * down + 1.2 * down ** 4);
    // The bands go round the tower: lowest in the middle, where it is nearest.
    const painted = (across: number): readonly Rgba[] => {
      const at = y - BANDS.bulge * (1 - (2 * across - 1) ** 2);
      return BANDS.from.some((from) => at >= from - 1 && at < from - 1 + BANDS.deep) ? BAND : WHITE;
    };
    roundRow(c, CX, y, half, painted, OUTLINE);
  }
  // Salt and weather: a few worn marks.
  for (let i = 0; i < 12; i++) {
    const [x, y] = [CX + rng.int(-7, 5), rng.int(52, 62)];
    fillRect(c, x, y, rng.int(1, 3), 1, WHITE[x < CX ? 3 : 5] ?? OUTLINE);
  }
  eaveShadow(c, CX - 9, CX + 8, GALLERY_Y + 4);
}

/** Boulders round its foot, the nearest in front, moss on some (not before the door). */
function rocks(c: PixelCanvas): void {
  const stones: readonly (readonly [lumps: readonly Lump[], mossy: number])[] = [
    [[{ x: 4, y: 79, rx: 3, ry: 2.6 }], 0],
    [[{ x: 6, y: 87, rx: 5.2, ry: 4.6 }, { x: 11.5, y: 90, rx: 3, ry: 2.4 }], 0.5],
    [[{ x: 43, y: 86, rx: 4.6, ry: 4.6 }, { x: 36.5, y: 89.5, rx: 4, ry: 3.2 }], 0.4],
  ]; // prettier-ignore
  stones.forEach(([lumps, mossy], i) => {
    const layer = createPixelCanvas(c.width, c.height);
    paintStone(layer, lumps, PALETTE.rock, rngFor(`lighthouse rocks ${i}`), mossy);
    rimAround(layer);
    for (let y = 0; y < c.height; y++) {
      for (let x = 0; x < c.width; x++) {
        if (isOpaqueAt(layer, x, y)) setPixel(c, x, y, getPixel(layer, x, y));
      }
    }
  });
}

/** The gallery: an iron deck on brackets round the lamp room, a railing with balusters. */
function gallery(c: PixelCanvas): void {
  const y = GALLERY_Y;
  for (const [x, dx] of [[CX - 12, 1], [CX + 11, -1]] as const) for (let i = 0; i < 3; i++) setPixel(c, x + i * dx, y + 4 + i, IRON.base); // prettier-ignore
  fillRect(c, CX - 15, y, 30, 4, IRON.outline);
  fillRect(c, CX - 14, y, 28, 1, IRON.highlight);
  fillRect(c, CX - 14, y + 1, 28, 1, IRON.light);
  fillRect(c, CX - 14, y + 2, 28, 1, IRON.base);
  for (let x = CX - 15; x <= CX + 14; x += 1) {
    const post = (x - CX + 15) % 29 === 0;
    if (post || (x - CX + 15) % 4 === 0) fillRect(c, x, y - 5, 1, 5, post ? IRON.dark : IRON.base);
  }
  fillRect(c, CX - 15, y - 6, 30, 1, IRON.highlight);
  fillRect(c, CX - 15, y - 5, 30, 1, IRON.base);
}

/** The lamp room: glass between iron posts, the lamp burning on its stand. */
function lampRoom(c: PixelCanvas): void {
  const top = LANTERN_TOP;
  fillRect(c, CX - 8, top, 16, 12, IRON.outline);
  fillRect(c, CX - 7, top + 1, 14, 10, GLASS);
  for (const x of [CX - 4, CX + 3]) fillRect(c, x, top + 1, 1, 10, IRON.base);
  stamp(c, CX - 3, top + 2, ['.gggg.', 'gllllg', '.llll.', '.llll.', '.llll.', '.llll.', 'gllllg', '.gkkg.', '.kkkk.'], {
    g: GOLD.base,
    l: PALETTE.lampShade,
    k: IRON.dark,
  }); // prettier-ignore
  for (const [x, y] of [[-7, 2], [-6, 2], [-7, 3], [5, 2]] as const) setPixel(c, CX + x, top + y, SHINE); // prettier-ignore
}

/** The dome: ribbed red tiles, wider than the lamp room under it, a gold ball on a spike. */
function dome(c: PixelCanvas): void {
  const shades = roofTones(RED);
  for (let r = 0; r < DOME.rows; r++) {
    const y = DOME.top + r;
    const half = Math.max(
      3,
      Math.round(DOME.half * Math.sqrt(1 - ((DOME.rows - 1 - r) / DOME.rows) ** 2)),
    );
    for (let x = CX - half; x < CX + half; x++) {
      const out = (x + 0.5 - CX) / half;
      // (The ribs run down from the top, bunching together towards the sides.)
      const rib = Math.floor((Math.asin(out) / Math.PI + 0.5) * 7 + 0.5);
      const nextRib = Math.floor(
        (Math.asin(Math.min(1, out + 1 / half)) / Math.PI + 0.5) * 7 + 0.5,
      );
      const level = nextRib !== rib ? 0 : 3.6 - out * 2.2 - (r / DOME.rows) * 1.1;
      const edge = r === 0 || x === CX - half || x === CX + half - 1;
      setPixel(c, x, y, edge ? RED.outline : (shades[Math.max(0, Math.min(6, Math.round(level)))] ?? RED.base)); // prettier-ignore
    }
  }
  fillRect(c, CX - DOME.half, DOME.top + DOME.rows, DOME.half * 2, 1, RED.outline);
  fillRect(c, CX - 1, DOME.top - 1, 2, 1, IRON.dark);
  stamp(c, CX - 3, DOME.top - 6, ['..oo..', '.ohgo.', 'ohggdo', 'oggddo', '.oooo.'], { o: GOLD.outline, h: GOLD.highlight, g: GOLD.base, d: GOLD.dark }); // prettier-ignore
}

function paintLighthouse(): PixelCanvas {
  const c = createPixelCanvas(LIGHTHOUSE_SPRITE.width, LIGHTHOUSE_SPRITE.height);
  tower(c);
  const { top, bottom, half } = FOOT;
  fillRect(c, CX - half, top - 1, half * 2, bottom - top + 2, PALETTE.rock.outline);
  stoneBase(c, CX - half + 1, CX + half - 2, top, bottom - 1, CX);
  eaveShadow(c, CX + 12, CX + half - 2, top, 3);
  towerWindow(c, CX - 3, 53);
  stoneDoor(c, CX, bottom, BLUE);
  gallery(c);
  lampRoom(c);
  dome(c);
  rocks(c);
  softenEdge(c);
  return c;
}

/** Where the lamp is in the sprite (px from its top left): the glow is centred there. */
export const LIGHTHOUSE_LAMP_AT = { x: 24, y: 25 } as const;
const GLOW_SIZE = { width: 76, height: 60 } as const;

/** A soft warm halo in rings (blended; faded in at night). */
function glow(): PixelCanvas {
  const { width, height } = GLOW_SIZE;
  const k = createPixelCanvas(width, height);
  const alphas = [18, 34, 54, 80] as const;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const d = Math.hypot(
        (x + 0.5 - width / 2) / (width / 2),
        (y + 0.5 - height / 2) / (height / 2),
      );
      const ring = Math.floor((1 - d) * alphas.length * 1.4);
      const alpha = alphas[Math.min(alphas.length - 1, ring)];
      if (d < 1 && alpha !== undefined) setPixel(k, x, y, hexToRgba('#ffc861', alpha));
    }
  }
  return k;
}

export function paintLighthouseSprites(): SpriteSource[] {
  return [
    { key: 'lighthouse', frames: [paintLighthouse()] },
    { key: LIGHTHOUSE_GLOW_KEY, frames: [glow()] },
  ];
}
