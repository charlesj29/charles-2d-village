import { describe, expect, it } from 'vitest';
import { pressKey, releaseKey } from '@/shared/engine/input';
import { ISLAND_CONFIG, type IslandConfig } from '../config';
import { SITTING_TOGETHER } from '../content/cottage';
import { GOSSIP } from '../content/gossip';
import { ACTIVITY_GREETINGS } from '../content/guidance';
import { NOTICE_PAGE_MAX } from '../content/notices';
import { generateValidWorld } from '../generation/testUtils';
import { ISLAND_KEY_BINDINGS } from '../systems/controls';
import { isPicnicking, PICNICKERS } from '../systems/picnic';
import { createGameState, stepGame, tapAt, type GameState } from './gameState';
import { picnicNow } from './picnicDay';

const STEP = 1 / 60;
const TILE = ISLAND_CONFIG.map.tileSizePx;
const DRY: IslandConfig = {
  ...ISLAND_CONFIG,
  weather: { ...ISLAND_CONFIG.weather, startChance: 0, stopChance: 0, rainingOnArrival: 0 },
};
const HOME = ISLAND_CONFIG.generation.authoringSeed;
/** Before anyone sets out, and once they all sit. */
const EARLY = 0.45;
const ALL_THERE = 0.685;

/** Seconds of rain before the village takes it for a shower. */
const RAIN_NOTICED = 8;

type Season = GameState['seasonStart'];

/** A day whose evening is at the well or the festival (1), or round the campfire (0). */
function afternoon(seed: number, season: Season = 'spring', day = 1): GameState {
  const state = createGameState(generateValidWorld(seed), DRY, 7);
  Object.assign(state, { seasonStart: season, timeOfDay: EARLY, day });
  return state;
}

const run = (state: GameState, seconds: number): void => {
  for (let i = 0; i < seconds / STEP; i++) stepGame(state, STEP, DRY);
};
function until(state: GameState, time: number): void {
  while (state.timeOfDay < time) stepGame(state, STEP, DRY);
}

function press(state: GameState): void {
  pressKey(state.input, ISLAND_KEY_BINDINGS, 'Space');
  stepGame(state, STEP, DRY);
  releaseKey(state.input, ISLAND_KEY_BINDINGS, 'Space');
}

const sitting = (state: GameState): number => state.villagers.filter(isPicnicking).length;

/** Just above your place, looking at it. */
function comeOver(state: GameState): void {
  const yours = state.picnic?.yours;
  if (!yours) throw new Error('no picnic');
  const at = { x: (yours.x + 0.5) * TILE, y: (yours.y - 0.5) * TILE };
  Object.assign(state.player, { ...at, previousX: at.x, previousY: at.y, facing: 'down' });
  stepGame(state, STEP, DRY);
}

describe('the spring picnic', () => {
  it.each([HOME, 1, 46])(
    'on a dry spring afternoon they all sit down to it, and go before the evening (seed %i)',
    (seed) => {
      const state = afternoon(seed);
      expect(picnicNow(state, DRY)).toBeNull();
      until(state, ALL_THERE);
      expect(sitting(state)).toBe(PICNICKERS.length);
      expect(state.villagers.some((v) => v.activity === 'tea')).toBe(false);
      until(state, DRY.picnic.to + 0.001);
      expect(picnicNow(state, DRY)).toBeNull();
    },
  );

  it('breaks up sooner when there is a campfire to walk to', () => {
    const state = afternoon(HOME, 'spring', 0);
    until(state, DRY.picnic.toBeforeCampfire - 0.002);
    expect(sitting(state)).toBe(PICNICKERS.length);
    until(state, DRY.picnic.toBeforeCampfire + 0.001);
    expect(sitting(state)).toBe(0);
  });

  it.each(['summer', 'autumn', 'winter'] as const)('there is none in %s', (season) => {
    const state = afternoon(HOME, season);
    until(state, ALL_THERE);
    expect(state.villagers.some((v) => v.activity === 'picnic')).toBe(false);
  });

  it('rain sends them home', () => {
    const state = afternoon(HOME);
    until(state, ALL_THERE);
    state.weather.raining = true;
    run(state, RAIN_NOTICED);
    expect(sitting(state)).toBe(0);
    expect(picnicNow(state, DRY)).toBeNull();
  });

  it('you sit down with them, they talk, and you keep the blanket till you get up', () => {
    const state = afternoon(HOME);
    until(state, 0.6);
    // (Still here: or the idle tour starts, and takes the next press for a "wake up".)
    press(state);
    until(state, 0.66);
    comeOver(state);
    expect(state.interactTarget?.kind).toBe('picnic');
    press(state);
    expect(state.player.sitting?.onGround).toBe(true);
    expect(state.player.facing).toBe('down');
    run(state, DRY.company.firstAfterSeconds + 1);
    expect(SITTING_TOGETHER.picnic.day).toContain(state.dialog?.pages[0]);
    expect(state.moments.seen.has('picnic')).toBe(true);
    press(state);
    until(state, DRY.picnic.to + 0.005);
    expect(sitting(state)).toBe(0);
    expect(picnicNow(state, DRY)).not.toBeNull();
    // (They may have said something more meanwhile.)
    state.dialog = null;
    press(state);
    expect(state.player.sitting).toBeNull();
    expect(picnicNow(state, DRY)).toBeNull();
  });

  it('a tap on the blanket walks over and sits down', () => {
    const state = afternoon(HOME);
    until(state, 0.66);
    comeOver(state);
    state.player.y = state.player.previousY = state.player.y - TILE;
    const yours = state.picnic?.yours ?? { x: 0, y: 0 };
    tapAt(state, { x: (yours.x + 0.5) * TILE, y: (yours.y + 0.5) * TILE }, DRY);
    run(state, 3);
    expect(state.player.sitting?.onGround).toBe(true);
  });

  it('its words fit their boxes', () => {
    const { day, night } = SITTING_TOGETHER.picnic;
    const words = [...day, ...night, GOSSIP.picnic, ACTIVITY_GREETINGS.picnic ?? ''];
    for (const line of words) expect(line.length).toBeLessThanOrEqual(NOTICE_PAGE_MAX);
  });
});
