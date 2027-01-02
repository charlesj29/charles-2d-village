import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG } from '../config';
import { loadBakedIsland } from '../world/bakedIsland';
import { makeTestWorld, TEST_TILE } from '../systems/testWorld';
import { createGameState, stepGame, tapAt, type GameState } from './gameState';
import { petsAbout } from './petting';

const STEP = 1 / 60;
const { tapSlackPx, waitTiles } = ISLAND_CONFIG.touch;
/** About what a fingertip's slack comes to on a phone (map pixels). */
const SLACK = tapSlackPx / 1.5;

const island = loadBakedIsland();

const meadow = makeTestWorld(
  Array.from({ length: 10 }, () => ',,,,,,,,,,,,'),
  [
    { kind: 'mailbox', x: 8, y: 2 },
    { kind: 'rock', x: 4, y: 4 },
  ],
);

function onMeadow(tileX: number, tileY: number): GameState {
  const state = createGameState(meadow, ISLAND_CONFIG);
  state.dialog = null;
  Object.assign(state.player, { x: (tileX + 0.5) * TEST_TILE, y: (tileY + 0.5) * TEST_TILE });
  return state;
}
const run = (state: GameState, seconds: number, until: () => boolean = () => false): void => {
  for (let i = 0; i < seconds / STEP && !until(); i++) stepGame(state, STEP, ISLAND_CONFIG);
};

describe('a tap just beside something', () => {
  const beside = { x: 7.8 * TEST_TILE, y: 2.5 * TEST_TILE };

  it('counts for it with a fingertip, and not without slack', () => {
    const state = onMeadow(3, 8);
    tapAt(state, beside, ISLAND_CONFIG, true, SLACK);
    expect(state.tapMark?.kind).toBe('thing');
    run(state, 5);
    expect(state.dialog).not.toBeNull();

    const exact = onMeadow(3, 8);
    tapAt(exact, beside, ISLAND_CONFIG, true);
    expect(exact.tapMark?.kind).toBe('ground');
    run(exact, 5);
    expect(exact.dialog).toBeNull();
  });

  it('leaves a tap on open ground further off alone', () => {
    const state = onMeadow(3, 8);
    tapAt(state, { x: 6.5 * TEST_TILE, y: 2.5 * TEST_TILE }, ISLAND_CONFIG, true, SLACK);
    expect(state.tapMark).toMatchObject({ kind: 'ground', x: 6.5 * TEST_TILE });
  });
});

describe('the mark a tap leaves', () => {
  it('stays until you are there, and a cross only for a moment where there is no way', () => {
    const state = onMeadow(1, 8);
    tapAt(state, { x: 8.5 * TEST_TILE, y: 8.5 * TEST_TILE }, ISLAND_CONFIG);
    run(state, 1);
    expect(state.tapMark?.kind).toBe('ground');
    run(state, 4);
    expect(state.autoWalk).toBeNull();
    expect(state.tapMark).toBeNull();
    tapAt(state, { x: 900, y: 900 }, ISLAND_CONFIG);
    expect(state.tapMark?.kind).toBe('nowhere');
    run(state, 1);
    expect(state.tapMark).toBeNull();
  });
});

const talkingTo = ({ dialog }: GameState): unknown =>
  dialog?.from?.kind === 'villager' ? dialog.from.villager : null;

describe('tapping a villager who is walking', () => {
  /** The island at a time of day when they are about, with the player a few tiles from somebody walking. */
  function tapWalker(time: number): { said: boolean; waited: boolean } | null {
    const state = createGameState(island, ISLAND_CONFIG, 7);
    state.dialog = null;
    state.timeOfDay = time;
    run(state, 25);
    const open = (x: number, y: number): boolean =>
      island.blocked[y * island.width + x] === 0 &&
      !state.villagers.some((v) => !v.hidden && Math.hypot(v.x / 16 - x, v.y / 16 - y) < 2);
    for (const villager of state.villagers) {
      if (villager.hidden || !villager.moving || villager.route.length < 6) continue;
      const [x, y] = [Math.floor(villager.x / 16), Math.floor(villager.y / 16)];
      const from = [-6, 6, -7, 7]
        .flatMap((d) => [
          { x: x + d, y },
          { x, y: y + d },
        ])
        .find((spot) => open(spot.x, spot.y));
      if (!from) continue;
      Object.assign(state.player, { x: (from.x + 0.5) * 16, y: (from.y + 0.5) * 16 });
      tapAt(state, { x: villager.x, y: villager.y - 8 }, ISLAND_CONFIG, true, SLACK);
      if (!state.autoWalk) continue;
      let waited = false;
      run(state, 20, () => {
        waited ||= villager.awaited === true;
        return state.dialog !== null || state.autoWalk === null;
      });
      const said = talkingTo(state) === villager;
      // (And afterwards they go on with their day.)
      stepGame(state, STEP, ISLAND_CONFIG);
      return { said, waited: waited && villager.awaited !== true };
    }
    return null;
  }

  it('follows them, they wait, and you talk', () => {
    const tries = [0.3, 0.36, 0.42, 0.5, 0.58, 0.64, 0.7].map(tapWalker).filter((t) => t !== null);
    expect(tries.length).toBeGreaterThan(3);
    for (const { said, waited } of tries) expect([said, waited]).toEqual([true, true]);
  });

  it('waits only for a player who is near', () => {
    expect(waitTiles).toBeLessThan(6);
  });
});

describe('tapping a pet that is out and about', () => {
  it('goes after it, wherever it has got to', () => {
    const state = createGameState(island, ISLAND_CONFIG, 7);
    state.dialog = null;
    state.timeOfDay = 0.42;
    run(state, 5);
    const pet = petsAbout(state)[0]?.at;
    if (!pet) throw new Error('no pet about');
    const open = (x: number, y: number): boolean => island.blocked[y * island.width + x] === 0;
    const [x, y] = [Math.floor(pet.x / 16), Math.floor(pet.y / 16)];
    const from = [-5, 5, -6, 6].map((d) => ({ x: x + d, y })).find((spot) => open(spot.x, spot.y));
    if (!from) throw new Error('no room beside the pet');
    Object.assign(state.player, { x: (from.x + 0.5) * 16, y: (from.y + 0.5) * 16 });
    tapAt(state, { x: pet.x, y: pet.y - 4 }, ISLAND_CONFIG, true, SLACK);
    expect(state.autoWalk?.after?.who).toBe(pet);
    expect(state.tapMark?.kind).toBe('thing');
    run(state, 20, () => state.autoWalk === null);
    expect(Math.hypot(pet.x - state.player.x, pet.y - state.player.y)).toBeLessThan(32);
  });
});

describe('somebody standing in the way', () => {
  it('goes round them, also from right up against them', () => {
    for (const apart of [3, 0.65]) {
      const state = createGameState(island, ISLAND_CONFIG, 7);
      state.dialog = null;
      state.timeOfDay = 0.42;
      const [villager] = state.villagers;
      if (!villager) throw new Error('nobody about');
      // (On the open path south of the square, standing still.)
      Object.assign(villager, { x: 60.9 * 16, y: 46.5 * 16, hidden: false, talking: true });
      Object.assign(state.player, { x: (60.9 - apart) * 16, y: 46.5 * 16, facing: 'right' });
      tapAt(state, { x: 62.5 * 16, y: 46.5 * 16 }, ISLAND_CONFIG, true);
      run(state, 10, () => state.autoWalk === null);
      expect([state.player.x / 16, state.player.y / 16]).toEqual([62.5, 46.5]);
    }
  });
});
