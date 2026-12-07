// The lighthouse on the shore (core/world/lighthouse.ts has its measures): a white tower,
// tapering, two red bands, an arched door on a stone plinth, an iron gallery with a railing, the
// lamp room (window glass and a lamp-shade lamp: both light up at night, see paintLights.ts) and
// a red dome with a gold ball on top. Lit from the top left. Also its lamp's soft glow.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  hexToRgba,
  setPixel,
  type PixelCanvas,
  type Rgba,
} from '@/shared/render/pixelCanvas';
import { LIGHTHOUSE_SPRITE } from '../core/world/lighthouse';
import { PALETTE } from './palette';

const c = hexToRgba;
const WHITE = {
  outline: c('#4a4656'),
  dark: c('#b4b2c4'),
  base: c('#e4e2ec'),
  light: c('#f6f6fa'),
  highlight: c('#ffffff'),
};
/** The dome is roofing (it gathers snow in winter, see paintRoofSnow.ts)... */
const RED = PALETTE.roof;
/** ...the tower's painted bands a shade apart from it, so they stay bare. */
const BAND = {
  outline: RED.outline,
  dark: c('#8e2e24'),
  base: c('#c24636'),
  light: c('#de6652'),
  highlight: c('#f2967e'),
};
const IRON = PALETTE.charcoal;
const ROCK = PALETTE.rock;
const GOLD = PALETTE.gold;
const STONE = PALETTE.cottage;
const GLASS = PALETTE.cabin.glass;
const SHINE = PALETTE.cabin.shine;

/** Atlas keys: the lighthouse, and the glow round its lamp at night. */
export const LIGHTHOUSE_GLOW_KEY = 'glow_lighthouse';

function stamp(
  canvas: PixelCanvas,
  x: number,
  y: number,
  rows: readonly string[],
  colours: Readonly<Record<string, Rgba>>,
): void {
  rows.forEach((row, dy) =>
    [...row].forEach((k, dx) => {
      const colour = colours[k];
      if (colour) setPixel(canvas, x + dx, y + dy, colour);
    }),
  );
}

const ROCKS: Readonly<Record<string, Rgba>> = {
  o: ROCK.outline,
  h: ROCK.highlight,
  l: ROCK.light,
  b: ROCK.base,
  d: ROCK.dark,
};
const BIG_ROCK = [
  '...ooooo..',
  '.oohhllboo',
  'ohhllllbbo',
  'ohlllllbbo',
  'olllllbbdo',
  'olllbbbddo',
  '.oobbbddo.',
  '...ooooo..',
];
const ROCK_ = ['..oooo..', '.ohllbo.', 'ohlllbbo', 'olllbbdo', 'olbbbddo', '.oobddo.', '...ooo..'];
const PEBBLE = ['.ooo.', 'ohlbo', 'olbdo', '.ooo.'];

/** A shaded row of a round, lit-from-the-left body (tower, dome) from x left to right. */
function shadedRow(
  k: PixelCanvas,
  y: number,
  left: number,
  right: number,
  ramp: typeof WHITE,
  outline: Rgba,
): void {
  const w = right - left;
  for (let x = left; x <= right; x++) {
    const f = (x - left) / w;
    const colour =
      x === left || x === right
        ? outline
        : f < 0.14
          ? ramp.highlight
          : f < 0.3
            ? ramp.light
            : f > 0.78
              ? ramp.dark
              : ramp.base;
    setPixel(k, x, y, colour);
  }
}

