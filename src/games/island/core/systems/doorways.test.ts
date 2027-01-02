import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG } from '../config';
import { atHome, createDoorways, doorShown, stepDoorways, type AtDoor } from './doorways';

const settings = ISLAND_CONFIG.homeLife;
const STEP = 1 / 60;
const DOOR = 120;

/** Somebody with a door, and the steps they live through. */
function household(hidden: boolean): {
  who: { x: number; y: number; hidden: boolean };
  doorways: ReturnType<typeof createDoorways>;
  step: (seconds: number, near?: boolean, onOut?: () => void) => void;
} {
  const who = { x: 0, y: 0, hidden };
  const doorways = createDoorways();
  const step = (seconds: number, near = false, onOut?: () => void): void => {
    for (let t = 0; t < seconds; t += STEP) {
      const at: AtDoor = { who, door: who.hidden || near ? DOOR : null };
      stepDoorways(doorways, [at], null, STEP, settings, onOut);
    }
  };
  step(STEP);
  return { who, doorways, step };
}

describe('the doors of the houses', () => {
  it('stay shut on whoever was indoors from the start, and know they are at home', () => {
    const { doorways } = household(true);
    expect(doorShown(doorways, DOOR, settings)).toBe('shut');
    expect(atHome(doorways, DOOR)).toBe(1);
    expect(doorways.passing.size).toBe(0);
  });

  it('open for somebody nearly there, let them in, and shut behind them', () => {
    const { who, doorways, step } = household(false);
    step(STEP, true);
    expect(doorShown(doorways, DOOR, settings)).toBe('ajar');
    step(settings.ajarSeconds * 1.5, true);
    expect(doorShown(doorways, DOOR, settings)).toBe('open');
    who.hidden = true;
    step(STEP);
    expect(doorways.passing.get(who)).toMatchObject({ door: DOOR, way: 'in' });
    expect(atHome(doorways, DOOR)).toBe(1);
    step(settings.throughSeconds - 3 * STEP);
    expect(doorShown(doorways, DOOR, settings)).toBe('open');
    step(1);
    expect(doorways.passing.size).toBe(0);
    expect(doorShown(doorways, DOOR, settings)).toBe('shut');
  });

  it('let somebody out again, at the door they went in by, and only once', () => {
    const { who, doorways, step } = household(true);
    let out = 0;
    who.hidden = false;
    step(1, false, () => (out += 1));
    expect(out).toBe(1);
    expect(atHome(doorways, DOOR)).toBe(0);
    who.hidden = true;
    step(STEP);
    who.hidden = false;
    step(STEP);
    expect(doorways.passing.get(who)?.way).toBe('out');
  });

  it('stand open for as long as you are on your way through', () => {
    const doorways = createDoorways();
    for (let t = 0; t < 2; t += STEP) stepDoorways(doorways, [], DOOR, STEP, settings);
    expect(doorShown(doorways, DOOR, settings)).toBe('open');
    for (let t = 0; t < 1; t += STEP) stepDoorways(doorways, [], null, STEP, settings);
    expect(doorShown(doorways, DOOR, settings)).toBe('shut');
  });
});
