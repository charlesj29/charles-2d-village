import { describe, expect, it } from 'vitest';
import { loadBakedIsland } from '../core/world/bakedIsland';
import type { WorldObject } from '../core/world/world';
import { brookSpriteBase } from './brookSpriteKeys';

const world = loadBakedIsland();
const keyAt = (x: number, y: number): string | null => {
  const object = world.objects.find(
    (o) => o.x === x && o.y === y && brookSpriteBase(world, o) !== null,
  );
  return object ? brookSpriteBase(world, object) : null;
};

describe('brookSpriteBase', () => {
  it('picks each piece of the baked brook by the way it runs', () => {
    expect(keyAt(29, 22)).toBe('brook_es'); // the corner: on east, down south
    expect(keyAt(33, 22)).toBe('brook_ew');
    expect(keyAt(29, 30)).toBe('brook_ns');
    expect(keyAt(29, 38)).toBe('brook_ns_sand'); // across the beach
    expect(keyAt(29, 39)).toBe('brook_inlet_n');
    expect(keyAt(43, 22)).toBe('brook_spring_w');
    expect(keyAt(39, 22)).toBe('footbridge_ns'); // the deck runs with the trail
  });

  it('leaves everything else alone', () => {
    const rock: WorldObject = { id: 0, kind: 'rock', x: 1, y: 1 };
    expect(brookSpriteBase(world, rock)).toBeNull();
  });
});
