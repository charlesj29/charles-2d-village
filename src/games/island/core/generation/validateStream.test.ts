import { describe, expect, it } from 'vitest';
import { toIndex } from '@/shared/engine/grid';
import { loadBakedIsland } from '../world/bakedIsland';
import { TileId } from '../world/tiles';
import type { WorldObject } from '../world/world';
import { cutOffBesideStream, streamIssues, type StreamMap } from './validateStream';

const world = loadBakedIsland();
const size = { width: world.width, height: world.height };
const baked: StreamMap = { ...world, size };
const codes = (map: StreamMap): string[] => streamIssues(map).map((found) => found.code);
const renumber = (objects: WorldObject[]): WorldObject[] => objects.map((o, id) => ({ ...o, id }));
const brookAt = (x: number, y: number): boolean =>
  world.objects.some((o) => o.kind === 'brook' && o.x === x && o.y === y);

describe('the brook invariants', () => {
  it('hold on the baked island (which has a brook)', () => {
    expect(world.objects.some((o) => o.kind === 'brook_spring')).toBe(true);
    expect(codes(baked)).toEqual([]);
  });

  it('ask nothing of an island without a brook', () => {
    const objects = world.objects.filter(
      (o) => !o.kind.startsWith('brook') && o.kind !== 'footbridge',
    );
    expect(codes({ ...baked, objects: renumber(objects) })).toEqual([]);
  });

  it('find a brook with a gap in it broken', () => {
    const gap = world.objects.find((o) => o.kind === 'brook' && o.x === 29 && o.y === 30);
    expect(gap).toBeDefined();
    const objects = renumber(world.objects.filter((o) => o !== gap));
    expect(codes({ ...baked, objects })).toContain('stream-broken');
  });

  it('find the brook across a trail without its bridge', () => {
    const objects = world.objects.map((o) =>
      o.kind === 'footbridge' ? { ...o, kind: 'brook' as const } : o,
    );
    expect(codes({ ...baked, objects })).toContain('stream-on-trail');
  });

  it('find a brook beside the sea', () => {
    const terrain = world.terrain.slice();
    terrain[toIndex(size, 28, 30)] = TileId.ShallowSea;
    expect(codes({ ...baked, terrain })).toContain('stream-touches-sea');
  });

  it('find a nook you could only reach across the water', () => {
    // A grass tile beside the brook, boxed in by rocks on its other three sides.
    expect(brookAt(29, 30)).toBe(true);
    const rocks = [
      { x: 28, y: 29 },
      { x: 27, y: 30 },
      { x: 28, y: 31 },
    ];
    const objects = renumber([
      ...world.objects.filter(
        (o) => !rocks.some((r) => r.x === o.x && r.y === o.y) && !(o.x === 28 && o.y === 30),
      ),
      ...rocks.map((r) => ({ id: 0, kind: 'rock' as const, ...r })),
    ]);
    expect(cutOffBesideStream({ ...baked, objects })).toEqual({ x: 28, y: 30 });
    expect(codes({ ...baked, objects })).toContain('stream-cuts-off-land');
  });
});
