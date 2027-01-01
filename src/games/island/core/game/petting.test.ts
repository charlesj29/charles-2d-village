import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG, type IslandConfig } from '../config';
import { ASLEEP_LINES, FRIEND_LINES, friendLine } from '../content/petting';
import { generateValidWorld } from '../generation/testUtils';
import type { Animal } from '../systems/animals';
import { tileAt } from '../systems/waterPaths';
import { TileId } from '../world/tiles';
import { createGameState, stepGame, tapAt, type GameState } from './gameState';
import { crumbWater } from './petting';

const STEP = 1 / 30;
const TILE = ISLAND_CONFIG.map.tileSizePx;
const DRY: IslandConfig = {
  ...ISLAND_CONFIG,
  weather: { ...ISLAND_CONFIG.weather, startChance: 0, rainingOnArrival: 0 },
};
const { fondAfter } = DRY.petting;
const island = generateValidWorld(46);

const outside = (time = 0.4): GameState => {
  const state = createGameState(island, DRY);
  Object.assign(state, { timeOfDay: time, day: 0 });
  return state;
};
const wait = (state: GameState, seconds: number): void => {
  for (let i = 0; i < seconds / STEP; i++) stepGame(state, STEP, DRY);
};
const press = (state: GameState): void => {
  state.input.presses.push('interact');
  stepGame(state, STEP, DRY);
};
const said = (state: GameState): string => state.dialog?.pages[0] ?? '';

function theCat(state: GameState): Animal {
  const cat = state.animals.find((a) => a.kind === 'cat');
  if (!cat) throw new Error('no cat');
  return cat;
}

/** The player just below it, facing it (both held there until the next step). */
function standBelow(state: GameState, at: { x: number; y: number }): void {
  const y = at.y + 15;
  Object.assign(state.player, { x: at.x, y, previousX: at.x, previousY: y, facing: 'up' });
}

/** Somewhere on the lake's shore, facing the water, from which crumbs would do. */
function onTheShore(state: GameState): void {
  const { world, player } = state;
  for (let i = 0; i < world.terrain.length; i++) {
    const x = i % world.width;
    const y = Math.floor(i / world.width);
    if (world.blocked[i] !== 0 || world.terrain[i] === TileId.Dock) continue;
    if (world.terrain[i + 1] !== TileId.LakeShallow) continue;
    Object.assign(player, { x: (x + 0.5) * TILE, y: (y + 0.5) * TILE, facing: 'right' });
    player.previousX = player.x;
    player.previousY = player.y;
    stepGame(state, STEP, DRY);
    if (state.interactTarget?.kind === 'crumbs') return;
  }
  throw new Error('nowhere to feed the ducks from');
}

describe('stroking the village cat', () => {
  it('stops, turns to you and is given hearts, with a line that warms as it gets to know you', () => {
    const state = outside();
    const cat = theCat(state);
    const lines: string[] = [];
    for (let i = 0; i < fondAfter + 2; i++) {
      standBelow(state, cat);
      stepGame(state, STEP, DRY);
      expect(state.interactTarget).toMatchObject({ kind: 'pet', pet: { who: 'cat' } });
      const { x, y } = cat;
      press(state);
      lines.push(said(state));
      expect(state.petting.hearts?.who).toBe('cat');
      wait(state, 1);
      expect([cat.x, cat.y]).toEqual([x, y]);
      expect(cat.facing).toBe('down');
      press(state);
      expect(state.dialog).toBeNull();
    }
    expect(state.petting.times.cat).toBe(fondAfter + 2);
    expect(lines[0]).toBe(FRIEND_LINES.cat.first);
    expect(FRIEND_LINES.cat.knows).toContain(lines[1]);
    expect(FRIEND_LINES.cat.fond).toContain(lines[fondAfter]);
    for (let i = 1; i < lines.length; i++) expect(lines[i]).not.toBe(lines[i - 1]);
  });

  it('goes on its way afterwards, and the hearts are gone', () => {
    const state = outside();
    const cat = theCat(state);
    standBelow(state, cat);
    stepGame(state, STEP, DRY);
    press(state);
    press(state);
    wait(state, 4);
    expect(state.petting.hearts).toBeNull();
    const { x, y } = cat;
    Object.assign(state, { mapId: 'cottage' });
    wait(state, 60);
    expect(Math.hypot(cat.x - x, cat.y - y)).toBeGreaterThan(2);
  });

  it('asleep, it sleeps on', () => {
    const state = outside(0.85);
    const cat = theCat(state);
    Object.assign(state, { mapId: 'cottage' });
    for (let i = 0; i < 200 && cat.pose !== 'sleep'; i++) wait(state, 0.5);
    expect(cat.pose).toBe('sleep');
    Object.assign(state, { mapId: 'island' });
    standBelow(state, cat);
    stepGame(state, STEP, DRY);
    press(state);
    expect(said(state)).toBe(ASLEEP_LINES.cat);
    expect(cat.pose).toBe('sleep');
  });

  it('once fond of you, it looks up as you come by, but not all the time', () => {
    const near = (times: number): GameState => {
      const state = outside();
      state.petting.times.cat = times;
      const cat = theCat(state);
      standBelow(state, { x: cat.x, y: cat.y + TILE });
      stepGame(state, STEP, DRY);
      return state;
    };
    expect(near(fondAfter - 1).petting.hearts).toBeNull();
    const state = near(fondAfter);
    expect(state.petting.hearts?.who).toBe('cat');
    wait(state, 5);
    expect(state.petting.hearts).toBeNull();
  });

  it('is somebody to walk up to when tapped', () => {
    const state = outside();
    const cat = theCat(state);
    Object.assign(cat, { target: null, restTime: 60 });
    Object.assign(state.player, { x: cat.x, y: cat.y + 2.5 * TILE });
    tapAt(state, cat, DRY);
    expect(state.autoWalk?.arrival).toBe('interact');
  });
});

