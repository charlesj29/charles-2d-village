import { describe, expect, it } from 'vitest';
import { toIndex } from '@/shared/engine/grid';
import { ISLAND_CONFIG, type IslandConfig } from '../config';
import { createGameState, stepGame, type GameState } from '../game/gameState';
import { generateValidWorld } from '../generation/testUtils';
import { TileId } from '../world/tiles';
import { getDoorFrontTile } from '../world/world';
import { SITTING_TOGETHER } from '../content/cottage';
import { sitOn } from './seat';
import type { Season } from './seasons';
import { teaToday } from './tea';

const STEP = 1 / 30;
const TILE = ISLAND_CONFIG.map.tileSizePx;
const DRY: IslandConfig = {
  ...ISLAND_CONFIG,
  weather: { ...ISLAND_CONFIG.weather, startChance: 0, rainingOnArrival: 0 },
};
const STILL: IslandConfig = { ...DRY, dayNight: { ...DRY.dayNight, dayLengthSeconds: 1e9 } };
const SEEDS = [46, 1, 7, ISLAND_CONFIG.generation.authoringSeed];
/** Islands with no room for a tea house near the village: tea on a neighbour's doorstep. */
const DOORSTEP_SEEDS = [12, 29, 38];
/** (Not on a festival evening (day 1): no tea then. These four days take each pair in turn.) */
const TEA_DAYS = [0, 2, 3, 5];
/**
 * (Nor on summer's last day, when the lanterns go on the lake, and on autumn's last it is indoors, out
 * of the first snow: day 2 is in a spring visit; nor on the day of the harvest table: so is day 3, and day 5 in
 * a winter one's spring.)
 */
const seasonStartFor = (day: number): Season =>
  day === 5 ? 'winter' : day === 2 || day === 3 ? 'spring' : 'summer';

function afternoon(seed: number, day: number, config: IslandConfig = DRY): GameState {
  const state = createGameState(generateValidWorld(seed), config);
  // The player waits indoors, so nobody has to walk round them.
  Object.assign(state, { mapId: 'cottage', timeOfDay: 0.5, day, seasonStart: seasonStartFor(day) });
  return state;
}

const today = (state: GameState): ReturnType<typeof teaToday> =>
  teaToday(state.day, state.villagers, state.teaSpots, state.teaHouse);

const tileOf = (body: { x: number; y: number }): { x: number; y: number } => ({
  x: Math.floor(body.x / TILE),
  y: Math.floor(body.y / TILE),
});

/** Rain all afternoon, the clock stopped at tea time: then it clears up after tea. */
function rainyTea(state: GameState, config: IslandConfig): void {
  Object.assign(state, { timeOfDay: 0.65 });
  Object.assign(state.weather, { raining: true, intensity: 1, timeLeft: 1e9 });
  for (let i = 0; i < 120 / STEP; i++) stepGame(state, STEP, config);
}

function clearUp(state: GameState): void {
  Object.assign(state, { timeOfDay: 0.76 });
  Object.assign(state.weather, { raining: false, intensity: 0 });
  state.rainSense.raining = false;
}

