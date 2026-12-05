import { describe, expect, it } from 'vitest';
import { buildInteriorWorld, INTERIORS } from '../core/world/interiors';
import { windowTiles } from './windowTiles';

describe('window tiles', () => {
  it('finds windows only in the upper back wall, where the picker puts one', () => {
    const definition = INTERIORS.cottage;
    if (!definition) throw new Error('no cottage');
    const cottage = buildInteriorWorld(definition);
    const all = windowTiles(cottage, () => true);
    // The upper back wall is the top row (the wall row below it, then the floor).
    expect(all.length).toBe(cottage.width - 2);
    expect(all.every((t) => t.y === 0)).toBe(true);
    expect(windowTiles(cottage, (x) => x === 3)).toEqual([{ x: 3, y: 0 }]);
  });
});
