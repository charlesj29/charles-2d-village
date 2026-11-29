import { describe, expect, it } from 'vitest';
import { pressKey, releaseKey } from '@/shared/engine/input';
import { createRng } from '@/shared/engine/random';
import { ISLAND_CONFIG } from '../config';
import type { Direction } from '../entities/player';
import { createGameState, stepGame, tapAt, type GameState } from '../game/gameState';
import { PLAYER_FRAMES, playerFrameIndex } from './animation';
import { ISLAND_KEY_BINDINGS } from './controls';
import { sitOn } from './seat';
import {
  cloudsAt,
  constellationAt,
  CONSTELLATIONS,
  createStars,
  shootingStarAt,
  skyLook,
} from './sky';
import { makeTestWorld, TEST_TILE } from './testWorld';

const STEP = 1 / 60;
const SETTINGS = ISLAND_CONFIG.stargazing;
/** A meadow with the lookout at (2, 2)–(6, 4): its steps come down to (4, 5), the sea is to the left. */
const world = makeTestWorld(
  Array.from({ length: 9 }, () => ',,,,,,,,,,,,'),
  [{ kind: 'lookout_left', x: 2, y: 2 }],
);

function wait(state: GameState, seconds: number): void {
  for (let i = 0; i < seconds / STEP; i++) stepGame(state, STEP, ISLAND_CONFIG);
}

function press(state: GameState, code: string): void {
  pressKey(state.input, ISLAND_KEY_BINDINGS, code);
  stepGame(state, STEP, ISLAND_CONFIG);
  releaseKey(state.input, ISLAND_KEY_BINDINGS, code);
}

/** Standing at a tile, facing some way. */
function at(column: number, row: number, facing: Direction, place = world): GameState {
  const state = createGameState(place, ISLAND_CONFIG);
  const x = (column + 0.5) * TEST_TILE;
  const y = (row + 0.5) * TEST_TILE;
  Object.assign(state.player, { x, y, previousX: x, previousY: y, facing });
  stepGame(state, STEP, ISLAND_CONFIG);
  return state;
}

/** At the foot of the steps. */
const atTheSteps = (): GameState => at(4, 5, 'up');

/** Up the steps, and standing on the deck. */
function onTop(): { state: GameState; stood: { x: number; y: number } } {
  const state = atTheSteps();
  const stood = { x: state.player.x, y: state.player.y };
  press(state, 'Space');
  for (let i = 0; i < 600 && state.player.sitting?.climb?.onTop !== true; i++) {
    stepGame(state, STEP, ISLAND_CONFIG);
  }
  return { state, stood };
}

