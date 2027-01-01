// The keeper on the quick tour (`quickTour.ts`): stands by you to ask, walks ahead to the studio and waits
// beside its door, instead of their own day's routine.
import { toIndex } from '@/shared/engine/grid';
import type { IslandConfig } from '../config';
import type { Villager } from '../entities/villager';
import { updatePlayerAnimation } from '../systems/animation';
import { movePlayer } from '../systems/movement';
import { facingTowards } from '../systems/playmateMotion';
import { followWalk, walkTo, type AutoWalk } from '../systems/tapToWalk';
import type { GameState } from './gameState';
import { ISLAND_MAP } from './mapTravel';

/** Puts the keeper on the way to the studio, a step from you, and face to face. */
export function bringGuide(state: GameState, way: AutoWalk, config: IslandConfig): Villager | null {
  const [spot] = way.route;
  const guide = state.villagers.find((v) => v.role === 'keeper');
  if (!spot || !guide || way.route.length < config.quickTour.guideFromTiles) return null;
  const tile = config.map.tileSizePx;
  const at = { x: (spot.x + 0.5) * tile, y: (spot.y + 0.5) * tile };
  Object.assign(guide, {
    ...at,
    previousX: at.x,
    previousY: at.y,
    route: [],
    errand: null,
    atErrand: false,
    sitting: null,
    chat: null,
    hidden: false,
    indoorsAt: null,
    moving: false,
    facing: facingTowards(at, state.player),
  });
  state.player.facing = facingTowards(state.player, at);
  return guide;
}

/** The keeper waits beside the door, out of your way. */
export function guideWay(
  state: GameState,
  guide: Villager,
  way: AutoWalk,
  config: IslandConfig,
): AutoWalk | null {
  const front = way.route.at(-1);
  if (!front) return null;
  const { world } = state;
  for (const aside of [1, -1, 2, -2]) {
    const tile = { x: front.x + aside, y: front.y };
    const open = world.blocked[toIndex(world, tile.x, tile.y)] === 0;
    if (!open || way.route.some((step) => step.x === tile.x && step.y === tile.y)) continue;
    const goal = { tile, facing: aside > 0 ? ('left' as const) : ('right' as const) };
    const walk = walkTo(world, guide, goal, 'stop', config.map.tileSizePx);
    if (walk) return walk;
  }
  return null;
}

/** Is the keeper showing you the way (so their own day waits)? */
export const isGuiding = (state: GameState, villager: Villager): boolean =>
  state.quickTour?.guide === villager;

/** One step of the keeper on the way there (or standing by you, asking). */
export function stepGuide(state: GameState, stepSeconds: number, config: IslandConfig): void {
  const tour = state.quickTour;
  const guide = tour?.guide;
  if (!tour || !guide) return;
  const tile = config.map.tileSizePx;
  guide.previousX = guide.x;
  guide.previousY = guide.y;
  guide.moving = false;
  // (No stopping for a chat on the way.)
  guide.chat = null;
  guide.chatCooldown = Math.max(guide.chatCooldown, 1);
  if (tour.guideWalk) {
    const island = state.maps.get(ISLAND_MAP) ?? state.world;
    const step = followWalk(tour.guideWalk, guide, stepSeconds, tile);
    if (step.kind === 'move') {
      if (step.intent.facing) guide.facing = step.intent.facing;
      movePlayer(guide, step.intent, island, stepSeconds, config.player, tile);
    } else {
      tour.guideWalk = null;
      guide.bubble = { kind: 'wave', seconds: config.social.waveSeconds };
    }
  }
  updatePlayerAnimation(guide, stepSeconds, config.player, tile);
}
