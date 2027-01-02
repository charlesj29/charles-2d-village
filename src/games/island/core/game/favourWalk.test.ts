import { describe, expect, it } from 'vitest';
import { pressKey, releaseKey } from '@/shared/engine/input';
import { ISLAND_CONFIG, type IslandConfig } from '../config';
import { FAVOURS, gotIt, type FavourId, type NeighbourlyRole } from '../content/favours';
import { WHO_THEY_ARE } from '../content/whereabouts';
import type { Villager } from '../entities/villager';
import { ISLAND_KEY_BINDINGS } from '../systems/controls';
import { placePlayer } from '../systems/doors';
import { takeOn } from '../systems/favours';
import { tileOf } from '../systems/tapToWalk';
import { generateValidWorld } from '../generation/testUtils';
import { loadBakedIsland } from '../world/bakedIsland';
import { getDoorFrontTile } from '../world/world';
import { favourMark, favourNote } from './favourNote';
import { favourGoal, landmarkNear } from './favourWay';
import { BRAMS_CABIN_MAP } from '../world/bramsCabin';
import { FAMILY_HOUSE_MAP } from '../world/familyHouse';
import { GARDENER_HOUSE_MAP } from '../world/gardenerHouse';
import { createGameState, stepGame, tapAt, walkForFavour, type GameState } from './gameState';

const STEP = 1 / 60;
/** An island where Nell lives by herself, in a house nobody walks into. */
const NELL_ALONE_SEED = 3;
const TILE = ISLAND_CONFIG.map.tileSizePx;
const DRY: IslandConfig = {
  ...ISLAND_CONFIG,
  weather: { ...ISLAND_CONFIG.weather, startChance: 0, rainingOnArrival: 0 },
};

function carrying(
  id: FavourId,
  timeOfDay = 0.45,
  seconds = 2,
  island = loadBakedIsland(),
): GameState {
  const state = createGameState(island, DRY, 1);
  Object.assign(state, { timeOfDay, seasonStart: 'summer' });
  for (let i = 0; i < seconds / STEP; i++) stepGame(state, STEP, DRY);
  state.favours.today = [];
  takeOn(state.favours, id, 0);
  return state;
}
/** Until a message opens, or the walk is over. */
function walkOn(state: GameState, seconds = 90): void {
  for (let i = 0; i < seconds / STEP && state.favours.walk && !state.dialog; i++) {
    stepGame(state, STEP, DRY);
  }
}
function byRole(state: GameState, role: NeighbourlyRole): Villager {
  const who = state.villagers.find((v) => v.role === role);
  if (!who) throw new Error(`no ${role}`);
  return who;
}

