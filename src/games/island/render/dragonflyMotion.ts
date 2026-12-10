// How a dragonfly moves, as a pure function of time (decorative, so not simulated): it hovers over
// a point near its spot, then darts to the next, faster than the eye quite follows, and hovers again.
// The points come from a hash of the dragonfly and the dart's number, so the path never repeats
// in a way you'd notice, and any moment can be asked for directly.
import type { TilePoint } from '@/shared/engine/grid';
import { hashCoords } from '@/shared/engine/random';
import type { IslandConfig } from '../core/config';
import type { InsectPose } from './insectMotion';

export interface DragonflyPose extends InsectPose {
  readonly frame: number;
  /** Which way it faces (its last dart). */
  readonly facing: 'left' | 'right';
}

const UINT32 = 2 ** 32;
const SALT = { x: 0x6a1d, y: 0x3b7f } as const;
/** While hovering it bobs a pixel, this many times a second. */
const BOB_HZ = 1.8;
const HOVER_BOB_PX = 1;
const TAU = Math.PI * 2;

/** The k-th hover point of dragonfly `index` round its spot's centre (map pixels). */
function hoverPoint(
  centre: { readonly x: number; readonly y: number },
  index: number,
  k: number,
  rangePx: number,
): { x: number; y: number } {
  const unit = (salt: number): number => hashCoords(index, k, salt) / UINT32;
  return {
    x: centre.x + (unit(SALT.x) * 2 - 1) * rangePx,
    // (Less up and down than across: it keeps low over the water's edge.)
    y: centre.y + (unit(SALT.y) * 2 - 1) * rangePx * 0.6,
  };
}

/** Where dragonfly `index` (hovering round `spot`) is at `seconds`. */
export function dragonflyPose(
  spot: TilePoint,
  index: number,
  seconds: number,
  settings: IslandConfig['dragonflies'],
  tileSizePx: number,
): DragonflyPose {
  const centre = { x: (spot.x + 0.5) * tileSizePx, y: (spot.y + 0.5) * tileSizePx };
  const cycle = settings.hoverSeconds + settings.dartSeconds;
  // Each one keeps its own time.
  const t = seconds + index * cycle * 0.37;
  const k = Math.floor(t / cycle);
  const inCycle = t - k * cycle;
  const here = hoverPoint(centre, index, k, settings.rangePx);
  const frame = Math.floor(seconds / settings.flapFrameSeconds) % 2;
  if (inCycle < settings.hoverSeconds) {
    const before = hoverPoint(centre, index, k - 1, settings.rangePx);
    const bob = Math.sin(TAU * BOB_HZ * t) * HOVER_BOB_PX;
    return {
      x: here.x,
      groundY: here.y,
      lift: settings.heightPx + bob,
      frame,
      facing: here.x >= before.x ? 'right' : 'left',
    };
  }
  const next = hoverPoint(centre, index, k + 1, settings.rangePx);
  const u = (inCycle - settings.hoverSeconds) / settings.dartSeconds;
  const along = u * u * (3 - 2 * u);
  return {
    x: here.x + (next.x - here.x) * along,
    groundY: here.y + (next.y - here.y) * along,
    lift: settings.heightPx,
    frame,
    facing: next.x >= here.x ? 'right' : 'left',
  };
}
