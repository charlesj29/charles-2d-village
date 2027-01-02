import { describe, expect, it } from 'vitest';
import { toIndex } from '@/shared/engine/grid';
import { pressKey, releaseKey } from '@/shared/engine/input';
import { ISLAND_CONFIG, type IslandConfig } from '../config';
import { BAKER_AT_WORK, BUN_ENOUGH, BUN_NOTE, MENU_TODAY } from '../content/bakery';
import { bumpsInto, type Villager } from '../entities/villager';
import { generateValidWorld } from '../generation/testUtils';
import { bakerCarries, bakerJob, type BakerShift } from '../systems/bakerShift';
import { ISLAND_KEY_BINDINGS } from '../systems/controls';
import { BAKER_STATIONS, BAKERY_DOOR, BAKERY_MAP } from '../world/bakery';
import { createGameState, stepGame, tapAt, type GameState } from './gameState';
import { ISLAND_MAP } from './mapTravel';

const STEP = 1 / 60;
const TILE = ISLAND_CONFIG.map.tileSizePx;
const DRY: IslandConfig = {
  ...ISLAND_CONFIG,
  // (A later market than usual, so there is time to watch a whole round of the work; and the visit
  // begins before it, with the baker still in the bakery.)
  dayNight: { ...ISLAND_CONFIG.dayNight, startTime: 0.22 },
  villagerDay: {
    ...ISLAND_CONFIG.villagerDay,
    baker: ISLAND_CONFIG.villagerDay.baker.map(([at, doing]) => [
      doing === 'bake' ? 0.36 : at,
      doing,
    ]),
  },
  weather: { ...ISLAND_CONFIG.weather, startChance: 0, rainingOnArrival: 0 },
};
/** The baker is in the bakery from early on, at the stall by now, back in the afternoon. */
const EARLY = 0.22;
const AT_THE_STALL = 0.45;
const NIGHT = 0.02;

const middle = (tile: number): number => (tile + 0.5) * TILE;
const wait = (state: GameState, seconds: number, each?: () => void): void => {
  for (let i = 0; i < seconds / STEP; i++) {
    stepGame(state, STEP, DRY);
    each?.();
  }
};
function hold(state: GameState, code: string, seconds: number): void {
  pressKey(state.input, ISLAND_KEY_BINDINGS, code);
  wait(state, seconds);
  releaseKey(state.input, ISLAND_KEY_BINDINGS, code);
}
function shiftOf(state: GameState): BakerShift {
  const { shift } = state.bakery;
  if (!shift) throw new Error('no baker');
  return shift;
}
function resident(state: GameState): Villager {
  const { resident: baker } = state.bakery;
  if (!baker) throw new Error('no baker');
  return baker;
}
/** In front of the bakery's door, facing it. */
function atTheDoor(timeOfDay: number, seed = 46): GameState {
  const state = createGameState(generateValidWorld(seed), DRY);
  Object.assign(state, { timeOfDay });
  const { door } = resident(state);
  Object.assign(state.player, { x: middle(door.x), y: middle(door.y), facing: 'up' });
  return state;
}
/** Inside, on a tile of the room (the doorway's, unless told otherwise). */
function inside(timeOfDay: number, tile = { x: 7, y: 8 }): GameState {
  const state = createGameState(generateValidWorld(46), DRY);
  // (The village has been at it for a while: everybody is where they should be.)
  Object.assign(state, { timeOfDay, mapId: 'cottage' });
  wait(state, 1);
  const room = state.maps.get(BAKERY_MAP);
  if (!room) throw new Error('no bakery');
  Object.assign(state, { world: room, mapId: BAKERY_MAP, returnPoint: resident(state).door });
  Object.assign(state.player, { x: middle(tile.x), y: middle(tile.y), facing: 'up' });
  return state;
}

