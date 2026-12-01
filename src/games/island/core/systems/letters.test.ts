import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG, type IslandConfig } from '../config';
import { LETTER_FOR_YOU, LETTER_WAITING, LETTERS } from '../content/letters';
import { createGameState, stepGame, type GameState } from '../game/gameState';
import { generateValidWorld } from '../generation/testUtils';
import { takeLetter, waitingLetter, type PostState } from './post';

const STEP = 1 / 30;
const TILE = ISLAND_CONFIG.map.tileSizePx;
/** The clock stands still and no shower comes by itself. */
const STILL: IslandConfig = {
  ...ISLAND_CONFIG,
  dayNight: { ...ISLAND_CONFIG.dayNight, dayLengthSeconds: 1e9 },
  weather: { ...ISLAND_CONFIG.weather, startChance: 0, rainingOnArrival: 0 },
};

function postOf(state: GameState): PostState {
  if (!state.post) throw new Error('no post');
  return state.post;
}

function wait(state: GameState, seconds: number): void {
  for (let i = 0; i < seconds / STEP; i++) stepGame(state, STEP, STILL);
}

describe('letters in the cottage mailbox', () => {
  it('the postman leaves one; looking in reads it, then the mailbox is empty until the next day', () => {
    const state = createGameState(generateValidWorld(46), STILL);
    const post = postOf(state);
    const mailbox = state.world.objects.find((o) => o.kind === 'mailbox');
    const spot = post.stops[0]?.spots[0];
    if (!mailbox || !spot) throw new Error('no mailbox');
    Object.assign(state, { mapId: 'cottage', timeOfDay: 0.3 });
    expect(post.letterWaiting).toBe(false);
    for (let i = 0; i < 100 && !post.letterWaiting; i++) wait(state, 1);
    expect(post.letterWaiting).toBe(true);
    wait(state, 10); // (he goes on his way)
    // You look in, from where he stood.
    const look = (): readonly string[] => {
      Object.assign(state, { mapId: 'island' });
      Object.assign(state.player, {
        x: (spot.goal.x + 0.5) * TILE,
        y: (spot.goal.y + 0.5) * TILE,
        facing: spot.facing,
      });
      wait(state, STEP);
      state.input.presses.push('interact');
      wait(state, STEP);
      const pages = state.dialog?.pages ?? [];
      state.dialog = null;
      return pages;
    };
    expect(look()[0]).toBe(LETTER_FOR_YOU);
    expect(post.letterWaiting).toBe(false);
    expect(look()).toEqual(["It's empty."]);
    // The next day brings the next letter.
    Object.assign(state, { mapId: 'cottage', day: 1 });
    for (let i = 0; i < 200 && !post.letterWaiting; i++) wait(state, 1);
    const [, second] = LETTERS;
    expect(waitingLetter(post, mailbox, state.landmarks.studio)).toHaveLength(
      1 + (second?.length ?? 0),
    );
  });

  it('a letter not read yet waits, whatever comes after; they take turns', () => {
    const state = createGameState(generateValidWorld(46), STILL);
    const post = postOf(state);
    const read: string[] = [];
    for (let day = 0; day < LETTERS.length + 1; day++) {
      post.letterWaiting = true;
      const before = waitingLetter(post, { x: 0, y: 0 }, { x: 10, y: 0 });
      post.letterWaiting = true;
      expect(waitingLetter(post, { x: 0, y: 0 }, { x: 10, y: 0 })).toEqual(before);
      read.push(before?.join(' ') ?? '');
      takeLetter(post);
      expect(waitingLetter(post, { x: 0, y: 0 }, { x: 10, y: 0 })).toBeNull();
    }
    expect(new Set(read).size).toBe(LETTERS.length);
    expect(read.at(-1)).toBe(read[0]);
  });

  it('says which way the workspace is, in short neutral pages', () => {
    const state = createGameState(generateValidWorld(46), STILL);
    const post = postOf(state);
    for (const letter of LETTERS) {
      post.letterWaiting = true;
      const pages = waitingLetter(post, { x: 0, y: 0 }, { x: 10, y: 0 }) ?? [];
      expect(pages).toHaveLength(1 + letter.length);
      for (const page of pages) {
        expect(page).not.toMatch(/[{}]|\bI\b|Charles|—/);
        expect(page.length).toBeLessThan(120);
      }
      takeLetter(post);
    }
  });

  it('the postman tells you about it', () => {
    const state = createGameState(generateValidWorld(46), STILL);
    const post = postOf(state);
    const postman = state.villagers.find((v) => v.role === 'postman');
    if (!postman) throw new Error('no postman');
    post.letterWaiting = true;
    Object.assign(state, { timeOfDay: 0.3 });
    Object.assign(state.player, { x: postman.x, y: postman.y + 14, facing: 'up' });
    wait(state, STEP);
    expect(state.interactTarget?.kind).toBe('villager');
    const target = state.interactTarget;
    expect(target?.kind === 'villager' && target.pages[0]).toBe(LETTER_WAITING);
  });
});
