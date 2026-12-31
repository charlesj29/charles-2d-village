import { describe, expect, it } from 'vitest';
import { getPixel, type Rgba } from '@/shared/render/pixelCanvas';
import { PLAYER_FRAME_COUNT, PLAYER_FRAMES } from '../core/systems/animation';
import { letterColour } from './characterColours';
import { paintPixelMap } from './paintPlayer';
import { PLAYER_HEIGHT, PLAYER_WIDTH } from './playerPixels';
import { VILLAGER_CHARACTERS, VILLAGER_RAINCOATS } from './villagerParts';
import { VILLAGER_WINTER_COATS } from './villagerWinter';

const EVERYONE = [
  ...VILLAGER_CHARACTERS,
  ...VILLAGER_RAINCOATS.values(),
  ...VILLAGER_WINTER_COATS.values(),
];
const FACINGS = ['down', 'up', 'left', 'right'] as const;
const brightness = ([r, g, b]: Rgba): number => r + g + b;

describe('the villagers', () => {
  it('every one blinks, front and side, wherever their eyes sit (Old Tom’s cap sits low)', () => {
    for (const { name, maps } of EVERYONE) {
      for (const facing of ['down', 'right'] as const) {
        const strip = maps[facing];
        expect(strip[PLAYER_FRAMES.blink], `${name} ${facing}`).not.toEqual(
          strip[PLAYER_FRAMES.stand],
        );
      }
    }
  });

  it('every one is drawn whole in every frame, in colours their palette knows', () => {
    for (const { name, maps, palette } of EVERYONE) {
      for (const facing of FACINGS) {
        expect(maps[facing], `${name} ${facing}`).toHaveLength(PLAYER_FRAME_COUNT);
        maps[facing].forEach((rows, frame) => {
          const which = `${name} ${facing} ${String(frame)}`;
          expect(rows, which).toHaveLength(PLAYER_HEIGHT);
          expect(
            rows.every((row) => row.length === PLAYER_WIDTH),
            which,
          ).toBe(true);
          expect(() => paintPixelMap(rows, palette), which).not.toThrow();
        });
      }
    }
  });

  it('have builds of their own, not one body in many colours', () => {
    const silhouettes = VILLAGER_CHARACTERS.map(({ maps }) =>
      (maps.down[0] ?? []).map((row) => row.replace(/[^.]/g, '#')).join('\n'),
    );
    expect(new Set(silhouettes).size).toBe(VILLAGER_CHARACTERS.length);
  });

  it('are outlined in their own colours, deepened: lighter round a white hat than round a dark coat', () => {
    const merchant = VILLAGER_CHARACTERS[7];
    const baker = VILLAGER_CHARACTERS[2];
    const outlineOf = (who: typeof baker, letter: string): number => {
      const rows = who?.maps.down[0] ?? [];
      const canvas = paintPixelMap(rows, who?.palette ?? {});
      const y = rows.findIndex((row) => new RegExp(`^\\.*o${letter}`).test(row));
      return brightness(getPixel(canvas, (rows[y] ?? '').indexOf('o'), y));
    };
    expect(outlineOf(baker, '[LwW]')).toBeGreaterThan(outlineOf(merchant, 'G'));
  });

  it('work out lights and shades a palette leaves out, but never invent a letter', () => {
    const plain = { J: '#569a46', j: '#37702f' };
    const light = letterColour('G', plain);
    const base = letterColour('J', plain);
    if (!light || !base) throw new Error('missing colours');
    expect(brightness(light)).toBeGreaterThan(brightness(base));
    expect(letterColour('q', plain)).toBeNull();
    expect(letterColour('?', plain)).toBeNull();
  });
});
