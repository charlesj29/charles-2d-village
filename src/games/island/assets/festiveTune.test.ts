import { describe, expect, it } from 'vitest';
import { CHILL_TUNE } from './chillTune';
import { FESTIVE_TUNE } from './festiveTune';

describe('the festive tune', () => {
  it('is the island tune, quicker and brighter, sorted and inside its loop', () => {
    expect(FESTIVE_TUNE.bpm).toBeGreaterThan(CHILL_TUNE.bpm);
    expect(FESTIVE_TUNE.loopBeats).toBe(CHILL_TUNE.loopBeats);
    const beats = FESTIVE_TUNE.events.map((e) => e.beat);
    expect([...beats].sort((a, b) => a - b)).toEqual(beats);
    for (const e of FESTIVE_TUNE.events) {
      expect(e.beat).toBeGreaterThanOrEqual(0);
      expect(e.beat).toBeLessThan(FESTIVE_TUNE.loopBeats);
    }
    const kicks = FESTIVE_TUNE.events.filter((e) => e.voice === 'kick').length;
    expect(kicks).toBe(FESTIVE_TUNE.loopBeats);
  });
});
