import { describe, expect, it } from 'vitest';
import { getPixel, isOpaqueAt, type PixelCanvas } from '@/shared/render/pixelCanvas';
import { FISH_IDS } from '../core/content/fish';
import { CATCH_PICTURES } from './catchPictures';
import { paintIslandSprites } from './islandSprites';
import { COCOA_KEYS, COCOA_POT } from './paintCocoa';
import { FESTIVAL_KEYS } from './paintFestival';
import { FESTIVAL_SEASON_KEYS } from './paintFestivalSeasons';
import { catchKey, CATCH_SPRITE } from './paintFish';
import { HARVEST_DISHES, harvestDishAt, harvestDishKey, HARVEST_KEYS } from './paintHarvest';
import { PICNIC_KEYS } from './paintPicnic';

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
const painted = (canvas: PixelCanvas): string[] => {
  const spots: string[] = [];
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) if (isOpaqueAt(canvas, x, y)) spots.push(`${x},${y}`);
  }
  return spots;
};

describe('the fish you catch', () => {
  // A row that is too long would lose its tail; a short one would sit crooked.
  it.each(FISH_IDS)('%s fits its picture, with room for an outline', (id) => {
    const { rows } = CATCH_PICTURES[id];
    expect(rows).toHaveLength(CATCH_SPRITE.height - 2);
    for (const row of rows) expect(row, row).toHaveLength(CATCH_SPRITE.width - 2);
    expect(sprite(catchKey(id))).toMatchObject(CATCH_SPRITE);
  });

  it('each has a shape of its own', () => {
    const shapes = FISH_IDS.map((id) => painted(sprite(catchKey(id))).join(' '));
    expect(new Set(shapes).size).toBe(FISH_IDS.length);
  });

  it('has a bright eye, and the roach a red one, as the journal says', () => {
    for (const id of FISH_IDS) {
      if (id === 'boot') continue;
      expect(CATCH_PICTURES[id].rows.join(''), id).toMatch(/wk.*kk|wk.*ee/);
    }
    expect(CATCH_PICTURES.roach.rows.join('')).toContain('ee');
  });
});

describe('picnic, harvest, festival and cocoa things', () => {
  // Carried in arms, set down and stood at their places by these sizes.
  it.each([
    [PICNIC_KEYS.blanket, 46, 44],
    [PICNIC_KEYS.basket, 13, 11],
    [HARVEST_KEYS.table, 78, 24],
    [HARVEST_KEYS.bench, 78, 8],
    [HARVEST_KEYS.boards, 24, 5],
    [FESTIVAL_KEYS.pole, 3, 30],
    [FESTIVAL_SEASON_KEYS.basket, 13, 12],
    [FESTIVAL_SEASON_KEYS.pumpkin, 13, 11],
    [FESTIVAL_SEASON_KEYS.tree, 17, 26],
    [COCOA_KEYS.stand, 22, 24],
    [COCOA_KEYS.mugLeft, 6, 6],
  ])('%s keeps its size', (key, width, height) => {
    for (const frame of framesOf(key)) expect(frame).toMatchObject({ width, height });
  });

  it('every dish stands on the table', () => {
    // (Laid: its first two pictures are it going up.)
    const table = framesOf(HARVEST_KEYS.table).at(-1);
    if (!table) throw new Error('no table');
    for (const role of HARVEST_DISHES) {
      const dish = sprite(harvestDishKey(role));
      const { x, footY } = harvestDishAt(role);
      expect(x - dish.width / 2, role).toBeGreaterThanOrEqual(0);
      expect(x + dish.width / 2, role).toBeLessThanOrEqual(table.width);
      expect(isOpaqueAt(table, x, footY - 1), role).toBe(true);
    }
  });

  it("the glow falls on the pumpkin's carved face and the tree's own bulbs", () => {
    const pumpkin = sprite(FESTIVAL_SEASON_KEYS.pumpkin);
    const glow = sprite(FESTIVAL_SEASON_KEYS.pumpkinGlow);
    const face = painted(glow);
    expect(face.length).toBeGreaterThan(10);
    for (const spot of face) {
      const [x = 0, y = 0] = spot.split(',').map(Number);
      const [red] = getPixel(pumpkin, x, y);
      expect(red, spot).toBeLessThan(120);
    }
    const tree = sprite(FESTIVAL_SEASON_KEYS.tree);
    const [one, two] = framesOf(FESTIVAL_SEASON_KEYS.treeLights);
    if (!one || !two) throw new Error('the lights need two frames');
    for (const lights of [one, two]) {
      for (const spot of painted(lights)) {
        const [x = 0, y = 0] = spot.split(',').map(Number);
        expect(getPixel(lights, x, y), spot).toEqual(getPixel(tree, x, y));
      }
    }
    expect(painted(one)).not.toEqual(painted(two));
  });

  it('steam rises from the cocoa', () => {
    expect(isOpaqueAt(sprite(COCOA_KEYS.stand), COCOA_POT.x, COCOA_POT.y)).toBe(true);
  });
});
