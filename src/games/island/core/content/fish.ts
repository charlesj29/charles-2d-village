// What bites at the dock (and in winter through the ice): each catch, when it bites (seasons, day or night), how often, and what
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
  'char',
  'burbot',
  'boot',
  'goldenCarp',
] as const;
export type FishId = (typeof FISH_IDS)[number];

/** When something bites: by day (morning to evening), at night, or either. */
export type BiteTime = 'day' | 'night' | 'any';

export interface Fish {
  /** As in "You caught …!" */
  readonly name: string;
  /** Its name in the fish journal. */
  readonly title: string;
  readonly line: string;
  /** The seasons it bites in (none listed: all year). */
  readonly seasons?: readonly Season[];
  readonly time: BiteTime;
  /** Only comes up through a hole in the winter ice. */
  readonly throughIce?: boolean;
  /** How likely, against the others biting at the same time. */
  readonly weight: number;
  /** How much the angler thinks of it (the best you've caught is the one they mention). */
  readonly prize: number;
}

export const FISH: Readonly<Record<FishId, Fish>> = {
  perch: {
    name: 'a perch',
    title: 'Perch',
    line: 'Green and striped, with a spiky fin. A proper lake fish.',
    time: 'day',
    weight: 6,
    prize: 2,
  },
  roach: {
    name: 'a roach',
    title: 'Roach',
    line: 'Small and silver, with red eyes. It still counts.',
    time: 'any',
    weight: 6,
    prize: 1,
  },
  carp: {
    name: 'a carp',
    title: 'Carp',
    line: 'Big and bronze, and in no hurry at all.',
    seasons: ['spring', 'summer'],
    time: 'day',
    weight: 3,
    prize: 4,
  },
  trout: {
    name: 'a trout',
    title: 'Trout',
    line: 'Speckled all over, and quick. It nearly got away.',
    seasons: ['spring', 'autumn'],
    time: 'any',
    weight: 3,
    prize: 4,
  },
  pike: {
    name: 'a pike',
    title: 'Pike',
    line: 'Long, with a lot of teeth. It looks rather offended.',
    seasons: ['autumn', 'winter'],
    time: 'any',
    weight: 2,
    prize: 5,
  },
  eel: {
    name: 'an eel',
    title: 'Eel',
    line: 'It came up wriggling in the moonlight.',
    time: 'night',
    weight: 4,
    prize: 3,
  },
  catfish: {
    name: 'a catfish',
    title: 'Catfish',
    line: 'Whiskers and all. It only comes out after dark.',
    seasons: ['summer', 'autumn'],
    time: 'night',
    weight: 2,
    prize: 5,
  },
  char: {
    name: 'an arctic char',
    title: 'Arctic Char',
    line: 'Silver-green with a rosy belly. It likes the water as cold as it comes.',
    seasons: ['winter'],
    time: 'day',
    weight: 3,
    prize: 5,
    throughIce: true,
  },
  burbot: {
    name: 'a burbot',
    title: 'Burbot',
    line: 'Mottled and slippery, with a whisker on its chin. It only stirs under the ice, after dark.',
    seasons: ['winter'],
    time: 'night',
    weight: 3,
    prize: 6,
    throughIce: true,
  },
  boot: {
    name: 'an old boot',
    title: 'Old Boot',
    line: 'Just the left one. Someone in the village must be missing it.',
    time: 'any',
    weight: 1,
    prize: 0,
  },
  goldenCarp: {
    name: 'a golden carp',
    title: 'Golden Carp',
    line: 'It shines like a coin. Nobody is going to believe this.',
    time: 'any',
    weight: 0.4,
    prize: 9,
  },
};

/** The message when something comes up on the line. */
export function catchPages(id: FishId, newKinds: number | null): readonly string[] {
  const fish = FISH[id];
  const caught = `You caught *${fish.name}*! ${fish.line}`;
  // A new kind for the journal: how many of them there are so far.
  return newKinds === null
    ? [caught]
    : [
        caught,
        `A new one for your journal: ${String(newKinds)} of ${String(FISH_IDS.length)} kinds.`,
      ];
}

/** The boat sails in where the float is: the line comes in. */
export const BOAT_COMING = 'Here comes the boat! You wind your line in to let it by.';

/** What the angler says when you've been fishing: about the best thing you've caught. */
export function anglerOnYourCatch(best: FishId): string {
  if (best === 'goldenCarp')
    return "A golden carp?! I'm down at that dock every morning and I've never even seen one!";
  if (best === 'boot') return "Caught a boot, I hear. We've all been there. Keep at it!";
  const where = FISH[best].throughIce ? 'through the ice' : 'off the dock';
  return `I saw you land ${FISH[best].name} ${where}. Not bad at all!`;
}

/** The fish journal's words. */
export const JOURNAL = {
  /** The whole journal (its Fish and Shore pages). */
  title: 'Journal',
  tab: 'Fish',
  heading: 'Fish Journal',
  empty: 'Nothing caught yet. Walk to the end of the dock, face the water and cast.',
  notYet: '???',
  /** Not caught yet: when to try for it (the golden carp and the boot keep their secret). */
  luck: 'Any time, with a lot of luck.',
  close: 'Close the journal to keep exploring.',
} as const;

const SEASON_NAMES: Readonly<Record<Season, string>> = {
  spring: 'Spring',
  summer: 'Summer',
  autumn: 'Autumn',
  winter: 'Winter',
};
const TIME_NAMES: Readonly<Record<BiteTime, string>> = {
  day: 'by day',
  night: 'at night',
  any: 'day or night',
};

/** When it bites, in a few words: "Spring and Summer, by day"; "Winter, at night, through the ice". */
export function biteLabel(fish: Fish): string {
  const seasons = fish.seasons?.map((season) => SEASON_NAMES[season]) ?? [];
  const when =
    seasons.length === 0
      ? 'All year'
      : seasons.length === 1
        ? (seasons[0] ?? '')
        : `${seasons.slice(0, -1).join(', ')} and ${seasons.at(-1) ?? ''}`;
  return `${when}, ${TIME_NAMES[fish.time]}${fish.throughIce ? ', through the ice' : ''}`;
}

/** How many you've caught and how many kinds: "4 of 9 kinds · 12 caught". */
export function journalTally(kinds: number, fish: number): string {
  return `${String(kinds)} of ${String(FISH_IDS.length)} kinds · ${String(fish)} caught`;
}
