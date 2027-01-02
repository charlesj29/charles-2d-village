// What is behind a building's door. Mostly that is settled by its kind (the registry's `interior`); the
// kid's family live in a different sort of house from island to island, so theirs is looked up.
import { FAMILY_HOUSE_MAP } from '../world/familyHouse';
import { OBJECT_REGISTRY } from '../world/objects';
import type { WorldObject } from '../world/world';
import type { GameState } from './gameState';

/** The room you walk into there (undefined: none, its door stays shut). */
export const roomBehind = (state: GameState, building: WorldObject): string | undefined =>
  OBJECT_REGISTRY[building.kind].interior ??
  (building === state.familyHouse.house ? FAMILY_HOUSE_MAP : undefined);
