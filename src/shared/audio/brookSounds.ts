// The brook, made in code like the rest: a soft rushing bed (bright noise through a narrow band,
// wavering quickly, as water does over stones) and little trickles on top, small falling plinks.
import type { Rng } from '@/shared/engine/random';
import { filter } from './ambienceSounds';

/** The rushing bed: two bands of water noise, each wavering at its own quick pace. */
export function brookBed(context: BaseAudioContext, noise: AudioBuffer, out: AudioNode): void {
  const bands = [
    { hz: 1700, q: 1.1, level: 0.16, waver: 2.3, offset: 1.3 },
    { hz: 3100, q: 1.6, level: 0.08, waver: 3.7, offset: 2.1 },
  ] as const;
  for (const band of bands) {
    const body = context.createGain();
    body.gain.value = band.level;
    const waver = context.createOscillator();
    waver.frequency.value = band.waver;
    const depth = context.createGain();
    depth.gain.value = band.level * 0.45;
    waver.connect(depth).connect(body.gain);
    waver.start();
    const source = context.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    source.start(0, band.offset);
    source
      .connect(filter(context, 'bandpass', band.hz, band.q))
      .connect(body)
      .connect(out);
  }
}

/** One trickle: a tiny, high plink falling a little, gone in a few hundredths of a second. */
export function trickle(context: BaseAudioContext, out: AudioNode, time: number, rng: Rng): void {
  const tone = context.createOscillator();
  tone.type = 'sine';
  const pitch = rng.range(1300, 2600);
  const length = rng.range(0.03, 0.06);
  tone.frequency.setValueAtTime(pitch, time);
  tone.frequency.exponentialRampToValueAtTime(pitch * rng.range(0.6, 0.8), time + length);
  const level = context.createGain();
  level.gain.setValueAtTime(0, time);
  level.gain.linearRampToValueAtTime(rng.range(0.05, 0.12), time + 0.004);
  level.gain.exponentialRampToValueAtTime(0.0001, time + length);
  tone.connect(level).connect(out);
  tone.start(time);
  tone.stop(time + length + 0.02);
}
