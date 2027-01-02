import { describe, expect, it } from 'vitest';
import { toIndex } from '@/shared/engine/grid';
import { pressKey, releaseKey } from '@/shared/engine/input';
import { ISLAND_CONFIG, type IslandConfig } from '../config';
import { BELL_ALONE, PIP_AT_WORK, POST_OFFICE_CLOSED } from '../content/postOffice';
import type { Villager } from '../entities/villager';
import { generateValidWorld } from '../generation/testUtils';
import { ISLAND_KEY_BINDINGS } from '../systems/controls';
import { POST_OFFICE_MAP, POST_STATIONS } from '../world/postOffice';
import { createGameState, stepGame, type GameState } from './gameState';
import { ISLAND_MAP } from './mapTravel';
import { pipCarries, postJob } from './postOfficeRoom';

const STEP = 1 / 60;
const TILE = ISLAND_CONFIG.map.tileSizePx;
const SEED = ISLAND_CONFIG.generation.authoringSeed;
const DRY: IslandConfig = {
  ...ISLAND_CONFIG,
  weather: { ...ISLAND_CONFIG.weather, startChance: 0, rainingOnArrival: 0 },
};
const DAY = DRY.dayNight.dayLengthSeconds;
const middle = (tile: number): number => (tile + 0.5) * TILE;

function wait(state: GameState, seconds: number, each?: () => void): void {
  for (let i = 0; i < seconds / STEP; i++) {
    stepGame(state, STEP, DRY);
    each?.();
  }
}
function press(state: GameState, code: string, seconds = 0.05): void {
  pressKey(state.input, ISLAND_KEY_BINDINGS, code);
  wait(state, seconds);
  releaseKey(state.input, ISLAND_KEY_BINDINGS, code);
}
function started(timeOfDay: number, seed = SEED): GameState {
  const state = createGameState(generateValidWorld(seed), DRY);
  Object.assign(state, { timeOfDay, mapId: 'cottage' });
  return state;
}
const pip = (state: GameState): Villager => {
  if (!state.postOffice.resident) throw new Error('no Pip');
  return state.postOffice.resident;
};
function goIn(state: GameState, tile = { x: 7, y: 7 }): void {
  const room = state.maps.get(POST_OFFICE_MAP);
  if (!room) throw new Error('no post office');
  Object.assign(state, { world: room, mapId: POST_OFFICE_MAP, returnPoint: pip(state).door });
  Object.assign(state.player, { x: middle(tile.x), y: middle(tile.y), facing: 'up' });
}

describe("the post office's door", () => {
  it.each([
    [0.45, POST_OFFICE_MAP],
    [0.95, ISLAND_MAP],
  ] as const)('at %f leads to the %s', (timeOfDay, mapId) => {
    const state = createGameState(generateValidWorld(SEED), DRY);
    Object.assign(state, { timeOfDay });
    // (Everybody at home, so that nobody walks by the door.)
    for (const villager of state.villagers) villager.hidden = true;
    const { door } = pip(state);
    Object.assign(state.player, { x: middle(door.x), y: middle(door.y), facing: 'up' });
    press(state, 'ArrowUp', 0.1);
    wait(state, 1);
    expect(state.mapId).toBe(mapId);
    if (mapId === POST_OFFICE_MAP) return;
    press(state, 'Space');
    expect(state.dialog?.pages).toEqual([POST_OFFICE_CLOSED]);
  });
});

describe('Pip indoors', () => {
  it.each([SEED, 46, 77])(
    'goes in once the round is done, before lunch and again after it (island %i)',
    (seed) => {
      const state = started(DRY.dayNight.startTime, seed);
      let before = 0;
      let after = 0;
      wait(state, (0.7 - state.timeOfDay) * DAY, () => {
        if (!pip(state).hidden) return;
        if (pip(state).activity === 'deliver') before += STEP;
        else after += STEP;
      });
      expect(before).toBeGreaterThan(15);
      expect(after).toBeGreaterThan(15);
    },
  );

  it('goes round all the jobs, letters to their boxes and a parcel to the counter', () => {
    const state = started(0.63);
    // (The round was done long ago.)
    if (state.post) {
      Object.assign(state.post, { heading: null, next: state.post.stops.length });
      state.post.emptiedOn = 'mail';
    }
    Object.assign(pip(state), { hidden: true, activity: 'mail', atErrand: true });
    pip(state).errand = state.post?.inside ?? null;
    wait(state, 0.1);
    goIn(state);
    const { shift } = state.postOffice;
    if (!shift) throw new Error('nobody works here');
    const done = new Set<string>();
    const carried = new Set<string | null>();
    wait(state, 33, () => {
      const { body } = shift;
      const tile = toIndex(state.world, Math.floor(body.x / TILE), Math.floor(body.y / TILE));
      if (!body.hidden) expect(state.world.blocked[tile]).toBe(0);
      if (body.atErrand) done.add(postJob(shift));
      carried.add(pipCarries(shift));
    });
    expect(done.size).toBe(POST_STATIONS.length);
    expect(carried).toEqual(new Set([null, 'letters', 'parcel']));
  });

  it('says hello across the table or the counter, and leaves a bell while out', () => {
    const out = started(0.4);
    wait(out, 1);
    goIn(out, { x: 9, y: 6 });
    wait(out, 0.1);
    press(out, 'Space');
    expect(out.dialog?.pages).toEqual(BELL_ALONE);

    const state = started(0.02);
    wait(state, 1);
    state.timeOfDay = 0.215;
    Object.assign(pip(state), { hidden: true });
    goIn(state, { x: 3, y: 6 });
    const { shift } = state.postOffice;
    if (!shift) throw new Error('nobody works here');
    expect(postJob(shift) in PIP_AT_WORK).toBe(true);
  });
});

it('opens the contact page at the writing desk', () => {
  const state = started(0.45);
  wait(state, 0.1);
  goIn(state, { x: 2, y: 8 });
  wait(state, 0.1);
  press(state, 'Space');
  expect(state.panel).toMatchObject({ id: 'contact' });
});
