import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG } from '../core/config';
import { createGameState } from '../core/game/gameState';
import { makeTestWorld } from '../core/systems/testWorld';
import { actionLabel } from './actionLabel';

const world = makeTestWorld(
  Array.from({ length: 6 }, () => ',,,,,,'),
  [
    { kind: 'sign', x: 2, y: 2 },
    { kind: 'bench', x: 4, y: 2 },
  ],
);

describe('actionLabel', () => {
  const state = createGameState(world, ISLAND_CONFIG);

  it('says nothing with nothing in reach', () => {
    expect(actionLabel(state)).toBeNull();
  });

  it('reads signs, sits on benches, stands up, and pages through messages', () => {
    const sign = state.world.objects.find((o) => o.kind === 'sign');
    const bench = state.world.objects.find((o) => o.kind === 'bench');
    if (!sign || !bench) throw new Error('test world');
    state.interactTarget = { kind: 'object', object: sign, pages: ['A sign'] };
    expect(actionLabel(state)).toBe('Read');
    state.interactTarget = { kind: 'object', object: bench, pages: [], sit: true };
    expect(actionLabel(state)).toBe('Sit');
    state.player.sitting = { standX: 0, standY: 0, soaking: false };
    expect(actionLabel(state)).toBe('Stand');
    state.player.sitting = { standX: 0, standY: 0, soaking: true };
    expect(actionLabel(state)).toBe('Get out');
    state.player.sitting = null;
    state.dialog = { pages: ['one', 'two'], page: 0 };
    expect(actionLabel(state)).toBe('Next');
    state.dialog.page = 1;
    expect(actionLabel(state)).toBe('Close');
  });

  it('picks a ripe apple in autumn, and only looks at the tree otherwise', () => {
    const orchard = createGameState(world, ISLAND_CONFIG);
    const object = { id: 0, kind: 'tree_apple', x: 1, y: 1 } as const;
    orchard.interactTarget = { kind: 'object', object, pages: ['An apple tree'], apple: true };
    orchard.seasonStart = 'autumn';
    expect(actionLabel(orchard)).toBe('Pick');
    orchard.seasonStart = 'summer';
    expect(actionLabel(orchard)).toBe('Look');
  });

  it('fishes off the dock, and reels in (urgently on a bite)', () => {
    const fishing = createGameState(world, ISLAND_CONFIG);
    fishing.interactTarget = { kind: 'water', tile: { x: 1, y: 1 }, pages: [] };
    expect(actionLabel(fishing)).toBe('Fish');
    fishing.fishing.line = { phase: 'waiting', seconds: 3, age: 0 };
    expect(actionLabel(fishing)).toBe('Reel in');
    fishing.fishing.line.phase = 'bite';
    expect(actionLabel(fishing)).toBe('Reel in!');
  });
});
