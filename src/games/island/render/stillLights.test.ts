import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG } from '../core/config';
import { generateValidWorld } from '../core/generation/testUtils';
import { loadBakedIsland } from '../core/world/bakedIsland';
import { OBJECT_REGISTRY } from '../core/world/objects';
import type { World } from '../core/world/world';
import { housesIn, stillLightNow, stillLights, type StillLight } from './stillLights';

const TILE = ISLAND_CONFIG.map.tileSizePx;
const island = loadBakedIsland();
const lights = stillLights(island, TILE, ISLAND_CONFIG);
const houses = housesIn(island);
const now = (light: StillLight, evening: number, time: number): number =>
  stillLightNow(light, evening, time, houses, ISLAND_CONFIG);
const EIGHT_PM = 20 / 24;
const THREE_AM = 3 / 24;

describe('the lights of the village', () => {
  it('has one for everything that is lit at night, within the map', () => {
    const check = (world: World): void => {
      const all = stillLights(world, TILE, ISLAND_CONFIG);
      const lit = world.objects.filter((o) => OBJECT_REGISTRY[o.kind].litAtNight);
      expect(all).toHaveLength(lit.length);
      for (const { x, y, reach } of all) {
        expect(x > 0 && x < world.width * TILE && y > 0 && y < world.height * TILE).toBe(true);
        expect(reach).toBeGreaterThan(0);
      }
    };
    check(island);
    for (const seed of [7, 42]) check(generateValidWorld(seed));
  });

  it('shines on nothing by day, and on full evenings everywhere', () => {
    for (const light of lights) {
      expect(now(light, 0, 0.5)).toBe(0);
      expect(now(light, 1, EIGHT_PM)).toBeGreaterThan(0);
    }
  });

  it('lights the lamps one by one at dusk', () => {
    const lamps = lights.filter((light) => light.keeps === null && light.brightness === 1);
    const { first, last } = ISLAND_CONFIG.lanterns;
    const lit = [first - 0.01, (first + last) / 2, last].map(
      (evening) => lamps.filter((lamp) => now(lamp, evening, EIGHT_PM) > 0).length,
    );
    expect(lit[0]).toBe(0);
    expect(lit[1]).toBeGreaterThan(0);
    expect(lit[1]).toBeLessThan(lamps.length);
    expect(lit[2]).toBe(lamps.length);
  });

  it('goes dark in front of each house when it goes to bed, the inn once it shuts, but the lamp posts stay lit', () => {
    const sleeping = lights.filter((light) => now(light, 1, THREE_AM) === 0);
    const homes = lights.filter((light) => light.keeps !== null);
    expect(homes.length).toBeGreaterThan(3);
    expect(sleeping).toEqual(homes);
  });
});
