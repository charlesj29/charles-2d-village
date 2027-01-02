// The small favours villagers ask of you: something to take to a neighbour, or something they'd like
// fetched. Who asks, who it is for, what it is, and what they say (when they ask, and when it
// arrives). Which ones come up on a day is in systems/favours.ts. Short pages, in their own voices;
// `*words*` stand out (who or what to look for).
import type { VillagerRole } from '../entities/villager';
import type { Season } from '../systems/seasons';
import type { ShoreFindId } from './shore';

/** Everybody who lives here (not the guests off the boat). */
export type NeighbourlyRole = Exclude<VillagerRole, 'visitor' | 'merchant'>;

export const FAVOUR_ITEMS = [
  'parcel',
  'loaf',
  'eggs',
  'wood',
  'scarf',
  'flowers',
  'can',
  'rollingPin',
  'tea',
  'book',
  'jam',
  'fish',
  'apple',
  'bun',
  'shell',
] as const;
export type FavourItem = (typeof FAVOUR_ITEMS)[number];

/** What you have to get hold of yourself. */
export type FetchItem = Extract<FavourItem, 'fish' | 'apple' | 'bun' | 'shell'>;

export interface Favour {
  readonly from: NeighbourlyRole;
  /** Who it is for: a neighbour, or (something fetched) whoever asked. */
  readonly to: NeighbourlyRole;
  readonly item: FavourItem;
  /** To be fetched first: they don't have it. */
  readonly fetch?: FetchItem;
  /** Only in these seasons (any, if left out). */
  readonly seasons?: readonly Season[];
  readonly ask: readonly string[];
  readonly thanks: string;
}

const NOT_WINTER: readonly Season[] = ['spring', 'summer', 'autumn'];

