import { describe, expect, it } from 'vitest';
import { HEARTS_SECONDS } from '../core/game/petting';
import type { DuckMeal } from '../core/systems/ducks';
import { CRUMB_COUNT, crumbAt } from './crumbFlight';
import { HEART_COUNT, heartAt } from './loveHeartMotion';

const meal = (age: number, left = 8): DuckMeal => ({
  x: 200,
  y: 100,
  from: { x: 150, y: 100 },
  age,
  left,
  seconds: 8,
  justReached: false,
  reached: false,
});
const all = <T>(count: number, at: (i: number) => T | null): T[] =>
  Array.from({ length: count }, (_, i) => at(i)).filter((thing): thing is T => thing !== null);

describe('the hearts', () => {
  it('rise one after another, and are all gone when the game says so', () => {
    expect(all(HEART_COUNT, (i) => heartAt(i, 0.1, false))).toHaveLength(1);
    expect(all(HEART_COUNT, (i) => heartAt(i, 1.1, false))).toHaveLength(3);
    expect(all(HEART_COUNT, (i) => heartAt(i, HEARTS_SECONDS, false))).toHaveLength(0);
    let up = -1;
    for (let age = 0; age < 1.3; age += 0.1) {
      const heart = heartAt(0, age, false);
      expect(heart?.upPx).toBeGreaterThanOrEqual(up);
      up = heart?.upPx ?? up;
    }
  });

  it('with less motion there is one, and it stays where it is', () => {
    const calm = [0.1, 0.7, 1.2].map((age) => all(HEART_COUNT, (i) => heartAt(i, age, true)));
    expect(calm.every((hearts) => hearts.length === 1)).toBe(true);
    expect(new Set(calm.map(String)).size).toBe(1);
  });
});

describe('the crumbs', () => {
  it('fly from your hand, land about the spot and are eaten one by one', () => {
    expect(crumbAt(meal(0), 0)).toMatchObject({ x: 150, y: 100 });
    expect(crumbAt(meal(0.3), 0)?.upPx).toBeGreaterThan(8);
    const landed = all(CRUMB_COUNT, (i) => crumbAt(meal(2), i));
    expect(landed).toHaveLength(CRUMB_COUNT);
    for (const { x, y, upPx } of landed) {
      expect(upPx).toBe(0);
      expect(Math.hypot(x - 200, y - 100)).toBeLessThan(18);
    }
    expect(all(CRUMB_COUNT, (i) => crumbAt(meal(8, 4), i)).length).toBeLessThan(CRUMB_COUNT);
    expect(all(CRUMB_COUNT, (i) => crumbAt(meal(12, 0), i))).toHaveLength(0);
  });
});
