// How a fishing rod is held, for each way the angler faces: which rod sprite, where its top-left
// goes and where the float sits (map pixels from the angler's feet point, `x`/`y`), whether it is
// behind them (looking away) and mirrored. Shared by the village angler and the player.
import type { Mesh } from 'three';
import type { AtlasFrame } from '@/shared/render/atlasLayout';
import { CHORE_KEYS } from '../assets/paintChoreProps';
import { worldYFromMapPx } from './worldSpace';

export type RodKey =
  typeof CHORE_KEYS.rodSide | typeof CHORE_KEYS.rodDown | typeof CHORE_KEYS.rodUp;

export interface RodPose {
  readonly key: RodKey;
  readonly rod: readonly [number, number];
  readonly bobber: readonly [number, number];
  readonly behind: boolean;
  readonly mirror: boolean;
}

export const ROD_BY_FACING = {
  // Each bobber hangs right at the end of its line (the line's column over the red top).
  down: { key: CHORE_KEYS.rodDown, rod: [2, -10], bobber: [7, 5], behind: false, mirror: false },
  right: { key: CHORE_KEYS.rodSide, rod: [3, -14], bobber: [16, -3], behind: false, mirror: false },
  left: {
    key: CHORE_KEYS.rodSide,
    rod: [-19, -14],
    bobber: [-20, -3],
    behind: false,
    mirror: true,
  },
  up: { key: CHORE_KEYS.rodUp, rod: [2, -30], bobber: [7, -34], behind: true, mirror: false },
} as const satisfies Record<'up' | 'down' | 'left' | 'right', RodPose>;

/** The bobber rides the ripples, dipping now and then. */
export const BOB_HZ = 0.7;

/** Puts a mesh with its sprite's top-left at a map pixel. */
export function placeTopLeft(
  mesh: Mesh,
  frame: AtlasFrame,
  left: number,
  top: number,
  z: number,
): void {
  mesh.position.set(left + frame.width / 2, worldYFromMapPx(top) - frame.height / 2, z);
}
