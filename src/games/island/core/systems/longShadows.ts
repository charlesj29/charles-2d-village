// The shadows through the late afternoon: as the sun goes down in the west they stretch slowly to the
// east, longest just before it sets; with the last light they fade, and come back short by moonlight.
// Pure: rendering only applies the numbers.
import type { IslandConfig } from '../config';

export interface ShadowLook {
  /** 0..1: how far the shadows have stretched (0: short, as at noon). */
  readonly length: number;
  /** 0..1: how strong they are (0: gone, between the last light and the moon's). */
  readonly strength: number;
}

type ShadowSettings = Pick<IslandConfig['goldenHour'], 'from' | 'sunset' | 'gone' | 'moonlight'>;

/** How far `time` is from one moment to another, 0..1, easing in and out. */
function between(time: number, from: number, to: number): number {
  const t = Math.max(0, Math.min(1, (time - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

/** `cloud` (0..1): how overcast it is; without the sun the shadows stay short. */
export function shadowsAt(time: number, cloud: number, settings: ShadowSettings): ShadowLook {
  const { from, sunset, gone, moonlight } = settings;
  const strength = time < gone ? 1 - between(time, sunset, gone) : between(time, gone, moonlight);
  const sun = 1 - Math.max(0, Math.min(1, cloud));
  return { length: time < gone ? between(time, from, sunset) * sun : 0, strength };
}
