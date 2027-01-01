// The inn's fire and soup: the great hearth's frames (painted in paintInnHearth.ts), its glow on the
// floor, and the bowls of soup. (The seats and tables are in paintInnSeating.ts, the counter, the
// shelves and the stairs in paintInnFittings.ts.)
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  hexToRgba,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';
import type { Season } from '../core/systems/seasons';
import { stamp } from './paint';
import { FLAME_FRAME_COUNT } from './paintFlames';
import { innHearth } from './paintInnHearth';

export const INN_ROOM_KEYS = {
  hearth: 'inn_hearth',
  glow: 'glow_hearth',
} as const;
/** A bowl of the season's soup: full, half gone, empty. */
export const soupKey = (season: Season): string => `inn_soup_${season}`;
export const SOUP_FRAMES = { full: 0, half: 1, empty: 2 } as const;
export const INN_HEARTH_FRAME_COUNT = FLAME_FRAME_COUNT;

/** 96×44: the fire's light on the floor: warm rings, dithered at the rim. */
function glow(): PixelCanvas {
  const c = createPixelCanvas(96, 44);
  const rings = [14, 28, 44, 62];
  for (let y = 0; y < c.height; y++) {
    for (let x = 0; x < c.width; x++) {
      const d = Math.hypot((x + 0.5 - 48) / 47, (y + 0.5) / 42);
      if (d >= 1) continue;
      const at = (1 - d) * rings.length;
      const ring = Math.floor(at + ((x + y) % 2 === 0 ? 0.25 : -0.25));
      const alpha = rings[Math.min(rings.length - 1, ring)];
      if (alpha !== undefined) setPixel(c, x, y, hexToRgba('#ffab4c', alpha));
    }
  }
  return c;
}

const SOUPS: Readonly<Record<Season, { base: string; light: string; garnish: string }>> = {
  spring: { base: '#8fb04a', light: '#b8d070', garnish: '#fff6e0' },
  summer: { base: '#d8543a', light: '#f08058', garnish: '#5f9a48' },
  autumn: { base: '#e8932c', light: '#ffc060', garnish: '#fff0d0' },
  winter: { base: '#dcc88c', light: '#f4e6b8', garnish: '#7a9a4a' },
};

/** 9×6: an earthenware bowl, by how much is left in it. */
function bowl(season: Season, frame: number): PixelCanvas {
  const c = createPixelCanvas(9, 6);
  const soup = SOUPS[season];
  const rows =
    frame === SOUP_FRAMES.full
      ? ['.ooooooo.', 'ossssssso', 'obsssssbo', 'olbbbbbdo', '.olbbbdo.', '..ooooo..']
      : frame === SOUP_FRAMES.half
        ? ['.ooooooo.', 'odddddddo', 'obdsssdbo', 'olbbbbbdo', '.olbbbdo.', '..ooooo..']
        : ['.ooooooo.', 'odddddddo', 'obdddddbo', 'olbbbbbdo', '.olbbbdo.', '..ooooo..'];
  stamp(c, 0, 0, rows, {
    o: hexToRgba('#5c4030'),
    b: hexToRgba('#bd8f6c'),
    l: hexToRgba('#e6c19c'),
    d: hexToRgba('#85604a'),
    s: hexToRgba(soup.base),
  });
  if (frame === SOUP_FRAMES.full) {
    for (const x of [2, 3]) setPixel(c, x, 1, hexToRgba(soup.light));
    setPixel(c, 5, 1, hexToRgba(soup.garnish)); // a leaf, a swirl of cream
    setPixel(c, 5, 2, hexToRgba(soup.garnish));
  }
  return c;
}

export function paintInnRoomSprites(): SpriteSource[] {
  return [
    {
      key: INN_ROOM_KEYS.hearth,
      frames: Array.from({ length: INN_HEARTH_FRAME_COUNT }, (_, frame) => innHearth(frame)),
    },
    { key: INN_ROOM_KEYS.glow, frames: [glow()] },
    ...(['spring', 'summer', 'autumn', 'winter'] as const).map((season) => ({
      key: soupKey(season),
      frames: Object.values(SOUP_FRAMES).map((frame) => bowl(season, frame)),
    })),
  ];
}
