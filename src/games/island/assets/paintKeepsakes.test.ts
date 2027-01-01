import { describe, expect, it } from 'vitest';
import { getPixel, type PixelCanvas } from '@/shared/render/pixelCanvas';
import { FISH_IDS } from '../core/content/fish';
import { BOWL_APPLES } from '../core/content/keepsakes';
import { MOMENT_IDS } from '../core/content/moments';
import { SHORE_FIND_IDS } from '../core/content/shore';
import { OBJECT_REGISTRY } from '../core/world/objects';
import { paintIslandSprites } from './islandSprites';
import { MOMENT_PHOTOS, PHOTO_COLOURS } from './momentPhotos';
import { PALETTE } from './palette';
import { catchKey } from './paintFish';
import { caseSpot, KEEPSAKE_KEYS, PHOTO, photoSpot, PLAQUE_FISH } from './paintKeepsakes';
import { shoreFindKey } from './paintShoreFinds';

const TILE = 16;
const sources = paintIslandSprites();

function sprite(key: string): PixelCanvas {
  const frame = sources.find((s) => s.key === key)?.frames[0];
  if (!frame) throw new Error(`missing ${key}`);
  return frame;
}

/** Whether a picture put there stays on the piece it goes on. */
function fits(on: PixelCanvas, spot: { x: number; y: number }, item: PixelCanvas): boolean {
  return (
    spot.x >= 0 &&
    spot.y >= 0 &&
    spot.x + item.width <= on.width &&
    spot.y + item.height <= on.height
  );
}

const pixels = (c: PixelCanvas): string =>
  Array.from({ length: c.width * c.height }, (_, i) =>
    getPixel(c, i % c.width, Math.floor(i / c.width)).join(),
  ).join(' ');

describe('the cottage keepsakes', () => {
  it.each(['fish_plaque', 'photo_board', 'shell_case', 'side_table'] as const)(
    'paints the %s as wide as its place, and without anything that glows at night',
    (kind) => {
      const { spriteKey, footprint } = OBJECT_REGISTRY[kind];
      const c = sprite(spriteKey);
      expect(c.width).toBe(footprint.width * TILE);
      const glowing = [PALETTE.cabin.glass, PALETTE.cabin.shine, PALETTE.lampShade].map(String);
      for (const pixel of pixels(c).split(' ')) expect(glowing).not.toContain(pixel);
    },
  );

  it('has a picture of its own for every moment, in letters it has a colour for', () => {
    const pictures = MOMENT_IDS.map((id) => {
      const rows = MOMENT_PHOTOS[id];
      expect(rows.length, id).toBe(PHOTO.height - 2);
      for (const row of rows) {
        expect(row.length, id).toBe(PHOTO.width - 2);
        for (const letter of row) expect(Object.keys(PHOTO_COLOURS), id).toContain(letter);
      }
      return rows.join('');
    });
    expect(new Set(pictures).size).toBe(MOMENT_IDS.length);
  });

  it('has room on the board for every picture, none over another', () => {
    const board = sprite(KEEPSAKE_KEYS.board);
    const spots = MOMENT_IDS.map((id, i) => {
      expect(fits(board, photoSpot(i), sprite(KEEPSAKE_KEYS.photo(id))), id).toBe(true);
      return photoSpot(i);
    });
    spots.forEach((a, i) => {
      for (const b of spots.slice(i + 1)) {
        const apart = Math.abs(a.x - b.x) >= PHOTO.width || Math.abs(a.y - b.y) >= PHOTO.height;
        expect(apart, `picture ${String(i)}`).toBe(true);
      }
    });
  });

  it('has room in the case for every find, and on the plaque for every catch', () => {
    const shells = sprite(KEEPSAKE_KEYS.case);
    SHORE_FIND_IDS.forEach((id, i) => {
      expect(fits(shells, caseSpot(i), sprite(shoreFindKey(id))), id).toBe(true);
    });
    for (const id of FISH_IDS) {
      expect(fits(sprite(KEEPSAKE_KEYS.plaque), PLAQUE_FISH, sprite(catchKey(id))), id).toBe(true);
    }
  });

  it('fills the bowl apple by apple', () => {
    const bowls = Array.from({ length: BOWL_APPLES + 1 }, (_, n) => sprite(KEEPSAKE_KEYS.bowl(n)));
    expect(new Set(bowls.map(pixels)).size).toBe(BOWL_APPLES + 1);
    expect(new Set(bowls.map((b) => `${String(b.width)}×${String(b.height)}`)).size).toBe(1);
  });
});
