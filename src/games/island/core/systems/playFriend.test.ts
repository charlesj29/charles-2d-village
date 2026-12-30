import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG, type IslandConfig } from '../config';
import { createGameState, stepGame, type GameState } from '../game/gameState';
import { generateValidWorld } from '../generation/testUtils';
import { loadBakedIsland } from '../world/bakedIsland';
import type { World } from '../world/world';
import { tileDistance, tileOf } from './playmateMotion';
import type { PlayMode, Playmates } from './playmates';
import type { Friend } from './playTeam';
import type { Season } from './seasons';

const STEP = 1 / 30;
const DAY_SECONDS = ISLAND_CONFIG.dayNight.dayLengthSeconds;
const DRY: IslandConfig = {
  ...ISLAND_CONFIG,
  weather: { ...ISLAND_CONFIG.weather, startChance: 0, rainingOnArrival: 0 },
};
/** Only this game (as far as a break may go to one). */
const only = (game: 'tag' | 'hide'): IslandConfig => ({
  ...DRY,
  playmates: {
    ...DRY.playmates,
    tagChance: game === 'tag' ? 1 : 0,
    hideChance: game === 'hide' ? 1 : 0,
    kite: { ...DRY.playmates.kite, chance: 0 },
  },
});

interface Play {
  readonly state: GameState;
  readonly p: Playmates;
  readonly friend: Friend;
}

function playing(
  world: World,
  { season = 'summer', day = 1, time = 0.42 }: { season?: Season; day?: number; time?: number },
  config: IslandConfig = DRY,
): Play {
  const state = createGameState(world, config);
  // The player keeps out of it, indoors.
  Object.assign(state, { mapId: 'cottage', seasonStart: season, day, timeOfDay: time });
  const p = state.playmates;
  if (!p?.friend) throw new Error('no friend');
  return { state, p, friend: p.friend };
}

function run(play: Play, seconds: number, config: IslandConfig, each: () => void): void {
  for (let i = 0; i < seconds / STEP; i++) {
    stepGame(play.state, STEP, config);
    each();
  }
}

const home = loadBakedIsland();
const ISLANDS: [string, World][] = [
  ['the home island', home],
  ['seed 46', generateValidWorld(46)],
  ['seed 1', generateValidWorld(1)],
];

describe("the kid's friend", () => {
  it.each(ISLANDS)('lives in another house and goes home at dusk (%s)', (_, world) => {
    const play = playing(world, { time: 0.74 });
    const { p, friend } = play;
    expect(friend.door).not.toBe(p.door);
    run(play, 0.18 * DAY_SECONDS, DRY, () => undefined);
    expect(friend.hidden).toBe(true);
    expect(tileOf(friend, p.ground)).toBe(friend.door);
    // And out again in the morning.
    play.state.timeOfDay = 0.31;
    run(play, 2, DRY, () => undefined);
    expect(friend.hidden).toBe(false);
  });

  it.each(ISLANDS)('keeps on open ground, near the kid when they rest (%s)', (_, world) => {
    const play = playing(world, {});
    const { p, friend } = play;
    let near = 0;
    let resting = 0;
    run(play, 200, DRY, () => {
      expect(p.ground.walkable.has(tileOf(friend, p.ground))).toBe(true);
      if (p.mode !== 'rest' || p.kid.moving || friend.moving) return;
      resting++;
      if (tileDistance(tileOf(p.kid, p.ground), tileOf(friend, p.ground), p.ground) < 3) near++;
    });
    expect(near / Math.max(1, resting)).toBeGreaterThan(0.8);
  });

  it('never walks through the kid or the puppy, whatever they play', () => {
    for (const [name, world] of ISLANDS) {
      const play = playing(world, {});
      const { p, friend } = play;
      let overlaps = 0;
      let steps = 0;
      run(play, 300, DRY, () => {
        steps++;
        const apart = (a: { x: number; y: number }, b: { x: number; y: number }): boolean =>
          Math.abs(a.x - b.x) >= 8 || Math.abs(a.y - b.y) >= 5;
        if (!apart(friend, p.kid) || !apart(friend, p.dog) || !apart(p.kid, p.dog)) overlaps++;
      });
      expect(overlaps / steps, name).toBeLessThan(0.005);
    }
  });

  it('splashes in a puddle of their own, and pats the other side of the snowman', () => {
    const wet = playing(home, {});
    let splashed = false;
    for (let i = 0; i < 6 && !splashed; i++) {
      wet.state.weather.sinceRain = 0;
      run(wet, 12, DRY, () => {
        const tile = tileOf(wet.friend, wet.p.ground);
        const own = wet.p.puddles.includes(tile) && tile !== wet.p.splashAt;
        if (wet.p.mode === 'splash' && own && wet.friend.pose === 'cheer') splashed = true;
      });
    }
    expect(splashed).toBe(true);
    const winter = playing(home, { season: 'winter', day: 0 });
    let patted = false;
    run(winter, 200, DRY, () => {
      const { snowman, mode, ground } = winter.p;
      if (mode !== 'snowman' || !snowman || winter.friend.pose !== 'throw') return;
      patted = true;
      expect(tileOf(winter.friend, ground)).toBe(snowman.spot + 1);
      expect(winter.friend.facing).toBe('left');
    });
    expect(patted).toBe(true);
  });
});