const FAVOUR_LIST = {
  woolForMay: {
    from: 'postman',
    to: 'grandmother',
    item: 'parcel',
    ask: [
      'My bag is so full today that it squeaks. Would you take this parcel to *Granny May*?',
      "It's soft, so it must be wool. No hurry at all!",
    ],
    thanks: 'Oh, my new wool! Blue, just as I hoped. Thank you, dear. Somebody is getting mittens.',
  },
  axeForBram: {
    from: 'postman',
    to: 'lumberjack',
    item: 'parcel',
    ask: [
      "This one's for *Bram*, and it weighs as much as I do. Would you carry it over?",
      'Mind your toes!',
    ],
    thanks: "My new axe head! And you carried it all this way? You're stronger than you look.",
  },
  seedsForPoppy: {
    from: 'postman',
    to: 'gardener',
    item: 'parcel',
    ask: [
      'This parcel rattles. Seeds for *Poppy*, if you ask me. Could you take it?',
      'I still have half the island to do before lunch.',
    ],
    thanks:
      'My seeds! Sweet peas, poppies, and one packet marked "surprise". I love that one most.',
  },
  loafForTom: {
    from: 'baker',
    to: 'rancher',
    item: 'loaf',
    ask: ['Would you take this loaf to *Old Tom*, while it still crackles? Listen to that crust!'],
    thanks: "Still warm! The hens get the crusts, but don't tell Oscar.",
  },
  loafForPip: {
    from: 'baker',
    to: 'postman',
    item: 'loaf',
    ask: [
      'Pip ran off without breakfast. Again! Would you catch up with *Pip* and hand this over?',
    ],
    thanks: "Breakfast! I knew I'd forgotten something. I thought it was a letter.",
  },
  eggsForHana: {
    from: 'rancher',
    to: 'teaHost',
    item: 'eggs',
    ask: [
      'Fresh eggs, for the cakes at the tea house. Would you take them to *Hana*?',
      "Walk, mind. Don't run!",
    ],
    thanks: 'Not one of them cracked! There will be sponge cake today. I can promise you that.',
  },
  appleForTom: {
    from: 'rancher',
    to: 'rancher',
    item: 'apple',
    fetch: 'apple',
    seasons: ['autumn'],
    ask: [
      "My knees don't care for ladders any more. Would you pick me *an apple* in the orchard?",
      "A red one, off the sunny side. They're the sweetest.",
    ],
    thanks: "Now that's an apple! My grandfather planted that tree. Thank you, my friend.",
  },
  oakForBruno: {
    from: 'lumberjack',
    to: 'father',
    item: 'wood',
    ask: [
      'This oak is far too fine for the fire. *Bruno* could make something of it.',
      'Would you take it over?',
    ],
    thanks: "Oak, and dry as a bone! That's a chair leg, that is. Maybe two.",
  },
  logsForHana: {
    from: 'lumberjack',
    to: 'teaHost',
    item: 'wood',
    ask: ['The tea house is nearly out of firewood. Would you take this bundle to *Hana*?'],
    thanks: 'Just in time! The kettle was about to go cold, and nobody wants that.',
  },
  bunForBram: {
    from: 'lumberjack',
    to: 'lumberjack',
    item: 'bun',
    fetch: 'bun',
    ask: [
      "I can smell the bakery from here, and I've half a tree to go. Would you fetch me *a warm bun*?",
      "They're on the counter inside. Just take one.",
    ],
    thanks: "Still warm! You ran, didn't you? Best bun I've ever had. I say that every time.",
  },
  scarfForFinn: {
    from: 'grandmother',
    to: 'owl',
    item: 'scarf',
    ask: [
      'I knitted this for *Finn*, for all those nights on the dock.',
      'Would you take it along, dear? My needles are calling.',
    ],
    thanks: "A scarf? For me? It's got little fish on it! Granny May thinks of everything.",
  },
  scarfForRosa: {
    from: 'grandmother',
    to: 'mother',
    item: 'scarf',
    ask: [
      "It's finished! Would you take this scarf to *Rosa*?",
      "I dropped one stitch. Don't say where.",
    ],
    thanks: "Oh, it's lovely! And there's the dropped stitch. That's how I know who made it.",
  },
  shellForMay: {
    from: 'grandmother',
    to: 'grandmother',
    item: 'shell',
    fetch: 'shell',
    ask: [
      'I used to walk along the beach every morning. Would you bring me *a shell* from there?',
      'Any one you like, dear.',
    ],
    thanks:
      'Listen, you can still hear the sea in it! This goes on my windowsill. Thank you, dear.',
  },
  flowersForMay: {
    from: 'mother',
    to: 'grandmother',
    item: 'flowers',
    seasons: NOT_WINTER,
    ask: [
      'I picked too many again! Would you take these to *Granny May*?',
      'That kitchen table looks so bare.',
    ],
    thanks: "From Rosa, I can tell. There's always a bit of grass tied in. How lovely!",
  },
  shellForRosa: {
    from: 'mother',
    to: 'mother',
    item: 'shell',
    fetch: 'shell',
    ask: [
      'My little one has lost the best shell of the whole collection. Such tears!',
      'Could you find *another shell* on the beach?',
    ],
    thanks: "Oh, this one's even better than the old one! You've saved our evening.",
  },
  canForPoppy: {
    from: 'father',
    to: 'gardener',
    item: 'can',
    ask: [
      "I've found the leak in *Poppy*'s watering can, and mended it.",
      'Would you take it back? My hands are still all glue.',
    ],
    thanks: "It doesn't drip! Do you know how long my left boot has been wet?",
  },
  pinForOscar: {
    from: 'father',
    to: 'baker',
    item: 'rollingPin',
    ask: ["I've turned a new rolling pin for *Oscar*, out of cherry wood. Would you drop it off?"],
    thanks: 'Smooth as butter! The old one had a dent. So did all my pies.',
  },
  mintForHana: {
    from: 'gardener',
    to: 'teaHost',
    item: 'flowers',
    seasons: NOT_WINTER,
    ask: ['Mint and chamomile, cut this morning! Would you take them to *Hana*, before they wilt?'],
    thanks: "Smell that! I'll have the kettle on in no time. Nobody grows mint like Poppy.",
  },
  flowersForNell: {
    from: 'gardener',
    to: 'keeper',
    item: 'flowers',
    seasons: NOT_WINTER,
    ask: [
      'These were leaning into the path, poor things. *Nell* always has a jar for them.',
      'Would you take them along?',
    ],
    thanks: "Leaning into the path? They always are, when I've had a long day. Bless Poppy.",
  },
  teaForBram: {
    from: 'teaHost',
    to: 'lumberjack',
    item: 'tea',
    ask: ["I've mixed a tea for *Bram*. It's smoky, like a campfire. Would you take the tin over?"],
    thanks: "It smells like my woodpile after rain. That's a compliment! Tell Hana.",
  },
  teaForPip: {
    from: 'teaHost',
    to: 'postman',
    item: 'tea',
    ask: [
      'Orange peel and a little ginger: something for *Pip* to wake up with.',
      'Would you take the tin along?',
    ],
    thanks: 'Ooh, this will have me twice round the island before lunch!',
  },
  starsForFinn: {
    from: 'keeper',
    to: 'owl',
    item: 'book',
    ask: [
      '*Finn* asked for my book about the stars. I finally found it, under the cat.',
      'Would you take it over?',
    ],
    thanks: "The star book! I'll read it on the dock, between bites. Is that cat hair?",
  },
  storyForMay: {
    from: 'keeper',
    to: 'grandmother',
    item: 'book',
    ask: [
      "This is the last part of the story, and *Granny May* can't wait to read it.",
      'Would you take it over?',
    ],
    thanks: "The last part! Don't tell me who did it. I think it was the miller.",
  },
  fishForOscar: {
    from: 'owl',
    to: 'baker',
    item: 'fish',
    ask: [
      'I caught two, and I only ever eat one. Would you take this to *Oscar*?',
      'Before it starts to smell, I mean.',
    ],
    thanks: 'Fish pie it is! Finn catches them, and I put a lid on them. We make a fine team.',
  },
  bunForFinn: {
    from: 'owl',
    to: 'owl',
    item: 'bun',
    fetch: 'bun',
    ask: [
      'I was up with the stars again. Would you bring me *a warm bun* from the bakery?',
      "I'd fall asleep in the queue.",
    ],
    thanks: "You're a lifesaver. Now I can fall asleep properly.",
  },
  jamForTom: {
    from: 'innkeeper',
    to: 'rancher',
    item: 'jam',
    ask: ['Blackberry jam, for all those eggs. Would you take it over to *Old Tom* for me?'],
    thanks: "Greta's blackberry jam! That won't see the end of the week.",
  },
  fishForGreta: {
    from: 'innkeeper',
    to: 'innkeeper',
    item: 'fish',
    fetch: 'fish',
    seasons: NOT_WINTER,
    ask: [
      'The soup is missing something. Would you catch me *a fish* off the dock?',
      "Any kind will do, as long as it isn't a boot.",
    ],
    thanks: 'Fresh from the lake! Straight into the pot with it. Come by later and have a bowl.',
  },
} as const satisfies Record<string, Favour>;