describe("the bakery's door", () => {
  it('lets you walk in while it is open', () => {
    const state = atTheDoor(EARLY);
    hold(state, 'ArrowUp', 0.1);
    wait(state, 1);
    expect(state.mapId).toBe(BAKERY_MAP);
  });

  it('shows no arrow while you can just walk in', () => {
    const state = atTheDoor(EARLY);
    wait(state, STEP);
    expect(state.interactTarget).toBeNull();
  });

  it('is locked at night, and says so (to a tap too)', () => {
    const state = atTheDoor(NIGHT);
    hold(state, 'ArrowUp', 0.3);
    expect(state.transition).toBeNull();
    hold(state, 'Space', 0.05);
    expect(state.dialog?.pages[0]).toMatch(/Closed for the night/);

    const tapping = atTheDoor(NIGHT);
    const { door } = resident(tapping);
    wait(tapping, STEP);
    tapAt(tapping, { x: middle(door.x), y: middle(door.y - 1) }, DRY);
    wait(tapping, 0.5);
    expect(tapping.mapId).toBe(ISLAND_MAP);
    expect(tapping.dialog?.pages[0]).toMatch(/Closed for the night/);
  });

  it('never shows the baker outside when the working day starts, before dawn', () => {
    const state = createGameState(generateValidWorld(46), DRY);
    Object.assign(state, { timeOfDay: 0.16, mapId: 'cottage' });
    wait(state, 1);
    const baker = resident(state);
    let shown = 0;
    wait(state, 10, () => {
      if (!baker.hidden) shown += 1;
    });
    expect(baker.activity).toBe('oven');
    expect(shown).toBe(0);
  });
});

describe('the baker at work', () => {
  it('goes round all the jobs, walking smoothly and never into the furniture', () => {
    const state = inside(EARLY);
    const shift = shiftOf(state);
    const { body: baker } = shift;
    const done = new Set<string>();
    const carried = new Set<string>();
    wait(state, 38, () => {
      expect(baker.hidden).toBe(false);
      const moved = Math.hypot(baker.x - baker.previousX, baker.y - baker.previousY);
      expect(moved).toBeLessThan(1);
      const tile = toIndex(state.world, Math.floor(baker.x / TILE), Math.floor(baker.y / TILE));
      expect(state.world.blocked[tile]).toBe(0);
      const load = bakerCarries(shift);
      if (load) carried.add(`${load} to ${bakerJob(shift)}`);
      if (!baker.atErrand) return;
      const station = BAKER_STATIONS[shift.station];
      done.add(bakerJob(shift));
      expect([baker.x, baker.y]).toEqual([
        middle(station?.tile.x ?? 0),
        middle(station?.tile.y ?? 0),
      ]);
      expect(baker.facing).toBe(station?.facing);
    });
    expect([...done].sort()).toEqual(['counter', 'knead', 'oven', 'shelf']);
    expect([...carried].sort()).toEqual(['bread to shelf', 'dough to oven']);
  });

  it('walks out by the door when it is time for the stall', () => {
    const state = inside(0.345, { x: 5, y: 7 });
    const { body: baker } = shiftOf(state);
    expect(baker.hidden).toBe(false);
    let last = { x: 0, y: 0 };
    wait(state, 14, () => {
      if (!baker.hidden) last = { x: baker.x, y: baker.y };
    });
    expect(baker.hidden).toBe(true);
    expect(last.x).toBeCloseTo(middle(BAKERY_DOOR.x), 0);
    expect(Math.floor(last.y / TILE)).toBe(BAKERY_DOOR.y);
    expect(resident(state).hidden).toBe(false);
  });

  it('comes in by the door, once you are out of the doorway', () => {
    const state = inside(EARLY);
    const { body: baker } = shiftOf(state);
    // (Just back from somewhere.)
    baker.hidden = true;
    wait(state, 3);
    expect(baker.hidden).toBe(true);
    Object.assign(state.player, { x: middle(3), y: middle(7) });
    wait(state, 2 * STEP);
    expect(baker.hidden).toBe(false);
    expect(Math.floor(baker.y / TILE)).toBe(BAKERY_DOOR.y);
    expect(baker.bubble?.kind).toBe('wave');
    wait(state, 8);
    expect(baker.atErrand).toBe(true);
  });

  it('waits politely while you stand in the way, and never walks through you', () => {
    const [knead] = BAKER_STATIONS;
    const oven = BAKER_STATIONS[1];
    const state = inside(EARLY, { x: oven?.tile.x ?? 0, y: oven?.tile.y ?? 0 });
    const shift = shiftOf(state);
    Object.assign(shift, { station: 0, secondsLeft: 1 });
    Object.assign(shift.body, { x: middle(knead?.tile.x ?? 0), y: middle(knead?.tile.y ?? 0) });
    wait(state, 10, () => {
      expect(bumpsInto(shift.body, [state.player], DRY.player)).toBe(false);
    });
    expect(shift.body.atErrand).toBe(false);
    Object.assign(state.player, { x: middle(7), y: middle(7) });
    wait(state, 5);
    expect(shift.station).not.toBe(0);
  });

  it('stops to talk about the job in hand, then goes on', () => {
    const state = inside(EARLY);
    const shift = shiftOf(state);
    Object.assign(shift, { station: 0, secondsLeft: 9 });
    const { tile } = BAKER_STATIONS[0] ?? { tile: { x: 0, y: 0 } };
    Object.assign(state.player, { x: middle(tile.x + 1), y: middle(tile.y), facing: 'left' });
    wait(state, STEP);
    expect(state.interactTarget?.kind).toBe('villager');
    hold(state, 'Space', 0.05);
    expect(state.dialog?.pages[0]).toBe(BAKER_AT_WORK.knead);
    expect(shift.body.talking).toBe(true);
    const left = shift.secondsLeft;
    wait(state, 3);
    expect(shift.secondsLeft).toBe(left);
    for (let i = 0; i < 6 && state.dialog; i++) hold(state, 'Space', 0.05);
    expect(shift.body.talking).toBe(false);
    wait(state, 1);
    expect(shift.secondsLeft).toBeLessThan(left);
  });
});

