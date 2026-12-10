// Where sparrows may come to while you sit on a bench: the ground just in front of it, and the
// seat beside you (see `benchBirds.ts`). Pure.
import type { Player } from '../entities/player';
import { OBJECT_REGISTRY } from '../world/objects';
import { isWalkableTile } from '../world/tiles';
import { NO_OBJECT, type World } from '../world/world';
import type { BenchPlace } from './benchBirds';
import { freeSpots, isLookoutSeat, isSoakSeat } from './seat';

/** The ground spots: a little grid in front of the bench, reaching a bit past each end (map px). */
const GROUND = { stepPx: 4, beyondEndsPx: 8, nearestPx: 6, furthestPx: 14 } as const;
/** A sitter's feet are this near the bench's front edge (see `seat.ts`). */
const FEET_NEAR_PX = 2;

/**
 * The bench the player sits on and the spots round it, or null when they aren't sitting on one
 * outdoors (the hot spring and the lookout don't count). `sitters`: anyone else who might be on it.
 */
export function benchPlace(
  world: World,
  player: Player,
  sitters: readonly Player[],
  tileSizePx: number,
): BenchPlace | null {
  const sitting = player.sitting;
  if (!sitting || sitting.soaking || sitting.climb) return null;
  const id = world.objects.findIndex((object) => {
    const interaction = OBJECT_REGISTRY[object.kind].interaction;
    if (!interaction || !('sit' in interaction) || isSoakSeat(object) || isLookoutSeat(object)) {
      return false;
    }
    const { width, height } = OBJECT_REGISTRY[object.kind].footprint;
    const front = (object.y + height) * tileSizePx;
    return (
      player.x >= object.x * tileSizePx &&
      player.x < (object.x + width) * tileSizePx &&
      Math.abs(player.y - front) <= FEET_NEAR_PX
    );
  });
  const bench = world.objects[id];
  if (!bench) return null;
  const { width, height } = OBJECT_REGISTRY[bench.kind].footprint;
  const front = (bench.y + height) * tileSizePx;
  const ground: { x: number; y: number }[] = [];
  const left = bench.x * tileSizePx - GROUND.beyondEndsPx;
  const right = (bench.x + width) * tileSizePx + GROUND.beyondEndsPx;
  for (let y = front + GROUND.nearestPx; y <= front + GROUND.furthestPx; y += GROUND.stepPx) {
    for (let x = left; x <= right; x += GROUND.stepPx) {
      if (open(world, x, y, tileSizePx)) ground.push({ x, y });
    }
  }
  const seat = freeSpots(player, bench, tileSizePx, sitters).filter(
    (spot) => spot.x !== player.x || spot.y !== player.y,
  );
  return { id, ground, seat };
}

/** Open ground a bird can stand on (walkable, nothing built on it). */
function open(world: World, x: number, y: number, tileSizePx: number): boolean {
  const tx = Math.floor(x / tileSizePx);
  const ty = Math.floor(y / tileSizePx);
  if (tx < 0 || ty < 0 || tx >= world.width || ty >= world.height) return false;
  const index = ty * world.width + tx;
  return (
    isWalkableTile(world.terrain[index] ?? 0) && (world.occupancy[index] ?? NO_OBJECT) === NO_OBJECT
  );
}
