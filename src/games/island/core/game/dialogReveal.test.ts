import { beforeEach, describe, expect, it } from 'vitest';
import { releaseKey, pressKey } from '@/shared/engine/input';
import { ISLAND_CONFIG } from '../config';
import { ISLAND_KEY_BINDINGS } from '../systems/controls';
import { lettersOut } from '../systems/dialogReveal';
import type { Dialog } from '../systems/interaction';
import { loadBakedIsland } from '../world/bakedIsland';
import { createGameState, setLettersPerSecond, stepGame, tapAt, type GameState } from './gameState';

const STEP = 1 / 60;
const WORDS = 'Morning! The bread is still warm.';
let game: GameState;
const open = (dialog: Dialog): Dialog => (game.dialog = dialog);
const run = (seconds: number): void => {
  for (let t = 0; t < seconds; t += STEP) stepGame(game, STEP, ISLAND_CONFIG);
};
const press = (): void => {
  pressKey(game.input, ISLAND_KEY_BINDINGS, 'Space');
  releaseKey(game.input, ISLAND_KEY_BINDINGS, 'Space');
  run(STEP);
};

describe('messages appearing letter by letter', () => {
  beforeEach(() => {
    game = createGameState(loadBakedIsland(), ISLAND_CONFIG, 1);
    setLettersPerSecond(game, 20);
  });

  it('lets the letters out at its pace, and then the whole page', () => {
    const dialog = open({ pages: [WORDS], page: 0 });
    run(0.5);
    const out = lettersOut(game.reveal, dialog);
    expect(out).toBeGreaterThan(7);
    expect(out).toBeLessThan(13);
    run(2);
    expect(lettersOut(game.reveal, dialog)).toBe(Infinity);
  });

  it('shows the rest on the first press and turns the page on the next', () => {
    const dialog = open({ pages: [WORDS, WORDS], page: 0 });
    run(0.2);
    press();
    expect(dialog.page).toBe(0);
    expect(lettersOut(game.reveal, dialog)).toBe(Infinity);
    press();
    expect(dialog.page).toBe(1);
    expect(lettersOut(game.reveal, dialog)).toBeLessThan(3);
    press();
    expect(game.dialog).toBe(dialog);
    press();
    expect(game.dialog).toBeNull();
  });

  it('takes a tap the same way', () => {
    const dialog = open({ pages: [WORDS], page: 0 });
    run(0.2);
    tapAt(game, game.player, ISLAND_CONFIG);
    expect(game.dialog).toBe(dialog);
    tapAt(game, game.player, ISLAND_CONFIG);
    expect(game.dialog).toBeNull();
  });

  it('is there at once on a signpost, and with reduced motion', () => {
    const sign = open({ pages: [WORDS], page: 0, from: { kind: 'sign' } });
    run(STEP);
    expect(lettersOut(game.reveal, sign)).toBe(Infinity);
    setLettersPerSecond(game, null);
    const plain = open({ pages: [WORDS], page: 0 });
    expect(lettersOut(game.reveal, plain)).toBe(Infinity);
  });
});
