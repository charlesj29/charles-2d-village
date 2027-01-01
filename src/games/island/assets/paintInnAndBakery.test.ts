import { describe, expect, it } from 'vitest';
import { getPixel, isOpaqueAt, type PixelCanvas, type Rgba } from '@/shared/render/pixelCanvas';
import { INN, INN_SEATS } from '../core/world/inn';
import { BREAD_COLOURS, BREADS } from './bakeryBreads';
import { paintIslandSprites } from './islandSprites';
import { BAKERY_KEYS } from './paintBakery';
import { COUNTER_LOAVES } from './paintBakeryShop';
import { INN_ROOM_KEYS } from './paintInnRoom';
import { PALETTE } from './palette';

const TILE = 16;
const BOWL = { width: 9, height: 6 } as const;
const sources = new Map(paintIslandSprites().map((s) => [s.key, s.frames]));
const framesOf = (key: string): readonly PixelCanvas[] => {
  const found = sources.get(key);
  if (!found) throw new Error(`missing ${key}`);
  return found;
};
const sprite = (key: string): PixelCanvas => {
  const [first] = framesOf(key);
  if (!first) throw new Error(`no frames in ${key}`);
  return first;
};
const total = (canvas: PixelCanvas, colours: readonly Rgba[]): number => {
  const wanted = new Set(colours.map((colour) => colour.join()));
  let found = 0;
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      if (wanted.has(getPixel(canvas, x, y).join())) found++;
    }
  }
  return found;
};
const FIRE = [PALETTE.fire.deep, PALETTE.fire.mid, PALETTE.fire.bright];
const GLASS = [PALETTE.cabin.glass, PALETTE.cabin.shine, PALETTE.lampShade];

describe('the inn and the bakery', () => {
  // Where the rooms put them, the baker's dough and the guests' soup depend on these.
  it.each([
    [INN_ROOM_KEYS.hearth, 48, 56],
    ['inn_shelf', 64, 44],
    ['inn_bar', 64, 28],
    ['inn_stairs', 48, 48],
    ['armchair_right', 16, 26],
    ['armchair_left', 16, 26],
    ['inn_low_table', 16, 17],
    ['bar_stool', 16, 15],
    ['inn_table', 32, 22],
    ['inn_table_draughts', 32, 22],
    ['inn_rug', 80, 32],
    ['key_rack', 16, 16],
    ['painting_fox', 32, 22],
    [BAKERY_KEYS.oven, 64, 48],
    ['oven_hearth', 64, 16],
    ['dough_table', 48, 24],
    ['flour_sacks', 32, 24],
    ['bread_shelf', 48, 47],
    ['baguette_basket', 16, 28],
    ['bakery_counter', 64, 32],
    ['menu_board', 32, 32],
    ['copper_pans', 32, 28],
  ] as const)('keeps %s its size', (key, width, height) => {
    for (const frame of framesOf(key)) expect([frame.width, frame.height]).toEqual([width, height]);
  });

  it.each([INN_ROOM_KEYS.hearth, BAKERY_KEYS.oven])(
    'burns in every frame of the %s, no two alike',
    (key) => {
      const frames = framesOf(key);
      for (const frame of frames) expect(total(frame, FIRE)).toBeGreaterThan(60);
      expect(new Set(frames.map((frame) => frame.data.join())).size).toBe(frames.length);
    },
  );

  it.each(['inn_shelf', 'inn_bar', 'bakery_counter', 'bread_shelf', 'copper_pans', 'menu_board'])(
    'paints the %s without window glass or flames, which would glow at night',
    (key) => {
      expect(total(sprite(key), [...GLASS, ...FIRE])).toBe(0);
    },
  );

  it('has a table or the counter under every bowl of soup', () => {
    for (const { chair, bowl } of INN_SEATS) {
      const middle = { x: bowl.x + BOWL.width / 2, y: bowl.y - BOWL.height / 2 };
      const under = INN.furniture.some(({ kind, x, y }) => {
        if (!['inn_low_table', 'inn_table', 'inn_table_draughts', 'inn_bar'].includes(kind)) {
          return false;
        }
        const canvas = sprite(kind);
        const at = {
          x: Math.floor(middle.x - x * TILE),
          y: Math.floor(middle.y - ((y + 1) * TILE - canvas.height)),
        };
        const inside = at.x >= 0 && at.y >= 0 && at.x < canvas.width && at.y < canvas.height;
        return inside && isOpaqueAt(canvas, at.x, at.y);
      });
      expect(under, `the bowl of the seat at ${chair.x},${chair.y}`).toBe(true);
    }
  });

  it('stands a loaf on the counter wherever one steams', () => {
    const counter = sprite('bakery_counter');
    const crust = new Set(Object.values(BREAD_COLOURS).map((colour) => colour.join()));
    for (const x of COUNTER_LOAVES.xs) {
      expect(crust.has(getPixel(counter, x, COUNTER_LOAVES.top + 1).join())).toBe(true);
    }
  });

  it('draws every bread as an even block, in colours it has', () => {
    for (const rows of Object.values(BREADS)) {
      expect(new Set(rows.map((row) => row.length)).size).toBe(1);
      for (const letter of rows.join('').replaceAll('.', '')) {
        expect(Object.keys(BREAD_COLOURS)).toContain(letter);
      }
    }
  });
});
