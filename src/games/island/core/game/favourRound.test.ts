import { describe, expect, it } from 'vitest';
import { pressKey, releaseKey } from '@/shared/engine/input';
import { ISLAND_CONFIG, type IslandConfig } from '../config';
import {
  ALL_ASLEEP,
  FAVOURS,
  gotIt,
  type FavourId,
  type NeighbourlyRole,
} from '../content/favours';
import { FRIEND_WORDS } from '../content/neighbourly';
import { ISLAND_KEY_BINDINGS } from '../systems/controls';
import { takeOn } from '../systems/favours';
import type { Villager } from '../entities/villager';
import { loadBakedIsland } from '../world/bakedIsland';
import { placePlayer } from '../systems/doors';
import { favourMark, favourNote } from './favourNote';
import { neighbourlyHere, openFavours } from './favourRound';
import { createGameState, noticeFacts, stepGame, type GameState } from './gameState';
import { offerQuickTour } from './quickTour';
import { recallFavours, rememberFavours } from './visitMemory';

const STEP = 1 / 60;
const TILE = ISLAND_CONFIG.map.tileSizePx;
const DRY: IslandConfig = {
  ...ISLAND_CONFIG,
  weather: { ...ISLAND_CONFIG.weather, startChance: 0, rainingOnArrival: 0 },
};
const wait = (state: GameState, seconds: number): void => {
  for (let i = 0; i < seconds / STEP; i++) stepGame(state, STEP, DRY);
};
function press(state: GameState): void {
  pressKey(state.input, ISLAND_KEY_BINDINGS, 'Space');
  stepGame(state, STEP, DRY);
  releaseKey(state.input, ISLAND_KEY_BINDINGS, 'Space');
  stepGame(state, STEP, DRY);
}
/** Through to the end of the message. */
function readAll(state: GameState): void {
  for (let i = 0; i < 20 && state.dialog; i++) press(state);
  expect(state.dialog).toBeNull();
}
function arrive(timeOfDay = 0.45, season: GameState['seasonStart'] = 'summer'): GameState {
  const state = createGameState(loadBakedIsland(), DRY, 1);
  Object.assign(state, { timeOfDay, seasonStart: season });
  wait(state, STEP);
  state.favours.today = [];
  return state;
}
function byRole(state: GameState, role: NeighbourlyRole): Villager {
  const villager = state.villagers.find((v) => v.role === role);
  if (!villager) throw new Error(`no ${role}`);
  return villager;
}
/** Everybody else well out of the way. */
function clearAway(state: GameState, but: Villager): void {
  state.villagers.forEach((v, i) => {
    if (v === but) return;
    const at = { x: (i + 2) * TILE, y: TILE };
    Object.assign(v, { ...at, previousX: at.x, previousY: at.y, route: [], pauseTime: 5 });
  });
}
/** Out in the open before you, facing you; everybody else is somewhere else. */
function meet(state: GameState, role: NeighbourlyRole): Villager {
  const villager = byRole(state, role);
  clearAway(state, villager);
  const spot = state.world.spawn;
  const at = { x: (spot.x + 0.5) * TILE, y: (spot.y + 0.5) * TILE };
  Object.assign(state.player, { ...at, previousX: at.x, previousY: at.y, facing: 'up' });
  const there = { x: at.x, y: at.y - 14 };
  Object.assign(villager, {
    ...there,
    previousX: there.x,
    previousY: there.y,
    hidden: false,
    route: [],
    bubble: null,
    chat: null,
    pauseTime: 5,
  });
  return villager;
}
const talkTo = (state: GameState, role: NeighbourlyRole): readonly string[] => {
  meet(state, role);
  press(state);
  expect(state.dialog?.from).toMatchObject({ kind: 'villager' });
  return state.dialog?.pages ?? [];
};

