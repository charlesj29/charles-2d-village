// Moving between the island and interiors: noticing a door or doormat, and
// running the fade-out → swap → fade-in transition on the fixed step.
import type { IslandConfig } from '../config';
import type { MovementIntent } from '../systems/controls';
import { innOpen } from '../systems/innEvening';
import { doorAhead, onDoormat, placePlayer, startTransition } from '../systems/doors';
import { FAMILY_HOUSE_MAP } from '../world/familyHouse';
import { GARDENER_HOUSE_MAP } from '../world/gardenerHouse';
import { getDoorFrontTile, type WorldObject } from '../world/world';
import { bakeryOpen } from './bakeryRoom';
import { bramsCabinOpen } from './bramsCabin';
import { familyHouseOpen } from './familyHouse';
import { farmhouseOpen } from './farmhouseRoom';
import { gardenerHouseOpen } from './gardenerHouse';
import { villageTime, type GameState } from './gameState';
import { postOfficeOpen } from './postOfficeRoom';
import { roomBehind } from './roomBehind';
import { teaHouseOpen } from './teaHouseRoom';

export const ISLAND_MAP = 'island';
/** The Developer's Studio's interior id (its marker shows until the first visit). */
export const STUDIO_MAP = 'studio';

/** Locked just now, though you can walk in at other times (the bakery, the inn and their like, at night). */
export function doorLocked(state: GameState, building: WorldObject, config: IslandConfig): boolean {
  const time = villageTime(state);
  switch (building.kind) {
    case 'house_bakery':
      return !bakeryOpen(time, config.bakery);
    case 'inn':
      return !innOpen(time, config.inn);
    case 'tea_house':
      return !teaHouseOpen(time, config.teaHouse);
    case 'post_office':
      return !postOfficeOpen(time, config.postOffice);
    case 'farmhouse':
      return !farmhouseOpen(time, config.farmhouse);
    case 'woodcutter_cabin':
      return !bramsCabinOpen(time, config.bramsCabin);
    default:
      break;
  }
  const room = roomBehind(state, building);
  if (room === FAMILY_HOUSE_MAP) return !familyHouseOpen(time, config.familyHouse);
  return room === GARDENER_HOUSE_MAP && !gardenerHouseOpen(time, config.gardenerHouse);
}

/** Can you walk in there just now? (If not, its door says why.) */
export const canWalkIn = (state: GameState, building: WorldObject, config: IslandConfig): boolean =>
  roomBehind(state, building) !== undefined && !doorLocked(state, building, config);

/**
 * Starts a transition when the player walks up into an enterable door, or
 * steps onto a doormat indoors. Returns true if one started.
 */
export function checkDoors(
  state: GameState,
  intent: MovementIntent,
  config: IslandConfig,
): boolean {
  const { player, world } = state;
  const tileSizePx = config.map.tileSizePx;
  if (world.indoor) {
    if (!onDoormat(world, player, tileSizePx)) return false;
    if (world.leadsTo) {
      state.transition = startTransition(world.leadsTo);
      return true;
    }
    if (!state.returnPoint) return false;
    state.transition = startTransition({
      mapId: ISLAND_MAP,
      tile: state.returnPoint,
      facing: 'down',
    });
    return true;
  }
  if (intent.dy !== -1) return false;
  const { reachPx } = config.interaction;
  const building = doorAhead(world, player, config.player, reachPx, tileSizePx);
  const interiorId = building ? roomBehind(state, building) : undefined;
  const room = interiorId ? state.maps.get(interiorId) : undefined;
  if (!building || !interiorId || !room || doorLocked(state, building, config)) return false;
  state.returnPoint = getDoorFrontTile(building);
  const { x, y } = room.spawn;
  state.transition = startTransition({ mapId: interiorId, tile: { x, y }, facing: 'up' });
  return true;
}

/** Up the stairs, to another room in the same building. */
export function takeStairs(state: GameState, mapId: string): void {
  const room = state.maps.get(mapId);
  if (!room) return;
  state.transition = startTransition({ mapId, tile: room.spawn, facing: 'up' });
}

/**
 * Keeps the screen dark a while longer: the new place isn't drawn yet (the render layer says so each
 * frame), and the fade back in only starts once it is.
 */
export function waitInTheDark(state: GameState): void {
  if (state.transition?.phase === 'in') state.transition.elapsed = 0;
}

/** Advances an ongoing transition; swaps the map when the screen is fully dark. */
export function stepTransition(state: GameState, stepSeconds: number, config: IslandConfig): void {
  const transition = state.transition;
  if (!transition) return;
  transition.elapsed += stepSeconds;
  if (transition.elapsed < config.doors.fadeSeconds) return;
  if (transition.phase === 'out') {
    const next = state.maps.get(transition.to.mapId);
    if (next) {
      state.world = next;
      state.mapId = transition.to.mapId;
      placePlayer(state.player, transition.to.tile, transition.to.facing, config.map.tileSizePx);
    }
    transition.phase = 'in';
    transition.elapsed = 0;
    return;
  }
  state.transition = null;
}