describe('the lookout', () => {
  it('answers only at its steps', () => {
    expect(atTheSteps().interactTarget).toMatchObject({ kind: 'object', sit: true });
    for (const column of [2, 3, 5, 6]) expect(at(column, 5, 'up').interactTarget).toBeNull();
    expect(at(7, 3, 'left').interactTarget).toBeNull();
    expect(at(1, 3, 'right').interactTarget).toBeNull();
  });

  it('Space walks up the steps (no jumps), then stands on top, looking out', () => {
    const state = atTheSteps();
    press(state, 'Space');
    expect(state.player.sitting?.climb?.onTop).toBe(false);
    let steps = 0;
    let last = { x: state.player.x, y: state.player.y };
    while (state.player.sitting?.climb?.onTop !== true && steps < 600) {
      stepGame(state, STEP, ISLAND_CONFIG);
      steps++;
      // No jumps on the way.
      expect(Math.hypot(state.player.x - last.x, state.player.y - last.y)).toBeLessThan(3);
      last = { x: state.player.x, y: state.player.y };
      if (steps === 20) {
        expect(state.player.moving).toBe(true);
        expect(playerFrameIndex(state.player, ISLAND_CONFIG.player)).not.toBe(PLAYER_FRAMES.sit);
      }
    }
    // A few seconds' walk.
    expect(steps * STEP).toBeGreaterThan(0.5);
    expect(steps * STEP).toBeLessThan(5);
    expect(state.player.moving).toBe(false);
    expect(state.player.facing).toBe('left');
    expect(Math.abs(state.player.x - 4.5 * TEST_TILE)).toBeLessThan(2);
    wait(state, 30);
    expect(state.player.sitting?.climb?.onTop).toBe(true);
    expect(playerFrameIndex(state.player, ISLAND_CONFIG.player)).not.toBe(PLAYER_FRAMES.sit);
  });

  it.each([
    ['lookout_left', 'left'],
    ['lookout_up', 'up'],
    ['lookout_right', 'right'],
  ] as const)('%s: straight up, never slanting, then facing the sea', (kind, sea) => {
    const place = makeTestWorld(
      Array.from({ length: 9 }, () => ',,,,,,,,,,,,'),
      [{ kind, x: 2, y: 2 }],
    );
    const state = at(4, 5, 'up', place);
    // (Standing a little off the middle of the tile.)
    Object.assign(state.player, { x: state.player.x + 2, y: state.player.y + 2 });
    stepGame(state, STEP, ISLAND_CONFIG);
    press(state, 'Space');
    let last = { x: state.player.x, y: state.player.y };
    let slanted = 0;
    for (let i = 0; i < 600 && state.player.sitting?.climb?.onTop !== true; i++) {
      stepGame(state, STEP, ISLAND_CONFIG);
      const dx = Math.abs(state.player.x - last.x);
      const dy = Math.abs(state.player.y - last.y);
      if (dx > 0.01 && dy > 0.01) slanted++;
      last = { x: state.player.x, y: state.player.y };
    }
    expect(state.player.sitting?.climb?.onTop).toBe(true);
    expect(state.player.facing).toBe(sea);
    // (The one step that turns the corner may touch both.)
    expect(slanted).toBeLessThanOrEqual(1);
  });

  it('keys and taps on the way up wait until the top', () => {
    const state = atTheSteps();
    press(state, 'Space');
    wait(state, 0.3);
    press(state, 'Space');
    tapAt(state, { x: 0, y: 0 }, ISLAND_CONFIG);
    press(state, 'ArrowLeft');
    expect(state.player.sitting?.climb?.onTop).toBe(false);
  });

  it('is climbed by one at a time', () => {
    const { state } = onTop();
    const lookout = world.objects[0];
    if (!lookout) throw new Error('no lookout');
    const other = { ...state.player, sitting: null };
    expect(sitOn(other, lookout, TEST_TILE, [state.player])).toBe(false);
  });

  it('on top, the view fades up to the sky after a moment; coming down, back at the foot', () => {
    const { state, stood } = onTop();
    expect(state.sky.amount).toBe(0);
    wait(state, SETTINGS.lookSeconds * 0.8);
    expect(state.sky.amount).toBe(0);
    wait(state, SETTINGS.lookSeconds + SETTINGS.fadeInSeconds);
    expect(state.sky.amount).toBe(1);
    press(state, 'Space');
    expect(state.player.sitting).toBeNull();
    expect({ x: state.player.x, y: state.player.y }).toEqual(stood);
    wait(state, SETTINGS.fadeOutSeconds * 0.5);
    expect(state.sky.amount).toBeGreaterThan(0);
    expect(state.sky.amount).toBeLessThan(1);
    wait(state, SETTINGS.fadeOutSeconds);
    expect(state.sky.amount).toBe(0);
  });

  it('a step, a tap or the joystick comes down too (not a key still held from before)', () => {
    const { state } = onTop();
    pressKey(state.input, ISLAND_KEY_BINDINGS, 'ArrowUp');
    wait(state, 0.3);
    expect(state.player.sitting).not.toBeNull();
    releaseKey(state.input, ISLAND_KEY_BINDINGS, 'ArrowUp');
    wait(state, 3);
    press(state, 'ArrowLeft');
    expect(state.player.sitting).toBeNull();

    const tapped = onTop().state;
    wait(tapped, 3);
    tapAt(tapped, { x: 0, y: 0 }, ISLAND_CONFIG);
    expect(tapped.player.sitting).toBeNull();

    const dragged = onTop().state;
    wait(dragged, 3);
    dragged.stick = { dx: 1, dy: 0, run: false, facing: 'right' };
    stepGame(dragged, STEP, ISLAND_CONFIG);
    expect(dragged.player.sitting).toBeNull();
  });

  it('a tap on it walks to the steps and climbs', () => {
    const state = createGameState(world, ISLAND_CONFIG);
    Object.assign(state.player, { x: 2.5 * TEST_TILE, y: 7.5 * TEST_TILE });
    tapAt(state, { x: 4.5 * TEST_TILE, y: 4.5 * TEST_TILE }, ISLAND_CONFIG);
    wait(state, 6);
    expect(state.player.sitting?.climb).toBeDefined();
  });

  it('the ambient tour never starts while up there', () => {
    const { state } = onTop();
    wait(state, ISLAND_CONFIG.tour.idleSeconds + 5);
    expect(state.tour).toBeNull();
  });
});

