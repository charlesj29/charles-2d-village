import { describe, expect, it } from 'vitest';
import { createIslandAtlas } from '../assets/islandSprites';
import { isSeasonal } from '../assets/seasonColours';
import { SEASONS, type SeasonNow } from '../core/systems/seasons';
import { createSeasonPainter } from './seasonAtlas';

const atlas = createIslandAtlas();
const image = atlas.texture.image as { data: Uint8Array; width: number };
const painted = Uint8Array.from(image.data);
/** Every byte of the atlas as painted? */
const asPainted = (): boolean => image.data.every((v, i) => v === painted[i]);
const painter = createSeasonPainter(atlas);

const at = (season: SeasonNow['season'], blend = 0): SeasonNow => ({
  season,
  next: SEASONS[(SEASONS.indexOf(season) + 1) % 4] ?? 'spring',
  blend,
});

/** The pixels of a sprite (all its frames), as 0xRRGGBB, transparent ones left out. */
function pixelsOf(key: string, data: Uint8Array = image.data): number[] {
  const f = atlas.frame(key);
  const out: number[] = [];
  for (let y = f.y; y < f.y + f.height; y++) {
    for (let x = f.x; x < f.x + f.width * f.frameCount; x++) {
      const i = (y * image.width + x) * 4;
      if ((data[i + 3] ?? 0) > 0)
        out.push(((data[i] ?? 0) << 16) | ((data[i + 1] ?? 0) << 8) | (data[i + 2] ?? 0));
    }
  }
  return out;
}

const UNTOUCHED = [
  'player_down',
  'villager_0_down',
  'kid_front',
  'animal_cat',
  'house_stone',
  'cabin',
  'studio',
  'tile_path.0',
  'tile_deep_sea.0',
  'fence',
  'rock.0',
  'market_stall',
  'plant',
];

describe('the atlas through the seasons', () => {
  it('only ever recolours the ground, plants, flowers, beach and shadows', () => {
    for (const key of UNTOUCHED) expect(isSeasonal(key), key).toBe(false);
    for (const key of [
      'tile_grass.0',
      'tree_oak.0',
      'tree_pine.0',
      'bush.0',
      'flower_red',
      'tile_sand.0',
      'shadow_small',
    ]) {
      expect(isSeasonal(key), key).toBe(true);
    }
  });

  it.each(['spring', 'autumn', 'winter'] as const)(
    '%s: the grass and trees change, nobody else',
    (season) => {
      painter.show(at(season));
      expect(pixelsOf('tile_grass.0')).not.toEqual(pixelsOf('tile_grass.0', painted));
      expect(pixelsOf('tree_oak.0')).not.toEqual(pixelsOf('tree_oak.0', painted));
      for (const key of UNTOUCHED) expect(pixelsOf(key), key).toEqual(pixelsOf(key, painted));
    },
  );

  it('summer is the island exactly as painted, whatever came before', () => {
    painter.show(at('winter'));
    painter.show(at('summer'));
    expect(asPainted()).toBe(true);
  });

  it('blends towards the next season in steps', () => {
    painter.show(at('spring'));
    const spring = pixelsOf('tile_grass.0');
    painter.show(at('summer'));
    const summer = pixelsOf('tile_grass.0');
    painter.show(at('spring', 0.5));
    const half = pixelsOf('tile_grass.0');
    expect(half).not.toEqual(spring);
    expect(half).not.toEqual(summer);
    painter.show(at('spring', 1));
    expect(pixelsOf('tile_grass.0')).toEqual(summer);
    painter.show(at('summer'));
  });

  it('indoors the shadows stay as painted (the winter blue is for snow)', () => {
    painter.show(at('winter'), true);
    expect(pixelsOf('shadow_small')).toEqual(pixelsOf('shadow_small', painted));
    painter.show(at('winter'));
    expect(pixelsOf('shadow_small')).not.toEqual(pixelsOf('shadow_small', painted));
    painter.show(at('summer'));
    expect(asPainted()).toBe(true);
  });
});
