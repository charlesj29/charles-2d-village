// Little sounds of home and the woods round it, made in code like the rest: a kettle coming to
// the boil and whistling, the lumberjack's axe biting a log, an owl's hoot at night, and frogs
// croaking by the lake after rain. Each returns when it has finished (audio-clock seconds).
import type { Rng } from '@/shared/engine/random';
import { filter } from './ambienceSounds';

const SILENT = 0.0001;

/** A gain that swells in and dies away (never clicks: it ends at zero). */
function swell(
  context: BaseAudioContext,
  time: number,
  peak: number,
  attack: number,
  hold: number,
  release: number,
): GainNode {
  const gain = context.createGain();
  gain.gain.setValueAtTime(0, time);
  gain.gain.linearRampToValueAtTime(peak, time + attack);
  gain.gain.setValueAtTime(peak, time + attack + hold);
  gain.gain.linearRampToValueAtTime(0, time + attack + hold + release);
  return gain;
}

/** The kettle: a rising rumble of bubbles, then the whistle, wavering, and it is taken off. */
export function kettle(
  context: BaseAudioContext,
  noise: AudioBuffer,
  out: AudioNode,
  time: number,
): number {
  // Coming to the boil: filtered noise swelling up.
  const boil = context.createBufferSource();
  boil.buffer = noise;
  boil.loop = true;
  const rumble = filter(context, 'bandpass', 380, 1.5);
  const boilGain = swell(context, time, 0.35, 1.4, 1.6, 0.6);
  boil.connect(rumble).connect(boilGain).connect(out);
  boil.start(time, 0.3);
  boil.stop(time + 3.8);
  // The whistle: two close sine tones (a breathy beat), rising in pitch as it gets going.
  const start = time + 1.8;
  const whistleGain = swell(context, start, 0.12, 0.5, 1.6, 0.5);
  whistleGain.connect(out);
  const vibrato = context.createOscillator();
  vibrato.frequency.value = 6;
  const depth = context.createGain();
  depth.gain.value = 14;
  vibrato.connect(depth);
  for (const detune of [0, 9]) {
    const osc = context.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1500, start);
    osc.frequency.linearRampToValueAtTime(1850, start + 0.8);
    osc.detune.value = detune;
    depth.connect(osc.frequency);
    osc.connect(whistleGain);
    osc.start(start);
    osc.stop(start + 2.7);
  }
  vibrato.start(start);
  vibrato.stop(start + 2.7);
  return start + 2.7;
}

/** One chop: the axe's bite (a sharp knock) and the log's hollow thud under it. */
export function chop(
  context: BaseAudioContext,
  noise: AudioBuffer,
  out: AudioNode,
  time: number,
  rng: Rng,
): number {
  const knock = context.createBufferSource();
  knock.buffer = noise;
  const bite = filter(context, 'bandpass', rng.range(1300, 1700), 2);
  const biteGain = context.createGain();
  biteGain.gain.setValueAtTime(SILENT, time);
  biteGain.gain.exponentialRampToValueAtTime(0.7, time + 0.002);
  biteGain.gain.exponentialRampToValueAtTime(SILENT, time + 0.07);
  biteGain.gain.linearRampToValueAtTime(0, time + 0.08);
  knock.connect(bite).connect(biteGain).connect(out);
  knock.start(time, rng.range(0, 1));
  knock.stop(time + 0.1);
  const thud = context.createOscillator();
  thud.frequency.setValueAtTime(rng.range(150, 175), time);
  thud.frequency.exponentialRampToValueAtTime(85, time + 0.12);
  const thudGain = context.createGain();
  thudGain.gain.setValueAtTime(SILENT, time);
  thudGain.gain.exponentialRampToValueAtTime(0.5, time + 0.004);
  thudGain.gain.exponentialRampToValueAtTime(SILENT, time + 0.16);
  thudGain.gain.linearRampToValueAtTime(0, time + 0.17);
  thud.connect(thudGain).connect(out);
  thud.start(time);
  thud.stop(time + 0.2);
  return time + 0.2;
}

/** A tawny owl's call: "hoo ... hoo-hoo-hooo", soft and low, far off. */
export function hoot(context: BaseAudioContext, out: AudioNode, time: number, rng: Rng): number {
  const pitch = rng.range(370, 410);
  const notes: readonly (readonly [at: number, length: number, bend: number])[] = [
    [0, 0.45, 1],
    [0.95, 0.16, 0.98],
    [1.2, 0.16, 0.98],
    [1.45, 0.8, 0.94],
  ];
  const tone = filter(context, 'lowpass', 900);
  tone.connect(out);
  for (const [at, length, bend] of notes) {
    const t = time + at;
    const osc = context.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitch * 1.04, t);
    osc.frequency.linearRampToValueAtTime(pitch * bend, t + length);
    const gain = swell(context, t, 0.3, 0.06, length - 0.14, 0.08);
    osc.connect(gain).connect(tone);
    osc.start(t);
    osc.stop(t + length + 0.05);
  }
  return time + 2.3;
}

/** A frog's croak: a low buzz, pulsed quickly (the "rrr"), now and then twice. */
export function croak(context: BaseAudioContext, out: AudioNode, time: number, rng: Rng): number {
  const pan = context.createStereoPanner();
  pan.pan.value = rng.range(-0.5, 0.5);
  const tone = filter(context, 'bandpass', rng.range(380, 520), 1.2);
  tone.connect(pan).connect(out);
  let t = time;
  for (let i = rng.chance(0.4) ? 2 : 1; i > 0; i--) {
    const length = rng.range(0.16, 0.26);
    const osc = context.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(rng.range(95, 130), t);
    osc.frequency.linearRampToValueAtTime(rng.range(80, 100), t + length);
    // The pulse: a fast tremolo (between 0.2 and 1) before the envelope, which ends at zero.
    const pulse = context.createOscillator();
    pulse.frequency.value = rng.range(28, 38);
    const pulseDepth = context.createGain();
    pulseDepth.gain.value = 0.4;
    const tremolo = context.createGain();
    tremolo.gain.value = 0.6;
    pulse.connect(pulseDepth).connect(tremolo.gain);
    const gain = swell(context, t, 0.25, 0.02, length - 0.06, 0.04);
    osc.connect(tremolo).connect(gain).connect(tone);
    osc.start(t);
    osc.stop(t + length + 0.02);
    pulse.start(t);
    pulse.stop(t + length + 0.02);
    t += length + rng.range(0.08, 0.16);
  }
  return t;
}
