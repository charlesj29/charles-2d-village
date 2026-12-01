import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG } from '../config';
import { createVillager } from '../entities/villager';
import { rainyActivity, senseRain, wearsRaincoat } from './rainyDay';

describe('a rainy day in the village', () => {
  it('everyone keeps working: in a raincoat, or under a roof', () => {
    for (const work of ['water', 'sweep', 'wander'] as const) {
      expect(rainyActivity('keeper', work, true)).toBe(work);
    }
    expect(rainyActivity('baker', 'bake', true)).toBe('bake');
    expect(rainyActivity('baker', 'wander', true)).toBe('shelter');
    expect(rainyActivity('baker', 'wander', false)).toBe('home');
    for (const work of ['fish', 'soak', 'owl'] as const) {
      expect(rainyActivity('owl', work, true)).toBe(work);
    }
    expect(rainyActivity('owl', 'read', true)).toBe('home');
    for (const work of ['coopOpen', 'feed', 'eggs', 'hay', 'milk', 'brush', 'eggRun'] as const) {
      expect(rainyActivity('rancher', work, true)).toBe(work);
    }
    for (const work of ['sort', 'deliver', 'mail'] as const) {
      expect(rainyActivity('postman', work, true)).toBe(work);
    }
    expect(rainyActivity('postman', 'lunch', true)).toBe('home');
  });

  it('calls off the evening gathering, and bedtime stays bedtime', () => {
    for (const role of ['keeper', 'baker', 'owl', 'rancher', 'postman'] as const) {
      expect(rainyActivity(role, 'gather', true)).toBe('home');
      expect(rainyActivity(role, 'home', true)).toBe('home');
    }
  });

  it('they wait a little before changing what they do, so a moment of rain changes nothing', () => {
    const sense = { raining: false, otherwise: 0 };
    const wait = (raining: boolean, seconds: number): void => {
      for (let i = 0; i < seconds * 10; i++) senseRain(sense, raining, 0.1, 5);
    };
    wait(true, 4);
    expect(sense.raining).toBe(false);
    wait(false, 1);
    wait(true, 4);
    expect(sense.raining).toBe(false);
    wait(true, 2);
    expect(sense.raining).toBe(true);
    wait(false, 4);
    expect(sense.raining).toBe(true);
    wait(false, 2);
    expect(sense.raining).toBe(false);
  });

  it('puts a raincoat on whoever stays out in the rain', () => {
    const v = createVillager(0, 1, { x: 3, y: 3 }, [], ISLAND_CONFIG.map.tileSizePx, 'owl');
    v.activity = 'fish';
    expect(wearsRaincoat(v, true)).toBe(true);
    expect(wearsRaincoat(v, false)).toBe(false);
    v.activity = 'shelter';
    expect(wearsRaincoat(v, true)).toBe(false);
    // Selling under the awning, no; on the way there, yes.
    v.activity = 'bake';
    expect(wearsRaincoat(v, true)).toBe(true);
    v.atErrand = true;
    expect(wearsRaincoat(v, true)).toBe(false);
    v.atErrand = false;
    // Soaking in the hot spring, the rain is just part of it.
    v.activity = 'soak';
    expect(wearsRaincoat(v, true)).toBe(false);
  });
});
