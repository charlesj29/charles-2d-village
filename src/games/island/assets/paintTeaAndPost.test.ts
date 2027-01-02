import { describe, expect, it } from 'vitest';
import { getPixel, isOpaqueAt, type PixelCanvas, type Rgba } from '@/shared/render/pixelCanvas';
import { SEASONS } from '../core/systems/seasons';
import { OBJECT_REGISTRY } from '../core/world/objects';
import { POST_OFFICE } from '../core/world/postOffice';
import { TEA_HOUSE, TEA_TABLES } from '../core/world/teaHouse';
import { paintIslandSprites } from './islandSprites';
import { PALETTE } from './palette';
import { PIP_LETTERS_KEY } from './paintPostRoom';
import { TEA_CUP_FRAMES, teaCupKey } from './paintTeaCorner';

const TILE = 16;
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
const ROOMS = [TEA_HOUSE, POST_OFFICE];
const KINDS = [...new Set(ROOMS.flatMap(({ furniture }) => furniture.map((item) => item.kind)))];

describe('the tea house and the post office', () => {
  it.each(KINDS)('paints the %s as wide as the floor it stands on', (kind) => {
    const { footprint, spriteKey } = OBJECT_REGISTRY[kind];
    for (const frame of framesOf(spriteKey)) expect(frame.width).toBe(footprint.width * TILE);
  });

  it.each(KINDS.filter((kind) => !OBJECT_REGISTRY[kind].litAtNight))(
    'paints the %s without window glass or flames, which would glow at night',
    (kind) => {
      expect(total(sprite(OBJECT_REGISTRY[kind].spriteKey), [...GLASS, ...FIRE])).toBe(0);
    },
  );

  it('lights the stove and the paper lamp', () => {
    expect(total(sprite('tea_stove'), FIRE)).toBeGreaterThan(15);
    expect(total(sprite('paper_lamp'), [PALETTE.lampShade])).toBeGreaterThan(100);
  });

  it('serves a different tea each season, less and less of it', () => {
    const pictures = SEASONS.flatMap((season) => framesOf(teaCupKey(season)).map((f) => f.data.join())); // prettier-ignore
    expect(framesOf(teaCupKey('spring'))).toHaveLength(Object.keys(TEA_CUP_FRAMES).length);
    // (The empty cups are all alike.)
    expect(new Set(pictures).size).toBe(SEASONS.length * 2 + 1);
  });

  it('has a table under every cup', () => {
    const cup = sprite(teaCupKey('spring'));
    const table = sprite('low_tea_table');
    for (const { chair, bowl } of TEA_TABLES.seats) {
      const under = TEA_HOUSE.furniture.some(({ kind, x, y }) => {
        if (kind !== 'low_tea_table') return false;
        const left = bowl.x - x * TILE;
        const foot = bowl.y - 1 - ((y + 1) * TILE - table.height);
        const inside = left >= 0 && left + cup.width <= table.width && foot >= 0 && foot < table.height; // prettier-ignore
        return inside && isOpaqueAt(table, left + 2, foot) && isOpaqueAt(table, left + 4, foot);
      });
      expect(under, `the cup of the seat at ${String(chair.x)},${String(chair.y)}`).toBe(true);
    }
  });

  it('gives Pip letters to carry', () => {
    expect(sprite(PIP_LETTERS_KEY).width).toBeLessThan(TILE);
  });
});
