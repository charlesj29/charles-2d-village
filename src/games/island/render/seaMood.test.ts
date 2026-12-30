import { describe, expect, it } from 'vitest';
import { PALETTE } from '../assets/palette';
import { ISLAND_CONFIG } from '../core/config';
import { seaMood, type SeaFacts } from './seaMood';

const facts: SeaFacts = {
  day: 0,
  time: 0.5,
  seasonStart: 'summer',
  winter: 0,
  rain: 0,
  reduceMotion: false,
};
const mood = (more: Partial<SeaFacts>) => seaMood({ ...facts, ...more }, ISLAND_CONFIG);

describe("the sea's mood", () => {
  it('has white sun by day, gold when it is low, and none at night or in the rain', () => {
    expect(mood({})).toMatchObject({ sun: 1, gold: 0, glow: 0 });
    expect(mood({ time: 0.76 })).toMatchObject({ sun: 1, gold: 1 });
    expect(mood({ time: 0.25 })).toMatchObject({ sun: 1, gold: 1 });
    expect(mood({ time: 0.95 }).sun).toBe(0);
    expect(mood({ rain: 0.6 })).toMatchObject({ sun: 0, chop: 0.6 });
  });

  it('never jumps: the light eases from one minute to the next', () => {
    const minute = 1 / (24 * 60);
    for (let time = 0; time < 1; time += minute) {
      const [now, next] = [mood({ time }), mood({ time: time + minute })];
      for (const key of ['sun', 'gold'] as const) {
        expect(Math.abs(next[key] - now[key]), `${key} at ${String(time)}`).toBeLessThan(0.1);
      }
    }
  });

  it('glows on a summer night, rain or shine, and not in winter', () => {
    expect(mood({ time: 0.95 }).glow).toBe(1);
    expect(mood({ time: 0.95, rain: 1 }).glow).toBe(1);
    expect(mood({ time: 0.95, seasonStart: 'winter' }).glow).toBe(0);
  });

  it('rolls more slowly with reduce motion on', () => {
    expect(mood({ reduceMotion: true }).pace).toBeLessThan(mood({}).pace);
  });

  it('gets darker with every step out from the beach', () => {
    const light = PALETTE.seaDepths.map(([r, g, b]) => r + g + b);
    expect(light).toEqual([...light].sort((a, b) => b - a));
  });
});
