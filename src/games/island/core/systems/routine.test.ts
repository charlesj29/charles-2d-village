import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG, type IslandConfig } from '../config';
import { createGameState, setHeldTime, stepGame, type GameState } from '../game/gameState';
import { isNeighbour } from '../entities/villager';
import { generateValidWorld } from '../generation/testUtils';
import { MIDNIGHT } from './dayNight';
import { villagerGreeting } from './guidance';
import { activityAt } from './routine';
import { freeSpots, sitOn } from './seat';
import { TileId } from '../world/tiles';

const STEP = 1 / 30;
const TILE = ISLAND_CONFIG.map.tileSizePx;
/** The clock stands still, so the village stays in one part of the day; and it stays dry. */
const STILL: IslandConfig = {
  ...ISLAND_CONFIG,
  dayNight: { ...ISLAND_CONFIG.dayNight, dayLengthSeconds: 1e9 },
  weather: {
    ...ISLAND_CONFIG.weather,
    startChance: 0,
    rainingOnArrival: 0,
  },
};

function villageAt(time: number, seed = 46): GameState {
  const state = createGameState(generateValidWorld(seed), STILL);
  // The player waits indoors, so nobody has to walk round them.
  Object.assign(state, { mapId: 'cottage', timeOfDay: time });
  return state;
}

function wait(state: GameState, seconds: number): void {
  for (let i = 0; i < seconds / STEP; i++) stepGame(state, STEP, STILL);
}

const byRole = (state: GameState, role: string) => {
  const villager = state.villagers.find((v) => v.role === role);
  if (!villager) throw new Error(`no ${role}`);
  return villager;
};

describe('activityAt', () => {
  const schedule = ISLAND_CONFIG.villagerDay.keeper;
  it('follows the schedule and wraps past midnight', () => {
    expect(activityAt(schedule, 0.25)).toBe('sweep');
    expect(activityAt(schedule, 0.3)).toBe('water');
    expect(activityAt(schedule, 0.4)).toBe('shop');
    expect(activityAt(schedule, 0.75)).toBe('gather');
    expect(activityAt(schedule, 0.9)).toBe('home');
    expect(activityAt(schedule, 0.05)).toBe('home');
  });
});

/** Not of the village: here for a day now and then. */
const OFF_THE_BOAT: ReadonlySet<string> = new Set(['visitor', 'merchant']);
/** (The neighbours have days of their own: see neighbours.test.ts.) */
const others = (state: GameState): GameState['villagers'] =>
  state.villagers.filter((v) => !isNeighbour(v.role));

