import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG } from '../config';
import { createGeese, geesePlaces, updateGeese, type GeeseFlight, type GeeseSky } from './geese';

const STEP = 1 / 60;
const G = ISLAND_CONFIG.geese;
const DAY_SECONDS = ISLAND_CONFIG.dayNight.dayLengthSeconds;
const PLAYER = { x: 600, y: 700 };

const AUTUMN: Omit<GeeseSky, 'day' | 'time' | 'shownTime'> = {
  autumn: 1,
  raining: false,
  player: PLAYER,
  seed: 1234,
};

interface Seen {
  flights: GeeseFlight[];
  /** When each set off (time of day), and the leader's closest pass by the player (px). */
  times: number[];
  closest: number[];
  calls: number;
}

/** A whole day (or `days`) of sky like this; every flock that sets off. */
function watch(sky: Omit<GeeseSky, 'day' | 'time' | 'shownTime'>, days = 1): Seen {
  const geese = createGeese();
  const seen: Seen = { flights: [], times: [], closest: [], calls: 0 };
  for (let i = 0; i < (days * DAY_SECONDS) / STEP; i++) {
    const clock = (i * STEP) / DAY_SECONDS;
    const time = clock - Math.floor(clock);
    const before = geese.flight;
    updateGeese(geese, { ...sky, day: Math.floor(clock), time, shownTime: time }, STEP, G);
    const flight = geese.flight;
    if (flight && flight !== before) {
      seen.flights.push(flight);
      seen.times.push(time);
      seen.closest.push(Infinity);
    }
    if (flight) {
      const [leader] = geesePlaces(flight, flight.elapsed, G);
      const n = seen.closest.length - 1;
      if (leader) {
        const away = Math.hypot(leader.x - PLAYER.x, leader.y - PLAYER.y);
        seen.closest[n] = Math.min(seen.closest[n] ?? Infinity, away);
      }
    }
  }
  seen.calls = geese.calls;
  return seen;
}

describe('geese flying south', () => {
  it('cross the sky now and then on an autumn day, by day, over the player, heading south', () => {
    const seen = watch(AUTUMN, 3);
    expect(seen.flights.length).toBeGreaterThanOrEqual(3);
    for (const [i, flight] of seen.flights.entries()) {
      expect(flight.dirY).toBeGreaterThan(Math.cos(G.turnRadians) - 1e-9);
      expect(flight.size).toBeGreaterThanOrEqual(G.flockSize.min);
      expect(flight.size).toBeLessThanOrEqual(G.flockSize.max);
      expect(seen.times[i]).toBeGreaterThanOrEqual(G.hours[0]);
      expect(seen.times[i]).toBeLessThan(G.hours[1]);
      expect(seen.closest[i]).toBeLessThanOrEqual(G.passWithinPx + 1);
    }
    // Calling as they go.
    expect(seen.calls).toBeGreaterThan(seen.flights.length * 3);
  });

  it('set off out of sight, and are gone again once well past', () => {
    const geese = createGeese();
    let sky: GeeseSky = { ...AUTUMN, day: 0, time: 0.4, shownTime: 0.4 };
    updateGeese(geese, sky, STEP, G);
    // (Into the next stretches of the day until a flock comes.)
    for (let slot = 1; slot < 200 && !geese.flight; slot++) {
      const time = 0.3 + ((slot / G.slotsPerDay) % 0.4);
      sky = { ...sky, day: Math.floor(slot / 5), time, shownTime: time };
      updateGeese(geese, sky, STEP, G);
    }
    const flight = geese.flight;
    if (!flight) throw new Error('no geese');
    const [leader] = geesePlaces(flight, 0, G);
    expect(Math.hypot((leader?.x ?? 0) - PLAYER.x, (leader?.y ?? 0) - PLAYER.y)).toBeGreaterThan(
      G.approachPx * 0.95,
    );
    expect(leader?.y ?? 0).toBeLessThan(PLAYER.y);
    for (let i = 0; i < G.approachPx / G.speedPx / STEP - 2; i++) {
      updateGeese(geese, sky, STEP, G);
    }
    expect(geese.flight).toBe(flight);
    for (let i = 0; i < G.approachPx / G.speedPx / STEP + 2; i++) {
      updateGeese(geese, sky, STEP, G);
    }
    expect(geese.flight).toBeNull();
  });

  it('never in other seasons, in the rain, or with nobody out on the island to see them', () => {
    expect(watch({ ...AUTUMN, autumn: G.fromAutumn - 0.01 }).flights).toHaveLength(0);
    expect(watch({ ...AUTUMN, raining: true }).flights).toHaveLength(0);
    expect(watch({ ...AUTUMN, player: null }).flights).toHaveLength(0);
  });

  it('the same island, the same flocks', () => {
    expect(watch(AUTUMN, 2).times).toEqual(watch(AUTUMN, 2).times);
    expect(watch({ ...AUTUMN, seed: 99 }, 2).times).not.toEqual(watch(AUTUMN, 2).times);
  });

  it('fly in a V: the leader ahead, the rest trailing back by turns left and right, apart', () => {
    const flight: GeeseFlight = {
      fromX: 0,
      fromY: 0,
      dirX: 0,
      dirY: 1,
      size: 7,
      lengthPx: 760,
      elapsed: 0,
    };
    const places = geesePlaces(flight, 3, G);
    expect(places).toHaveLength(7);
    const [leader, ...rest] = places;
    if (!leader) throw new Error('no leader');
    for (const [i, goose] of rest.entries()) {
      // Behind the leader (further north), out to one side or the other by turns.
      expect(goose.y).toBeLessThan(leader.y - 1);
      const first = Math.sign((rest[0]?.x ?? 0) - leader.x);
      expect(first).not.toBe(0);
      expect(Math.sign(goose.x - leader.x)).toBe(i % 2 === 0 ? first : -first);
    }
    for (let a = 0; a < places.length; a++) {
      for (let b = a + 1; b < places.length; b++) {
        const A = places[a];
        const B = places[b];
        if (A && B) expect(Math.hypot(A.x - B.x, A.y - B.y)).toBeGreaterThan(8);
      }
    }
  });
});
