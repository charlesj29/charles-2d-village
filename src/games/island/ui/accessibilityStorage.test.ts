import { describe, expect, it } from 'vitest';
import { parseSettings } from './accessibilityStorage';

describe('remembered settings', () => {
  it('first visit: reduce motion as the device asks, normal text', () => {
    expect(parseSettings(null, false)).toEqual({ reduceMotion: false, textSize: 'normal' });
    expect(parseSettings(null, true)).toEqual({ reduceMotion: true, textSize: 'normal' });
  });

  it('keeps what was chosen, even against the device', () => {
    expect(parseSettings({ reduceMotion: false, textSize: 'larger' }, true)).toEqual({
      reduceMotion: false,
      textSize: 'larger',
    });
  });

  it('fills in anything missing or broken', () => {
    expect(parseSettings({ reduceMotion: 'yes', textSize: 'huge' }, false)).toEqual({
      reduceMotion: false,
      textSize: 'normal',
    });
    expect(parseSettings('nonsense', true)).toEqual({ reduceMotion: true, textSize: 'normal' });
  });
});
