import { describe, expect, it } from 'vitest';
import { createFlyer, flightOff, stepFlyer } from './comeAndGo';

const FRAME = 1 / 60;

describe('small flyers coming and going', () => {
  it('are simply there (or not) at the first look', () => {
    const here = createFlyer();
    stepFlyer(here, true, FRAME);
    expect(flightOff(here)).toEqual({ visible: true, flying: false, dx: 0, lift: 0 });
    const away = createFlyer();
    stepFlyer(away, false, FRAME);
    expect(flightOff(away).visible).toBe(false);
  });

  it('go out of sight only once they are high above the view, and come back from up there', () => {
    const flyer = createFlyer();
    stepFlyer(flyer, true, FRAME);
    let last = flightOff(flyer);
    for (let t = 0; t < 20; t += FRAME) {
      stepFlyer(flyer, t > 10, FRAME);
      const now = flightOff(flyer);
      expect(Math.abs(now.lift - last.lift)).toBeLessThan(4);
      if (now.visible !== last.visible) expect(Math.max(now.lift, last.lift)).toBeGreaterThan(240);
      last = now;
    }
    expect(last).toMatchObject({ visible: true, flying: false });
    expect(last.lift).toBe(0);
  });

  it('turn round on the way if the rain stops again', () => {
    const flyer = createFlyer();
    stepFlyer(flyer, true, FRAME);
    for (let i = 0; i < 60; i++) stepFlyer(flyer, false, FRAME);
    const up = flightOff(flyer).lift;
    for (let i = 0; i < 20; i++) stepFlyer(flyer, true, FRAME);
    expect(flightOff(flyer).lift).toBeLessThan(up);
    expect(flightOff(flyer).visible).toBe(true);
  });
});
