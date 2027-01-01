import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG } from '../config';
import { loadBakedIsland } from '../world/bakedIsland';
import { beeKeepsOut, beePose, beesOut, createBees } from './bees';

const settings = ISLAND_CONFIG.orchard;
const TILE = ISLAND_CONFIG.map.tileSizePx;
const world = loadBakedIsland();
const bees = createBees(world, settings, TILE);
const ROUND = settings.beeTripSeconds + settings.beeRestSeconds;

describe('the bees', () => {
  it('live in every hive, and work flowers within their range', () => {
    const hives = world.objects.filter((o) => o.kind === 'beehive');
    expect(bees).toHaveLength(hives.length * settings.beesPerHive);
    for (const bee of bees) {
      expect(bee.stops.length).toBeGreaterThan(0);
      for (const stop of bee.stops) {
        const far = Math.hypot(stop.x - bee.hive.x, stop.groundY - bee.hive.groundY) / TILE;
        expect(far).toBeLessThanOrEqual(settings.beeRangeTiles + 1.5);
      }
    }
  });

  it('fly smoothly out of the hive and back in, never under the ground', () => {
    const step = 1 / 60;
    for (const bee of bees) {
      let previous = beePose(bee, 0, settings);
      let rested = 0;
      for (let t = step; t < ROUND; t += step) {
        const pose = beePose(bee, t, settings);
        if (!pose) rested += step;
        else expect(pose.lift).toBeGreaterThan(0);
        if (pose && previous) {
          const { x, groundY, lift } = previous;
          expect(Math.hypot(pose.x - x, pose.groundY - pose.lift - (groundY - lift))).toBeLessThan(
            3,
          );
        } else if (pose !== previous) {
          // In or out: right at the doorway.
          const seen = pose ?? previous;
          expect(Math.abs((seen?.x ?? 0) - bee.hive.x)).toBeLessThan(2);
        }
        previous = pose;
      }
      expect(rested).toBeCloseTo(settings.beeRestSeconds, 0);
    }
  });

  it('finish their trip and go in when it rains, and come out again from the hive', () => {
    const bee = bees[0];
    if (!bee) throw new Error('no bees');
    let about: boolean | null = null;
    let wasSeen = false;
    for (let t = 0; t < ROUND * 6; t += 1 / 60) {
      const raining = t > ROUND * 2 && t < ROUND * 4;
      const pose = beePose(bee, t, settings);
      about = beeKeepsOut(about, !raining, pose === null);
      const seen = about && pose !== null;
      // Coming or going: always at the doorway, where its trips begin and end.
      if (t > 0 && seen !== wasSeen) {
        const at = pose ?? beePose(bee, t - 1 / 60, settings);
        expect(Math.abs((at?.x ?? 0) - bee.hive.x)).toBeLessThan(2);
      }
      if (t > ROUND * 3 && raining) expect(seen).toBe(false);
      wasSeen = seen;
    }
    expect(about).toBe(true);
  });

  it('are out by day in spring and summer, and stay in for rain, night and the cold', () => {
    expect(beesOut('summer', 0.45, false)).toBe(true);
    expect(beesOut('spring', 0.45, false)).toBe(true);
    expect(beesOut('summer', 0.45, true)).toBe(false);
    expect(beesOut('summer', 0.02, false)).toBe(false);
    expect(beesOut('autumn', 0.45, false)).toBe(false);
    expect(beesOut('winter', 0.45, false)).toBe(false);
  });
});
