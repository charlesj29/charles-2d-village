import { describe, expect, it } from 'vitest';
import { getPixel, isOpaqueAt, type PixelCanvas, type Rgba } from '@/shared/render/pixelCanvas';
import { paintIslandSprites } from './islandSprites';
import { WALL_PIECES, WINDOW_NIGHT_KEY } from './paintInterior';
import { PALETTE } from './palette';

const sources = paintIslandSprites();
const TILE = 16;

function frames(key: string): readonly PixelCanvas[] {
  const source = sources.find((s) => s.key === key);
  if (!source) throw new Error(`missing ${key}`);
  return source.frames;
}

function sprite(key: string): PixelCanvas {
  const [first] = frames(key);
  if (!first) throw new Error(`no frames in ${key}`);
  return first;
}

function count(canvas: PixelCanvas, colour: Rgba): number {
  let found = 0;
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      if (getPixel(canvas, x, y).every((part, i) => part === colour[i])) found++;
    }
  }
  return found;
}

const GLASS = [PALETTE.cabin.glass, PALETTE.cabin.shine];
const FIRE = [PALETTE.fire.deep, PALETTE.fire.mid, PALETTE.fire.bright];
const total = (canvas: PixelCanvas, colours: readonly Rgba[]): number =>
  colours.reduce((sum, colour) => sum + count(canvas, colour), 0);

describe('the rooms', () => {
  it.each([
    ['bed', 2, 2.5],
    ['table', 2, 1.5],
    ['chair', 1, 1.25],
  ] as const)('keeps the %s its size, so it stands where the room puts it', (key, wide, tall) => {
    const { width, height } = sprite(key);
    expect([width, height]).toEqual([wide * TILE, tall * TILE]);
  });

  it('keeps the lamp shade its own colour, so it glows at night', () => {
    expect(count(sprite('floor_lamp'), PALETTE.lampShade)).toBeGreaterThan(10);
  });

  it.each(['fireplace', 'fireplace_small'])('has a fire in every frame of the %s', (key) => {
    for (const frame of frames(key)) expect(total(frame, FIRE)).toBeGreaterThan(8);
  });

  it.each(['bed', 'table', 'chair', 'plant', 'bookshelf', 'tech_shelf', 'trophy_shelf'])(
    'paints the %s without window glass or flames, which would glow at night',
    (key) => {
      expect(total(sprite(key), [...GLASS, ...FIRE, PALETTE.lampShade])).toBe(0);
    },
  );

  it('lays the night sky exactly over the glass of the window', () => {
    const night = sprite(WINDOW_NIGHT_KEY);
    const walls = sources.filter((s) => s.key.startsWith(WALL_PIECES.upper));
    const windows = walls.flatMap((s) => s.frames).filter((f) => total(f, GLASS) > 0);
    expect(windows.length).toBeGreaterThan(0);
    for (const wall of windows) {
      for (let y = 0; y < TILE; y++) {
        for (let x = 0; x < TILE; x++) {
          const glass = GLASS.some((g) => getPixel(wall, x, y).every((part, i) => part === g[i]));
          if (glass) expect(isOpaqueAt(night, x, y), `glass at ${x},${y}`).toBe(true);
        }
      }
    }
  });
});
