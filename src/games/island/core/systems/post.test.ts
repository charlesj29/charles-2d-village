import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG, type IslandConfig } from '../config';
import type { Villager } from '../entities/villager';
import { createGameState, stepGame, type GameState } from '../game/gameState';
import { generateValidWorld } from '../generation/testUtils';
import type { PostState } from './post';

const STEP = 1 / 30;
const TILE = ISLAND_CONFIG.map.tileSizePx;
/** The clock stands still and no shower comes by itself. */
const STILL: IslandConfig = {
  ...ISLAND_CONFIG,
  dayNight: { ...ISLAND_CONFIG.dayNight, dayLengthSeconds: 1e9 },
  weather: { ...ISLAND_CONFIG.weather, startChance: 0, rainingOnArrival: 0 },
};
const DRY: IslandConfig = { ...STILL, dayNight: ISLAND_CONFIG.dayNight };
const SEEDS = [46, 1, 7, 25, 81, ISLAND_CONFIG.generation.authoringSeed];

interface Round {
  readonly state: GameState;
  readonly post: PostState;
  readonly postman: Villager;
}

function roundAt(time: number, seed = 46): Round {
  const state = createGameState(generateValidWorld(seed), STILL);
  // The player waits indoors, so nobody has to walk round them.
  Object.assign(state, { mapId: 'cottage', timeOfDay: time });
  const postman = state.villagers.find((v) => v.role === 'postman');
  if (!state.post || !postman) throw new Error('no postman');
  return { state, post: state.post, postman };
}

function wait(state: GameState, seconds: number, config = STILL, each?: () => void): void {
  for (let i = 0; i < seconds / STEP; i++) {
    stepGame(state, STEP, config);
    each?.();
  }
}

describe('the round', () => {
  it.each(SEEDS)('has every door on it, the cottage mailbox first (seed %i)', (seed) => {
    const { post, state } = roundAt(0.3, seed);
    const kinds = post.stops.map((stop) => stop.object.kind);
    expect(kinds[0]).toBe('mailbox');
    expect(kinds).toContain('farmhouse');
    expect(kinds).toContain('studio');
    expect(kinds.filter((kind) => kind.startsWith('house_'))).toHaveLength(
      state.world.objects.filter((o) => o.kind.startsWith('house_')).length,
    );
    for (const stop of post.stops) expect(stop.spots.length).toBeGreaterThan(0);
  });

  it.each(SEEDS)('delivers every letter in the day (seed %i)', (seed) => {
    const { state, post, postman } = roundAt(0.21, seed);
    const posted = new Set<number>();
    let hadBubble = false;
    // (Till the gathering: on a big island the last one is posted in the late afternoon.)
    wait(state, 147, DRY, () => {
      // (Not the letterbox, which he empties once the round is done.)
      if (post.posting === 0 || !post.heading) return;
      if (postman.bubble?.kind === 'letter') hadBubble = true;
      posted.add(post.next);
    });
    expect(posted.size).toBe(post.stops.length);
    expect(hadBubble).toBe(true);
    expect(post.next).toBe(post.stops.length);
  });

  it('then empties the letterbox and goes in; the next day there is a new round', () => {
    const { state, post, postman } = roundAt(0.3);
    wait(state, 240);
    expect(post.next).toBe(post.stops.length);
    expect(post.emptiedOn).toBe('deliver');
    expect(postman.hidden).toBe(true);
    expect(postman.door).toEqual(post.inside.goal);
    state.day = 1;
    wait(state, 0.1);
    expect(post.next).toBe(0);
  });

  it('hands it over from the path when someone stands at their door', () => {
    const { state, post, postman } = roundAt(0.46);
    // (A day the keeper is not having a cup at the tea house just then, nor out at the lookout.)
    state.day = 1;
    const atHome: IslandConfig = { ...STILL, daysOut: { ...STILL.daysOut, enabled: false } };
    const keeper = state.villagers.find((v) => v.role === 'keeper');
    if (!keeper) throw new Error('no keeper');
    const { door } = keeper;
    const stop = post.stops.find(
      ({ spots: [front] }) => front?.goal.x === door.x && front.goal.y === door.y,
    );
    if (!stop) throw new Error('no such stop');
    const where = new Set<string>();
    wait(state, 240, atHome, () => {
      if (post.stops[post.next] !== stop || post.posting === 0) return;
      where.add(`${String(Math.floor(postman.x / TILE))},${String(Math.floor(postman.y / TILE))}`);
    });
    expect(keeper.atErrand).toBe(true);
    expect([...where]).toEqual([`${String(door.x)},${String(door.y + 1)}`]);
  });

  it('leaves what he cannot get to, and goes on', () => {
    const { state, post } = roundAt(0.3);
    const [first] = post.stops;
    if (!first) throw new Error('no stop');
    // Every place to post it from, walled off.
    for (const { goal } of first.spots) {
      state.world.blocked[goal.y * state.world.width + goal.x] = 1;
    }
    wait(state, 20);
    expect(post.next).toBeGreaterThan(0);
  });

  it('stands still while he talks', () => {
    const { state, post, postman } = roundAt(0.3);
    wait(state, 120, STILL, () => {
      if (post.posting > 0) postman.talking = true;
    });
    expect(post.next).toBe(0);
    postman.talking = false;
    wait(state, 10);
    expect(post.next).toBeGreaterThan(0);
  });
});

describe('the rest of his day', () => {
  it('has a sandwich on the plaza bench, and is home at night', () => {
    const lunch = roundAt(0.58);
    wait(lunch.state, 60);
    expect(lunch.postman.activity).toBe('lunch');
    expect(lunch.postman.sitting).not.toBeNull();
    const night = roundAt(0.95);
    wait(night.state, 60);
    expect(night.postman.hidden).toBe(true);
  });

  it('delivers in the rain too, but has his sandwich at home', () => {
    const rainy = (time: number): Round => {
      const round = roundAt(time);
      Object.assign(round.state.weather, { raining: true, intensity: 1 });
      for (let i = 0; i < 60 / STEP; i++) {
        round.state.weather.raining = true;
        stepGame(round.state, STEP, {
          ...STILL,
          weather: { ...STILL.weather, stopChance: 0 },
        });
      }
      return round;
    };
    expect(rainy(0.3).post.next).toBeGreaterThan(0);
    expect(rainy(0.58).postman.hidden).toBe(true);
  });
});
