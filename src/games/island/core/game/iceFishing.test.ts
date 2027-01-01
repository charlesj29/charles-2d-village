import { describe, expect, it } from 'vitest';
import { createRng } from '@/shared/engine/random';
import { ISLAND_CONFIG, type IslandConfig } from '../config';
import { anglerOnYourCatch, biteLabel, FISH, FISH_IDS } from '../content/fish';
import { bitingNow, chooseCatch } from '../systems/fishing';
import { makeTestWorld, TEST_TILE } from '../systems/testWorld';
import { noticePages } from '../content/notices';
import { noticesNow } from '../systems/noticeBoard';
import { createGameState, noticeFacts, stepGame, type GameState } from './gameState';

const STEP = 1 / 60;
const DRY: IslandConfig = {
  ...ISLAND_CONFIG,
  weather: { ...ISLAND_CONFIG.weather, startChance: 0, rainingOnArrival: 0 },
};

// Grass on the left, a lake on the right: its edge shallow (l), its middle deep (L).
const ROWS = [',,,,,,,,,,', ',,llllllll', ',,lLLLLLLl', ',,lLLLLLLl', ',,llllllll', ',,,,,,,,,,'];
const ICE_FISH = FISH_IDS.filter((id) => FISH[id].throughIce);

/** Standing at tile (x, 2), facing `facing`, in `season`. */
function standing(
  x: number,
  facing: GameState['player']['facing'],
  season: GameState['seasonStart'] = 'winter',
): GameState {
  const state = createGameState(makeTestWorld(ROWS), DRY);
  state.seasonStart = season;
  state.timeOfDay = 0.5;
  Object.assign(state.player, {
    x: (x + 0.5) * TEST_TILE,
    y: 2.5 * TEST_TILE,
    previousX: (x + 0.5) * TEST_TILE,
    previousY: 2.5 * TEST_TILE,
    facing,
  });
  stepGame(state, STEP, DRY);
  return state;
}

const press = (state: GameState): void => {
  state.input.presses.push('interact');
  stepGame(state, STEP, DRY);
};

describe('fishing through the ice', () => {
  it('out on the frozen lake, stopped, facing deep ice: Space cuts a hole and the line goes in', () => {
    const state = standing(4, 'right');
    expect(state.lakeIce.frozen).toBe(true);
    expect(state.interactTarget?.kind).toBe('water');
    press(state);
    expect(state.fishing.line?.phase).toBe('waiting');
    // A bite, struck in time: something from under the ice.
    for (let i = 0; i < 60 / STEP && state.fishing.line?.phase !== 'bite'; i++) {
      stepGame(state, STEP, DRY);
    }
    press(state);
    const landed = state.fishing.landed;
    expect(landed).not.toBeNull();
    if (landed) expect(bitingNow('winter', false, true)).toContain(landed);
  });

  it('not while still gliding, not facing the shallows or the bank, not with no ice beyond', () => {
    const gliding = standing(4, 'right');
    if (gliding.player.skate) gliding.player.skate.vx = 30;
    stepGame(gliding, STEP, DRY);
    expect(gliding.interactTarget).toBeNull();
    // Facing the shallow edge (row 1 is shallow ice).
    expect(standing(4, 'up').interactTarget).toBeNull();
    // Deep ice in front, but the shallows and then the bank just beyond: too near the edge.
    expect(standing(7, 'right').interactTarget?.kind).toBe('water');
    expect(standing(8, 'right').interactTarget).toBeNull();
  });

  it('only while the lake is frozen', () => {
    expect(standing(1, 'right', 'summer').interactTarget?.kind).not.toBe('water');
  });

  it('brings up winter fish, and two that only come up through the ice', () => {
    expect(ICE_FISH).toHaveLength(2);
    for (const season of ['spring', 'summer', 'autumn', 'winter'] as const) {
      for (const night of [false, true]) {
        for (const id of ICE_FISH) expect(bitingNow(season, night)).not.toContain(id);
      }
    }
    const rng = createRng(7);
    const byDay = new Set(
      Array.from({ length: 300 }, () => chooseCatch(rng, 'winter', false, true)),
    );
    const atNight = new Set(
      Array.from({ length: 300 }, () => chooseCatch(rng, 'winter', true, true)),
    );
    expect(byDay.has('char')).toBe(true);
    expect(atNight.has('burbot')).toBe(true);
    expect(byDay.has('carp')).toBe(false);
  });

  it('the journal, the angler and the notice board say so', () => {
    expect(biteLabel(FISH.burbot)).toBe('Winter, at night, through the ice');
    expect(anglerOnYourCatch('char')).toContain('through the ice');
    expect(anglerOnYourCatch('pike')).toContain('off the dock');
    const board = (state: GameState): string =>
      noticePages(noticesNow(noticeFacts(state, DRY), DRY)).join(' ');
    expect(board(standing(4, 'right'))).toContain('Biting through the ice today');
    expect(board(standing(1, 'right', 'summer'))).toContain('Biting at the dock today');
  });
});
