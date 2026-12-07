import { describe, expect, it } from 'vitest';
import { getPixel, type PixelCanvas } from '@/shared/render/pixelCanvas';
import { PALETTE } from './palette';
import { BROOK_FRAME_COUNT, BROOK_SHAPES, paintStreamSprites, type Side } from './paintStream';
import { seasonColour } from './seasonColours';

const sprites = new Map(paintStreamSprites().map((s) => [s.key, s.frames]));
const frame = (key: string): PixelCanvas => {
  const found = sprites.get(key)?.[0];
  if (!found) throw new Error(`no ${key}`);
  return found;
};
/** Which pixels along an edge are water (ripples and glints too; not bank or stone). */
const WATER = new Set(
  [
    PALETTE.lakeWater.dark,
    PALETTE.lakeWater.base,
    PALETTE.lakeWater.light,
    PALETTE.lakeWater.highlight,
    PALETTE.lakeShallow.base,
    PALETTE.lakeShallow.light,
  ].map((c) => c.join()),
);
function edge(canvas: PixelCanvas, side: Side): string {
  return Array.from({ length: 16 }, (_, i) => {
    const [x, y] = side === 'n' ? [i, 0] : side === 's' ? [i, 15] : side === 'w' ? [0, i] : [15, i];
    const [r, g, b, a] = getPixel(canvas, x, y);
    return a > 0 && WATER.has([r, g, b, 255].join()) ? 'w' : '.';
  }).join('');
}

describe('the brook sprites', () => {
  it('have every piece, its ripples in frames', () => {
    for (const shape of BROOK_SHAPES) {
      for (let variant = 0; variant < 4; variant++) {
        expect(sprites.get(`brook_${shape}.${String(variant)}`)?.length).toBe(BROOK_FRAME_COUNT);
        expect(sprites.get(`brook_${shape}_sand.${String(variant)}`)?.length).toBe(
          BROOK_FRAME_COUNT,
        );
      }
    }
  });

  it('meet seamlessly: every piece leaves an edge where its neighbour comes in', () => {
    const keys = BROOK_SHAPES.flatMap((s) => [0, 1, 2, 3].map((v) => `brook_${s}.${String(v)}`));
    const edges = new Set<string>();
    for (const key of keys) {
      const shape = key.slice(6, 8);
      for (const side of [...shape] as Side[]) edges.add(edge(frame(key), side));
    }
    // (Every piece crosses the edge at the same place and width, whichever way it runs.)
    expect([...edges]).toHaveLength(1);
    const brook = [...edges][0] ?? '';
    expect(brook).toMatch(/^\.+w+\.+$/);
    for (const key of keys) {
      const shape = key.slice(6, 8);
      for (const side of ['n', 'e', 's', 'w'] as const) {
        if (shape.includes(side)) continue;
        expect(edge(frame(key), side), `${key} ${side}`).not.toContain('w');
      }
    }
  });

  it('freeze along their sides in winter while the middle runs on', () => {
    const rgb = (c: readonly number[]): number =>
      ((c[0] ?? 0) << 16) | ((c[1] ?? 0) << 8) | (c[2] ?? 0);
    const shallows = seasonColour('winter', 'brook_ns.0', rgb(PALETTE.lakeShallow.base));
    const middle = seasonColour('winter', 'brook_ns.0', rgb(PALETTE.lakeWater.dark));
    const bank = seasonColour('winter', 'brook_ns.0', rgb(PALETTE.grass.dark));
    expect(shallows).toBe(
      seasonColour('winter', 'tile_lake_shallow.0', rgb(PALETTE.lakeShallow.base)),
    );
    expect(middle).not.toBeNull();
    expect(middle).not.toBe(shallows);
    expect(bank).not.toBeNull();
    expect(seasonColour('summer', 'brook_ns.0', rgb(PALETTE.lakeShallow.base))).toBeNull();
  });
});
