// How a shy little animal (a lake frog, a beach crab) keeps out of people's way: when somebody
// comes near it visibly leaves (a leap, a dig), stays away while they are about, and comes back
// the same way once they have gone. It never just blinks in or out. Pure, apart from `shy` itself.
import type { GameState } from '../core/game/gameState';

export interface ShyTiming {
  /** It starts to leave when somebody is this near, and dares come back once all are this far (tiles). */
  readonly startleTiles: number;
  readonly calmTiles: number;
  /** How long leaving (and coming back) takes, and how long it stays away at least (seconds). */
  readonly moveSeconds: number;
  readonly awaySeconds: number;
}

export interface Shy {
  mode: 'out' | 'leaving' | 'away' | 'returning';
  /** Seconds in this mode. */
  seconds: number;
  /** Seconds it has spent out, going about its own business (stands still while it leaves). */
  about: number;
}

/** Not out yet, but free to come as soon as the moment is right. */
export function createShy(): Shy {
  return { mode: 'away', seconds: Number.MAX_SAFE_INTEGER, about: 0 };
}

function enter(shy: Shy, mode: Shy['mode']): void {
  shy.mode = mode;
  shy.seconds = 0;
}

/** One frame on. `wanted`: its weather and hour; `nearestTiles`: how far the nearest person is. */
export function stepShy(
  shy: Shy,
  frameSeconds: number,
  wanted: boolean,
  nearestTiles: number,
  timing: ShyTiming,
): void {
  shy.seconds += frameSeconds;
  if (shy.mode === 'out') {
    shy.about += frameSeconds;
    if (!wanted || nearestTiles < timing.startleTiles) enter(shy, 'leaving');
  } else if (shy.mode === 'leaving') {
    if (shy.seconds >= timing.moveSeconds) enter(shy, 'away');
  } else if (shy.mode === 'returning') {
    if (shy.seconds >= timing.moveSeconds) enter(shy, 'out');
  } else if (wanted && shy.seconds >= timing.awaySeconds && nearestTiles >= timing.calmTiles) {
    enter(shy, 'returning');
  }
}

/** How far gone it is: 0 in its place, 1 out of sight. */
export function gone(shy: Shy, timing: ShyTiming): number {
  const moved = Math.min(1, shy.seconds / timing.moveSeconds);
  if (shy.mode === 'out') return 0;
  if (shy.mode === 'away') return 1;
  return shy.mode === 'leaving' ? moved : 1 - moved;
}

/** A small animal about scares them only from close by: it counts as this much further off (tiles). */
const SMALL_ANIMAL_EXTRA_TILES = 1.4;

/** How far off (tiles) whoever scares it is: you, a villager, a kid, or a small animal from close by. */
export function nearestScareTiles(
  state: GameState,
  xPx: number,
  yPx: number,
  tileSizePx: number,
): number {
  let nearest = Infinity;
  const look = (who: { readonly x: number; readonly y: number }, extraTiles = 0): void => {
    const tiles = Math.hypot(who.x - xPx, who.y - yPx) / tileSizePx;
    nearest = Math.min(nearest, tiles + extraTiles);
  };
  if (state.mapId === 'island') look(state.player);
  for (const villager of state.villagers) if (!villager.hidden) look(villager);
  const kids = state.playmates ? [state.playmates.kid, state.playmates.friend] : [];
  for (const kid of kids) if (kid && !kid.hidden) look(kid);
  for (const rabbit of state.rabbits) look(rabbit, SMALL_ANIMAL_EXTRA_TILES);
  for (const animal of [...state.animals, ...state.flock])
    if (!animal.hidden) look(animal, SMALL_ANIMAL_EXTRA_TILES);
  if (state.playmates) look(state.playmates.dog, SMALL_ANIMAL_EXTRA_TILES);
  return nearest;
}
