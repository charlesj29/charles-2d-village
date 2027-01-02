import { describe, expect, it } from 'vitest';
import { toIndex, type TilePoint } from '@/shared/engine/grid';
import { ISLAND_CONFIG, type IslandConfig } from '../config';
import { VILLAGER_TALKS } from '../content/guidance';
import { SPEAKER_NAMES } from '../content/speakers';
import { isNeighbour, type Activity, type Villager } from '../entities/villager';
import { generateValidWorld } from '../generation/testUtils';
import { leavesAWay } from '../systems/elbowRoom';
import { neighbourTiles } from '../systems/neighbourPlaces';
import { doorSteps } from '../world/village';
import { createGameState, stepGame, type GameState } from './gameState';

const STEP = 1 / 30;
const TILE = ISLAND_CONFIG.map.tileSizePx;
const HOME = ISLAND_CONFIG.generation.authoringSeed;
const SEEDS = [HOME, 46, 1, 7];
const DRY: IslandConfig = {
  ...ISLAND_CONFIG,
  weather: { ...ISLAND_CONFIG.weather, startChance: 0, rainingOnArrival: 0 },
};
/** Neither the campfire's nor the festival's evening. */
const WELL_DAY = 2;

function village(seed = HOME, time = 0.24, day = WELL_DAY): GameState {
  const state = createGameState(generateValidWorld(seed), DRY);
  // The player waits indoors, so nobody has to walk round them.
  Object.assign(state, { mapId: 'cottage', timeOfDay: time, day, seasonStart: 'autumn' });
  return state;
}

const neighboursOf = (state: GameState): Villager[] =>
  state.villagers.filter((v) => isNeighbour(v.role));

/** The villagers standing (not walking) about the square. */
function inTheSquare(state: GameState): number {
  const well = state.world.objects.find((o) => o.kind === 'well');
  if (!well) throw new Error('no well');
  return state.villagers.filter(
    (v) => !v.hidden && Math.hypot(v.x / TILE - well.x, v.y / TILE - well.y) < 12,
  ).length;
}

