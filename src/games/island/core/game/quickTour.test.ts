import { describe, expect, it } from 'vitest';
import { loadWorld } from '../../loadWorld';
import { ISLAND_CONFIG, type IslandConfig } from '../config';
import { TOUR_DONE } from '../content/quickTour';
import type { Villager } from '../entities/villager';
import { OBJECT_REGISTRY } from '../world/objects';
import {
  closePortfolioPanel,
  createGameState,
  playerTile,
  stepGame,
  tapAt,
  type GameState,
} from './gameState';
import { ISLAND_MAP, STUDIO_MAP } from './mapTravel';
import { declineQuickTour, offerQuickTour, skipAhead, startQuickTour } from './quickTour';
import { rememberPlace } from './visitMemory';

const STEP = 1 / 60;
const TILE = ISLAND_CONFIG.map.tileSizePx;
const DRY: IslandConfig = {
  ...ISLAND_CONFIG,
  weather: { ...ISLAND_CONFIG.weather, startChance: 0, rainingOnArrival: 0 },
};

/** A new visit: the home island, or a generated one. */
function arrive(seed?: number, session = 1): GameState {
  const loaded = loadWorld(seed);
  if (!loaded.ok) throw new Error(loaded.title);
  return createGameState(loaded.world, DRY, session);
}
/** Steps until `done`; how long it took (seconds). */
function until(state: GameState, done: () => boolean, most = 30): number {
  let steps = 0;
  while (!done() && steps * STEP < most) {
    stepGame(state, STEP, DRY);
    steps += 1;
  }
  expect(done(), 'in time').toBe(true);
  return steps * STEP;
}
const press = (state: GameState): void => {
  state.input.presses.push('interact');
  stepGame(state, STEP, DRY);
};
function guideOf(state: GameState): Villager {
  const guide = state.quickTour?.guide;
  if (!guide) throw new Error('nobody guides');
  return guide;
}
const away = (state: GameState, who: Villager): number =>
  Math.hypot(who.x - state.player.x, who.y - state.player.y) / TILE;

