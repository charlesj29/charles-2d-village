import { describe, expect, it } from 'vitest';
import { getPixel, isOpaqueAt } from '@/shared/render/pixelCanvas';
import { generateValidWorld } from '../core/generation/testUtils';
import { loadBakedIsland } from '../core/world/bakedIsland';
import type { World } from '../core/world/world';
import { MOUTH } from './brookCourse';
import { NOT_WATER, SHADED } from './brookPainter';
import { BROOK_COURSE_KEY, paintBrook, type BrookPicture } from './paintBrook';
import { PALETTE } from './palette';
import { seasonColour } from './seasonColours';

const T = 16;
const SEEDS = [1, 2, 3, 5, 8, 11, 13, 21];
const islands: readonly (readonly [string, World])[] = [
  ['the baked island', loadBakedIsland()],
  ...SEEDS.map((seed) => [`island ${String(seed)}`, generateValidWorld(seed)] as const),
];
const withBrook = islands.flatMap(([name, world]) => {
  const brook = paintBrook(world);
  return brook ? [[name, world, brook] as const] : [];
});

function wetPixels({ field, water }: BrookPicture): { x: number; y: number; along: number }[] {
  const found: { x: number; y: number; along: number }[] = [];
  for (let i = 0; i < field.width * field.height; i++) {
    if ((water[i * 4 + 3] ?? NOT_WATER) === NOT_WATER) continue;
    const [x, y] = [(i % field.width) + field.left, Math.floor(i / field.width) + field.top];
    found.push({ x, y, along: water[i * 4] ?? 0 });
  }
  return found;
}

describe('the brook', () => {
  it('is painted on every island that has one, and only there', () => {
    for (const [name, world] of islands) {
      const has = world.objects.some((o) => o.kind === 'brook_spring');
      expect(paintBrook(world) !== null, name).toBe(has);
    }
    expect(withBrook.length).toBeGreaterThan(4);
  });

  it('is the same every time', () => {
    const world = loadBakedIsland();
    expect(paintBrook(world)?.canvas).toEqual(paintBrook(world)?.canvas);
  });

  it.each(withBrook)('on %s runs through every tile the map gives it', (_, world, brook) => {
    const wet = new Set(
      wetPixels(brook).map(
        ({ x, y }) => `${String(Math.floor(x / T))},${String(Math.floor(y / T))}`,
      ),
    );
    for (const o of world.objects) {
      if (!['brook', 'brook_inlet', 'footbridge'].includes(o.kind)) continue;
      expect(
        wet.has(`${String(o.x)},${String(o.y)}`),
        `${o.kind} ${String(o.x)},${String(o.y)}`,
      ).toBe(true);
    }
  });

  it.each(withBrook)(
    'on %s keeps close to its tiles, so nobody walks on water',
    (_, world, brook) => {
      const tiles = world.objects.filter(
        (o) => o.kind.startsWith('brook') || o.kind === 'footbridge',
      );
      const away = (x: number, y: number): number =>
        Math.min(
          ...tiles.map((o) => {
            const right = (o.x + (o.kind === 'brook_spring' ? 2 : 1)) * T;
            return Math.hypot(
              Math.max(o.x * T - x - 0.5, 0, x + 0.5 - right),
              Math.max(o.y * T - y - 0.5, 0, y + 0.5 - (o.y + 1) * T),
            );
          }),
        );
      const end = brook.course.line.length - MOUTH.length;
      const strays = wetPixels(brook).filter(
        (p) => p.along >= 0 && p.along < end && away(p.x, p.y) > 3,
      );
      expect(strays).toHaveLength(0);
    },
  );

  it.each(withBrook)(
    'on %s only tumbles where it runs clear of the bridge',
    (_, __, { course }) => {
      expect(course.rapids.length).toBeLessThanOrEqual(2);
      for (const at of course.rapids) {
        expect(Math.abs(at - (course.bridgeAt ?? -100))).toBeGreaterThan(20);
      }
    },
  );

  it('has a bed under all its water, and foam only from 0 to 1', () => {
    for (const [name, , { canvas, field, water }] of withBrook) {
      for (let i = 0; i < field.width * field.height; i++) {
        const foam = water[i * 4 + 3] ?? NOT_WATER;
        if (foam === NOT_WATER) continue;
        const amount = foam >= SHADED ? foam - SHADED : foam;
        if (amount < 0 || amount > 1) throw new Error(`${name}: foam ${String(foam)}`);
        if (!isOpaqueAt(canvas, i % field.width, Math.floor(i / field.width))) {
          throw new Error(`${name}: no bed at ${String(i)}`);
        }
      }
    }
  });

  it('goes under snow with the grass: the banks’ greens turn in winter, not in summer', () => {
    const rgb = ([r, g, b]: readonly number[]): number =>
      ((r ?? 0) << 16) | ((g ?? 0) << 8) | (b ?? 0);
    const lip = rgb(PALETTE.grass.dark);
    expect(seasonColour('winter', BROOK_COURSE_KEY, lip)).not.toBeNull();
    expect(seasonColour('summer', BROOK_COURSE_KEY, lip)).toBeNull();
    const brook = withBrook[0]?.[2];
    if (!brook) throw new Error('no brook');
    const colours = new Set<number>();
    for (let i = 0; i < brook.field.width * brook.field.height; i++) {
      colours.add(
        rgb(getPixel(brook.canvas, i % brook.field.width, Math.floor(i / brook.field.width))),
      );
    }
    expect(colours.has(lip)).toBe(true);
  });
});