describe('home out of the rain', () => {
  it('they all get in, though the cat shelters on the doorstep', () => {
    const wet: IslandConfig = {
      ...ISLAND_CONFIG,
      weather: { ...ISLAND_CONFIG.weather, rainingOnArrival: 1 },
    };
    const play = playing(home, {}, wet);
    const { p, friend, state } = play;
    run(play, 50, wet, () => {
      state.weather.raining = true;
      state.weather.timeLeft = 60;
    });
    expect(p.kid.hidden).toBe(true);
    expect(friend.hidden).toBe(true);
    expect(tileOf(p.dog, p.ground)).toBe(p.bed);
  });
});

describe('tag', () => {
  it.each(ISLANDS)('they catch each other and swap, over and over (%s)', (_, world) => {
    const config = only('tag');
    const play = playing(world, {}, config);
    let swaps = 0;
    let games = 0;
    let it = play.p.tag.it;
    let mode: PlayMode = play.p.mode;
    run(play, 150, config, () => {
      const { p } = play;
      if (p.mode === 'tag' && mode !== 'tag') games++;
      else if (p.mode === 'tag' && p.tag.it !== it) swaps++;
      it = p.tag.it;
      mode = p.mode;
    });
    expect(games).toBeGreaterThan(1);
    expect(swaps).toBeGreaterThan(games);
  });
});

describe('hide-and-seek', () => {
  it.each(ISLANDS)('one counts, one hides behind a tree and is found (%s)', (_, world) => {
    const config = only('hide');
    const play = playing(world, {}, config);
    const { p } = play;
    expect(p.hideouts.length).toBeGreaterThan(1);
    const hidden = { kid: 0, friend: 0 };
    let counted = 0;
    let found = 0;
    let phase = p.hide?.phase;
    run(play, 280, config, () => {
      const next = p.hide?.phase;
      if (p.hide && next === 'look' && phase === 'count') {
        const who = p.hide.seeker === 'kid' ? 'friend' : 'kid';
        counted++;
        if (p.hideouts.includes(tileOf(p[who] ?? p.kid, p.ground))) hidden[who]++;
      }
      if (next === 'found' && phase !== 'found') found++;
      phase = next;
    });
    // (Each of them, and behind a tree every time, but for somebody in the way.)
    expect(hidden.kid).toBeGreaterThan(0);
    expect(hidden.friend).toBeGreaterThan(0);
    expect(hidden.kid + hidden.friend).toBeGreaterThanOrEqual(counted - 1);
    expect(found).toBeGreaterThanOrEqual(counted - 2);
  });
});

describe('running down to the boat', () => {
  it.each(ISLANDS)(
    'on a boat morning they wave it in and out, off everyone’s places (%s)',
    (_, w) => {
      const play = playing(w, { day: 2, time: 0.295 });
      const { p, state } = play;
      const { shore } = p;
      if (!shore || !state.boat) throw new Error('no shore');
      const taken = [state.boat.meet.goal, state.boat.landing?.tile, state.boat.watch?.tile];
      for (const spot of [shore.kid, shore.friend]) {
        for (const t of taken) if (t) expect(spot).not.toBe(t.y * w.width + t.x);
      }
      let waved = false;
      let both = false;
      run(play, 0.14 * DAY_SECONDS, DRY, () => {
        if (p.mode !== 'boat') return;
        const there =
          tileOf(p.kid, p.ground) === shore.kid && tileOf(play.friend, p.ground) === shore.friend;
        if (there) both = true;
        if (there && p.kid.pose === 'cheer') waved = true;
      });
      expect(both).toBe(true);
      expect(waved).toBe(true);
      // The boat gone, back to the field to play.
      let playingAgain = false;
      run(play, 60, DRY, () => {
        if (p.mode !== 'boat' && p.playground.includes(tileOf(p.kid, p.ground)))
          playingAgain = true;
      });
      expect(playingAgain).toBe(true);
    },
  );

  it('not on a day without the boat, nor in winter', () => {
    for (const [season, day] of [
      ['summer', 1],
      ['winter', 0],
    ] as const) {
      const play = playing(home, { season, day, time: 0.295 });
      run(play, 0.1 * DAY_SECONDS, DRY, () => {
        expect(play.p.mode).not.toBe('boat');
      });
    }
  });
});
