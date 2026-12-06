// The sounds of fishing, made in code like the rest: the float's plop as the line goes in (and,
// softer, when a fish takes it), and the splash of a catch coming up out of the water.
import { filter } from './ambienceSounds';

/** A gain that jumps up and dies away quickly (ends near zero: no click). */
function decay(context: BaseAudioContext, time: number, peak: number, seconds: number): GainNode {
  const gain = context.createGain();
  gain.gain.setValueAtTime(0, time);
  gain.gain.linearRampToValueAtTime(peak, time + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + seconds);
  return gain;
}

/** A plop: a little falling "bloop" and a drop of water noise with it. `loudness` 0..1. */
export function plop(
  context: BaseAudioContext,
  noise: AudioBuffer,
  out: AudioNode,
  time: number,
  loudness: number,
): void {
  const tone = context.createOscillator();
  tone.type = 'sine';
  tone.frequency.setValueAtTime(950, time);
  tone.frequency.exponentialRampToValueAtTime(260, time + 0.09);
  tone.connect(decay(context, time, 0.35 * loudness, 0.12)).connect(out);
  tone.start(time);
  tone.stop(time + 0.15);
  const drop = context.createBufferSource();
  drop.buffer = noise;
  drop
    .connect(filter(context, 'bandpass', 1400, 1.2))
    .connect(decay(context, time, 0.25 * loudness, 0.08))
    .connect(out);
  drop.start(time, 0.7);
  drop.stop(time + 0.12);
}

/** A splash: water thrown up and falling back, then a few drips. */
export function splash(
  context: BaseAudioContext,
  noise: AudioBuffer,
  out: AudioNode,
  time: number,
): void {
  for (const [hz, peak, seconds, at] of [
    [1600, 0.45, 0.35, 0],
    [700, 0.3, 0.45, 0.02],
  ] as const) {
    const source = context.createBufferSource();
    source.buffer = noise;
    source
      .connect(filter(context, 'bandpass', hz, 0.8))
      .connect(decay(context, time + at, peak, seconds))
      .connect(out);
    source.start(time + at, 1.1);
    source.stop(time + at + seconds + 0.05);
  }
  for (const [at, loudness] of [
    [0.32, 0.35],
    [0.47, 0.25],
    [0.66, 0.18],
  ] as const) {
    plop(context, noise, out, time + at, loudness);
  }
}
