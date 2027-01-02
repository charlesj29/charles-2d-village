import { describe, expect, it } from 'vitest';
import { getPixel, isOpaqueAt, type PixelCanvas } from '@/shared/render/pixelCanvas';
import { SEASONS } from '../core/systems/seasons';
import { FARM_TABLES, FARMHOUSE } from '../core/world/farmhouse';
import { OBJECT_REGISTRY } from '../core/world/objects';
import { paintIslandSprites } from './islandSprites';
import { STEW_FRAMES, stewKey } from './paintFarmTable';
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
const GLOWING = new Set(
  [
    PALETTE.cabin.glass,
    PALETTE.cabin.shine,
    PALETTE.lampShade,
    PALETTE.fire.deep,
    PALETTE.fire.mid,
    PALETTE.fire.bright,
  ].map((colour) => colour.join()),
);
function glowing(canvas: PixelCanvas): number {
  let found = 0;
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      if (GLOWING.has(getPixel(canvas, x, y).join())) found++;
    }
  }
  return found;
}
const KINDS = [...new Set(FARMHOUSE.furniture.map((item) => item.kind))];

describe("Old Tom's kitchen", () => {
  it.each(KINDS)('paints the %s as wide as the floor it stands on', (kind) => {
    const { footprint, spriteKey } = OBJECT_REGISTRY[kind];
    for (const frame of framesOf(spriteKey)) expect(frame.width).toBe(footprint.width * TILE);
  });

  it('has the fire in the range glow at night, and nothing else', () => {
    for (const kind of KINDS) {
      const { spriteKey, litAtNight } = OBJECT_REGISTRY[kind];
      if (litAtNight) expect(glowing(sprite(spriteKey))).toBeGreaterThan(15);
      else expect(glowing(sprite(spriteKey)), kind).toBe(0);
    }
  });

  it('serves a different stew each season, less and less of it', () => {
    const pictures = SEASONS.flatMap((season) =>
      framesOf(stewKey(season)).map((frame) => frame.data.join()),
    );
    expect(framesOf(stewKey('spring'))).toHaveLength(Object.keys(STEW_FRAMES).length);
    // (The empty bowls are all alike.)
    expect(new Set(pictures).size).toBe(SEASONS.length * 2 + 1);
  });

  it('has the table under every bowl, and no bowl on top of another', () => {
    const bowl = sprite(stewKey('spring'));
    const table = sprite('farm_table');
    const at = FARMHOUSE.furniture.find(({ kind }) => kind === 'farm_table');
    if (!at) throw new Error('no table');
    const places = FARM_TABLES.seats.map((seat) => seat.bowl);
    for (const { x, y } of places) {
      const foot = y - 1 - ((at.y + 1) * TILE - table.height);
      for (const dx of [3, 6]) expect(isOpaqueAt(table, x - at.x * TILE + dx, foot)).toBe(true);
    }
    const lefts = places.map(({ x }) => x).sort((a, b) => a - b);
    lefts.slice(1).forEach((left, i) => {
      expect(left - (lefts[i] ?? 0)).toBeGreaterThan(bowl.width);
    });
  });
});
