import type { TilePoint } from '@/shared/engine/grid';

export type Direction = 'down' | 'up' | 'left' | 'right';

export const DIRECTIONS: readonly Direction[] = ['down', 'up', 'left', 'right'];

/**
 * The player: a plain mutable object updated by the fixed-step loop (never
 * React state). Positions are in map pixels (y down) and mark the centre of
 * the feet hitbox.
 */
export interface Player {
  x: number;
  y: number;
  /** Position at the previous logic step, for render interpolation. */
  previousX: number;
  previousY: number;
  facing: Direction;
  moving: boolean;
  running: boolean;
  /** Pixels walked since the player last stood still (drives the walk / run cycle). */
  strideDistance: number;
  /** Seconds spent standing still (drives the idle breathing). */
  idleTime: number;
  /** Steps taken so far (a foot touches down twice per walk cycle): footstep sounds count these. */
  footfalls: number;
  /** Sitting on a bench (or soaking in the hot spring, or up on the lookout): where to stand up again, or null. */
  sitting: Sitting | null;
  /** On the frozen lake: gliding (null on solid ground). */
  skate: Skate | null;
}

/** Gliding on skates: the velocity (map px per second), and whether pushing off just now. */
export interface Skate {
  vx: number;
  vy: number;
  pushing: boolean;
  /** Px glided since the last push began (pushes and glides take turns). */
  rhythmPx: number;
  /** How far into the push, in strokes (one stroke: a push with each foot). */
  strokes: number;
}

/** What the view becomes from the top: the night sky (the lookout) or the sea (the lighthouse). */
export type TopView = 'sky' | 'sea';

/** Climbing the lookout (then standing on its deck), or going up inside the lighthouse. */
export interface Climb {
  readonly path: readonly { readonly x: number; readonly y: number }[];
  /** Where they stand, looking out. */
  readonly top: { readonly x: number; readonly y: number };
  /** Which way the sea is. */
  readonly seaward: Direction;
  /** The lookout's foot (map px): on it, they are drawn in front of it. */
  readonly footY: number;
  readonly view: TopView;
  walked: number;
  onTop: boolean;
}

export interface Sitting {
  readonly standX: number;
  readonly standY: number;
  /** In the hot spring. */
  readonly soaking: boolean;
  /** Right on the ground (the picnic blanket), not up on a seat. */
  readonly onGround?: boolean;
  /** On the lookout: the way up, how far along it (px), and then on top. */
  readonly climb?: Climb;
}

export interface Box {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

export interface HitboxSize {
  readonly hitboxWidthPx: number;
  readonly hitboxHeightPx: number;
}

/** The player starts standing in the middle of the spawn tile, facing down (towards the viewer). */
export function createPlayer(spawn: TilePoint, tileSizePx: number): Player {
  const x = (spawn.x + 0.5) * tileSizePx;
  const y = (spawn.y + 0.5) * tileSizePx;
  return {
    x,
    y,
    previousX: x,
    previousY: y,
    facing: 'down',
    moving: false,
    running: false,
    strideDistance: 0,
    idleTime: 0,
    footfalls: 0,
    sitting: null,
    skate: null,
  };
}

/** The feet hitbox centred on (x, y). */
export function hitboxAt(x: number, y: number, size: HitboxSize): Box {
  const halfWidth = size.hitboxWidthPx / 2;
  const halfHeight = size.hitboxHeightPx / 2;
  return { left: x - halfWidth, top: y - halfHeight, right: x + halfWidth, bottom: y + halfHeight };
}

/** Map-pixel y of the bottom of the feet: what depth sorting compares against other sprites. */
export function playerFootY(y: number, size: HitboxSize): number {
  return y + size.hitboxHeightPx / 2;
}
