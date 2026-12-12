import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG } from '../config';
import { shadowsAt } from './longShadows';

const SETTINGS = ISLAND_CONFIG.goldenHour;
const at = (time: number, cloud = 0): ReturnType<typeof shadowsAt> =>
  shadowsAt(time, cloud, SETTINGS);

describe('the long shadows of the late afternoon', () => {
  it('are short all day, and stretch slowly until the sun sets', () => {
    for (const time of [0.3, 0.5, SETTINGS.from])
      expect(at(time)).toEqual({ length: 0, strength: 1 });
    let last = 0;
    for (let time = SETTINGS.from; time <= SETTINGS.sunset; time += 0.002) {
      const { length, strength } = at(time);
      expect(length).toBeGreaterThanOrEqual(last);
      expect(length - last).toBeLessThan(0.05);
      expect(strength).toBe(1);
      last = length;
    }
    expect(at(SETTINGS.sunset).length).toBe(1);
  });

  it('fade away with the last light, and come back short by moonlight', () => {
    expect(at(SETTINGS.gone).strength).toBe(0);
    // (Never seen to shrink: they are long until they are gone.)
    expect(at(SETTINGS.gone - 0.001).length).toBe(1);
    expect(at(SETTINGS.gone - 0.001).strength).toBeLessThan(0.05);
    for (const time of [SETTINGS.moonlight, 0.95, 0]) expect(at(time).length).toBe(0);
    for (const time of [SETTINGS.moonlight, 0.95, 0, 0.1]) expect(at(time).strength).toBe(1);
  });

  it('stay short under rain clouds', () => {
    expect(at(0.74, 1).length).toBe(0);
    expect(at(0.74, 0.5).length).toBeCloseTo(at(0.74).length / 2);
  });
});
