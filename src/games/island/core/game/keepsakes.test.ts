import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG } from '../config';
import { FISH_IDS } from '../content/fish';
import { BOWL_APPLES, KEEPSAKES_BARE, plaqueLine } from '../content/keepsakes';
import { MOMENT_IDS } from '../content/moments';
import { SHORE_FIND_IDS } from '../content/shore';
import { generateValidWorld } from '../generation/testUtils';
import { OBJECT_REGISTRY } from '../world/objects';
import { createGameState, stepGame, type GameState } from './gameState';

const STEP = 1 / 30;
const TILE = ISLAND_CONFIG.map.tileSizePx;
const island = generateValidWorld(46);

function atHome(): GameState {
  const state = createGameState(island, ISLAND_CONFIG);
  const cottage = state.maps.get('cottage');
  if (!cottage) throw new Error('no cottage');
  Object.assign(state, { world: cottage, mapId: 'cottage', timeOfDay: 0.5, day: 0 });
  return state;
}

/** Walks up to a keepsake, presses Space and reads it. */
function read(state: GameState, kind: string): string {
  state.dialog = null;
  const thing = state.world.objects.find((o) => o.kind === kind);
  if (!thing) throw new Error(`no ${kind}`);
  Object.assign(state.player, {
    x: (thing.x + 0.5) * TILE,
    y: (thing.y + 1.5) * TILE,
    facing: 'up',
  });
  stepGame(state, STEP, ISLAND_CONFIG);
  state.input.presses.push('interact');
  stepGame(state, STEP, ISLAND_CONFIG);
  const dialog = state.dialog as GameState['dialog'];
  return dialog?.pages.join(' ') ?? '';
}

describe('the cottage keepsakes', () => {
  it('bare, each says what it is waiting for', () => {
    const state = atHome();
    expect(read(state, 'fish_plaque')).toBe(KEEPSAKES_BARE.plaque);
    expect(read(state, 'photo_board')).toBe(KEEPSAKES_BARE.photos);
    expect(read(state, 'shell_case')).toBe(KEEPSAKES_BARE.shells);
    expect(read(state, 'side_table')).toBe(KEEPSAKES_BARE.apples);
  });

  it('the plaque is for the best you have caught', () => {
    const state = atHome();
    state.fishing.caught.set('boot', 4);
    expect(read(state, 'fish_plaque')).toBe(plaqueLine('boot'));
    state.fishing.caught.set('perch', 1);
    expect(read(state, 'fish_plaque')).toContain('a perch');
    state.fishing.caught.set('goldenCarp', 1);
    state.fishing.caught.set('roach', 9);
    expect(read(state, 'fish_plaque')).toBe(plaqueLine('goldenCarp'));
    expect(new Set(FISH_IDS.map(plaqueLine)).size).toBe(FISH_IDS.length);
  });

  it('the board and the case count what is in them, until they are full', () => {
    const state = atHome();
    state.moments.seen.set('kite', 3);
    state.shore.found.set('whelk', 2);
    expect(read(state, 'photo_board')).toContain(`1 of ${String(MOMENT_IDS.length)}`);
    expect(read(state, 'shell_case')).toContain(`1 of ${String(SHORE_FIND_IDS.length)}`);
    MOMENT_IDS.forEach((id) => state.moments.seen.set(id, 1));
    SHORE_FIND_IDS.forEach((id) => state.shore.found.set(id, 1));
    expect(read(state, 'photo_board')).toContain('Every picture');
    expect(read(state, 'shell_case')).toContain('every square');
  });

  it('the bowl fills with the apples you pick', () => {
    const state = atHome();
    const lines = [1, 2, BOWL_APPLES, BOWL_APPLES + 20].map((picked) => {
      state.orchard.picked = picked;
      return read(state, 'side_table');
    });
    expect(lines[0]).toContain('One apple');
    expect(lines[2]).toContain('heaped');
    expect(lines[3]).toBe(lines[2]);
    expect(new Set(lines).size).toBe(3);
  });

  it('stands only in the cottage', () => {
    const state = atHome();
    for (const [id, world] of state.maps) {
      const kept = world.objects.filter((o) => OBJECT_REGISTRY[o.kind].spriteKey === 'photo_board');
      expect(kept.length, id).toBe(id === 'cottage' ? 1 : 0);
    }
  });
});