describe('the village day', () => {
  it('finds the stall, the well, the dock end, the plaza bench and room to gather', () => {
    const places = villageAt(0.3).routinePlaces;
    expect(places.stall).not.toBeNull();
    expect(places.well).not.toBeNull();
    expect(places.dock).not.toBeNull();
    expect(places.bench).not.toBeNull();
    expect(places.gather.length).toBeGreaterThanOrEqual(3);
  });

  it.each([46, 1, 7])('sends everyone to their morning chores (seed %i)', (seed) => {
    const state = villageAt(0.24, seed);
    wait(state, 90);
    for (const villager of others(state)) {
      // (The baker is in the bakery till the market opens: see bakeryRoom.test.ts.)
      const away = villager.role === 'baker' || OFF_THE_BOAT.has(villager.role);
      // (The postman's round may be done by now, and Pip back in the post office.)
      if (villager.role !== 'postman') expect(villager.hidden, villager.role).toBe(away);
      // (The postman goes from door to door: see post.test.ts. The visitor is away: visitor.test.ts, and
      // the merchant: merchant.test.ts.)
      if (villager.role === 'visitor' || villager.role === 'merchant') continue;
      if (!villager.errand || villager.role === 'postman') continue;
      expect(villager.atErrand, `${villager.role} doing ${villager.activity}`).toBe(true);
      expect(Math.floor(villager.x / TILE)).toBe(villager.errand.goal.x);
    }
    expect(byRole(state, 'baker').activity).toBe('oven');
    expect(byRole(state, 'owl').activity).toBe('fish');
  });

  it.each([
    [0.24, { keeper: 'sweep', baker: 'oven', owl: 'fish', rancher: 'coopOpen' }],
    [0.31, { keeper: 'water', baker: 'bake', owl: 'fish', rancher: 'eggs' }],
    // (What the rain spoils is spent at the inn: a word by the well, a stroll, a book, the gathering.)
    [0.36, { keeper: 'home', baker: 'bake', owl: 'fish', rancher: 'eggRun' }],
    // (Nell is at home then anyway, for something to eat.)
    [0.54, { keeper: 'home', baker: 'bake', owl: 'inn', rancher: 'cook' }],
    // (The first day's afternoon tea is the keeper's and the baker's: indoors, in the rain; sooner
    // than other days', as it ends at the campfire.)
    [0.6, { keeper: 'tea', baker: 'tea', owl: 'soak', rancher: 'cook' }],
    [0.65, { keeper: 'tea', baker: 'tea', owl: 'soak', rancher: 'brush' }],
    [0.74, { keeper: 'inn', baker: 'inn', owl: 'inn', rancher: 'inn' }],
  ] as const)('in the rain everyone is at their work for the time of day (%f)', (time, doing) => {
    for (const seed of [46, 1, 3]) {
      const state = villageAt(time, seed);
      Object.assign(state.weather, { raining: true, intensity: 1, timeLeft: 1e9 });
      wait(state, 200);
      for (const [role, activity] of Object.entries(doing)) {
        const villager = byRole(state, role);
        expect(villager.activity, `${role} on ${String(seed)}`).toBe(activity);
        if (activity === 'inn') expect(villager.hidden, role).toBe(true);
        expect(villager.atErrand, role).toBe(true);
      }
    }
  });

  it('but not when the gathering is nearly over: then they stay on at the inn', () => {
    const state = villageAt(0.87);
    Object.assign(state.weather, { raining: true, intensity: 1, timeLeft: 1e9 });
    wait(state, 30);
    expect(byRole(state, 'baker').activity).toBe('inn');
    Object.assign(state.weather, { raining: false, intensity: 0, timeLeft: 1e9 });
    wait(state, 60);
    for (const role of ['keeper', 'baker']) expect(byRole(state, role).activity, role).toBe('inn');
  });

  it('comes back out to the gathering if the rain stops before bedtime', () => {
    const state = villageAt(0.74);
    Object.assign(state.weather, { raining: true, intensity: 1, timeLeft: 1e9 });
    wait(state, 120);
    expect(byRole(state, 'baker').hidden).toBe(true);
    Object.assign(state.weather, { raining: false, intensity: 0, timeLeft: 1e9 });
    wait(state, 150);
    for (const role of ['keeper', 'baker', 'rancher']) {
      expect(byRole(state, role).activity, role).toBe('gather');
      expect(byRole(state, role).sitting, role).not.toBeNull();
    }
  });

  it('a moment of rain changes nothing', () => {
    const state = villageAt(0.74);
    wait(state, 150);
    Object.assign(state.weather, { raining: true, intensity: 1, timeLeft: 1e9 });
    wait(state, ISLAND_CONFIG.rainyDay.reactSeconds - 1);
    expect(byRole(state, 'baker').activity).toBe('gather');
  });

  it('sends the others home at night, while the night owl sits on the plaza bench', () => {
    const state = villageAt(0.95);
    wait(state, 90);
    expect(byRole(state, 'baker').hidden).toBe(true);
    expect(byRole(state, 'keeper').hidden).toBe(true);
    const owl = byRole(state, 'owl');
    expect(owl.hidden).toBe(false);
    expect(owl.sitting).not.toBeNull();
  });

  it('takes the night owl for a soak in the hot spring before the evening', () => {
    const state = villageAt(0.65);
    wait(state, 120);
    const owl = byRole(state, 'owl');
    expect(owl.activity).toBe('soak');
    expect(owl.sitting?.soaking).toBe(true);
  });

  it('on a campfire evening, sits the village round the beach campfire', () => {
    const state = villageAt(0.74);
    state.day = 0;
    wait(state, 150);
    const fire = state.world.objects.find((o) => o.kind === 'campfire');
    if (!fire) throw new Error('no campfire');
    for (const role of ['baker', 'keeper', 'owl']) {
      const villager = byRole(state, role);
      expect(villager.sitting, role).not.toBeNull();
      expect(Math.abs(villager.x / TILE - (fire.x + 1)), role).toBeLessThan(4);
      expect(Math.abs(villager.y / TILE - (fire.y + 1)), role).toBeLessThan(4);
    }
  });

  it.each([46, 1, 2, 3, 7])(
    'has a seat for everyone at the campfire, and for you (seed %i)',
    (seed) => {
      const state = createGameState(generateValidWorld(seed), STILL);
      Object.assign(state, { mapId: 'cottage', timeOfDay: 0.74, day: 0 });
      wait(state, 200);
      // (The visitor and the merchant have gone home on the boat by the evening.)
      // (Nor do the neighbours come: there aren't the seats. They keep to the well.)
      const village = others(state).filter(
        (v) => !OFF_THE_BOAT.has(v.role) && (v.role !== 'owl' || v.activity === 'owl'),
      );
      expect(village).toHaveLength(6);
      for (const v of village) expect(v.sitting, v.role).not.toBeNull();
      // All on different places.
      expect(new Set(village.map((v) => `${String(v.x)},${String(v.y)}`)).size).toBe(6);
      const seats = state.world.objects.filter((o) => o.kind.startsWith('log_'));
      const room = seats.flatMap((seat) => freeSpots(state.player, seat, TILE, state.villagers));
      expect(room.length).toBeGreaterThanOrEqual(1);
    },
  );

  it('someone whose seat you took finds another', () => {
    const state = createGameState(generateValidWorld(46), STILL);
    Object.assign(state, { mapId: 'cottage', timeOfDay: 0.74, day: 0 });
    wait(state, 0.1);
    const baker = byRole(state, 'baker');
    const theirs = baker.errand?.bench;
    if (!theirs) throw new Error('no seat');
    // You are on the island, sitting in the baker's place.
    Object.assign(state, { mapId: 'island' });
    Object.assign(state.player, {
      x: (baker.errand?.goal.x ?? 0) * TILE + TILE / 2,
      y: (theirs.y + 1) * TILE + 8,
    });
    expect(sitOn(state.player, theirs, TILE)).toBe(true);
    wait(state, 220);
    expect(state.player.sitting).not.toBeNull();
    for (const v of others(state).filter((v) => !OFF_THE_BOAT.has(v.role))) {
      expect(v.sitting, v.role).not.toBeNull();
      expect(v.x === state.player.x && v.y === state.player.y, v.role).toBe(false);
    }
  });

  it('on other evenings, gathers round the well', () => {
    const state = villageAt(0.74);
    state.day = 1;
    wait(state, 150);
    const fire = state.world.objects.find((o) => o.kind === 'campfire');
    if (!fire) throw new Error('no campfire');
    const keeper = byRole(state, 'keeper');
    expect(keeper.activity).toBe('gather');
    expect(Math.abs(keeper.x / TILE - fire.x) + Math.abs(keeper.y / TILE - fire.y)).toBeGreaterThan(
      4,
    );
  });

  it('Old Tom lives in the farmhouse and goes about his chores at the chicken run', () => {
    const feeding = villageAt(0.26);
    const tom = byRole(feeding, 'rancher');
    const house = feeding.world.objects.find((o) => o.kind === 'farmhouse');
    const trough = feeding.world.objects.find((o) => o.kind === 'feed_trough');
    if (!house || !trough) throw new Error('no farm');
    wait(feeding, 60);
    expect(tom.activity).toBe('feed');
    expect(tom.atErrand).toBe(true);
    expect(Math.floor(tom.x / TILE)).toBe(trough.x + 2);
    expect(Math.floor(tom.y / TILE)).toBe(trough.y);
    // At night he is home, in the farmhouse.
    const night = villageAt(0.95);
    wait(night, 90);
    expect(byRole(night, 'rancher').hidden).toBe(true);
  });

  it('keeps the held night of the day/night button', () => {
    const state = villageAt(0.3);
    setHeldTime(state, MIDNIGHT);
    wait(state, 90);
    expect(byRole(state, 'baker').hidden).toBe(true);
  });

  it('comes back out of the front door in the morning', () => {
    const state = villageAt(0.95);
    wait(state, 60);
    const baker = byRole(state, 'baker');
    expect(baker.hidden).toBe(true);
    state.timeOfDay = 0.37;
    wait(state, 1);
    expect(baker.hidden).toBe(false);
    expect(Math.floor(baker.y / TILE)).toBeLessThanOrEqual(baker.door.y + 1);
  });
});