describe('the sky overhead', () => {
  it('is full of stars at night, blue with clouds by day, warm at dawn and dusk, grey in rain', () => {
    const night = skyLook(0, 0);
    expect(night).toMatchObject({ stars: 1, clouds: 0 });
    const day = skyLook(0.5, 0);
    expect(day).toMatchObject({ stars: 0, clouds: 1 });
    expect(day.top[2]).toBeGreaterThan(day.top[0]);
    for (const time of [0.26, 0.76]) {
      const { bottom } = skyLook(time, 0);
      expect(bottom[0]).toBeGreaterThan(bottom[2]);
    }
    expect(skyLook(0, 1).stars).toBe(0);
    const wet = skyLook(0.5, 1);
    expect(Math.abs(wet.top[0] - wet.top[2])).toBeLessThan(60);
  });

  it('changes smoothly all day (no jumps)', () => {
    for (let i = 0; i < 1000; i++) {
      const a = skyLook(i / 1000, 0);
      const b = skyLook((i + 1) / 1000, 0);
      for (const c of [0, 1, 2] as const) {
        expect(Math.abs(a.top[c] - b.top[c])).toBeLessThan(8);
        expect(Math.abs(a.bottom[c] - b.bottom[c])).toBeLessThan(8);
      }
      expect(Math.abs(a.stars - b.stars)).toBeLessThan(0.05);
    }
  });

  it('has the same stars for the same island, all within the view', () => {
    const stars = createStars(createRng(7), 50);
    expect(createStars(createRng(7), 50)).toEqual(stars);
    for (const s of stars) {
      expect(s.x >= 0 && s.x < 1 && s.y >= 0 && s.y < 1).toBe(true);
    }
  });

  it('draws the constellations one after another, each fading in, joined up, and away', () => {
    const every = 10;
    expect(constellationAt(0.5, every)).toBeNull();
    const early = constellationAt(3, every);
    const late = constellationAt(7, every);
    expect(early?.constellation).toBe(CONSTELLATIONS[0]);
    expect(early?.drawn ?? 0).toBeLessThan(late?.drawn ?? 0);
    expect(late?.drawn).toBe(CONSTELLATIONS[0]?.lines.length);
    expect(constellationAt(9.99, every)?.opacity ?? 1).toBeLessThan(0.05);
    expect(constellationAt(every + 5, every)?.constellation).toBe(CONSTELLATIONS[1]);
    for (const c of CONSTELLATIONS) {
      for (const [a, b] of c.lines) {
        expect(c.stars[a], c.name).toBeDefined();
        expect(c.stars[b], c.name).toBeDefined();
      }
    }
  });

  it('has a shooting star every few seconds, and clouds that drift and come round again', () => {
    let seen = 0;
    let before = false;
    for (let t = 0; t < 70; t += 0.05) {
      const now = shootingStarAt(t, SETTINGS) !== null;
      if (now && !before) seen++;
      before = now;
    }
    expect(seen).toBeGreaterThanOrEqual(8);
    const a = cloudsAt(0, SETTINGS);
    const b = cloudsAt(5, SETTINGS);
    expect(a).toHaveLength(SETTINGS.clouds);
    expect(b.some((c, i) => c.x !== a[i]?.x)).toBe(true);
    for (const c of cloudsAt(12345, SETTINGS)) expect(c.x >= -0.3 && c.x <= 1.3).toBe(true);
  });
});