describe('somebody could use a hand', () => {
  it('a few each day, with a mark over their heads and a word on the notice board', () => {
    const state = createGameState(loadBakedIsland(), DRY, 1);
    wait(state, STEP);
    expect(state.favours.today).toHaveLength(DRY.favours.perDay);
    expect(noticeFacts(state, DRY).needAHand).toEqual(openFavours(state, DRY));
    expect(openFavours(state, DRY)).toHaveLength(2);
    const [id] = state.favours.today;
    if (!id) throw new Error('nothing today');
    const giver = meet(state, FAVOURS[id].from);
    expect(favourMark(state, giver, DRY)).toBe('ask');
    state.player.x += (DRY.favours.markTiles + 1) * TILE;
    expect(favourMark(state, giver, DRY)).toBeNull();
  });

  it('but not while you are being shown round', () => {
    const state = arrive();
    state.favours.today = ['loafForTom'];
    offerQuickTour(state, DRY);
    expect(openFavours(state, DRY)).toEqual([]);
    expect(favourMark(state, meet(state, 'baker'), DRY)).toBeNull();
  });
});

describe('something for a neighbour', () => {
  it('you say yes by listening, carry it over, and they are glad of it', () => {
    const state = arrive();
    state.favours.today = ['loafForTom', 'oakForBruno'];
    const asked = talkTo(state, 'baker');
    expect(asked.slice(1)).toEqual(FAVOURS.loafForTom.ask);
    expect(state.favours.active).toMatchObject({ id: 'loafForTom', step: 'bring' });
    expect(favourNote(state, DRY)).toMatchObject({ what: 'Fresh loaf for Old Tom', item: 'loaf' });
    readAll(state);
    // (One at a time; and Oscar knows you are on your way.)
    expect(favourMark(state, meet(state, 'lumberjack'), DRY)).toBeNull();
    expect(talkTo(state, 'baker')).toHaveLength(1);
    expect(state.favours.active).not.toBeNull();
    readAll(state);
    expect(favourMark(state, meet(state, 'rancher'), DRY)).toBe('parcel');
    expect(talkTo(state, 'rancher')).toEqual([FAVOURS.loafForTom.thanks]);
    expect(state.favours.active).toBeNull();
    expect(favourNote(state, DRY)).toBeNull();
    expect(byRole(state, 'rancher').bubble?.kind).toBe('heart');
    readAll(state);
    // Word gets round: to everybody but the two of them.
    expect(state.deeds.get('favour')?.involved).toContain(byRole(state, 'baker').id);
    expect(talkTo(state, 'keeper').join(' ')).toContain('Old Tom');
  });

  it('makes a friend the second time, who says so and greets you as one', () => {
    const state = arrive();
    state.favours.done.set('loafForTom', 1);
    takeOn(state.favours, 'loafForPip', 0);
    expect(talkTo(state, 'postman')).toEqual([FAVOURS.loafForPip.thanks]);
    readAll(state);
    expect(talkTo(state, 'baker')).toEqual([FRIEND_WORDS.baker.made]);
    expect(state.favours.made).toEqual(['baker']);
    readAll(state);
    const hello = ((): string | undefined => {
      byRole(state, 'baker').timesTalked = 2;
      return talkTo(state, 'baker')[0];
    })();
    expect(FRIEND_WORDS.baker.hellos).toContain(hello);
  });

  it('can be handed over at the door of anybody at home', () => {
    for (const role of ['keeper', 'father', 'lumberjack', 'gardener'] as const) {
      const id = (
        {
          keeper: 'flowersForNell',
          father: 'oakForBruno',
          lumberjack: 'teaForBram',
          gardener: 'canForPoppy',
        } as const satisfies Record<typeof role, FavourId>
      )[role];
      const state = arrive();
      const who = byRole(state, role);
      const home = (): void => {
        clearAway(state, who);
        Object.assign(who, { hidden: true, indoorsAt: null, pauseTime: 9, route: [] });
      };
      takeOn(state.favours, id, 0);
      home();
      placePlayer(state.player, who.door, 'up', TILE);
      const note = favourNote(state, DRY);
      expect(note, role).toMatchObject({ where: 'at home', heading: null });
      press(state);
      expect(state.dialog?.pages, role).toEqual([FAVOURS[id].thanks]);
      expect(state.dialog?.from, role).toEqual({ kind: 'villager', villager: who });
      expect(state.favours.doorHeld, role).toEqual(who.door);
      readAll(state);
      stepGame(state, STEP, DRY);
      expect(state.favours.doorHeld).toBeNull();
    }
  });

  it('waits until morning when they are asleep', () => {
    const state = arrive(0.05);
    const who = byRole(state, 'father');
    clearAway(state, who);
    Object.assign(who, { hidden: true, indoorsAt: null });
    takeOn(state.favours, 'oakForBruno', 0);
    placePlayer(state.player, who.door, 'up', TILE);
    expect(favourNote(state, DRY)?.where).toBe('asleep now');
    press(state);
    expect(state.dialog?.pages).toEqual([ALL_ASLEEP]);
    expect(state.favours.active).not.toBeNull();
  });
});

