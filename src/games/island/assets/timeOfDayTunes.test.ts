import { describe, expect, it } from 'vitest';
import type { Song } from '@/shared/audio/song';
import { CHILL_TUNE } from './chillTune';
import { DAWN_TUNE } from './dawnTune';
import { NIGHT_TUNE } from './nightTune';

function inOrder(song: Song): void {
  const beats = song.events.map((e) => e.beat);
  expect([...beats].sort((a, b) => a - b)).toEqual(beats);
  for (const e of song.events) {
    expect(e.beat).toBeGreaterThanOrEqual(0);
    expect(e.beat).toBeLessThan(song.loopBeats);
    expect(e.beats).toBeGreaterThan(0);
    expect(e.velocity).toBeGreaterThan(0);
    expect(e.velocity).toBeLessThanOrEqual(1);
  }
}

describe('the tunes for the time of day', () => {
  it('dawn: the island tune on a slow piano, no drums', () => {
    inOrder(DAWN_TUNE);
    expect(DAWN_TUNE.bpm).toBeLessThan(CHILL_TUNE.bpm);
    expect(DAWN_TUNE.loopBeats).toBe(CHILL_TUNE.loopBeats);
    const voices = new Set(DAWN_TUNE.events.map((e) => e.voice));
    expect([...voices].sort()).toEqual(['bass', 'piano']);
  });

  it('night: the island tune on a slow guitar, no drums', () => {
    inOrder(NIGHT_TUNE);
    expect(NIGHT_TUNE.bpm).toBeLessThan(CHILL_TUNE.bpm);
    const voices = new Set(NIGHT_TUNE.events.map((e) => e.voice));
    expect([...voices].sort()).toEqual(['bass', 'guitar']);
    // Every melody note of the island tune is still there (some an octave down).
    const melody = CHILL_TUNE.events.filter((e) => e.voice === 'lead').length;
    const chords = CHILL_TUNE.events
      .filter((e) => e.voice === 'keys')
      .reduce((n, e) => n + e.notes.length, 0);
    expect(NIGHT_TUNE.events.filter((e) => e.voice === 'guitar').length).toBe(melody + chords);
  });
});