describe('the quick tour', () => {
  it('on a first visit the keeper stands by you, asks, and everybody waits for the answer', () => {
    const state = arrive();
    offerQuickTour(state, DRY);
    expect(state.quickTour?.phase).toBe('asking');
    const guide = guideOf(state);
    expect(away(state, guide)).toBe(1);
    const before = { x: state.player.x, y: state.player.y };
    state.input.held.push('left');
    for (let i = 0; i < 5 / STEP; i++) stepGame(state, STEP, DRY);
    tapAt(state, { x: 0, y: 0 }, DRY);
    expect(state.autoWalk).toBeNull();
    expect({ x: state.player.x, y: state.player.y }).toEqual(before);
    expect(away(state, guide)).toBe(1);
    // (Closed without an answer: the next visit is still the first.)
    expect(rememberPlace(state, DRY, 'winter')).toBeNull();
  });

  it.each([undefined, 1, 2, 3, 8, 11, 42])(
    'island %s: to the studio, the projects, the contact page, and a last word',
    (seed) => {
      const state = arrive(seed);
      offerQuickTour(state, DRY);
      const guide = guideOf(state);
      startQuickTour(state, DRY);
      let closest = Infinity;
      const walked = until(state, () => {
        if (state.mapId === ISLAND_MAP && state.quickTour?.guide) {
          closest = Math.min(closest, away(state, guide));
        }
        return state.panel !== null;
      });
      // Quick, and nobody trod on anybody's toes.
      expect(walked).toBeLessThan(20);
      expect(closest).toBeGreaterThan(0.7);
      expect(state.mapId).toBe(STUDIO_MAP);
      expect(state.panel).toEqual({ id: 'projects', page: 0 });
      closePortfolioPanel(state);
      until(state, () => state.panel !== null, 6);
      expect(state.panel).toEqual({ id: 'contact', page: 0 });
      closePortfolioPanel(state);
      until(state, () => state.dialog !== null, 1);
      expect(state.dialog?.pages).toEqual([TOUR_DONE]);
      expect(state.quickTour).toBeNull();
      // Out of the door you come out in front of the studio, and the keeper is back to their own day.
      const studio = state.maps
        .get(ISLAND_MAP)
        ?.objects.find((o) => OBJECT_REGISTRY[o.kind].interior === STUDIO_MAP);
      expect(state.returnPoint?.y).toBeGreaterThan(studio?.y ?? Infinity);
      const from = { x: guide.x, y: guide.y };
      until(state, () => Math.hypot(guide.x - from.x, guide.y - from.y) > TILE, 90);
      expect(guide.activity).not.toBe('leave');
    },
  );

  it('Space or a tap skips the walk, then the steps between two pages', () => {
    for (const skip of [press, (state: GameState) => tapAt(state, { x: 0, y: 0 }, DRY)]) {
      const state = arrive();
      offerQuickTour(state, DRY);
      startQuickTour(state, DRY);
      until(state, () => state.player.moving);
      skip(state);
      expect(until(state, () => state.mapId === STUDIO_MAP)).toBeLessThan(1);
      expect(until(state, () => state.panel !== null)).toBeLessThan(1);
      closePortfolioPanel(state);
      until(state, () => state.player.moving);
      skip(state);
      expect(until(state, () => state.panel !== null)).toBeLessThan(0.1);
      expect(state.panel?.id).toBe('contact');
    }
  });

  it('walking off by yourself ends it', () => {
    const state = arrive();
    offerQuickTour(state, DRY);
    startQuickTour(state, DRY);
    until(state, () => state.player.moving);
    state.input.held.push('left');
    stepGame(state, STEP, DRY);
    expect(state.quickTour).toBeNull();
    expect(state.autoWalk).toBeNull();
  });

  it('exploring instead: where the work is, and the keeper goes on with their day', () => {
    const state = arrive();
    offerQuickTour(state, DRY);
    declineQuickTour(state, DRY);
    expect(state.quickTour).toBeNull();
    expect(state.dialog?.pages[0]).toMatch(/log lodge (north|south|east|west)/);
    expect(rememberPlace(state, DRY, 'winter')).not.toBeNull();
  });

  it('somebody standing in the way is gone round', () => {
    const state = arrive();
    startQuickTour(state, DRY);
    until(state, () => state.autoWalk !== null);
    const inTheWay = state.autoWalk?.route[6];
    const postman = state.villagers.find((v) => v.role === 'postman');
    if (!inTheWay || !postman) throw new Error('nobody to stand there');
    const at = { x: (inTheWay.x + 0.5) * TILE, y: (inTheWay.y + 0.5) * TILE };
    const walked = until(state, () => {
      // (Held there.)
      Object.assign(postman, at, { previousX: at.x, previousY: at.y, hidden: false });
      return state.quickTour?.phase === 'projects';
    });
    // (On foot, not given up on.)
    expect(walked).toBeLessThan(DRY.quickTour.giveUpSeconds - 5);
  });

  it('from far across the island a link goes straight in, and without a keeper it still works', () => {
    const far = arrive();
    const config = { ...DRY, quickTour: { ...DRY.quickTour, maxWalkTiles: 3 } };
    startQuickTour(far, config);
    expect(far.transition?.to.mapId).toBe(STUDIO_MAP);

    const alone = arrive();
    Object.assign(alone, { villagers: alone.villagers.filter((v) => v.role !== 'keeper') });
    startQuickTour(alone, DRY);
    expect(alone.quickTour?.guide).toBeNull();
    until(alone, () => alone.panel?.id === 'projects');
    expect(playerTile(alone, TILE).y).toBe(2);
    skipAhead(alone);
    expect(alone.panel?.id).toBe('projects');
  });
});
