// Fishing through the ice. While the lake is frozen there's no open water off the dock, but out
// on the ice (or on the dock), stopped, facing deep ice with more ice beyond it, Space cuts a hole
// and the line goes down through it (the float sits a little way out: there must be ice there
// too). What bites then is winter's fish and the few that only come up under the ice
// (`throughIce` in content/fish.ts). The rest is fishing as at the dock (dockFishing.ts). Pure.
import { isInBounds, toIndex, type TilePoint } from '@/shared/engine/grid';
import type { Direction } from '../entities/player';
import { TileId } from '../world/tiles';
import type { GameState } from './gameState';
import { ISLAND_MAP } from './mapTravel';

/** One tile the way they face. */
const AHEAD: Readonly<Record<Direction, TilePoint>> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

/** Can a line go down through the ice here: from `stand` into the `water` tile faced? */
export function canFishThroughIce(state: GameState, stand: TilePoint, water: TilePoint): boolean {
  const { sheet, frozen } = state.lakeIce;
  if (!sheet || !frozen || state.mapId !== ISLAND_MAP) return false;
  const { player } = state;
  // (Still gliding: they'd have to stop first.)
  if (player.skate && (player.skate.vx !== 0 || player.skate.vy !== 0)) return false;
  const { world, ice } = sheet;
  const isIce = (x: number, y: number): boolean =>
    isInBounds(world, x, y) && ice[toIndex(world, x, y)] === 1;
  const standIndex = toIndex(world, stand.x, stand.y);
  const standing =
    isInBounds(world, stand.x, stand.y) &&
    (ice[standIndex] === 1 || world.terrain[standIndex] === TileId.Dock);
  if (!standing || !isIce(water.x, water.y)) return false;
  if (world.terrain[toIndex(world, water.x, water.y)] !== TileId.LakeWater) return false;
  const step = AHEAD[player.facing];
  return isIce(water.x + step.x, water.y + step.y);
}
