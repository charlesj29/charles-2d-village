import { describe, expect, it } from 'vitest';
import { toIndex } from '@/shared/engine/grid';
import { ISLAND_CONFIG, type IslandConfig } from '../config';
import { createGameState, stepGame, type GameState } from '../game/gameState';
import { generateValidWorld } from '../generation/testUtils';
import { OBJECT_REGISTRY } from '../world/objects';
import { TileId } from '../world/tiles';
import type { Animal } from './animals';
import { campfireEvening } from './campfire';

const STEP = 1 / 30;
const TILE = ISLAND_CONFIG.map.tileSizePx;
const DRY: IslandConfig = {
  ...ISLAND_CONFIG,
  weather: { ...ISLAND_CONFIG.weather, startChance: 0, rainingOnArrival: 0 },
};
const SEEDS = [46, 1, 7, ISLAND_CONFIG.generation.authoringSeed];

function at(seed: number, time: number, day: number): { state: GameState; cat: Animal } {
  const state = createGameState(generateValidWorld(seed), DRY);
  // The player waits indoors, so nobody has to walk round them.
  Object.assign(state, { mapId: 'cottage', timeOfDay: time, day });
  const cat = state.animals.find((a) => a.kind === 'cat');
  if (!cat) throw new Error('no cat');
  return { state, cat };
}

const tileOf = (a: Animal): { x: number; y: number } => ({
  x: Math.floor(a.x / TILE),
  y: Math.floor(a.y / TILE),
});

function runUntil(state: GameState, time: number): void {
  while (state.timeOfDay < time) stepGame(state, STEP, DRY);
}

/** Runs on for a share of a day (past midnight too). */
function runFor(state: GameState, days: number): void {
  for (let i = 0; i < (days * DRY.dayNight.dayLengthSeconds) / STEP; i++) {
    stepGame(state, STEP, DRY);
  }
}

const noFireDay = [1, 2, 4, 5].find((d) => !campfireEvening(d, DRY.campfire)) ?? 1;
const fireDay = [0, 1, 2, 3].find((d) => campfireEvening(d, DRY.campfire)) ?? 0;

describe("the cat's day", () => {
  it.each(SEEDS)('has sunny nap spots in the village and a place by the fire (seed %i)', (seed) => {
    const { state, cat } = at(seed, 0.5, noFireDay);
    const { world, catPlaces } = state;
    expect(catPlaces.naps.length).toBeGreaterThan(0);
    for (const nap of catPlaces.naps) {
      const i = toIndex(world, nap.x, nap.y);
      expect(cat.home.has(i)).toBe(true);
      expect(world.terrain[i]).toBe(TileId.Grass);
      expect(world.blocked[i]).toBe(0);
    }
    const fire = world.objects.find((o) => o.kind === 'campfire');
    if (!fire || !catPlaces.campfire) throw new Error('no campfire spot');
    const { width, height } = OBJECT_REGISTRY[fire.kind].footprint;
    const { x, y } = catPlaces.campfire.tile;
    expect(world.blocked[toIndex(world, x, y)]).toBe(0);
    expect(x >= fire.x - 1 && x <= fire.x + width && y >= fire.y - 1 && y <= fire.y + height).toBe(
      true,
    );
    for (const seat of state.routinePlaces.campfireSeats) {
      expect(seat.goal.x === x && seat.goal.y === y).toBe(false);
    }
  });

  it.each(SEEDS)('naps in the sun at midday (seed %i)', (seed) => {
    const { state, cat } = at(seed, 0.44, noFireDay);
    runUntil(state, 0.6);
    const nap = state.catPlaces.naps[noFireDay % state.catPlaces.naps.length];
    expect(tileOf(cat)).toEqual(nap);
    expect(cat.pose).toBe('sleep');
  });

  it.each(SEEDS)('watches the night owl fish from the shore by the dock (seed %i)', (seed) => {
    const { state, cat } = at(seed, 0.24, noFireDay);
    const watch = state.catPlaces.dock;
    if (!watch) throw new Error('no dock spot');
    const angler = state.villagers.find((v) => v.role === 'owl');
    const there = (): boolean =>
      tileOf(cat).x === watch.tile.x && tileOf(cat).y === watch.tile.y && cat.pose === 'idle';
    // (From wherever it was wandering: it may only get there as the morning's fishing ends.)
    runUntil(state, 0.38);
    while (angler?.activity === 'fish' && !(there() && cat.facing === watch.facing)) {
      stepGame(state, STEP, DRY);
    }
    expect(angler?.activity).toBe('fish');
    expect(tileOf(cat)).toEqual(watch.tile);
    expect(cat.facing).toBe(watch.facing);
    expect(cat.pose).toBe('idle');
  });

  it.each(SEEDS)('sleeps by the campfire on its nights, then walks home (seed %i)', (seed) => {
    const { state, cat } = at(seed, 0.69, fireDay);
    runUntil(state, 0.95);
    expect(tileOf(cat)).toEqual(state.catPlaces.campfire?.tile);
    expect(cat.pose).toBe('sleep');
    // Morning (by midday at the latest: home, or curled up in its nap spot).
    runFor(state, 0.65);
    expect(state.timeOfDay).toBeGreaterThan(0.55);
    const here = toIndex(state.world, tileOf(cat).x, tileOf(cat).y);
    expect(cat.home.has(here)).toBe(true);
  });

  it.each(SEEDS)('on other nights it sleeps at home as before (seed %i)', (seed) => {
    const { state, cat } = at(seed, 0.8, noFireDay);
    runUntil(state, 0.95);
    expect(Math.hypot(cat.x - cat.shelter.x, cat.y - cat.shelter.y)).toBeLessThan(TILE);
    expect(cat.pose).toBe('sleep');
  });
});