describe('afternoon tea at a neighbour’s doorstep', () => {
  it.each(SEEDS)(
    'a clear spot by the door: nothing solid touches it, off the paths (seed %i)',
    (seed) => {
      const state = afternoon(seed, 1);
      const { world } = state;
      expect(state.teaSpots.size).toBeGreaterThan(0);
      for (const spot of state.teaSpots.values()) {
        const { x, y } = spot.table;
        for (let ny = y - 1; ny <= y + 1; ny++) {
          for (let nx = x - 2; nx <= x + 2; nx++) {
            expect(world.blocked[toIndex(world, nx, ny)], `${String(nx)},${String(ny)}`).toBe(0);
          }
        }
        for (let dx = -1; dx <= 1; dx++) {
          expect(world.terrain[toIndex(world, x + dx, y)]).not.toBe(TileId.Path);
        }
      }
    },
  );

  it.each([...SEEDS, 33])(
    'keeps off the spots where the evening gathering stands (seed %i)',
    (seed) => {
      const state = afternoon(seed, 1);
      const key = (t: { x: number; y: number }): string => `${String(t.x)},${String(t.y)}`;
      const gather = new Set(state.routinePlaces.gather.map((spot) => key(spot.tile)));
      for (const spot of [...state.teaSpots.values(), ...state.teaHouse]) {
        for (const t of [spot.table, spot.left.goal, spot.right.goal]) {
          expect(gather.has(key(t))).toBe(false);
        }
      }
    },
  );

  it.each(DOORSTEP_SEEDS)('(seed %i has no tea house)', (seed) => {
    expect(afternoon(seed, 0).teaHouse).toEqual([]);
  });

  it.each(DOORSTEP_SEEDS)(
    'the day’s two sit facing each other across the table (seed %i)',
    (seed) => {
      for (const day of TEA_DAYS) {
        const state = afternoon(seed, day);
        const tea = today(state);
        if (!tea) throw new Error('no tea');
        expect(tea.spot.furnished).toBe(false);
        expect(tea.others).toEqual([]);
        let together = false;
        for (let i = 0; i < (0.26 * DRY.dayNight.dayLengthSeconds) / STEP; i++) {
          stepGame(state, STEP, DRY);
          const { host, guest } = tea;
          if (
            host.sitting &&
            guest.sitting &&
            host.activity === 'tea' &&
            guest.activity === 'tea'
          ) {
            together = true;
            expect(host.facing).toBe('right');
            expect(guest.facing).toBe('left');
            expect(tileOf(host).x).toBe(tea.spot.table.x - 1);
            expect(tileOf(guest).x).toBe(tea.spot.table.x + 1);
          }
        }
        expect(together, `day ${String(day)}`).toBe(true);
        // Then on to the gathering.
        expect(tea.host.activity).not.toBe('tea');
      }
    },
  );

  it('in the rain they have it indoors at the host’s, and the guest comes out of that door', () => {
    const state = afternoon(DOORSTEP_SEEDS[0] ?? 12, 2, STILL);
    const tea = today(state);
    if (!tea) throw new Error('no tea');
    rainyTea(state, STILL);
    expect(tea.host.hidden).toBe(true);
    expect(tea.guest.hidden).toBe(true);
    expect(tea.guest.indoorsAt).toEqual(tea.host.door);
    clearUp(state);
    // One at a time, as the doorstep is clear (they don't live alone): the guest out of that same door.
    let firstStep: { x: number; y: number } | null = null;
    for (let i = 0; i < 10 / STEP && !firstStep; i++) {
      stepGame(state, STEP, STILL);
      if (!tea.guest.hidden) firstStep = tileOf(tea.guest);
    }
    expect(firstStep).toEqual(tea.host.door);
  });
});