export type FavourId = keyof typeof FAVOUR_LIST;
export const FAVOURS: Readonly<Record<FavourId, Favour>> = FAVOUR_LIST;
export const FAVOUR_IDS = Object.keys(FAVOUR_LIST) as readonly FavourId[];

/** What the note under the clock calls it on its way: "Fresh loaf for Old Tom". */
export const ITEM_NAMES: Readonly<Record<FavourItem, string>> = {
  parcel: 'Parcel',
  loaf: 'Fresh loaf',
  eggs: 'Eggs',
  wood: 'Firewood',
  scarf: 'Scarf',
  flowers: 'Flowers',
  can: 'Watering can',
  rollingPin: 'Rolling pin',
  tea: 'Tin of tea',
  book: 'Book',
  jam: 'Jam',
  fish: 'Fish',
  apple: 'Apple',
  bun: 'Warm bun',
  shell: 'Shell',
};

/** What the note says while you still have to get it: "Pick an apple for Old Tom". */
export const TO_FETCH: Readonly<Record<FetchItem, string>> = {
  apple: 'Pick an apple',
  bun: 'Fetch a warm bun',
  shell: 'Find a shell',
  fish: 'Catch a fish',
};

/** What on the beach will do as a shell. */
export const SHELLS: ReadonlySet<ShoreFindId> = new Set<ShoreFindId>([
  'cockle',
  'scallop',
  'whelk',
  'sandDollar',
  'cowrie',
]);

/** Got it: picked, taken from the counter, off the sand or out of the water, for somebody. */
export const gotIt = (item: FetchItem, name: string): string =>
  ({
    apple: `You pick the reddest apple you can reach, for *${name}*.`,
    bun: `You wrap a warm bun in paper, to take to *${name}*.`,
    shell: `*${name}* will like this one.`,
    fish: `You keep this one for *${name}*.`,
  })[item];

/** You come back to whoever asked before it's done. */
export const stillLookingFor = (name: string): string =>
  `Haven't come across ${name} yet? No hurry at all.`;
export const STILL_FETCHING = "Take all the time you like. I'm not going anywhere.";

/** At somebody's door with something for them, in the middle of the night. */
export const ALL_ASLEEP = 'No light in the windows. It can wait until morning.';

/** The note's last words, when they aren't out and about. */
export const WHERE_NOW = {
  home: 'at home',
  friend: "at a friend's",
  asleep: 'asleep now',
  bakery: 'in the bakery',
  inn: 'at the inn',
  teaHouse: 'in the tea house',
  postOffice: 'in the post office',
  farmhouse: 'in the farmhouse',
} as const;
export type Whereabouts = keyof typeof WHERE_NOW;

/** What other villagers say, once word of it gets round. */
export const favourLines = (name: string): readonly string[] => [
  `I hear you lent ${name} a hand. That was kind of you!`,
  "So you're the one helping out! Word gets round quickly here. You fit right in.",
];
