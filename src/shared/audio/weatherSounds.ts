// The weather's one short sound, made in code like the rest: distant thunder. A low, soft roll of
// filtered noise that swells, rumbles on in a few waves and dies away (no crack: it is far off).
import type { Rng } from '@/shared/engine/random';
import { filter } from './ambienceSounds';

const SILENT = 0.0001;

/** Far-off thunder at `time`, `loudness` 0..1. Returns when it has died away (audio-clock seconds). */
export function thunder(
  context: BaseAudioContext,
  noise: AudioBuffer,
  out: AudioNode,
  time: number,
  loudness: number,
  rng: Rng,
): number {
  const length = rng.range(3.2, 4.6);
  const end = time + length;
  const roll = context.createBufferSource();
  roll.buffer = noise;
  roll.loop = true;
  // Muffled by the distance: only the low end comes through, lower still as it fades.
  const low = filter(context, 'lowpass', rng.range(260, 340), 0.7);
  low.frequency.setValueAtTime(low.frequency.value, time);
  low.frequency.exponentialRampToValueAtTime(90, end);
  const body = filter(context, 'lowshelf', 120, 1);
  body.gain.value = 9;
  const gain = context.createGain();
  // (Lowpassed noise keeps little of its energy: made up for here.)
  const peak = 2.2 * Math.max(0, Math.min(1, loudness));
  // (An exponential ramp can't reach zero: nothing to play.)
  if (peak <= SILENT) return time;
  gain.gain.setValueAtTime(SILENT, time);
  gain.gain.exponentialRampToValueAtTime(peak * 0.55, time + 0.25);
  // The roll comes in waves: a few swells, each a little softer.
  let at = time + 0.25;
  let level = peak;
  while (at < end - 1) {
    const rise = rng.range(0.25, 0.5);
    gain.gain.exponentialRampToValueAtTime(level, at + rise);
    const dip = rng.range(0.35, 0.7);
    gain.gain.exponentialRampToValueAtTime(Math.max(SILENT, level * 0.45), at + rise + dip);
    at += rise + dip;
    level *= rng.range(0.55, 0.8);
  }
  gain.gain.exponentialRampToValueAtTime(SILENT, end);
  gain.gain.linearRampToValueAtTime(0, end + 0.05);
  roll.connect(low).connect(body).connect(gain).connect(out);
  roll.start(time, rng.range(0, 1));
  roll.stop(end + 0.1);
  return end + 0.1;
}
