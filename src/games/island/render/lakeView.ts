// What the window upstairs at the inn shows: how much of the sunset, the night, the ice and the rain is laid over the
// view by day, and where the little sail is. Pure, so it is unit-tested.
import { PANE } from '../assets/paintLakeView';

export interface LakeViewAmounts {
  readonly ice: number;
  readonly dusk: number;
  readonly night: number;
  readonly rain: number;
  readonly wet_night: number;
}

/** When the sky turns (times of day, 0.5 = noon): night gives way to dawn's colours, and those to the day. */
const DAWN = { nightUntil: 0.2, noNight: 0.25, colours: 0.27, day: 0.32 } as const;
const DUSK = { day: 0.67, colours: 0.74, nightFrom: 0.78, night: 0.85 } as const;
/** The sail: how far from either side of the glass it turns, how long there and back takes (s). */
const SAIL = { margin: 5, width: 7, seconds: 110 } as const;
/** It is out while the lake is open, and dry, and there is light to sail by. */
const SAIL_IN_BY = { ice: 0.05, night: 0.35, rain: 0.35 } as const;

const share = (from: number, to: number, x: number): number =>
  Math.min(1, Math.max(0, (x - from) / (to - from)));

/** `wet`: how hard it rains (0–1). */
export function lakeViewAt(time: number, winter: number, wet: number): LakeViewAmounts {
  const t = time - Math.floor(time);
  const isMorning = t < 0.5;
  const night = isMorning
    ? 1 - share(DAWN.nightUntil, DAWN.noNight, t)
    : share(DUSK.nightFrom, DUSK.night, t);
  const colours = isMorning
    ? 1 - share(DAWN.colours, DAWN.day, t)
    : share(DUSK.day, DUSK.colours, t);
  const rain = share(0, 1, wet);
  return {
    ice: share(0, 1, winter),
    // (No sunset behind the clouds.)
    dusk: colours * (1 - rain),
    rain,
    night,
    wet_night: night * rain,
  };
}

export const sailIsOut = ({ ice, night, rain }: LakeViewAmounts): boolean =>
  ice < SAIL_IN_BY.ice && night < SAIL_IN_BY.night && rain < SAIL_IN_BY.rain;

/** How far along the glass it is (px from its left), and whether it is on its way back. */
export function sailAt(seconds: number): { readonly x: number; readonly isBack: boolean } {
  const t = (seconds / SAIL.seconds) % 1;
  const isBack = t >= 0.5;
  const along = isBack ? 2 - t * 2 : t * 2;
  const room = PANE.width - SAIL.margin * 2 - SAIL.width;
  return { x: Math.round(SAIL.margin + along * room), isBack };
}
