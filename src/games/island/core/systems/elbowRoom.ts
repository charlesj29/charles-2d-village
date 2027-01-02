// Places to stand that leave everyone else a way by. Pure.
import { toIndex, type TilePoint } from '@/shared/engine/grid';
import type { World } from '../world/world';

const ROUND_A_TILE = [
  [0, -1],
  [1, -1],
  [1, 0],
  [1, 1],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [-1, -1],
] as const;

/** A way this wide or less is a lane: standing in it, one stops whoever comes the other way. */
const LANE_TILES = 2;

function inALane(world: World, roam: ReadonlySet<number>, { x, y }: TilePoint): boolean {
  const openFrom = (dx: number, dy: number): number => {
    let tiles = 0;
    while (
      tiles < LANE_TILES &&
      roam.has(toIndex(world, x + dx * (tiles + 1), y + dy * (tiles + 1)))
    )
      tiles += 1;
    return tiles;
  };
  return (
    openFrom(-1, 0) + openFrom(1, 0) < LANE_TILES || openFrom(0, -1) + openFrom(0, 1) < LANE_TILES
  );
}

/**
 * Can people still get by with somebody standing here? (Not in a gap or a lane: everyone else would have
 * to go a long way round.) The open ground beside it must hang together round the tile.
 */
export function leavesAWay(world: World, roam: ReadonlySet<number>, { x, y }: TilePoint): boolean {
  if (inALane(world, roam, { x, y })) return false;
  const open = ROUND_A_TILE.map(([dx, dy]) => roam.has(toIndex(world, x + dx, y + dy)));
  const size = open.length;
  const closedAt = open.indexOf(false);
  if (closedAt < 0) return true;
  // Round from a closed tile: each run of open ones that has a tile straight beside us is a way by.
  let ways = 0;
  let beside = false;
  for (let i = 1; i <= size; i++) {
    const at = (closedAt + i) % size;
    if (open[at]) beside ||= at % 2 === 0;
    else {
      if (beside) ways += 1;
      beside = false;
    }
  }
  return ways <= 1;
}
