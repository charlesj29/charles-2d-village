import { describe, expect, it } from 'vitest';
import { carriesLantern } from './lantern';

const out = {
  hidden: false,
  atErrand: false,
  sitting: null,
  carrying: false,
  activity: 'home',
} as const;

describe('a lantern after dark', () => {
  it('is carried by villagers out walking at night', () => {
    expect(carriesLantern(out, true)).toBe(true);
    expect(carriesLantern(out, false)).toBe(false);
  });

  it('is left behind at work, sitting down, indoors or with the washing', () => {
    expect(carriesLantern({ ...out, atErrand: true }, true)).toBe(false);
    expect(carriesLantern({ ...out, hidden: true }, true)).toBe(false);
    expect(carriesLantern({ ...out, carrying: true }, true)).toBe(false);
    expect(carriesLantern({ ...out, activity: 'laundry' }, true)).toBe(false);
  });
});
