// How far it is on foot: a fence or a house in between can make a near place a long walk. Pure.
import { toIndex, toPoint, type TilePoint } from '@/shared/engine/grid';
import type { World } from '../world/world';

const WAYS = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
] as const;

/** Steps to every tile of `roam` that can be walked to from there, by tile index. */
export function walkingSteps(
  world: World,
  roam: ReadonlySet<number>,
  from: TilePoint,
): ReadonlyMap<number, number> {
  const start = toIndex(world, from.x, from.y);
  const steps = new Map<number, number>([[start, 0]]);
  const queue = [start];
  for (const index of queue) {
    const { x, y } = toPoint(world, index);
    const next = (steps.get(index) ?? 0) + 1;
    for (const [dx, dy] of WAYS) {
      const to = toIndex(world, x + dx, y + dy);
      if (!roam.has(to) || steps.has(to)) continue;
      steps.set(to, next);
      queue.push(to);
    }
  }
  return steps;
}
