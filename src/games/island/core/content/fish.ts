// What bites at the dock: each catch, when it bites (seasons, day or night), how often, and what
// the message says when you reel it in. Plus what the angler says about your best catch.
import type { Season } from '../systems/seasons';

export const FISH_IDS = [
  'perch',
  'roach',
  'carp',
  'trout',
  'pike',
  'eel',
  'catfish',
  'boot',
  'goldenCarp',
] as const;
export type FishId = (typeof FISH_IDS)[number];

/** When something bites: by day (morning to evening), at night, or either. */
export type BiteTime = 'day' | 'night' | 'any';

export interface Fish {
  /** As in "You caught …!" */
  readonly name: string;
  readonly line: string;
  /** The seasons it bites in (none listed: all year). */
  readonly seasons?: readonly Season[];
  readonly time: BiteTime;
  /** How likely, against the others biting at the same time. */
  readonly weight: number;
  /** How much the angler thinks of it (the best you've caught is the one they mention). */
  readonly prize: number;
}

export const FISH: Readonly<Record<FishId, Fish>> = {
  perch: {
    name: 'a perch',
    line: 'Green and striped, with a spiky fin. A proper lake fish.',
    time: 'day',
    weight: 6,
    prize: 2,
  },
  roach: {
    name: 'a roach',
    line: 'Small and silver, with red eyes. It still counts.',
    time: 'any',
    weight: 6,
    prize: 1,
  },
  carp: {
    name: 'a carp',
    line: 'Big and bronze, and in no hurry at all.',
    seasons: ['spring', 'summer'],
    time: 'day',
    weight: 3,
    prize: 4,
  },
  trout: {
    name: 'a trout',
    line: 'Speckled all over, and quick. It nearly got away.',
    seasons: ['spring', 'autumn'],
    time: 'any',
    weight: 3,
    prize: 4,
  },
  pike: {
    name: 'a pike',
    line: 'Long, with a lot of teeth. It looks rather offended.',
    seasons: ['autumn', 'winter'],
    time: 'any',
    weight: 2,
    prize: 5,
  },
  eel: {
    name: 'an eel',
    line: 'It came up wriggling in the moonlight.',
    time: 'night',
    weight: 4,
    prize: 3,
  },
  catfish: {
    name: 'a catfish',
    line: 'Whiskers and all. It only comes out after dark.',
    seasons: ['summer', 'autumn'],
    time: 'night',
    weight: 2,
    prize: 5,
  },
  boot: {
    name: 'an old boot',
    line: 'Just the left one. Someone in the village must be missing it.',
    time: 'any',
    weight: 1,
    prize: 0,
  },
  goldenCarp: {
    name: 'a golden carp',
    line: 'It shines like a coin. Nobody is going to believe this.',
    time: 'any',
    weight: 0.4,
    prize: 9,
  },
};

/** The message when something comes up on the line. */
export function catchPages(id: FishId, newKinds: number | null): readonly string[] {
  const fish = FISH[id];
  const caught = `You caught ${fish.name}! ${fish.line}`;
  // A new kind for this visit: how many of them there are so far.
  return newKinds === null
    ? [caught]
    : [caught, `A new one this visit: ${String(newKinds)} of ${String(FISH_IDS.length)} kinds.`];
}

/** The boat sails in where the float is: the line comes in. */
export const BOAT_COMING = 'Here comes the boat! You wind your line in to let it by.';

/** What the angler says when you've been fishing: about the best thing you've caught. */
export function anglerOnYourCatch(best: FishId): string {
  if (best === 'goldenCarp')
    return "A golden carp?! I'm down at that dock every morning and I've never even seen one!";
  if (best === 'boot') return "Caught a boot, I hear. We've all been there. Keep at it!";
  return `I saw you land ${FISH[best].name} off the dock. Not bad at all!`;
}
