// Geese calling as they fly over, made in code like the rest: a few nasal honks from different
// birds of the flock, each a reedy tone that drops in pitch, softened by the height they fly at.
import type { Rng } from '@/shared/engine/random';
import { filter } from './ambienceSounds';

const SILENT = 0.0001;
/** One honk: how long, and its pitch (Hz) as it starts and as it falls away. */
const HONK_SECONDS = { min: 0.13, max: 0.2 } as const;
const HONK_PITCH = { min: 300, max: 400 } as const;
const HONK_FALL = 0.82;
/** Two to four honks in a call, this far apart (seconds). */
const HONKS = { min: 2, max: 4 } as const;
const HONK_GAP = { min: 0.12, max: 0.32 } as const;
/** As loud as this at full loudness (through the birds' layer). */
const HONK_PEAK = 0.3;

/** One honk at `time`, `level` loud. */
function honk(
  context: BaseAudioContext,
  out: AudioNode,
  time: number,
  level: number,
  rng: Rng,
): void {
  const length = rng.range(HONK_SECONDS.min, HONK_SECONDS.max);
  const pitch = rng.range(HONK_PITCH.min, HONK_PITCH.max);
  const gain = context.createGain();
  gain.gain.setValueAtTime(SILENT, time);
  gain.gain.exponentialRampToValueAtTime(level, time + 0.02);
  gain.gain.exponentialRampToValueAtTime(level * 0.6, time + length * 0.6);
  gain.gain.exponentialRampToValueAtTime(SILENT, time + length);
  gain.connect(out);
  // A reed and a buzz an octave up: nasal, through the throat (a band of the middle).
  const throat = filter(context, 'bandpass', rng.range(850, 1100), 1.6);
  throat.connect(gain);
  for (const [type, ratio] of [
    ['sawtooth', 1],
    ['square', 2.01],
  ] as const) {
    const osc = context.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(pitch * ratio * 1.04, time);
    osc.frequency.linearRampToValueAtTime(pitch * ratio, time + length * 0.25);
    osc.frequency.exponentialRampToValueAtTime(pitch * ratio * HONK_FALL, time + length);
    osc.connect(throat);
    osc.start(time);
    osc.stop(time + length + 0.02);
  }
}

/** A call from the flock at `time` (`loudness` 0..1: softer far off). Returns when it's over. */
export function geeseCall(
  context: BaseAudioContext,
  out: AudioNode,
  time: number,
  loudness: number,
  rng: Rng,
): number {
  const level = HONK_PEAK * Math.max(0, Math.min(1, loudness));
  if (level <= SILENT) return time;
  // (Up high and moving: not quite from straight overhead.)
  const pan = context.createStereoPanner();
  pan.pan.value = rng.range(-0.4, 0.4);
  // Far off, the top of the sound is lost.
  const air = filter(context, 'lowpass', 1800 + 2400 * loudness, 0.7);
  air.connect(pan).connect(out);
  let at = time;
  const honks = rng.int(HONKS.min, HONKS.max);
  for (let i = 0; i < honks; i++) {
    honk(context, air, at, level * rng.range(0.7, 1), rng);
    at += rng.range(HONK_GAP.min, HONK_GAP.max);
  }
  return at + HONK_SECONDS.max;
}
