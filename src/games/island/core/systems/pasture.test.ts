import { describe, expect, it } from 'vitest';
import { toIndex } from '@/shared/engine/grid';
import { ISLAND_CONFIG } from '../config';
import { ANIMAL_LINES } from '../content/guidance';
import { createGameState, stepGame, type GameState } from '../game/gameState';
import { generateValidWorld } from '../generation/testUtils';
import { isGrazer, pastureField } from './animals';

const STEP = 1 / 60;
const TILE = ISLAND_CONFIG.map.tileSizePx;

function islandAt(time: number, config = ISLAND_CONFIG): GameState {
  const state = createGameState(generateValidWorld(46), config);
  Object.assign(state, { timeOfDay: time });
  return state;
}

function run(state: GameState, seconds: number, config = ISLAND_CONFIG): void {
  for (let i = 0; i < seconds / STEP; i++) stepGame(state, STEP, config);
}

const grazers = (state: GameState) => state.animals.filter((a) => isGrazer(a.kind));
const tileOf = (state: GameState, a: { x: number; y: number }): number =>
  toIndex(state.world, Math.floor(a.x / TILE), Math.floor(a.y / TILE));

describe("the pasture's animals", () => {
  it('are a cow, a sheep and a llama', () => {
    expect(
      grazers(islandAt(0.4))
        .map((a) => a.kind)
        .sort(),
    ).toEqual(['cow', 'llama', 'sheep']);
  });

  it('wander and graze inside the fence, never in anything solid', () => {
    const state = islandAt(0.4);
    const field = new Set(pastureField(state.world, TILE)?.tiles ?? []);
    expect(field.size).toBeGreaterThan(8);
    const start = grazers(state).map((a) => [a.x, a.y]);
    let moved = false;
    for (let s = 0; s < 120; s += 5) {
      run(state, 5);
      for (const animal of grazers(state)) {
        const tile = tileOf(state, animal);
        expect(field.has(tile), animal.kind).toBe(true);
        expect(state.world.blocked[tile]).toBe(0);
      }
      moved ||= grazers(state).some((a, i) => a.x !== start[i]?.[0] || a.y !== start[i]?.[1]);
    }
    expect(moved).toBe(true);
  });

  it('go for a drink at the trough, facing it', () => {
    const thirsty = { ...ISLAND_CONFIG, animals: { ...ISLAND_CONFIG.animals, choreChance: 1 } };
    const state = islandAt(0.4, thirsty);
    let drinking = false;
    for (let i = 0; i < 60 / STEP && !drinking; i++) {
      stepGame(state, STEP, thirsty);
      drinking = grazers(state).some((a) =>
        a.chores.some(
          (c) => !a.target && Math.hypot(c.x - a.x, c.y - a.y) < 1 && a.facing === 'up',
        ),
      );
    }
    expect(drinking).toBe(true);
  });

  it('stand together under the field shelter when it rains', () => {
    const state = islandAt(0.4);
    Object.assign(state.weather, { raining: true, intensity: 1, timeLeft: 1e9 });
    run(state, 40);
    const shelters = new Set(pastureField(state.world, TILE)?.shelters ?? []);
    for (const animal of grazers(state)) {
      expect(animal.pose, animal.kind).toBe('huddle');
      expect(shelters.has(tileOf(state, animal)), animal.kind).toBe(true);
    }
  });

  it('sleep by the field shelter at night, where you can see them', () => {
    const state = islandAt(0.9);
    run(state, 60);
    const shelters = new Set(pastureField(state.world, TILE)?.shelters ?? []);
    for (const animal of grazers(state)) {
      expect(animal.pose, animal.kind).toBe('sleep');
      expect(animal.hidden).toBe(false);
      expect(shelters.has(tileOf(state, animal)), animal.kind).toBe(true);
    }
  });

  it('never run from you', () => {
    const state = islandAt(0.4);
    run(state, 1);
    for (const animal of grazers(state)) {
      Object.assign(state.player, { x: animal.x + 4, y: animal.y });
      run(state, STEP);
      expect(animal.fleeing).toBe(false);
    }
  });

  it('can be looked at over the fence: Moo, Baa, and a humming llama', () => {
    const state = islandAt(0.4);
    const gate = state.world.objects.find(
      (o) =>
        o.kind === 'fence_gate' &&
        state.world.objects.some((s) => s.kind === 'field_shelter' && s.y === o.y - 4),
    );
    if (!gate) throw new Error('no pasture gate');
    for (const animal of grazers(state)) {
      // The animal just inside the gate, the player just outside it, facing in.
      Object.assign(animal, {
        x: (gate.x + 0.5) * TILE,
        y: (gate.y - 0.5) * TILE,
        target: null,
        restTime: 1e9,
      });
      for (const other of grazers(state)) {
        if (other !== animal) Object.assign(other, { x: -100 * TILE, y: -100 * TILE });
      }
      Object.assign(state.player, {
        x: (gate.x + 0.5) * TILE,
        y: (gate.y + 1.25) * TILE,
        previousX: (gate.x + 0.5) * TILE,
        previousY: (gate.y + 1.6) * TILE,
        facing: 'up',
      });
      stepGame(state, STEP, ISLAND_CONFIG);
      expect(state.interactTarget?.kind, animal.kind).toBe('animal');
      expect(state.interactTarget?.pages).toEqual(ANIMAL_LINES[animal.kind]);
    }
    expect(ANIMAL_LINES.llama).toEqual(['The llama looks at you, unimpressed. Then hums.']);
  });
});