describe('greetings', () => {
  it('fit what the villager is doing, else the time of day', () => {
    expect(villagerGreeting('bake', 'morning')).toMatch(/bread/);
    expect(villagerGreeting('fish', 'morning')).toMatch(/biting/);
    expect(villagerGreeting('wander', 'afternoon')).toBe('Good afternoon!');
    expect(villagerGreeting('owl', 'night')).toMatch(/stars/);
    expect(villagerGreeting('owl', 'evening')).toMatch(/evening/i);
  });

  it("follow the keeper's doorstep chore through the seasons", () => {
    expect(villagerGreeting('sweep', 'morning')).toMatch(/doorstep/);
    expect(villagerGreeting('sweep', 'morning', false, 'can')).toMatch(/flowers/);
    expect(villagerGreeting('sweep', 'morning', false, 'rake')).toMatch(/leaves/);
    expect(villagerGreeting('sweep', 'morning', true, 'rake')).toMatch(/Wet leaves/);
    expect(villagerGreeting('sweep', 'morning', false, 'shovel')).toMatch(/path/);
    expect(villagerGreeting('sweep', 'morning', true, 'shovel')).toMatch(/falls/);
  });
});

describe('who lives where', () => {
  it('puts the baker in the bakery when the village has one', () => {
    let checked = 0;
    for (const seed of [46, 1, 2, 3, 7, 12]) {
      const state = villageAt(0.3, seed);
      const bakery = state.world.objects.find((o) => o.kind === 'house_bakery');
      if (!bakery) continue;
      const baker = byRole(state, 'baker');
      expect(baker.door.x).toBeGreaterThanOrEqual(bakery.x);
      expect(baker.door.x).toBeLessThan(bakery.x + 5);
      expect(baker.door.y).toBe(bakery.y + 3);
      checked += 1;
    }
    expect(checked).toBeGreaterThan(0);
  });
});

