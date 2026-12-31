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
  it('turns the spring and the bridge the way the baked brook runs', () => {
    expect(keyAt(43, 22)).toBe('brook_spring_w');
    expect(keyAt(39, 22)).toBe('footbridge_ns'); // the deck runs with the trail
  });

  it('leaves everything else alone', () => {
    const rock: WorldObject = { id: 0, kind: 'rock', x: 1, y: 1 };
    expect(brookSpriteBase(world, rock)).toBeNull();
  });
});
