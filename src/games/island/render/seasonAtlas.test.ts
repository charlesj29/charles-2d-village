import { describe, expect, it } from 'vitest';
import { createIslandAtlas } from '../assets/islandSprites';
import { PALETTE } from '../assets/palette';
import { isSeasonal } from '../assets/seasonColours';
import { SEASONS, type SeasonNow } from '../core/systems/seasons';
import { createSeasonPainter } from './seasonAtlas';

const atlas = createIslandAtlas();
const image = atlas.texture.image as { data: Uint8Array; width: number };
const painted = Uint8Array.from(image.data);
const paintedBytes = painted;
/** The produce crate's colours, as painted (the pumpkins replace these). */
const toRgb = (c: readonly number[]): number =>
  ((c[0] ?? 0) << 16) | ((c[1] ?? 0) << 8) | (c[2] ?? 0);
const PALETTE_CHECK = { petal: toRgb(PALETTE.flowers.red.petal), dark: toRgb(PALETTE.quilt.dark) };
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
  'lamp_post',
  'barrel',
  'fence',
  'rock.0',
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
      'tile_path.0',
      'tile_deep_sea.0',
      'tile_lake_shallow.0',
      'arch_top',
      'tree_blossom.0',
      'flower_bed.0',
      'big_pot.1',
      'square_4_2',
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

  it('the flower arch: wisteria, red ivy, snow; its wood and lantern stay', () => {
    const wood = toRgb(PALETTE.fence.base);
    const glass = toRgb(PALETTE.lampShade);
    const seen = new Set<string>();
    for (const season of SEASONS) {
      painter.show(at(season));
      expect(pixelsOf('arch_left')).toContain(wood);
      expect(pixelsOf('arch_top')).toContain(glass);
      seen.add(pixelsOf('arch_top').join());
    }
    expect(seen.size).toBe(SEASONS.length);
  });

  it('the beds flower afresh each season; the cobbles only gather snow', () => {
    const beds = new Set<string>();
    const cobbles = new Set<string>();
    for (const season of SEASONS) {
      painter.show(at(season));
      beds.add(pixelsOf('flower_bed.0').join());
      cobbles.add(pixelsOf('square_4_2').join());
    }
    expect(beds.size).toBe(SEASONS.length);
    expect(cobbles.size).toBe(2);
  });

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

  it('turns the blossoming trees leaf by leaf: never a colour that is in neither season', () => {
    const TREES = ['tree_blossom.0', 'tree_blossom.1', 'tree_oak.0'];
    for (const [season, blend] of [
      ['spring', 0.5],
      ['autumn', 0.5],
    ] as const) {
      painter.show(at(season));
      const before = TREES.map((key) => pixelsOf(key));
      painter.show(at(season, 1));
      const after = TREES.map((key) => pixelsOf(key));
      painter.show(at(season, blend));
      TREES.forEach((key, t) => {
        const now = pixelsOf(key);
        expect(now, key).not.toEqual(before[t]);
        expect(now, key).not.toEqual(after[t]);
        const either = now.every((rgb, i) => rgb === before[t]?.[i] || rgb === after[t]?.[i]);
        expect(either, key).toBe(true);
      });
    }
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

  it('fills the market crates with each season’s produce (the awning stays as it is)', () => {
    expect(PALETTE_CHECK.petal).toBe(0xf05050);
    expect(PALETTE_CHECK.dark).toBe(0x8a2a2a);
    const painted = pixelsOf('market_stall', paintedBytes);
    const changedColours = (season: 'spring' | 'autumn' | 'winter'): Set<number> => {
      painter.show(at(season));
      const now = pixelsOf('market_stall');
      return new Set(painted.filter((c, i) => c !== now[i]));
    };
    const tomatoes = [0xf05050, 0x8a2a2a];
    const corn = [0xf8d838, 0xc8a018];
    const greens = [0x58945a, 0x3e7444];
    // Only the crates' own colours ever change (strawberries, pumpkins, squash...).
    expect(changedColours('spring')).toEqual(new Set([...tomatoes, ...corn]));
    expect(changedColours('autumn')).toEqual(new Set([...tomatoes, ...corn]));
    expect(changedColours('winter')).toEqual(new Set([...tomatoes, ...corn, ...greens]));
    painter.show(at('summer'));
    expect(pixelsOf('market_stall')).toEqual(painted);
  });

  it('winter: slush on the paths, still ice on the lake edge, a darker sea', () => {
    painter.show(at('summer'));
    const water = atlas.frame('tile_lake_shallow.0');
    const frameOf = (key: string, n: number): number[] => {
      const f = atlas.frame(key);
      const out: number[] = [];
      for (let y = f.y; y < f.y + f.height; y++) {
        for (let x = f.x + n * f.width; x < f.x + (n + 1) * f.width; x++) {
          const i = (y * image.width + x) * 4;
          out.push(
            ((image.data[i] ?? 0) << 16) |
              ((image.data[i + 1] ?? 0) << 8) |
              (image.data[i + 2] ?? 0),
          );
        }
      }
      return out;
    };
    expect(water.frameCount).toBeGreaterThan(1);
    // In summer the ripples move...
    expect(frameOf('tile_lake_shallow.0', 1)).not.toEqual(frameOf('tile_lake_shallow.0', 0));
    const lightness = (rgb: number): number =>
      (Math.max(rgb >> 16, (rgb >> 8) & 255, rgb & 255) +
        Math.min(rgb >> 16, (rgb >> 8) & 255, rgb & 255)) /
      510;
    const mean = (values: number[]): number => values.reduce((a, b) => a + b, 0) / values.length;
    const summerSea = mean(pixelsOf('tile_deep_sea.0').map(lightness));
    const summerPath = pixelsOf('tile_path.0');
    painter.show(at('winter'));
    // ...in winter the ice holds still (every frame the first one), the sea is darker...
    for (let n = 1; n < water.frameCount; n++) {
      expect(frameOf('tile_lake_shallow.0', n)).toEqual(frameOf('tile_lake_shallow.0', 0));
    }
    expect(mean(pixelsOf('tile_deep_sea.0').map(lightness))).toBeLessThan(summerSea);
    // ...and the path is slush: a pale grey, the most of it.
    const path = pixelsOf('tile_path.0');
    expect(path).not.toEqual(summerPath);
    expect(mean(path.map(lightness))).toBeGreaterThan(0.75);
    // (Grey, not tan: as much blue in it as red, mostly.)
    const cold = path.filter((rgb) => (rgb & 255) >= rgb >> 16).length;
    expect(cold / path.length).toBeGreaterThan(0.6);
    // (As winter goes the ripples come back through the thawing ice.)
    painter.show(at('summer'));
    expect(asPainted()).toBe(true);
  });

  it('hangs the festival in the colours of each season (summer as painted)', () => {
    painter.show(at('summer'));
    const summer = pixelsOf('festival_lantern_0');
    const seen = new Set([summer.join()]);
    for (const season of ['spring', 'autumn', 'winter'] as const) {
      painter.show(at(season));
      const lantern = pixelsOf('festival_lantern_0');
      expect(seen.has(lantern.join()), season).toBe(false);
      seen.add(lantern.join());
      expect(pixelsOf('festival_flag_3')).not.toEqual(pixelsOf('festival_flag_3', paintedBytes));
    }
    painter.show(at('summer'));
    expect(pixelsOf('festival_lantern_0')).toEqual(summer);
  });
});
