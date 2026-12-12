import { beforeAll, describe, expect, it } from 'vitest';
import { ISLAND_CONFIG, type IslandConfig } from '../config';
import { NOTICE_PAGE_MAX } from '../content/notices';
import { FOX_SNIFFED } from '../content/gossip';
import { generateValidWorld } from '../generation/testUtils';
import { printAge } from '../systems/foxTracks';
import { takesPrints } from '../world/snowGround';
import type { World } from '../world/world';
import { createGameState, stepGame, type GameState } from './gameState';

const STEP = 1 / 60;
const TILE = ISLAND_CONFIG.map.tileSizePx;
/** Dry, and the fox as soon as it may. */
const FOXY: IslandConfig = {
  ...ISLAND_CONFIG,
  weather: { ...ISLAND_CONFIG.weather, startChance: 0, rainingOnArrival: 0 },
  fox: { ...ISLAND_CONFIG.fox, chance: 1 },
};
const { tracks: SETTINGS } = FOXY.fox;
let world: World;
beforeAll(() => {
  world = generateValidWorld(ISLAND_CONFIG.generation.authoringSeed);
});

/** Late on the first evening of a season (deep in it: the last of its days is already blending). */
function evening(season: 'winter' | 'summer'): GameState {
  const state = createGameState(world, FOXY, 7);
  state.seasonStart = season;
  Object.assign(state, { day: 0, timeOfDay: 0.89 });
  return state;
}

function run(state: GameState, seconds: number, snowing = false): void {
  for (let i = 0; i < seconds / STEP; i++) {
    if (snowing) Object.assign(state.weather, { raining: true, intensity: 1 });
    stepGame(state, STEP, FOXY);
  }
}

describe('signs of the fox', () => {
  it('leaves a trail of paw prints on the snow, still there in the morning', () => {
    const state = evening('winter');
    run(state, 130); // (well past dawn)
    const { prints } = state.foxTracks;
    expect(state.fox.visit).toBeNull();
    expect(state.timeOfDay).toBeLessThan(0.5);
    expect(prints.length).toBeGreaterThan(20);
    expect(prints.length).toBeLessThanOrEqual(SETTINGS.max);
    for (const { x, y } of prints) expect(takesPrints(world, x, y - 1, TILE)).toBe(true);
    const ages = prints.map((print) => printAge(state.foxTracks, print));
    expect(Math.max(...ages)).toBeLessThan(SETTINGS.fadeSeconds);
    expect([...ages].sort((a, b) => b - a)).toEqual(ages); // (oldest first)
  });

  it('new snow fills the prints in', () => {
    const state = evening('winter');
    run(state, 130);
    expect(state.foxTracks.prints.length).toBeGreaterThan(0);
    run(state, SETTINGS.fadeSeconds / SETTINGS.snowingFadeFactor + 1, true);
    expect(state.foxTracks.prints).toEqual([]);
  });

  it('leaves none without snow, but the village still knows it was about', () => {
    const state = evening('summer');
    expect(state.foxTracks.news).toBeNull();
    run(state, 130);
    expect(state.foxTracks.prints).toEqual([]);
    expect(state.day).toBe(1);
    expect(state.foxTracks.news?.morning).toBe(1);
  });

  it('names only a thing it really stopped to sniff at', () => {
    const state = evening('winter');
    // (The bakery or the well on every visit.)
    const config = { ...FOXY, fox: { ...FOXY.fox, sniffChance: 1 } };
    for (let i = 0; i < 130 / STEP && !state.foxTracks.news?.sniffedAt; i++) {
      stepGame(state, STEP, config);
    }
    const { visit } = state.fox;
    if (!visit) throw new Error('no fox at the sniffing');
    const tile = Math.floor(visit.y / TILE) * world.width + Math.floor(visit.x / TILE);
    expect(visit.pause?.kind).toBe('sniff');
    expect(state.foxPlaces.sniffs.get(tile)).toBe(state.foxTracks.news?.sniffedAt);
  });

  it('keeps each piece of news to a page', () => {
    for (const line of Object.values(FOX_SNIFFED)) {
      expect(line.length).toBeLessThanOrEqual(NOTICE_PAGE_MAX);
    }
  });
});
