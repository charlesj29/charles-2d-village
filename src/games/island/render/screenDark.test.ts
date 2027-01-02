import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG } from '../core/config';
import { createGameState } from '../core/game/gameState';
import { startTransition } from '../core/systems/doors';
import { loadWorld } from '../loadWorld';
import { isPlaceDrawn, isScreenDarkNow } from './screenDark';

const island = (seed?: number): ReturnType<typeof createGameState> => {
  const result = loadWorld(seed);
  if (!result.ok) throw new Error(result.title);
  return createGameState(result.world, ISLAND_CONFIG, 1);
};
const home = island();
const other = island(7);
const here = { isLeaving: false, isNewestGame: true, shownWorld: home.world };

describe('the dark between two places', () => {
  it('leaves the screen light where you are', () => {
    expect(isScreenDarkNow(home, here)).toBe(false);
  });

  it('stays dark on the way to another island until that very island is drawn', () => {
    expect(isScreenDarkNow(home, { ...here, isLeaving: true })).toBe(true);
    // The page is on the new island, the canvas still on the old one.
    expect(isScreenDarkNow(home, { ...here, isNewestGame: false })).toBe(true);
    // The canvas has it, but it isn't drawn: both islands are called "island".
    expect(other.mapId).toBe(home.mapId);
    expect(isScreenDarkNow(other, here)).toBe(true);
    expect(isScreenDarkNow(other, { ...here, shownWorld: other.world })).toBe(false);
  });

  it('stays dark through a door until the other side is drawn', () => {
    const room = home.maps.get('cottage');
    if (!room) throw new Error('no cottage');
    const out = startTransition({ mapId: 'cottage', tile: room.spawn, facing: 'up' });
    expect(isScreenDarkNow({ ...home, transition: out }, here)).toBe(true);
    const inside = { ...home, world: room, transition: { ...out, phase: 'in' as const } };
    expect(isScreenDarkNow(inside, here)).toBe(true);
    expect(isScreenDarkNow(inside, { ...here, shownWorld: room })).toBe(false);
  });

  it('leaves the first island to the loading screen', () => {
    const first = { ...here, shownWorld: null };
    expect(isScreenDarkNow(home, first)).toBe(false);
    expect(isPlaceDrawn(home, first)).toBe(false);
  });
});