function paintLighthouse(): PixelCanvas {
  const { width, height } = LIGHTHOUSE_SPRITE;
  const k = createPixelCanvas(width, height);
  const cx = 24;
  const plinthBottom = height - 5;
  const plinthTop = plinthBottom - 8;
  const towerBottom = plinthTop;
  const towerTop = towerBottom - 48;
  const galleryY = towerTop - 3;
  const lanternTop = galleryY - 12;
  const domeTop = lanternTop - 8;

  // The tower: tapering, lit from the left, two red bands.
  for (let y = towerTop; y <= towerBottom; y++) {
    const t = (y - towerTop) / (towerBottom - towerTop);
    const half = Math.round(10 + 4 * t);
    const band = (y - towerTop) % 24;
    const ramp = band >= 8 && band < 16 ? BAND : WHITE;
    shadedRow(k, y, cx - half, cx + half - 1, ramp, WHITE.outline);
  }
  // Windows up the tower.
  for (const wy of [towerTop + 2, towerTop + 26]) {
    fillRect(k, cx - 3, wy, 6, 6, WHITE.outline);
    fillRect(k, cx - 2, wy + 1, 4, 4, GLASS);
    fillRect(k, cx - 2, wy + 3, 4, 1, WHITE.outline);
    setPixel(k, cx - 2, wy + 1, SHINE);
  }
  // The stone plinth.
  for (let y = plinthTop; y <= plinthBottom; y++) {
    const left = cx - 18;
    const right = cx + 17;
    for (let x = left; x <= right; x++) {
      const row = y - plinthTop;
      const mortar = row % 3 === 0 || (x + (Math.floor(row / 3) % 2) * 3) % 6 === 0;
      const edge = x === left || x === right || y === plinthBottom || y === plinthTop;
      setPixel(
        k,
        x,
        y,
        edge ? STONE.stoneDark : mortar ? STONE.stone : x < cx - 6 ? STONE.stoneLight : STONE.stone,
      );
    }
  }
  // The door: arched, planked, a brass handle, a step before it.
  stamp(
    k,
    cx - 5,
    plinthTop - 6,
    [
      '...oooo...',
      '.oodddd oo',
      'oddbbbbddo',
      'odbbobbbdo',
      'odbbobbbdo',
      'odbbobbbdo',
      'odbbobbydo',
      'odbbobbbdo',
      'odbbobbbdo',
      'odbbobbbdo',
      'odbbobbbdo',
      'odbbobbbdo',
      'odbbobbbdo',
      'oooooooooo',
    ].map((r) => r.replace(' ', 'o')),
    { o: PALETTE.cabin.doorDark, d: PALETTE.cabin.door, b: PALETTE.wall.dark, y: GOLD.light },
  );
  fillRect(k, cx - 6, plinthBottom + 1, 12, 3, STONE.stoneDark);
  fillRect(k, cx - 5, plinthBottom + 1, 10, 1, STONE.stoneLight);
  fillRect(k, cx - 5, plinthBottom + 2, 10, 1, STONE.stone);
  // Rocks round its foot (not before the door).
  stamp(k, 0, height - 10, BIG_ROCK, ROCKS);
  stamp(k, 9, height - 6, PEBBLE, ROCKS);
  stamp(k, 38, height - 11, BIG_ROCK, ROCKS);
  stamp(k, 31, height - 7, ROCK_, ROCKS);
  stamp(k, 2, height - 17, PEBBLE, ROCKS);

  // The gallery: an iron deck round the lantern, a railing on posts.
  fillRect(k, cx - 15, galleryY, 30, 4, IRON.outline);
  fillRect(k, cx - 14, galleryY + 1, 28, 1, IRON.light);
  fillRect(k, cx - 14, galleryY + 2, 28, 1, IRON.base);
  fillRect(k, cx - 15, galleryY - 5, 30, 1, IRON.light);
  for (let x = cx - 15; x <= cx + 14; x += 3) fillRect(k, x, galleryY - 5, 1, 5, IRON.dark);
  fillRect(k, cx + 14, galleryY - 5, 1, 5, IRON.dark);
  // The lantern room: glass between iron posts, the lamp inside.
  fillRect(k, cx - 8, lanternTop, 16, 12, IRON.outline);
  fillRect(k, cx - 7, lanternTop + 1, 14, 10, GLASS);
  for (const x of [cx - 3, cx + 2]) fillRect(k, x, lanternTop + 1, 1, 10, IRON.base);
  fillRect(k, cx - 2, lanternTop + 3, 4, 6, GOLD.light);
  fillRect(k, cx - 1, lanternTop + 4, 2, 3, PALETTE.lampShade);
  fillRect(k, cx - 2, lanternTop + 9, 4, 1, IRON.base);
  setPixel(k, cx - 6, lanternTop + 2, SHINE);
  setPixel(k, cx - 6, lanternTop + 3, SHINE);
  setPixel(k, cx - 5, lanternTop + 2, SHINE);
  // The red dome (eaves wider than the lantern), a ball on top.
  const domeRows = 7;
  for (let r = 0; r < domeRows; r++) {
    const half = Math.max(2, Math.round(11 * Math.sqrt(1 - ((domeRows - 1 - r) / domeRows) ** 2)));
    shadedRow(k, domeTop + r, cx - half, cx + half - 1, RED, RED.outline);
    if (r === 0) fillRect(k, cx - half, domeTop, half * 2, 1, RED.outline);
  }
  fillRect(k, cx - 12, domeTop + domeRows, 24, 1, RED.outline);
  stamp(k, cx - 2, domeTop - 4, ['.oo.', 'ohgo', 'oggo', '.oo.'], {
    o: GOLD.outline,
    h: GOLD.highlight,
    g: GOLD.base,
  });
  return k;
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
