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

/** Nearer the doormat than this (tiles), you stand in the way of whoever would like to leave. */
const IN_THE_WAY_TILES = 1.5;

/** Do you stand in the doorway, the only way out? (Then nobody gets up to go until you move on.) */
export const blocksTheWayOut = (player: Player, doormat: TilePoint, tileSizePx: number): boolean =>
  Math.hypot(player.x / tileSizePx - doormat.x - 0.5, player.y / tileSizePx - doormat.y - 0.5) <
  IN_THE_WAY_TILES;

/** Face to face with you in the doorway, neither could pass: they step back out, and come in again later. */
export const meetsYouInTheDoorway = (
  body: Villager,
  player: Player,
  doormat: TilePoint,
  tileSizePx: number,
): boolean =>
  !body.hidden &&
  !body.talking &&
  standsOnTile(body, doormat, tileSizePx) &&
  blocksTheWayOut(player, doormat, tileSizePx);

/** Nearer the doormat than this (tiles), somebody is in the doorway: whoever comes next waits outside. */
const DOORWAY_TILES = 2;

/**
 * Somebody who works in here and is not always in: comes in by the door when they are (`onDuty`), and goes
 * out by it when they are not. True while they are in, and may get on with their work.
 */
export function comeAndGo(
  body: Villager,
  onDuty: boolean,
  doormat: TilePoint,
  room: World,
  crowd: { readonly player: Player; readonly villagers: readonly Villager[] },
  rng: Rng,
  stepSeconds: number,
  config: IslandConfig,
): boolean {
  const tile = config.map.tileSizePx;
  if (body.bubble) {
    body.bubble.seconds -= stepSeconds;
    if (body.bubble.seconds <= 0) body.bubble = null;
  }
  if (body.hidden) {
    const door = { x: (doormat.x + 0.5) * tile, y: (doormat.y + 0.5) * tile };
    const taken = [crowd.player, ...crowd.villagers].some(
      (b) => b !== body && Math.hypot(b.x - door.x, b.y - door.y) < DOORWAY_TILES * tile,
    );
    if (!onDuty || taken) return false;
    placeInRoom(body, doormat, tile);
    Object.assign(body, { hidden: false, atErrand: false, errand: null, facing: 'up' });
    body.bubble = { kind: 'wave', seconds: config.social.waveSeconds };
  }
  if (meetsYouInTheDoorway(body, crowd.player, doormat, tile)) {
    Object.assign(body, { hidden: true, bubble: null });
    return false;
  }
  if (onDuty || blocksTheWayOut(crowd.player, doormat, tile)) return true;
  const out = { goal: doormat, facing: 'down' } as const;
  if (walkInRoom(body, out, room, crowd, rng, stepSeconds, config) && !body.talking) {
    Object.assign(body, { hidden: true, bubble: null });
  }
  return false;
}

/** Every tile of a room one can walk on. */
export const floorOf = ({ blocked }: World): number[] =>
  [...blocked.keys()].filter((i) => blocked[i] === 0);
