import { describe, expect, it } from 'vitest';
import { createPixelCanvas, fillRect, getPixel, hexToRgba } from '@/shared/render/pixelCanvas';
import { paintHouseSprites } from './paintHouses';
import { door, shadeWall, tones, wallLantern } from './paintHouseTouches';
import { PALETTE } from './palette';

const sprites = new Map(paintHouseSprites().map((s) => [s.key, s.frames[0]]));
const same = (a: readonly number[], b: readonly number[]): boolean => a.every((v, i) => v === b[i]);
const brightness = ([r, g, b]: readonly number[]): number => (r ?? 0) + (g ?? 0) + (b ?? 0);

describe('the houses’ character', () => {
  it('every village house has a door of its own colour', () => {
    const houses = [
      'house_stone',
      'house_log',
      'house_thatch',
      'house_bakery',
      'farmhouse',
      'post_office',
    ];
    // (A plank's middle, low on the door: clear of panes, splits and handles.)
    const colours = houses.map((key) => {
      const sprite = sprites.get(key);
      if (!sprite) throw new Error(`missing ${key}`);
      return getPixel(sprite, 35, 69).join(',');
    });
    expect(new Set(colours).size).toBe(houses.length);
  });

  it('the wall is darkest under the eave and low down, and nothing outside it is touched', () => {
    const c = createPixelCanvas(20, 20);
    const wall = { left: 2, top: 4, right: 17, bottom: 17 };
    fillRect(c, 2, 4, 16, 14, hexToRgba('#c0c0c0'));
    shadeWall(c, wall);
    const at = (x: number, y: number): number => brightness(getPixel(c, x, y));
    expect(at(5, 4)).toBeLessThan(at(5, 5));
    expect(at(5, 5)).toBeLessThan(at(5, 10));
    expect(at(5, 17)).toBeLessThan(at(5, 10));
    // The shaded side (light comes from the top-left).
    expect(at(17, 10)).toBeLessThan(at(5, 10));
    expect(getPixel(c, 0, 0)[3]).toBe(0);
  });

  it('a lantern’s glass is window glass, so it glows at night with the windows', () => {
    const c = createPixelCanvas(10, 10);
    wallLantern(c, 3, 2);
    expect(same(getPixel(c, 4, 4), PALETTE.cabin.glass)).toBe(true);
  });

  it('a glazed door has a pane; an arched one has its top corners rounded off', () => {
    const colour = tones('#8fb688', '#6f9a6a', '#4c7350');
    const glazed = createPixelCanvas(20, 24);
    door(glazed, 10, 22, colour, 'glazed');
    expect(same(getPixel(glazed, 10, 9), PALETTE.cabin.glass)).toBe(true);
    const arched = createPixelCanvas(20, 24);
    door(arched, 10, 22, colour, 'arched');
    expect(same(getPixel(arched, 4, 4), PALETTE.wall.outline)).toBe(true);
    expect(same(getPixel(arched, 9, 12), colour.base)).toBe(true);
  });

  it('a shape of their own: a dormer in the slate (its glass glows), the thatch arching over the door', () => {
    const stone = sprites.get('house_stone');
    const thatch = sprites.get('house_thatch');
    if (!stone || !thatch) throw new Error('missing houses');
    expect(same(getPixel(stone, 39, 39), PALETTE.cabin.glass)).toBe(true);
    // Above the thatched house's door the wall shows under the arch, not straw.
    const straw = Object.values(PALETTE.thatch);
    expect(straw.some((tone) => same(getPixel(thatch, 40, 53), tone))).toBe(false);
    expect(straw.some((tone) => same(getPixel(thatch, 20, 53), tone))).toBe(true);
  });
});
