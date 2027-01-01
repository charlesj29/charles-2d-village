import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG } from '../config';
import { generateValidWorld } from '../generation/testUtils';
import { hitboxAt } from '../entities/player';
import { boxHitsBlocked } from '../systems/movement';
import { createGameState } from './gameState';
import {
  recallFish,
  recallFriends,
  recallMoments,
  recallOrchard,
  recallPlace,
  recallShore,
  rememberFish,
  rememberFriends,
  rememberMoments,
  rememberOrchard,
  rememberPlace,
  rememberShore,
  welcomeBack,
} from './visitMemory';

const TILE = ISLAND_CONFIG.map.tileSizePx;
const world = generateValidWorld(46);

function openNear(x: number, y: number): { x: number; y: number } {
  for (let r = 2; r < 12; r++) {
    for (const [dx, dy] of [
      [r, 0],
      [-r, 0],
      [0, r],
      [0, -r],
    ] as const) {
      const spot = { x: x + dx * TILE, y: y + dy * TILE };
      if (!boxHitsBlocked(world, hitboxAt(spot.x, spot.y, ISLAND_CONFIG.player), TILE)) return spot;
    }
  }
  throw new Error('no open ground');
}

function moved() {
  const state = createGameState(world, ISLAND_CONFIG);
  // Somewhere else on the island (open ground near where you start), later on, a few days in.
  const spot = openNear(state.player.x, state.player.y);
  Object.assign(state.player, { ...spot, previousX: spot.x, previousY: spot.y, facing: 'left' });
  Object.assign(state, { day: 5, timeOfDay: 0.81, seasonStart: 'autumn' });
  return state;
}

