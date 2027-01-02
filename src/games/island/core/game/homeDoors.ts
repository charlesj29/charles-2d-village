// Who lives behind which door just now, for `systems/doorways.ts`: the villagers at their own doors or a
// neighbour's, the children, and you on your way in or out.
import { toIndex, type TilePoint } from '@/shared/engine/grid';
import type { IslandConfig } from '../config';
import type { Villager } from '../entities/villager';
import { stepDoorways, type AtDoor } from '../systems/doorways';
import type { ChildMate } from '../systems/playTeam';
import type { GameState } from './gameState';
import { ISLAND_MAP } from './mapTravel';

/** They have no house here: off the boat, or never out of the inn. */
const NO_HOUSE: ReadonlySet<string> = new Set(['visitor', 'merchant', 'innkeeper']);

/** The door a villager is behind, or about to go in at. */
function doorOf(villager: Villager, tileSizePx: number, reachTiles: number): TilePoint | null {
  if (NO_HOUSE.has(villager.role)) return null;
  if (villager.hidden) return villager.indoorsAt ?? villager.door;
  const { errand } = villager;
  if (!errand?.goInside || villager.atErrand) return null;
  const { x, y } = errand.goal;
  const away = Math.hypot(villager.x / tileSizePx - x - 0.5, villager.y / tileSizePx - y - 0.5);
  return away <= reachTiles ? errand.goal : null;
}

/** One fixed step of every door on the island. */
export function stepHomeDoors(state: GameState, stepSeconds: number, config: IslandConfig): void {
  const island = state.maps.get(ISLAND_MAP) ?? state.world;
  const indexOf = (tile: TilePoint): number => toIndex(island, tile.x, tile.y);
  const { tileSizePx } = config.map;
  const { reachTiles, throughSeconds } = config.homeLife;
  const grownUps = state.villagers.map((who): AtDoor => {
    const door = doorOf(who, tileSizePx, reachTiles);
    return { who, door: door && indexOf(door) };
  });
  const p = state.playmates;
  const child = (who: ChildMate, door: number): AtDoor => ({ who, door: who.hidden ? door : null });
  const children = p
    ? [child(p.kid, p.door), ...(p.friend ? [child(p.friend, p.friend.door)] : [])]
    : [];
  // (You: the door stands open while the screen goes dark, and behind you when you are out again.)
  // (Or somebody you knocked for, while they talk to you.)
  const mine = state.transition ? state.returnPoint : state.favours.doorHeld;
  const held = mine && indexOf(mine);
  stepDoorways(
    state.doorways,
    [...grownUps, ...children],
    held,
    stepSeconds,
    config.homeLife,
    (who) => {
      // (They are still in the doorway: nobody walks off before they are through it.)
      const villager = state.villagers.find((v) => v === who);
      if (!villager) return;
      villager.pauseTime = Math.max(villager.pauseTime, throughSeconds + stepSeconds);
      // (Nor the one step they took just now.)
      villager.x = villager.previousX;
      villager.y = villager.previousY;
      villager.moving = false;
    },
  );
}
