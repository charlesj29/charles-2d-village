// What is behind a building's door. Mostly that is settled by its kind (the registry's `interior`); the
// kid's family and Poppy live in a different sort of house from island to island, so theirs are looked up.
import { FAMILY_HOUSE_MAP } from '../world/familyHouse';
import { GARDENER_HOUSE_MAP } from '../world/gardenerHouse';
import { OBJECT_REGISTRY } from '../world/objects';
import type { WorldObject } from '../world/world';
import type { GameState } from './gameState';

/** The room you walk into there (undefined: none, its door stays shut). */
export function roomBehind(state: GameState, building: WorldObject): string | undefined {
  if (building === state.familyHouse.house) return FAMILY_HOUSE_MAP;
  if (building === state.gardenerHouse.house) return GARDENER_HOUSE_MAP;
  return OBJECT_REGISTRY[building.kind].interior;
}
