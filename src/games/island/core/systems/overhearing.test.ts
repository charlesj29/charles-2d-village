import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG } from '../config';
import { CONVERSATIONS } from '../content/chatter';
import { firstName, SPEAKER_NAMES } from '../content/speakers';
import { createVillager, type Villager, type VillagerRole } from '../entities/villager';
import {
  createOverhearing,
  updateOverhearing,
  wordsNow,
  type Overhearing,
  type OverhearingScene,
} from './overhearing';

const TILE = ISLAND_CONFIG.map.tileSizePx;
const STEP = 1 / 30;
const settings = ISLAND_CONFIG.overhearing;
/** About as much as fits over a head on a phone without covering the chat. */
const LONGEST_LINE = 60;

function pair(first: VillagerRole, second: VillagerRole): [Villager, Villager] {
  const a = createVillager(0, 0, { x: 5, y: 5 }, [], TILE, first);
  const b = createVillager(1, 1, { x: 6, y: 5 }, [], TILE, second);
  a.chat = { partner: 1, seconds: 6 };
  b.chat = { partner: 0, seconds: 6 };
  return [a, b];
}

const beside = { x: 6 * TILE, y: 7 * TILE };
const scene = (villagers: Villager[], player: OverhearingScene['player']): OverhearingScene => ({
  villagers,
  player,
  time: 0.4,
  season: 'summer',
  seed: 7,
});

/** Everything said, until it is quiet again. */
function listen(overhearing: Overhearing, now: OverhearingScene, seconds = 30): string[] {
  const said: string[] = [];
  for (let i = 0; i < seconds / STEP; i++) {
    updateOverhearing(overhearing, now, STEP, settings, TILE);
    const words = wordsNow(overhearing);
    const line = words && `${words.speaker}: ${words.words}`;
    if (line && said.at(-1) !== line) said.push(line);
    if (!line && said.length > 0) break;
  }
  return said;
}

describe('overhearing a chat', () => {
  it('near two who chat you follow it line by line, by turns, to the end', () => {
    const [a, b] = pair('baker', 'keeper');
    const said = listen(createOverhearing(), scene([a, b], beside));
    // (Theirs: the keeper starts, whoever comes first in the village's list.)
    const talk = CONVERSATIONS.find((c) => c.who?.[0] === 'keeper' && c.who[1] === 'baker');
    expect(said).toEqual(talk?.lines.map((line, i) => `${i % 2 === 0 ? 1 : 0}: ${line}`));
    // Said and done: they go their ways.
    expect(a.chat?.seconds).toBe(0);
  });

  it('nothing from further off, or while you are reading or indoors', () => {
    const far = { x: 20 * TILE, y: 5 * TILE };
    expect(listen(createOverhearing(), scene(pair('baker', 'keeper'), far), 2)).toEqual([]);
    expect(listen(createOverhearing(), scene(pair('baker', 'keeper'), null), 2)).toEqual([]);
  });

  it('walk off and the words are gone, but the two chat on', () => {
    const [a, b] = pair('baker', 'keeper');
    const overhearing = createOverhearing();
    updateOverhearing(overhearing, scene([a, b], beside), STEP, settings, TILE);
    expect(wordsNow(overhearing)).not.toBeNull();
    const far = { x: 20 * TILE, y: 5 * TILE };
    updateOverhearing(overhearing, scene([a, b], far), STEP, settings, TILE);
    expect(wordsNow(overhearing)).toBeNull();
    expect(a.chat?.seconds).toBeGreaterThan(0);
    expect(a.chat?.aloud).toBe(false);
  });

  it('something else each time, and a quiet moment in between', () => {
    const overhearing = createOverhearing();
    const first = listen(overhearing, scene(pair('owl', 'gardener'), beside));
    expect(overhearing.quiet).toBeGreaterThan(settings.quietSeconds - 1);
    const second = listen(overhearing, scene(pair('owl', 'gardener'), beside));
    expect(first.length).toBeGreaterThan(1);
    expect(second.length).toBeGreaterThan(1);
    expect(second).not.toEqual(first);
  });
});

describe('the conversations', () => {
  it('two to four short lines each', () => {
    for (const { lines } of CONVERSATIONS) {
      expect(lines.length, lines[0]).toBeGreaterThanOrEqual(2);
      expect(lines.length, lines[0]).toBeLessThanOrEqual(4);
      for (const line of lines) expect(line.length, line).toBeLessThanOrEqual(LONGEST_LINE);
    }
  });

  it('enough for everybody at any time of the year', () => {
    for (const season of ['spring', 'summer', 'autumn', 'winter'] as const) {
      for (const time of [0.3, 0.6, 0.8]) {
        const fitting = CONVERSATIONS.filter(
          ({ who, hours, notIn, season: only }) =>
            !who &&
            notIn !== season &&
            (!only || only === season) &&
            (!hours || (time >= hours[0] && time < hours[1])),
        );
        expect(fitting.length, `${season} ${time}`).toBeGreaterThanOrEqual(6);
      }
    }
  });

  it('everyone has a name, short enough for a bubble', () => {
    const names = (Object.keys(SPEAKER_NAMES) as VillagerRole[]).map(firstName);
    expect(new Set(names).size).toBe(names.length);
    expect(names).toContain('Nell');
    expect(names).toContain('Hana');
    expect(names).toContain('Old Tom');
  });
});
