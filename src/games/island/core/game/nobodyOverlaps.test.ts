import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG } from '../config';
import { generateValidWorld } from '../generation/testUtils';
import { isPoultry } from '../systems/animals';
import { forestBodies } from './forestLife';
import { createGameState, stepGame, type GameState } from './gameState';

/** Feet closer than this (map pixels, across and up-down) count as walking through each other. */
const TOO_CLOSE = { x: 8, y: 5 } as const;
/** (Animals included: the chickens and the cat.) Villagers' positions are the middle of their feet box; their feet are this much lower. */
const VILLAGER_FEET_PX = 4;
/** Hens and their chicks may brush past each other in the run, but not for longer than this (looks, 6 a second). */
const BRUSH_PAST_LOOKS = 6;
/** Two who meet head-on in a gap one tile wide squeeze past each other: a look or two. */
const SQUEEZE_PAST_LOOKS = 2;

interface Feet {
  readonly x: number;
  readonly y: number;
  readonly hen?: boolean;
}

function feet(state: GameState): Feet[] {
  const p = state.playmates;
  return [
    // (Not while squeezing past someone met head-on in a one-tile gap: that's for a moment, so
    // nobody is stuck for ever; see wander.ts.)
    ...state.villagers
      .filter((v) => !v.hidden && v.squeezing <= 0)
      .map((v) => ({ x: v.x, y: v.y + VILLAGER_FEET_PX })),
    ...state.rabbits,
    ...state.animals
      .filter((a) => !a.hidden)
      .map((a) => ({ x: a.x, y: a.y, hen: isPoultry(a.kind) })),
    ...(p && !p.kid.hidden ? [p.kid] : []),
    ...(p?.friend && !p.friend.hidden ? [p.friend] : []),
    ...(p ? [p.dog] : []),
    // (The squirrels, the hedgehog and the deer, out on the ground.)
    ...forestBodies(state.forestLife, ISLAND_CONFIG.map.tileSizePx),
  ];
}

function overlapsDuring(time: number, seconds: number): { hens: number; others: number } {
  const state = createGameState(generateValidWorld(46), ISLAND_CONFIG);
  Object.assign(state, { timeOfDay: time });
  const overlaps = { hens: 0, others: 0 };
  for (let i = 0; i < seconds * 60; i++) {
    stepGame(state, 1 / 60, ISLAND_CONFIG);
    if (i % 10 !== 0) continue;
    const all = feet(state);
    for (let a = 0; a < all.length; a++) {
      for (let b = a + 1; b < all.length; b++) {
        const A = all[a];
        const B = all[b];
        if (A && B && Math.abs(A.x - B.x) < TOO_CLOSE.x && Math.abs(A.y - B.y) < TOO_CLOSE.y) {
          overlaps[A.hen && B.hen ? 'hens' : 'others']++;
        }
      }
    }
  }
  return overlaps;
}

describe('nobody walks through anybody', () => {
  it.each([
    ['in the morning', 0.3],
    ['at the evening gathering', 0.74],
  ])('villagers, rabbits, the kid and the puppy keep apart %s', (_, time) => {
    const { hens, others } = overlapsDuring(time, 90);
    expect(others).toBeLessThanOrEqual(SQUEEZE_PAST_LOOKS);
    expect(hens).toBeLessThanOrEqual(BRUSH_PAST_LOOKS);
  });
});