describe('stroking the puppy', () => {
  it('between games it stays wagging by you, then play goes on', () => {
    const state = outside();
    const p = state.playmates;
    if (!p) throw new Error('no puppy');
    p.greetCooldown = 999;
    standBelow(state, p.dog);
    stepGame(state, STEP, DRY);
    expect(state.interactTarget).toMatchObject({ kind: 'pet', pet: { who: 'puppy' } });
    press(state);
    expect(said(state)).toBe(FRIEND_LINES.puppy.first);
    expect([p.mode, p.dog.pose]).toEqual(['greet', 'wag']);
    press(state);
    wait(state, 4);
    expect(p.mode).not.toBe('greet');
  });

  it('in the middle of a game it only gets a quick pat: nothing is upset', () => {
    const state = outside();
    const p = state.playmates;
    if (!p) throw new Error('no puppy');
    Object.assign(state, { mapId: 'cottage' });
    for (let i = 0; i < 400 / STEP && !(p.mode === 'fetch' && p.phase === 'run'); i++) {
      state.timeOfDay = 0.4;
      stepGame(state, STEP, DRY);
    }
    expect([p.mode, p.phase]).toEqual(['fetch', 'run']);
    Object.assign(state, { mapId: 'island' });
    standBelow(state, p.dog);
    stepGame(state, STEP, DRY);
    press(state);
    expect(state.petting.times.puppy).toBe(1);
    expect(p.mode).toBe('fetch');
  });
});

describe('crumbs for the ducks', () => {
  it('bring the whole family over, hearts and all, until they are eaten', () => {
    const state = outside();
    onTheShore(state);
    press(state);
    expect(said(state)).toBe(FRIEND_LINES.ducks.first);
    const family = state.ducks;
    const meal = family?.meal;
    const mother = family?.ducks[0];
    if (!family || !meal || !mother) throw new Error('no meal');
    press(state);
    wait(state, 0.1);
    // (Not another handful while this one is there.)
    expect(state.interactTarget?.kind).not.toBe('crumbs');
    let hearts = false;
    for (let i = 0; i < 40 / STEP && family.meal; i++) {
      stepGame(state, STEP, DRY);
      hearts ||= state.petting.hearts?.who === 'ducks';
      for (const duck of family.ducks) {
        expect(state.duckWater.has(tileAt(island, duck.x, duck.y, TILE))).toBe(true);
      }
      if (meal.reached && family.meal) {
        expect(Math.hypot(mother.x - meal.x, mother.y - meal.y)).toBeLessThan(2);
      }
    }
    expect([hearts, family.meal]).toEqual([true, null]);
    // Not shy just after, though you stand right there.
    wait(state, 2);
    expect(family.shooed).toBe(false);
  });

  it('not while they are away for the winter, nor at night when they sleep', () => {
    const state = outside();
    onTheShore(state);
    const target = state.interactTarget;
    if (target?.kind !== 'crumbs') throw new Error('no water');
    const stand = { x: target.tile.x - 1, y: target.tile.y };
    expect(crumbWater(state, stand, target.tile, DRY)).toBe(target.landing);
    if (!state.ducks?.trip) throw new Error('no ducks');
    for (const mode of ['leaving', 'away', 'returning'] as const) {
      state.ducks.trip.mode = mode;
      expect(crumbWater(state, stand, target.tile, DRY)).toBeNull();
    }
    state.ducks.trip.mode = 'here';
    state.ducks.asleep = true;
    expect(crumbWater(state, stand, target.tile, DRY)).toBeNull();
  });

  it('fed often enough, they are not shy of you any more', () => {
    const shooedBy = (times: number): boolean => {
      const state = outside();
      state.petting.times.ducks = times;
      const mother = state.ducks?.ducks[0];
      if (!mother) throw new Error('no ducks');
      for (let i = 0; i < 20; i++) {
        Object.assign(state.player, { x: mother.x, y: mother.y + 1.5 * TILE });
        stepGame(state, STEP, DRY);
        if (state.ducks?.shooed) return true;
      }
      return false;
    };
    expect(shooedBy(0)).toBe(true);
    expect(shooedBy(fondAfter)).toBe(false);
  });
});

it('has enough lines never to say the same twice running', () => {
  for (const id of ['cat', 'puppy', 'ducks'] as const) {
    for (let times = 0; times < 30; times++) {
      expect(friendLine(id, times, fondAfter)).not.toBe(friendLine(id, times + 1, fondAfter));
    }
  }
});