describe('the neighbours', () => {
  it('five of them on your island: a name, a home and things to say each', () => {
    const neighbours = neighboursOf(village());
    expect(neighbours.map((v) => v.role)).toEqual([
      'mother',
      'father',
      'grandmother',
      'gardener',
      'teaHost',
    ]);
    for (const v of neighbours) {
      expect(SPEAKER_NAMES[v.role], v.role).toBeTruthy();
      expect(VILLAGER_TALKS[v.look]?.length, v.role).toBeGreaterThanOrEqual(3);
    }
  });

  it.each(SEEDS)('the parents live where the kid does (seed %i)', (seed) => {
    const state = village(seed);
    const door = state.playmates?.door;
    for (const role of ['mother', 'father']) {
      const parent = state.villagers.find((v) => v.role === role);
      expect(parent && toIndex(state.world, parent.door.x, parent.door.y), role).toBe(door);
    }
  });

  it.each(SEEDS)('nobody’s place by day is in a lane, or on another’s (seed %i)', (seed) => {
    const state = village(seed);
    const { neighbours, market, well } = state.routinePlaces;
    if (!neighbours) throw new Error('no neighbours');
    const roam = state.villagers[0]?.roam ?? new Set<number>();
    const key = (t: TilePoint): number => toIndex(state.world, t.x, t.y);
    const tiles = neighbourTiles(neighbours);
    expect(tiles.length).toBeGreaterThanOrEqual(6);
    expect(new Set(tiles.map(key)).size).toBe(tiles.length);
    const spokenFor = new Set(
      [
        ...doorSteps(state.world),
        ...(well ? [well.tile] : []),
        ...(market ? [market.counter.goal, ...market.line.map((e) => e.goal)] : []),
      ].map(key),
    );
    // (On the tea house's terrace there is no way through anyway.)
    const aside = [neighbours.knit, ...neighbours.serve].map((e) => e?.goal);
    for (const tile of tiles) {
      expect(spokenFor.has(key(tile)), JSON.stringify(tile)).toBe(false);
      // (Someone on a bench has their feet in.)
      if (!aside.includes(tile)) expect(leavesAWay(state.world, roam, tile)).toBe(true);
    }
  });

  it.each([HOME, 46])(
    'each does their own work in the day, and is home in bed at night (seed %i)',
    (seed) => {
      const state = village(seed);
      // (No snow coming: then tea is out on the terrace.)
      Object.assign(state, { seasonStart: 'spring' });
      const done = new Map<string, Set<Activity>>();
      while (state.day === WELL_DAY && state.timeOfDay < 0.99) {
        stepGame(state, STEP, DRY);
        for (const v of neighboursOf(state)) {
          const set = done.get(v.role) ?? new Set<Activity>();
          if (v.atErrand) done.set(v.role, set.add(v.activity));
        }
      }
      const places = state.routinePlaces.neighbours;
      const work: Readonly<Record<string, readonly Activity[]>> = {
        mother: ['posy', 'shop', 'mind', 'gather'],
        father: ['mend', 'mind', 'gather'],
        // (A bench to knit on, if there is one to spare.)
        grandmother: [...(places?.knit ? (['knit'] as const) : []), 'ducks', 'gather'],
        gardener: ['tend', 'gather'],
        teaHost: ['brew', 'serve', 'shop', 'gather'],
      };
      for (const v of neighboursOf(state)) {
        expect([...(done.get(v.role) ?? [])], v.role).toEqual(
          expect.arrayContaining([...(work[v.role] ?? [])]),
        );
        expect(v.hidden, v.role).toBe(true);
      }
    },
    30000,
  );

  it('the square is never long without somebody, from market time to the evening', () => {
    const state = village(HOME, 0.3);
    let empty = 0;
    let longest = 0;
    while (state.timeOfDay < 0.85) {
      stepGame(state, STEP, DRY);
      empty = inTheSquare(state) < 2 ? empty + STEP : 0;
      longest = Math.max(longest, empty);
    }
    expect(longest).toBeLessThan(12);
  });

  it('in the rain they go indoors', () => {
    const state = village(HOME, 0.45);
    Object.assign(state.weather, { raining: true, intensity: 1, timeLeft: 1e9 });
    const still: IslandConfig = { ...DRY, dayNight: { ...DRY.dayNight, dayLengthSeconds: 1e9 } };
    for (let i = 0; i < 60 / STEP; i++) stepGame(state, STEP, still);
    for (const v of neighboursOf(state)) expect(v.hidden, v.role).toBe(true);
  });

  it('in winter nobody picks flowers, or looks for the ducks', () => {
    const state = village(HOME, 0.26);
    Object.assign(state, { seasonStart: 'winter', day: 1 });
    const seen = new Set<Activity>();
    while (state.timeOfDay < 0.55) {
      stepGame(state, STEP, DRY);
      for (const v of neighboursOf(state)) seen.add(v.activity);
    }
    expect(seen.has('posy')).toBe(false);
    expect(seen.has('ducks')).toBe(false);
    expect(seen.has('tend')).toBe(true);
  });

  it.each(SEEDS)('of an evening each has a place nobody else has (seed %i)', (seed) => {
    const state = village(seed);
    const evening = state.routinePlaces.neighbours?.evening;
    const neighbours = neighboursOf(state);
    expect(evening?.size).toBe(neighbours.length);
    const theirs = [...(evening?.values() ?? [])].map((e) => e.goal);
    const gather = state.routinePlaces.gather;
    const residents = state.villagers
      .filter((v) => !isNeighbour(v.role))
      .slice(0, 6)
      .flatMap((v) => gather[v.id]?.tile ?? []);
    const all = [...theirs, ...residents].map((t) => toIndex(state.world, t.x, t.y));
    expect(new Set(all).size).toBe(all.length);
    for (const v of neighbours) expect(v.festivalSpot, v.role).not.toBeNull();
  });
});
