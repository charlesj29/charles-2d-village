import { beforeAll, describe, expect, it, vi } from 'vitest';
import { hexToRgba, isOpaqueAt, type PixelCanvas } from '@/shared/render/pixelCanvas';
import type { SpriteSource } from '@/shared/render/atlasLayout';
import { paintAnimalSprites } from './paintAnimals';
import { paintBirdSprites } from './paintBirds';
import { paintCatSprites } from './paintCat';
import { paintCreature } from './paintCreature';
import { paintDuckSprites } from './paintDucks';
import { paintDeerSprites } from './paintDeer';
import { paintHedgehogSprites } from './paintHedgehog';
import { paintSquirrelSprites } from './paintSquirrel';
import { paintFoxSprites } from './paintFox';
import { paintGrazerSprites } from './paintGrazers';
import { paintPuppySprites } from './paintPuppy';
import { paintRabbitSprites } from './paintRabbits';
import { ellipse, outline, softGrid, type SoftGrid } from './softShapes';

const drawn = vi.hoisted((): { grids: unknown[] } => ({ grids: [] }));
vi.mock('./paintCreature', async (original) => {
  const real = await original<{ paintCreature: typeof paintCreature }>();
  return {
    ...real,
    paintCreature: (...args: Parameters<typeof paintCreature>): PixelCanvas => {
      drawn.grids.push(args[0]);
      return real.paintCreature(...args);
    },
  };
});

const PAINTERS: Readonly<Record<string, () => SpriteSource[]>> = {
  village: paintAnimalSprites,
  pasture: paintGrazerSprites,
  rabbits: paintRabbitSprites,
  puppy: paintPuppySprites,
  fox: paintFoxSprites,
  ducks: paintDuckSprites,
  birds: paintBirdSprites,
  cottageCat: paintCatSprites,
  deer: paintDeerSprites,
  hedgehog: paintHedgehogSprites,
  squirrel: paintSquirrelSprites,
};

/** The painted part's width and height. */
function sizeOf(canvas: PixelCanvas): { wide: number; tall: number } {
  const xs: number[] = [];
  const ys: number[] = [];
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      if (!isOpaqueAt(canvas, x, y)) continue;
      xs.push(x);
      ys.push(y);
    }
  }
  return {
    wide: Math.max(...xs) - Math.min(...xs) + 1,
    tall: Math.max(...ys) - Math.min(...ys) + 1,
  };
}

describe('paintCreature', () => {
  it('lights the top, shades the foot and takes the outline from the fur', () => {
    const g = softGrid(9, 9);
    ellipse(g, 4, 4, 3, 3, 'w');
    outline(g);
    const canvas = paintCreature(g, { w: hexToRgba('#c09060') });
    const brightness = (x: number, y: number): number => {
      const at = (y * canvas.width + x) * 4;
      return (canvas.data[at] ?? 0) + (canvas.data[at + 1] ?? 0) + (canvas.data[at + 2] ?? 0);
    };
    expect(brightness(4, 1)).toBeGreaterThan(brightness(4, 4));
    expect(brightness(4, 7)).toBeLessThan(brightness(4, 4));
    expect(brightness(4, 0)).toBeLessThan(brightness(4, 4));
  });
});

describe('the animals', () => {
  const sprites = new Map<string, SpriteSource>();
  beforeAll(() => {
    for (const paint of Object.values(PAINTERS)) for (const s of paint()) sprites.set(s.key, s);
  });

  it.each(Object.keys(PAINTERS))(
    '%s: no belly, ear or tail is cut off at the side or top',
    (who) => {
      drawn.grids = [];
      PAINTERS[who]?.();
      expect(drawn.grids.length).toBeGreaterThan(0);
      const cut = (drawn.grids as SoftGrid[]).flatMap((g, i) =>
        g.cells.flatMap((row, y) =>
          row.flatMap((letter, x) => {
            const atEdge = x === 0 || x === g.width - 1 || y === 0;
            // The outline may touch the edge, and so may the ducks' ripples (`r`).
            return atEdge && !'.or'.includes(letter)
              ? [`frame ${String(i)}: ${letter} ${String(x)},${String(y)}`]
              : [];
          }),
        ),
      );
      expect(cut).toEqual([]);
    },
  );

  // Plump, as the user likes them: seen from the front, at least about this wide for their height.
  it.each([
    ['animal_cow_front', 0.9],
    ['animal_sheep_front', 1],
    ['animal_llama_front', 0.65],
    ['animal_chicken_front', 0.95],
    ['animal_chick_front', 0.9],
    ['animal_cat_front', 0.75],
    ['dog_front', 1],
    ['rabbit_white_front', 0.8],
    ['fox_front', 0.75],
  ])('%s is plump', (key, share) => {
    const frame = sprites.get(key)?.frames[0];
    if (!frame) throw new Error(`no ${key}`);
    const { wide, tall } = sizeOf(frame);
    expect(wide / tall).toBeGreaterThanOrEqual(share);
  });
});
