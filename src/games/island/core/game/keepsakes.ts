// What your cottage's keepsakes say, by what you've found (render/Keepsakes shows it on them).
import { applesLine, photosLine, plaqueLine, shellsLine } from '../content/keepsakes';
import { bestCatch } from '../systems/fishing';
import type { WorldObject } from '../world/world';
import type { GameState } from './gameState';

/** Null for everything else, and for a bare one (its own words, in the object registry, will do). */
export function keepsakePages(state: GameState, object: WorldObject): readonly string[] | null {
  switch (object.kind) {
    case 'fish_plaque': {
      const best = bestCatch(state.fishing.caught);
      return best && [plaqueLine(best)];
    }
    case 'photo_board':
      return state.moments.seen.size > 0 ? [photosLine(state.moments.seen.size)] : null;
    case 'shell_case':
      return state.shore.found.size > 0 ? [shellsLine(state.shore.found.size)] : null;
    case 'side_table':
      return state.orchard.picked > 0 ? [applesLine(state.orchard.picked)] : null;
    default:
      return null;
  }
}