describe('sharing the dock', () => {
  it.each([46, 1, 7])('waits beside the way onto the dock, never blocking it (seed %i)', (seed) => {
    const state = villageAt(0.3, seed);
    const { dockWait, dockTiles } = state.routinePlaces;
    const world = state.world;
    if (!dockWait) throw new Error('no place to wait');
    const waitIndex = dockWait.tile.y * world.width + dockWait.tile.x;
    expect(dockTiles.has(waitIndex)).toBe(false);
    expect(world.terrain[waitIndex]).not.toBe(TileId.Path);
    // With someone standing there, the dock can still be reached from the cottage door.
    const start = world.spawn.y * world.width + world.spawn.x;
    const seen = new Set([start]);
    const queue = [start];
    for (const at of queue) {
      const x = at % world.width;
      const y = Math.floor(at / world.width);
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const) {
        const next = (y + dy) * world.width + x + dx;
        if (seen.has(next) || next === waitIndex) continue;
        if (world.blocked[next] !== 0 && !dockTiles.has(next)) continue;
        seen.add(next);
        queue.push(next);
      }
    }
    for (const plank of dockTiles) expect(seen.has(plank)).toBe(true);
  });

  it('lets the player have the dock: waits on the shore, then goes out once it is clear', () => {
    const state = createGameState(generateValidWorld(46), STILL);
    Object.assign(state, { timeOfDay: 0.3 });
    const end = state.routinePlaces.dock;
    if (!end) throw new Error('no dock');
    // The player stands on the dock, near its end.
    Object.assign(state.player, {
      x: (end.tile.x + 0.5) * TILE,
      y: (end.tile.y + 0.5) * TILE,
    });
    Object.assign(state.player, { previousX: state.player.x, previousY: state.player.y });
    wait(state, 90);
    const owl = byRole(state, 'owl');
    const owlTile = Math.floor(owl.y / TILE) * state.world.width + Math.floor(owl.x / TILE);
    expect(state.routinePlaces.dockTiles.has(owlTile)).toBe(false);
    expect(owl.atErrand).toBe(false);
    // The player walks off home; the night owl goes out to fish.
    Object.assign(state, { mapId: 'cottage' });
    wait(state, 60);
    expect(owl.atErrand).toBe(true);
    expect(owl.activity).toBe('fish');
  });
});