describe('something they would like fetched', () => {
  it('an apple, picked for them and not eaten', () => {
    const state = arrive(0.45, 'autumn');
    takeOn(state.favours, 'appleForTom', 0);
    const tree = state.world.objects.find((o) => o.kind === 'tree_apple');
    if (!tree) throw new Error('no tree');
    expect(favourNote(state, DRY)?.what).toBe('Pick an apple for Old Tom');
    placePlayer(state.player, { x: tree.x, y: tree.y + 1 }, 'up', TILE);
    press(state);
    expect(state.dialog?.pages).toEqual([gotIt('apple', 'Old Tom')]);
    expect(state.orchard).toMatchObject({ appleSeconds: 0, picked: 0 });
    readAll(state);
    expect(favourNote(state, DRY)?.what).toBe('Apple for Old Tom');
    // Fetched for him alone: friends there and then.
    expect(talkTo(state, 'rancher')).toEqual([
      FAVOURS.appleForTom.thanks,
      FRIEND_WORDS.rancher.made,
    ]);
    expect(state.favours.made).toEqual(['rancher']);
  });

  it('a shell off the beach', () => {
    const state = arrive();
    takeOn(state.favours, 'shellForMay', 0);
    const find = state.shore.finds.find((f) => f.kind === 'cockle' || f.kind === 'scallop');
    if (!find) throw new Error('no shell');
    placePlayer(state.player, find, 'down', TILE);
    state.shore.finds.forEach((f) => (f.taken = f !== find));
    press(state);
    expect(state.dialog?.pages.at(-1)).toBe(gotIt('shell', 'Granny May'));
    expect(state.favours.active?.step).toBe('bring');
  });

  it('is forgotten again after a few days', () => {
    const state = arrive();
    takeOn(state.favours, 'bunForBram', 0);
    state.day = DRY.favours.lapseDays - 1;
    wait(state, STEP);
    expect(state.favours.active).not.toBeNull();
    state.day = DRY.favours.lapseDays;
    wait(state, STEP);
    expect(state.favours.active).toBeNull();
  });
});

describe('the friendships', () => {
  it('come back with the visit, and nothing that does not belong', () => {
    const state = arrive();
    state.favours.done.set('teaForPip', 2);
    const memory: unknown = JSON.parse(JSON.stringify(rememberFavours(state)));
    const next = arrive();
    recallFavours(next, memory);
    expect([...next.favours.done]).toEqual([['teaForPip', 2]]);
    const junk = arrive();
    recallFavours(junk, { version: 1, done: [['nope', 1], ['teaForPip', -1], 3, ['loafForTom']] });
    recallFavours(junk, 'rubbish');
    expect(junk.favours.done.size).toBe(0);
  });

  it('are with everybody who lives here', () => {
    expect(neighbourlyHere(arrive())).toHaveLength(12);
  });
});
