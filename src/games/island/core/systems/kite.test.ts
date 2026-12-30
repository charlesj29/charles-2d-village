import { describe, expect, it } from 'vitest';
import { createRng } from '@/shared/engine/random';
import { ISLAND_CONFIG } from '../config';
import { generateValidWorld } from '../generation/testUtils';
import { createKite, kiteWeather, riseKite } from './kite';
import { tileOf } from './playmateMotion';
import { createPlaymates, updatePlaymates, type Playmates } from './playmates';
import { roamTiles } from './routine';

const TILE = ISLAND_CONFIG.map.tileSizePx;
const STEP = 1 / 30;
const settings = ISLAND_CONFIG.playmates;
const world = generateValidWorld(46);
const roam = roamTiles(world);
const AFTERNOON = 0.6;

function playmates(): Playmates {
  const p = createPlaymates(world, roam, settings, TILE);
  if (!p) throw new Error('no playmates');
  return p;
}

describe('kite weather', () => {
  it('is a dry afternoon', () => {
    const hours = settings.kite.hours;
    expect(kiteWeather(AFTERNOON, true, hours)).toBe(true);
    expect(kiteWeather(AFTERNOON, false, hours)).toBe(false);
    expect(kiteWeather(0.35, true, hours)).toBe(false);
    expect(kiteWeather(0.9, true, hours)).toBe(false);
  });

  it('the kite climbs while flown and comes down after, within 0..1', () => {
    const kite = createKite();
    for (let i = 0; i < 200; i++) riseKite(kite, true, STEP, 2);
    expect(kite.height).toBe(1);
    for (let i = 0; i < 30; i++) riseKite(kite, false, STEP, 2);
    expect(kite.height).toBeCloseTo(0.5, 5);
    for (let i = 0; i < 200; i++) riseKite(kite, false, STEP, 2);
    expect(kite.height).toBe(0);
  });
});

describe('the kid flies a kite', () => {
  it('on a dry afternoon: up it goes, held facing it, strolling about the field', () => {
    const p = playmates();
    const rng = createRng(5);
    let flown = false;
    let strolled = false;
    for (let i = 0; i < 400 / STEP; i++) {
      updatePlaymates(p, null, AFTERNOON, rng, STEP, settings, false, [], 0, false, true);
      if (p.mode === 'kite' && p.kite.height >= 1) {
        flown = true;
        if (p.kid.moving) strolled = true;
        // (Not while waiting a moment for a playmate in the way.)
        else if (p.kid.route.length === 0) {
          expect(p.kid.pose).toBe('throw');
          expect(p.kid.facing).toBe(p.kite.side);
        }
      }
      expect(roam.has(tileOf(p.kid, p.ground))).toBe(true);
    }
    expect(flown).toBe(true);
    expect(strolled).toBe(true);
  });

  it('never without kite weather, and reels it in when the rain comes', () => {
    const p = playmates();
    const rng = createRng(5);
    for (let i = 0; i < 300 / STEP; i++) {
      updatePlaymates(p, null, AFTERNOON, rng, STEP, settings, false, [], 0, false, false);
      expect(p.mode).not.toBe('kite');
      expect(p.kite.height).toBe(0);
    }
    for (let i = 0; i < 600 / STEP && p.kite.height < 1; i++) {
      updatePlaymates(p, null, AFTERNOON, rng, STEP, settings, false, [], 0, false, true);
    }
    expect(p.kite.height).toBe(1);
    // A shower: they head home, and the kite comes down on the way.
    for (let i = 0; i < (settings.kite.riseSeconds + 1) / STEP; i++) {
      updatePlaymates(p, null, AFTERNOON, rng, STEP, settings, true, [], 0, false, false);
    }
    expect(p.mode).toBe('home');
    expect(p.kite.height).toBe(0);
  });
});
