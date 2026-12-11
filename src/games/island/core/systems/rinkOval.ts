// The rink's loop: the biggest oval (by area) that fits well out on the frozen lake, a tile clear
// of every bank, its radii within the settings. Pure.
import { EIGHT_DIRECTIONS, isInBounds, toIndex, toPoint } from '@/shared/engine/grid';
import type { World } from '../world/world';
import type { IceSheet, RinkSettings } from './iceRink';

/** Points round an oval checked to lie well out on the ice. */
const OVAL_SAMPLES = 48;

/** Ice with ice all round it: anyone standing anywhere on it is clear of every bank. */
function wellOut(sheet: IceSheet): Uint8Array {
  const { world, ice } = sheet;
  const out = new Uint8Array(ice.length);
  for (let i = 0; i < ice.length; i++) {
    if (ice[i] !== 1) continue;
    const { x, y } = toPoint(world, i);
    out[i] = EIGHT_DIRECTIONS.every(
      (d) => isInBounds(world, x + d.x, y + d.y) && ice[toIndex(world, x + d.x, y + d.y)] === 1,
    )
      ? 1
      : 0;
  }
  return out;
}

export interface Oval {
  readonly cx: number;
  readonly cy: number;
  readonly rx: number;
  readonly ry: number;
}

function ovalFits(deep: Uint8Array, world: World, oval: Oval, tile: number): boolean {
  for (let s = 0; s < OVAL_SAMPLES; s++) {
    const a = (s / OVAL_SAMPLES) * Math.PI * 2;
    const tx = Math.floor((oval.cx + Math.cos(a) * oval.rx) / tile);
    const ty = Math.floor((oval.cy + Math.sin(a) * oval.ry) / tile);
    if (!isInBounds(world, tx, ty) || deep[toIndex(world, tx, ty)] !== 1) return false;
  }
  return true;
}

/** How far (px) from a point you can go one way and stay well out on the ice. */
function reach(
  deep: Uint8Array,
  world: World,
  x: number,
  y: number,
  dx: number,
  dy: number,
  tile: number,
  most: number,
): number {
  let d = 0;
  while (d + tile / 2 <= most) {
    const tx = Math.floor((x + dx * (d + tile / 2)) / tile);
    const ty = Math.floor((y + dy * (d + tile / 2)) / tile);
    if (!isInBounds(world, tx, ty) || deep[toIndex(world, tx, ty)] !== 1) break;
    d += tile / 2;
  }
  return d;
}

/** The biggest oval (by area) that fits well out on the ice, its radii within the settings. */
export function biggestOval(sheet: IceSheet, settings: RinkSettings, tile: number): Oval | null {
  const deep = wellOut(sheet);
  const { world } = sheet;
  const least = settings.minRadiusTiles * tile;
  const most = settings.maxRadiusTiles * tile;
  const step = tile / 4;
  let best: Oval | null = null;
  let bestArea = 0;
  for (let i = 0; i < deep.length; i++) {
    if (deep[i] !== 1) continue;
    const { x, y } = toPoint(world, i);
    // (Centred on the tile's middle, or on its corner.)
    for (const [cx, cy] of [
      [(x + 0.5) * tile, (y + 0.5) * tile],
      [x * tile, y * tile],
    ] as const) {
      const rxMost = Math.min(
        reach(deep, world, cx, cy, 1, 0, tile, most),
        reach(deep, world, cx, cy, -1, 0, tile, most),
      );
      const ryMost = Math.min(
        reach(deep, world, cx, cy, 0, 1, tile, most),
        reach(deep, world, cx, cy, 0, -1, tile, most),
      );
      if (rxMost < least || ryMost < least || rxMost * ryMost <= bestArea) continue;
      for (let rx = rxMost; rx >= least; rx -= step) {
        if (rx * ryMost <= bestArea) break;
        for (let ry = ryMost; ry >= least; ry -= step) {
          if (rx * ry <= bestArea) break;
          const oval = { cx, cy, rx, ry };
          if (ovalFits(deep, world, oval, tile)) {
            best = oval;
            bestArea = rx * ry;
            break;
          }
        }
      }
    }
  }
  return best;
}
