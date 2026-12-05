import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG } from '../config';
import { tuneOfDay } from './tuneOfDay';

const TUNES = ISLAND_CONFIG.tunes;

describe('the tune for the time of day', () => {
  it('piano at dawn, the island tune by day and in the evening, guitar at night', () => {
    expect(tuneOfDay(0.25, TUNES)).toBe('dawn');
    expect(tuneOfDay(0.5, TUNES)).toBe('day');
    expect(tuneOfDay(0.75, TUNES)).toBe('day');
    expect(tuneOfDay(0.95, TUNES)).toBe('night');
    expect(tuneOfDay(0.05, TUNES)).toBe('night');
  });

  it('the night runs straight into dawn, and dawn into the day', () => {
    expect(tuneOfDay(TUNES.dawn[0] - 0.001, TUNES)).toBe('night');
    expect(tuneOfDay(TUNES.dawn[0], TUNES)).toBe('dawn');
    expect(tuneOfDay(TUNES.dawn[1], TUNES)).toBe('day');
  });
});
