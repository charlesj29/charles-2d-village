import { describe, expect, it } from 'vitest';
import { getPixel, type PixelCanvas } from '@/shared/render/pixelCanvas';
import { paintIslandSprites } from './islandSprites';
import { EXPLORER_PARTS } from './explorerParts';
import { buildCharacterMaps, PLAYER_PIXEL_MAPS } from './playerFrames';
import { kidRows } from './paintKid';
import { VILLAGER_WINTER_COATS } from './villagerWinter';
import { wrappedUp } from './winterWear';

const sprites = new Map(paintIslandSprites().map((s) => [s.key, s]));
const frames = (key: string): readonly PixelCanvas[] => {
  const source = sprites.get(key);
  if (!source) throw new Error(`missing ${key}`);
  return source.frames;
};
const same = (a: PixelCanvas, b: PixelCanvas): boolean =>
  a.width === b.width && a.data.every((v, i) => v === b.data[i]);
const rowIsEmpty = (c: PixelCanvas, y: number): boolean =>
  Array.from({ length: c.width }, (_, x) => getPixel(c, x, y)[3]).every((a) => a === 0);

describe('wrapped up for winter', () => {
  it('the explorer: a bobble hat above where the cap was, a scarf, the eyes still blink', () => {
    const winter = buildCharacterMaps(wrappedUp(EXPLORER_PARTS, 'wide'));
    const [stand = [], , blink = []] = winter.down;
    // The bobble is in the headroom the cap leaves empty.
    expect(PLAYER_PIXEL_MAPS.down[0]?.[1]).toBe('................');
    expect(stand[1]).toContain('o');
    expect(stand.join('')).toContain('u');
    expect(stand.join('')).toContain('f');
    expect(blink).not.toEqual(stand);
    // The everyday explorer is untouched.
    expect(PLAYER_PIXEL_MAPS.down[0]?.join('')).not.toContain('f');
  });

  it('every villager with a winter outfit has every frame of every view, blinking as ever', () => {
    // (Everyone who lives here: not the visitor, the kid's friend or the merchant.)
    expect([...VILLAGER_WINTER_COATS.keys()].sort((a, b) => a - b)).toEqual([
      0, 1, 2, 3, 4, 9, 10, 11, 12, 13,
    ]);
    for (const look of VILLAGER_WINTER_COATS.keys()) {
      for (const facing of ['down', 'up', 'left', 'right'] as const) {
        const everyday = frames(`villager_${String(look)}_${facing}`);
        const coat = frames(`villager_${String(look)}_coat_${facing}`);
        expect(coat.length, `${String(look)} ${facing}`).toBe(everyday.length);
        expect(coat[0]?.width).toBe(everyday[0]?.width);
        expect(coat[0]?.height).toBe(everyday[0]?.height);
      }
      // Blinks in winter just as the rest of the year (the hat leaves the eyes alone).
      const [stand, , blink] = frames(`villager_${String(look)}_coat_down`);
      const [plainStand, , plainBlink] = frames(`villager_${String(look)}_down`);
      if (!stand || !blink || !plainStand || !plainBlink) throw new Error('missing frames');
      expect(same(stand, blink), `look ${String(look)}`).toBe(same(plainStand, plainBlink));
    }
  });

  it('the scarf only ever goes a pixel past the collar it covers', () => {
    const plain = EXPLORER_PARTS.frontTorso.stand[0] ?? '';
    const wrapped = wrappedUp(EXPLORER_PARTS).frontTorso.stand[0] ?? '';
    expect(wrapped.indexOf('o')).toBe(plain.indexOf('o') - 1);
    expect(wrapped.lastIndexOf('o')).toBe(plain.lastIndexOf('o') + 1);
  });

  it('the kid: the same size all year, the bobble in the headroom, a scarf in winter', () => {
    for (const view of ['front', 'back', 'side'] as const) {
      const summer = frames(`kid_${view}`);
      const winter = frames(`kid_winter_${view}`);
      expect(winter.length).toBe(summer.length);
      winter.forEach((frame, i) => {
        expect(frame.width).toBe(summer[i]?.width);
        expect(frame.height).toBe(summer[i]?.height);
      });
      const top = summer[0];
      if (!top) throw new Error('no frame');
      expect(rowIsEmpty(top, 0)).toBe(true);
      expect(kidRows(view, 0, true)[0]).toContain('o');
      expect(kidRows(view, 0, true).join('')).toContain('f');
      expect(kidRows(view, 0).join('')).not.toContain('f');
    }
    // Arms up still reach above the shoulders (they moved down with the headroom).
    expect(kidRows('front', 4)[8]).toContain('s');
    // In winter the raised arm is a coat sleeve with a hand at its end.
    expect(kidRows('front', 4, true)[11]?.[12]).toBe('d');
    expect(kidRows('front', 4, true)[8]?.[12]).toBe('s');
  });
});
