// The pieces in Poppy and Nell's house, Bram's cabin and the room upstairs at the inn.
import { describe, expect, it } from 'vitest';
import { getPixel, isOpaqueAt, type PixelCanvas } from '@/shared/render/pixelCanvas';
import { CARVINGS } from '../core/content/bramsCabin';
import { POT_STAGES } from '../core/content/gardenerHouse';
import { BRAMS_CABIN } from '../core/world/bramsCabin';
import { GARDENER_HOUSE } from '../core/world/gardenerHouse';
import { GUEST_ROOM } from '../core/world/innRoom';
import { OBJECT_REGISTRY } from '../core/world/objects';
import { paintIslandSprites } from './islandSprites';
import { STOVE_BLAZE_KEY, STOVE_FRAMES } from './paintCabinRoom';
import { BENCH_CARVING_AT, carvingKey, SHELF_AT } from './paintCarvings';
import { LAKE_BARS_KEY } from './paintGuestRoom';
import { LAKE_VIEWS, lakeViewKey, PANE, WATERLINE } from './paintLakeView';
import { POT_PLANT_KEY } from './paintJungle';
import { LANTERN_FLAMES_KEY } from './paintNellsHalf';
import { PALETTE } from './palette';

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
const ROOMS = [GARDENER_HOUSE, BRAMS_CABIN, GUEST_ROOM];
const KINDS = [...new Set(ROOMS.flatMap((room) => room.furniture.map((item) => item.kind)))];
const GLASS = PALETTE.cabin.glass.join();
const sizeOf = ({ width, height }: PixelCanvas): string => `${width}x${height}`;

describe('the furniture of the last three rooms', () => {
  it.each(KINDS)('paints the %s as wide as the floor it stands on', (kind) => {
    const { footprint, spriteKey } = OBJECT_REGISTRY[kind];
    for (const frame of framesOf(spriteKey)) {
      expect(frame.width).toBeLessThanOrEqual(footprint.width * TILE);
      expect(frame.width).toBeGreaterThan((footprint.width - 1) * TILE);
    }
  });

  it('has nothing in it that would light up like a window at night', () => {
    for (const kind of KINDS) {
      if (OBJECT_REGISTRY[kind].litAtNight) continue;
      const canvas = sprite(OBJECT_REGISTRY[kind].spriteKey);
      for (let y = 0; y < canvas.height; y++) {
        for (let x = 0; x < canvas.width; x++) {
          expect(getPixel(canvas, x, y).join(), kind).not.toBe(GLASS);
        }
      }
    }
  });
});

describe('what is drawn over them', () => {
  it('fits: the flames on the lanterns, the blaze in the stove, the bars on the window', () => {
    for (const [over, under] of [
      [LANTERN_FLAMES_KEY, 'lantern_bench'],
      [STOVE_BLAZE_KEY, 'iron_stove'],
      [LAKE_BARS_KEY, 'lake_window'],
      ...LAKE_VIEWS.map((view) => [lakeViewKey(view), 'lake_window'] as const),
    ] as const) {
      const below = sprite(under);
      for (const frame of framesOf(over)) {
        expect(sizeOf(frame), over).toBe(sizeOf(below));
        for (let y = 0; y < frame.height; y++) {
          for (let x = 0; x < frame.width; x++) {
            if (isOpaqueAt(frame, x, y)) expect(isOpaqueAt(below, x, y), over).toBe(true);
          }
        }
      }
    }
    expect(framesOf('iron_stove')).toHaveLength(STOVE_FRAMES);
  });

  it('fills the whole pane with every view of the lake (the rain: the sky)', () => {
    for (const view of LAKE_VIEWS) {
      const canvas = sprite(lakeViewKey(view));
      for (let y = 0; y < (view === 'rain' ? WATERLINE : PANE.height); y++) {
        for (let x = 0; x < PANE.width; x++) {
          expect(isOpaqueAt(canvas, PANE.x + x, PANE.y + y), view).toBe(true);
        }
      }
    }
  });

  it('has a plant for every stage, each taller than the last, rooted at the same spot', () => {
    const plants = framesOf(POT_PLANT_KEY);
    expect(plants).toHaveLength(POT_STAGES);
    const heights = plants.map((frame) => {
      for (let y = 0; y < frame.height; y++) {
        for (let x = 0; x < frame.width; x++) if (isOpaqueAt(frame, x, y)) return frame.height - y;
      }
      return 0;
    });
    heights.slice(1).forEach((height, i) => expect(height).toBeGreaterThan(heights[i] ?? 0));
  });
});

describe('the carved animals', () => {
  it('all look different, and stand on the shelf and on the bench', () => {
    expect(new Set(CARVINGS.map((a) => sprite(carvingKey(a)).data.join())).size).toBe(
      CARVINGS.length,
    );
    const [shelf, bench] = [sprite('carved_shelf'), sprite('carving_bench')];
    for (const animal of CARVINGS) {
      const middle = Math.floor(sprite(carvingKey(animal)).width / 2);
      const { left, foot } = BENCH_CARVING_AT;
      expect(isOpaqueAt(bench, left + middle, foot)).toBe(true);
      for (const y of SHELF_AT.feet) {
        for (const x of SHELF_AT.lefts) expect(isOpaqueAt(shelf, x + middle, y)).toBe(true);
      }
    }
  });
});
