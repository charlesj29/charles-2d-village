// The washing lines: hung out in the morning, taken in late in the afternoon,
// and taken in when it rains (out again once everything has dried, if it's
// still day). The keeper does it, a piece at a time. Pure.
import type { TilePoint } from '@/shared/engine/grid';
import { toIndex } from '@/shared/engine/grid';
import type { IslandConfig } from '../config';
import type { Direction } from '../entities/player';
import type { World, WorldObject } from '../world/world';
import { duringTimes } from './dayNight';
import { NO_RAIN_YET, type Weather } from './weather';

/** How much washing hangs on a line: none, half (the sheet taken in), or all of it. */
export type LaundryStage = 0 | 1 | 2;
export const LAUNDRY_FULL: LaundryStage = 2;

export interface LaundryLine {
  readonly object: WorldObject;
  /** Where the keeper stands to work on it, and the way to face. */
  readonly spot: { readonly tile: TilePoint; readonly facing: Direction };
  stage: LaundryStage;
  /** Seconds spent on the next piece. */
  work: number;
}

type Settings = IslandConfig['laundry'];

/** Should the washing be out now? By day, not raining, and dry again after the last shower. */
export function laundryOut(
  time: number,
  weather: Weather,
  settings: Settings,
  shelterAt: number,
  drySeconds: number,
): boolean {
  const day = duringTimes(time, [settings.hangOutAt, settings.takeInAt]);
  const raining = weather.raining || weather.intensity >= shelterAt;
  const dry = weather.sinceRain === NO_RAIN_YET || weather.sinceRain >= drySeconds;
  return day && !raining && dry;
}

/** The stage a line should reach. */
export const laundryTarget = (out: boolean): LaundryStage => (out ? LAUNDRY_FULL : 0);

/** The first line that isn't as it should be, or null. */
export function laundryJob(lines: readonly LaundryLine[], out: boolean): LaundryLine | null {
  return lines.find((line) => line.stage !== laundryTarget(out)) ?? null;
}

/**
 * Working on a line: every `pieceSeconds` one piece comes down (or goes up). True once the line
 * is as it should be.
 */
export function workOnLaundry(
  line: LaundryLine,
  out: boolean,
  stepSeconds: number,
  settings: Settings,
): boolean {
  const target = laundryTarget(out);
  if (line.stage === target) return true;
  line.work += stepSeconds;
  if (line.work < settings.pieceSeconds) return false;
  line.work = 0;
  line.stage = (line.stage + (target > line.stage ? 1 : -1)) as LaundryStage;
  return line.stage === target;
}

/**
 * Every washing line on the island, with where to stand to work on it: below its middle
 * (facing up) if that's open ground, else above it (facing down), else right under it.
 */
export function laundryLines(world: World, roam: ReadonlySet<number>, out: boolean): LaundryLine[] {
  const open = (x: number, y: number): boolean =>
    x >= 0 && y >= 0 && x < world.width && y < world.height && roam.has(toIndex(world, x, y));
  return world.objects
    .filter((object) => object.kind === 'laundry_line')
    .map((object) => {
      const middle = object.x + 1;
      const spot = open(middle, object.y + 1)
        ? { tile: { x: middle, y: object.y + 1 }, facing: 'up' as const }
        : open(middle, object.y - 1)
          ? { tile: { x: middle, y: object.y - 1 }, facing: 'down' as const }
          : { tile: { x: middle, y: object.y }, facing: 'down' as const };
      return { object, spot, stage: laundryTarget(out), work: 0 };
    });
}