describe('walking there for you', () => {
  it.each(['loafForPip', 'seedsForPoppy', 'eggsForHana', 'flowersForNell'] as const)(
    'finds them wherever they are, and hands it over (%s)',
    (id) => {
      const state = carrying(id);
      walkForFavour(state);
      walkOn(state);
      expect(state.dialog?.pages).toEqual([FAVOURS[id].thanks]);
      expect(state.favours.active).toBeNull();
    },
  );

  it('sits down with nobody: whoever is at the campfire gets it where they sit', () => {
    const state = carrying('oakForBruno', 0.72, 30);
    const bruno = byRole(state, 'father');
    expect(bruno.sitting).not.toBeNull();
    walkForFavour(state);
    walkOn(state);
    expect(state.player.sitting).toBeNull();
    expect(state.dialog?.pages).toEqual([FAVOURS.oakForBruno.thanks]);
  });

  it('goes out of the room you are in first', () => {
    const state = carrying('loafForPip');
    const cabin = state.world.objects.find((o) => o.kind === 'cabin');
    if (!cabin) throw new Error('no cottage');
    state.returnPoint = getDoorFrontTile(cabin);
    const room = state.maps.get('cottage');
    if (!room) throw new Error('no room');
    Object.assign(state, { world: room, mapId: 'cottage' });
    placePlayer(state.player, { x: room.spawn.x, y: room.spawn.y - 1 }, 'up', TILE);
    expect(favourGoal(state, DRY)?.kind).toBe('exit');
    walkForFavour(state);
    walkOn(state);
    expect(state.mapId).toBe('island');
    expect(state.dialog?.pages).toEqual([FAVOURS.loafForPip.thanks]);
  });

  it('waits for whoever stepped onto the doorstep as you came, and knocks once they are gone', () => {
    const state = carrying('flowersForNell', 0.45, 2, generateValidWorld(NELL_ALONE_SEED));
    const [nell, tom] = [byRole(state, 'keeper'), byRole(state, 'rancher')];
    Object.assign(nell, { hidden: true, indoorsAt: null, pauseTime: 90, route: [] });
    walkForFavour(state);
    const goal = favourGoal(state, DRY);
    if (goal?.kind !== 'thing') throw new Error('not at the door');
    const at = { x: (goal.tile.x + 0.5) * TILE, y: (goal.tile.y + 0.9) * TILE };
    const comes = (): boolean =>
      Math.hypot(state.player.x - at.x, state.player.y - at.y) < 1.5 * TILE;
    for (let i = 0; i < 90 / STEP && !comes(); i++) stepGame(state, STEP, DRY);
    expect(comes()).toBe(true);
    for (let i = 0; i < 3 / STEP; i++) {
      Object.assign(tom, { ...at, hidden: false, pauseTime: 5, route: [], sitting: null });
      stepGame(state, STEP, DRY);
    }
    expect(state.dialog).toBeNull();
    tom.x += 20 * TILE;
    Object.assign(nell, { hidden: true, indoorsAt: null, pauseTime: 90, route: [] });
    walkOn(state);
    expect(state.dialog?.pages).toEqual([FAVOURS.flowersForNell.thanks]);
  });

  it.each([
    ['oakForBruno', 'father', FAMILY_HOUSE_MAP],
    ['canForPoppy', 'gardener', GARDENER_HOUSE_MAP],
    ['flowersForNell', 'keeper', GARDENER_HOUSE_MAP],
    ['teaForBram', 'lumberjack', BRAMS_CABIN_MAP],
  ] as const)(
    'goes in where the door is open, and finds them in their room (%s)',
    (id, role, room) => {
      const state = carrying(id);
      const who = byRole(state, role);
      const atHome = (): void => {
        Object.assign(who, { hidden: true, indoorsAt: null, pauseTime: 90, route: [] });
      };
      atHome();
      walkForFavour(state);
      for (let i = 0; i < 90 / STEP && state.favours.walk && !state.dialog; i++) {
        atHome();
        stepGame(state, STEP, DRY);
      }
      expect(state.mapId).toBe(room);
      expect(state.dialog?.pages).toEqual([FAVOURS[id].thanks]);
      expect(state.favours.active).toBeNull();
    },
  );

  it('goes into the bakery for a bun, and up to the counter', () => {
    const state = carrying('bunForBram');
    walkForFavour(state);
    walkOn(state);
    expect(state.mapId).toBe('bakery');
    expect(state.dialog?.pages).toEqual([gotIt('bun', 'Bram')]);
    expect(state.favours.active?.step).toBe('bring');
  });

  it('goes out on the dock for a fish, and leaves the fishing to you', () => {
    const state = carrying('fishForGreta');
    walkForFavour(state);
    walkOn(state);
    const { x, y } = tileOf(state.player, TILE);
    expect(state.routinePlaces.dockTiles.has(y * state.world.width + x)).toBe(true);
    expect(state.fishing.line).toBeNull();
    stepGame(state, STEP, DRY);
    expect(state.interactTarget?.kind).toBe('water');
  });

  it('stops for a step of your own, a tap elsewhere, and a second press', () => {
    const setOff = (): GameState => {
      const state = carrying('loafForPip');
      walkForFavour(state);
      for (let i = 0; i < 20; i++) stepGame(state, STEP, DRY);
      expect(state.favours.walk).not.toBeNull();
      expect(state.player.moving).toBe(true);
      return state;
    };
    const keys = setOff();
    pressKey(keys.input, ISLAND_KEY_BINDINGS, 'ArrowDown');
    stepGame(keys, STEP, DRY);
    releaseKey(keys.input, ISLAND_KEY_BINDINGS, 'ArrowDown');
    expect(keys.favours.walk).toBeNull();
    const tapped = setOff();
    tapAt(tapped, { x: tapped.player.x, y: tapped.player.y }, DRY);
    expect(tapped.favours.walk).toBeNull();
    const again = setOff();
    walkForFavour(again);
    stepGame(again, STEP, DRY);
    expect(again.favours.walk).toBeNull();
    expect(again.player.moving).toBe(false);
  });
});

describe('who it is', () => {
  it('the note has their face, who they are and what they are by', () => {
    const state = carrying('eggsForHana');
    const hana = byRole(state, 'teaHost');
    const house = state.world.objects.find((o) => o.kind === 'tea_house');
    if (!house) throw new Error('no tea house');
    const { x, y } = getDoorFrontTile(house);
    Object.assign(hana, { hidden: false, x: (x + 0.5) * TILE, y: (y + 0.5) * TILE });
    expect(favourNote(state, DRY)).toMatchObject({
      what: 'Eggs for Hana',
      face: 'teaHost',
      who: WHO_THEY_ARE.teaHost,
      where: 'by the tea house',
      walking: false,
    });
    walkForFavour(state);
    expect(favourNote(state, DRY)?.walking).toBe(true);
    // (Nothing to find them by, far out.)
    expect(landmarkNear(state, { x: -30, y: -30 }, 5)).toBeNull();
  });

  it('the parcel over their head shows from any distance', () => {
    const state = carrying('eggsForHana');
    const hana = byRole(state, 'teaHost');
    state.player.x = hana.x + 60 * TILE;
    expect(favourMark(state, hana, DRY)).toBe('parcel');
  });

  it('something to fetch: where it is to be had, and nobody to look for yet', () => {
    const note = favourNote(carrying('bunForBram'), DRY);
    expect(note).toMatchObject({
      what: 'Fetch a warm bun for Bram',
      face: null,
      where: 'On the counter in the bakery',
    });
  });
});