describe('a warm bun', () => {
  const atTheCounter = { x: 10, y: 6 };

  it('is yours from the counter: one at a time, and it lasts a while', () => {
    const state = inside(AT_THE_STALL, atTheCounter);
    wait(state, STEP);
    hold(state, 'Space', 0.05);
    expect(state.dialog?.pages).toEqual(BUN_NOTE);
    for (let i = 0; i < 4 && state.dialog; i++) hold(state, 'Space', 0.05);
    const { bunSeconds } = state.bakery;
    expect(bunSeconds).toBeGreaterThan(DRY.bakery.bunSeconds - 1);
    hold(state, 'Space', 0.05);
    expect(state.dialog?.pages).toEqual([BUN_ENOUGH]);
    hold(state, 'Space', 0.05);
    wait(state, DRY.bakery.bunSeconds);
    expect(state.bakery.bunSeconds).toBe(0);
  });

  it('is served by the baker, when at the counter', () => {
    const state = inside(EARLY, atTheCounter);
    Object.assign(shiftOf(state), { station: 3, secondsLeft: 60 });
    wait(state, 8);
    hold(state, 'Space', 0.05);
    expect(state.dialog?.pages[0]).toMatch(/on the house/);
  });
});

it('the chalkboard says what the season brings', () => {
  const state = inside(AT_THE_STALL, { x: 11, y: 2 });
  state.seasonStart = 'autumn';
  wait(state, STEP);
  hold(state, 'Space', 0.05);
  expect(state.dialog?.pages).toContain(MENU_TODAY.autumn);
});

it('a tea at the bakery table sits you down on a chair', () => {
  const state = inside(AT_THE_STALL, { x: 10, y: 8 });
  wait(state, STEP);
  hold(state, 'Space', 0.05);
  expect(state.player.sitting).not.toBeNull();
  expect(state.cottageTea).not.toBeNull();
});