describe('afternoon tea at the tea house', () => {
  it.each(SEEDS)('its terrace: two tables, a stool either side of each (seed %i)', (seed) => {
    const state = afternoon(seed, 0);
    expect(state.teaHouse).toHaveLength(2);
    for (const table of state.teaHouse) {
      expect(table.furnished).toBe(true);
      expect(table.left.bench?.kind).toBe('tea_stool_right');
      expect(table.right.bench?.kind).toBe('tea_stool_left');
      expect(table.left.bench?.x).toBe(table.table.x - 1);
      expect(table.right.bench?.x).toBe(table.table.x + 1);
    }
  });

  it.each(SEEDS)('the day’s two at one table, the third regular at the other (seed %i)', (seed) => {
    for (const day of TEA_DAYS) {
      const state = afternoon(seed, day);
      const tea = today(state);
      if (!tea) throw new Error('no tea');
      const [first, second] = state.teaHouse;
      expect(tea.spot).toBe(first);
      const [other] = tea.others;
      if (!other || !second) throw new Error('nobody dropped in');
      expect(other.seat).toBe(second.left);
      const sat = { host: false, guest: false, other: false };
      for (let i = 0; i < (0.3 * DRY.dayNight.dayLengthSeconds) / STEP; i++) {
        stepGame(state, STEP, DRY);
        const seated = (v: (typeof state.villagers)[number], stool: number): boolean =>
          v.activity === 'tea' && v.sitting !== null && tileOf(v).x === stool;
        if (seated(tea.host, tea.spot.table.x - 1)) {
          sat.host = true;
          expect(tea.host.facing).toBe('right');
        }
        if (seated(tea.guest, tea.spot.table.x + 1)) {
          sat.guest = true;
          expect(tea.guest.facing).toBe('left');
        }
        if (seated(other.villager, second.table.x - 1)) sat.other = true;
      }
      expect(sat, `day ${String(day)}`).toEqual({ host: true, guest: true, other: true });
      // Then on to the gathering.
      for (const v of [tea.host, tea.guest, other.villager]) expect(v.activity).not.toBe('tea');
    }
  });

  it.each([46, 1])('in the rain they all have it inside (seed %i)', (seed) => {
    const state = afternoon(seed, 2, STILL);
    const tea = today(state);
    const house = state.world.objects.find((o) => o.kind === 'tea_house');
    if (!tea || !house) throw new Error('no tea house');
    rainyTea(state, STILL);
    const door = getDoorFrontTile(house);
    for (const v of [tea.host, tea.guest, ...tea.others.map((o) => o.villager)]) {
      expect(v.hidden, v.role).toBe(true);
      expect(v.indoorsAt, v.role).toEqual(door);
    }
    // Out of the tea house door again, one at a time, once it clears up.
    clearUp(state);
    for (let i = 0; i < 20 / STEP; i++) stepGame(state, STEP, STILL);
    for (const v of [tea.host, tea.guest, ...tea.others.map((o) => o.villager)]) {
      // (Some go straight on to the inn.)
      expect(v.indoorsAt, v.role).not.toEqual(door);
    }
  });

  it('there is none on the afternoon before the lanterns on the lake', () => {
    const state = afternoon(46, 2);
    // (From the time for tea on: who had a cup indoors before lunch has gone.)
    Object.assign(state, { seasonStart: 'summer', timeOfDay: 0.59 });
    let anyone = false;
    for (let i = 0; i < (0.25 * DRY.dayNight.dayLengthSeconds) / STEP; i++) {
      stepGame(state, STEP, DRY);
      anyone ||= state.villagers.some((v) => v.activity === 'tea');
    }
    expect(anyone).toBe(false);
  });

  it('you can sit across from the one who dropped in, and they talk', () => {
    const state = afternoon(46, 0);
    const tea = today(state);
    const [, second] = state.teaHouse;
    const other = tea?.others[0]?.villager;
    if (!second || !other || !second.right.bench) throw new Error('no table');
    // (Already about there: the long walk over is not what this is about.)
    Object.assign(other, {
      x: (second.right.goal.x + 0.5) * TILE,
      y: (second.right.goal.y + 0.5) * TILE,
      route: [],
    });
    // (Not at his lunch, on the stump at home.)
    const atTea = (): boolean => other.activity === 'tea' && other.sitting !== null;
    for (let i = 0; i < (0.24 * DRY.dayNight.dayLengthSeconds) / STEP && !atTea(); i++)
      stepGame(state, STEP, DRY);
    expect(other.sitting).not.toBeNull();
    // The player takes the free stool across the table.
    Object.assign(state, { mapId: 'island' });
    Object.assign(state.player, {
      x: (second.right.goal.x + 0.5) * TILE,
      y: (second.right.goal.y + 0.5) * TILE,
    });
    expect(sitOn(state.player, second.right.bench, TILE, state.villagers)).toBe(true);
    let spoke = false;
    for (let i = 0; i < 12 / STEP && !spoke; i++) {
      stepGame(state, STEP, DRY);
      spoke = state.company.villagerId === other.id && state.dialog !== null;
    }
    expect(state.player.facing).toBe('left');
    expect(spoke).toBe(true);
    const lines = [...SITTING_TOGETHER.tea.day, ...SITTING_TOGETHER.tea.night];
    expect(lines).toContain(state.dialog?.pages[0]);
  });
});