describe('remembering the visit', () => {
  it('puts you back where you were, at the same time of day', () => {
    const before = moved();
    const memory = JSON.parse(JSON.stringify(rememberPlace(before, ISLAND_CONFIG, 'autumn')));
    const after = createGameState(world, ISLAND_CONFIG);
    expect(recallPlace(after, memory, ISLAND_CONFIG, 'autumn')).toBe(true);
    expect([after.player.x, after.player.y]).toEqual([before.player.x, before.player.y]);
    expect(after.player.facing).toBe('left');
    expect([after.day, after.timeOfDay, after.seasonStart]).toEqual([5, 0.81, 'autumn']);
  });

  it('keeps your place but lets the clock follow a new calendar season', () => {
    const memory = rememberPlace(moved(), ISLAND_CONFIG, 'autumn');
    const after = createGameState(world, ISLAND_CONFIG);
    const { day, timeOfDay } = after;
    expect(recallPlace(after, memory, ISLAND_CONFIG, 'winter')).toBe(true);
    expect([after.day, after.timeOfDay]).toEqual([day, timeOfDay]);
  });

  it('comes back out of the door you went in by', () => {
    const state = createGameState(world, ISLAND_CONFIG);
    Object.assign(state, { mapId: 'cottage', returnPoint: { x: 10, y: 12 } });
    const memory = rememberPlace(state, ISLAND_CONFIG, 'summer');
    expect([memory?.x, memory?.y]).toEqual([10.5 * TILE, 12.5 * TILE]);
  });

  it('ignores a place that is not open ground, and anything that does not look right', () => {
    const state = createGameState(world, ISLAND_CONFIG);
    const spawn = [state.player.x, state.player.y];
    // The middle of the sea (or anything solid): left out.
    const sea = { ...rememberPlace(moved(), ISLAND_CONFIG, 'autumn'), x: 1, y: 1 };
    expect(recallPlace(state, sea, ISLAND_CONFIG, 'autumn')).toBe(false);
    for (const junk of [null, 'hello', { version: 2 }, { version: 1, x: 'a' }, []]) {
      expect(recallPlace(state, junk, ISLAND_CONFIG, 'autumn')).toBe(false);
    }
    expect([state.player.x, state.player.y]).toEqual(spawn);
  });

  it('keeps your fish journal, leaving out anything that is not a catch', () => {
    const before = createGameState(world, ISLAND_CONFIG);
    before.fishing.caught.set('perch', 3);
    before.fishing.caught.set('goldenCarp', 1);
    before.fishing.toldAngler = 'goldenCarp';
    const memory = JSON.parse(JSON.stringify(rememberFish(before)));
    memory.caught.push(['shark', 2], ['eel', -1], 'nonsense');
    const after = createGameState(world, ISLAND_CONFIG);
    recallFish(after, memory);
    expect([...after.fishing.caught]).toEqual([
      ['perch', 3],
      ['goldenCarp', 1],
    ]);
    expect(after.fishing.toldAngler).toBe('goldenCarp');
    recallFish(after, 'junk');
    expect(after.fishing.caught.size).toBe(2);
  });

  it('keeps your shore finds, leaving out anything that is not one', () => {
    const before = createGameState(world, ISLAND_CONFIG);
    before.shore.found.set('cockle', 4);
    before.shore.found.set('cowrie', 1);
    const memory = JSON.parse(JSON.stringify(rememberShore(before)));
    memory.found.push(['pearl', 2], ['whelk', 0], 'nonsense');
    const after = createGameState(world, ISLAND_CONFIG);
    recallShore(after, memory);
    expect([...after.shore.found]).toEqual([
      ['cockle', 4],
      ['cowrie', 1],
    ]);
    recallShore(after, { version: 2, found: [['whelk', 1]] });
    expect(after.shore.found.size).toBe(2);
  });

  it('keeps the apples you have picked, if it looks like a count', () => {
    const before = createGameState(world, ISLAND_CONFIG);
    before.orchard.picked = 4;
    const memory: unknown = JSON.parse(JSON.stringify(rememberOrchard(before)));
    const after = createGameState(world, ISLAND_CONFIG);
    recallOrchard(after, memory);
    expect(after.orchard.picked).toBe(4);
    // (Nothing in your hand from last time.)
    expect(after.orchard.appleSeconds).toBe(0);
    for (const junk of [null, 'hello', { version: 2, picked: 9 }, { version: 1, picked: 'x' }]) {
      recallOrchard(after, junk);
    }
    recallOrchard(after, { version: 1, picked: -3 });
    expect(after.orchard.picked).toBe(4);
  });

  it('keeps how well the animals know you, if it looks like counts', () => {
    const before = createGameState(world, ISLAND_CONFIG);
    Object.assign(before.petting.times, { cat: 6, ducks: 2 });
    const memory: unknown = JSON.parse(JSON.stringify(rememberFriends(before)));
    const after = createGameState(world, ISLAND_CONFIG);
    recallFriends(after, memory);
    expect(after.petting.times).toEqual({ cat: 6, puppy: 0, ducks: 2 });
    recallFriends(after, 'junk');
    recallFriends(after, { version: 1, times: { cat: 'lots', puppy: -2, fox: 9 } });
    expect(after.petting.times).toEqual({ cat: 6, puppy: 0, ducks: 2 });
  });

  it('keeps the moments you have seen, leaving out anything that is not one', () => {
    const before = createGameState(world, ISLAND_CONFIG);
    before.moments.seen.set('fireflies', 3);
    before.moments.seen.set('newYear', 1);
    const memory = JSON.parse(JSON.stringify(rememberMoments(before)));
    memory.seen.push(['rainbow', 2], ['storm', 0], ['kite', 'x'], 7);
    const after = createGameState(world, ISLAND_CONFIG);
    recallMoments(after, memory);
    expect([...after.moments.seen]).toEqual([
      ['fireflies', 3],
      ['newYear', 1],
    ]);
    recallMoments(after, { version: 2, seen: [['storm', 1]] });
    recallMoments(after, null);
    expect(after.moments.seen.size).toBe(2);
  });

  it('says welcome back', () => {
    const state = createGameState(world, ISLAND_CONFIG);
    welcomeBack(state);
    expect(state.dialog?.pages[0]).toMatch(/Welcome back/);
  });
});
