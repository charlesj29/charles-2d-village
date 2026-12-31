// Getting about a room indoors, for the people in it: over to a spot and stand there, round the
// furniture and each other, with the same walk as every villager out on the island. Pure.
import type { TilePoint } from '@/shared/engine/grid';
import type { Rng } from '@/shared/engine/random';
import type { IslandConfig } from '../config';
import type { Direction, Player } from '../entities/player';
import type { Villager } from '../entities/villager';
import type { World } from '../world/world';
import { updatePlayerAnimation } from './animation';
import { planErrandRoute, updateVillager } from './wander';

/** No way through just now: try again after this long. */
const RETRY_SECONDS = 0.5;

/** Stands them on a tile at once. */
export function placeInRoom(body: Villager, tile: TilePoint, tileSizePx: number): void {
  body.x = (tile.x + 0.5) * tileSizePx;
  body.y = (tile.y + 0.5) * tileSizePx;
  body.previousX = body.x;
  body.previousY = body.y;
  body.route = [];
  body.moving = false;
}

export const standsOnTile = (body: Player, tile: TilePoint, tileSizePx: number): boolean =>
  Math.floor(body.x / tileSizePx) === tile.x && Math.floor(body.y / tileSizePx) === tile.y;

/** One step of the way to a spot; true once there (facing the way they should). */
export function walkInRoom(
  body: Villager,
  to: { readonly goal: TilePoint; readonly facing: Direction },
  room: World,
  crowd: { readonly player: Player; readonly villagers: readonly Villager[] },
  rng: Rng,
  stepSeconds: number,
  config: IslandConfig,
): boolean {
  const tile = config.map.tileSizePx;
  const { goal, facing } = to;
  if (body.errand?.goal.x !== goal.x || body.errand.goal.y !== goal.y) {
    body.errand = { goal, facing, bench: null, goInside: false };
    body.route = [];
    body.atErrand = false;
  }
  if (!body.talking && body.route.length === 0 && body.pauseTime <= 0) {
    if (standsOnTile(body, goal, tile)) {
      body.atErrand = true;
      body.facing = facing;
    } else {
      body.atErrand = false;
      body.route = planErrandRoute(body, room, crowd, rng, tile);
      if (body.route.length === 0) body.pauseTime = RETRY_SECONDS;
    }
  }
  updateVillager(body, room, crowd, rng, stepSeconds, config.villagers, config.player, tile);
  updatePlayerAnimation(body, stepSeconds, config.player, tile);
  return body.atErrand;
}
