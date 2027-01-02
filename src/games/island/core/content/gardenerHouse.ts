// Inside Poppy and Nell's house: what each of them says at home, the pot that is yours to look after, the
// lanterns, and what you read on everything else. (On some islands Nell lives elsewhere, and only keeps her
// things here.)
import type { GardenerJob } from '../world/gardenerHouse';

/** At the door, once they have gone to bed. */
export const GARDENER_ASLEEP =
  'All quiet, apart from something in a pot that is very quietly growing.';

export const POPPY_AT_HOME_WORDS: Readonly<Partial<Record<GardenerJob, string>>> = {
  seedlings: 'These go out in spring. Well, two of them do. The rest I have got fond of.',
  jungle: 'I know it has crossed the line. You cannot explain a line to a pumpkin.',
  table: 'Move the fern and sit down. No, not that fern. That one bites.',
  ferns: 'They like being talked to. They do not like being told what to do. Same as anybody.',
};
export const NELL_AT_HOME_WORDS: Readonly<Partial<Record<GardenerJob, string>>> = {
  lanterns: 'A clean glass makes half a candle go twice as far. Breathe on it, then rub.',
  map: 'A pin for everybody. I do not fuss. I just like to know who is out in the rain.',
  table: 'I drew the line in chalk. In spring there was a leaf on it. Now I have a fern in my tea.',
  brooms: 'Smallest to largest. The big one is for leaves. The little one is for when I am cross.',
};
export const GARDENER_HELLO = 'Come in! Mind the line.';
export const GARDENER_LATE = 'Just off to bed. The plants went an hour ago.';
/** Somebody else who is in: they live here too, or have dropped in. */
export const GARDENER_GUEST = 'I came in to borrow a broom. I am leaving with a tomato plant.';

/** Your pot, from nothing to a flower: what you do and read at each stage (a little further every day you water it). */
export const POT_STAGES = 5;
export const POT_WORDS: readonly (readonly string[])[] = [
  [
    'An empty pot with a label: "For whoever comes by and has a minute." There is a seed in a twist of paper.',
    'You press the seed into the earth and give it some water. Nothing happens, in a hopeful sort of way.',
  ],
  ['A bump in the earth that was not there yesterday! You water it, and it looks pleased.'],
  ['Two green leaves, holding hands. You give them their water.'],
  ['It is up to your elbow, with a fat bud on top. You water it and try not to stare.'],
];
export const POT_WATERED: readonly string[] = [
  'The earth is dark and wet. That is all it wants for today; look in tomorrow.',
];
export const POT_IN_BLOOM: readonly string[] = [
  'Your flower is out, as wide as a hat, and turning its face to the window.',
  'Poppy has written a new label: "Grown by a friend."',
];

/** The lanterns on the bench: a touch lights them all, another puts them out. */
export const LANTERNS_LIT = 'You hold a match to them, one after another. The brass wakes up.';
export const LANTERNS_OUT =
  'You blow them out, one after another. A thread of smoke, and it is over.';

/** The lost property box: something else in it every day. */
export const LOST_THINGS: readonly string[] = [
  'one mitten, and a note from the other mitten',
  'a fishing float, a whistle, and half a biscuit that nobody has asked about',
  'a hat that fits everybody and belongs to no one',
  'a very small boat, and a very small captain',
  'seventeen hairpins and a horseshoe',
];
export const lostBox = (day: number): readonly string[] => [
  'A box marked LOST AND FOUND, in capitals you could rule a line under.',
  `Today: ${LOST_THINGS[day % LOST_THINGS.length] ?? ''}.`,
];

/** The map of the village, with a pin for everybody: who is where. */
export const mapWords = (
  spotted: readonly { readonly name: string; readonly where: string }[],
): readonly string[] => [
  'A map of the whole island, drawn by hand, with a pin for everybody in it.',
  ...spotted.map(({ name, where }) => `*${name}*: ${where}.`),
];

export const gardenerThings = (nellLivesHere: boolean) =>
  ({
    brooms: nellLivesHere
      ? 'Nell’s brooms, hung up by size. There is a chalk outline behind each one.'
      : 'Nell’s spare brooms, hung up by size. She says this wall was the only tidy one.',
    bed: nellLivesHere
      ? 'Nell’s bed. You could bounce a coin off it, and by the look of it somebody has.'
      : 'A bed made so neatly that nobody dares to sleep in it.',
  }) as const;

export const GARDENER_THINGS = {
  seedlings: 'Trays of seedlings, each with its name on a stick: Basil, Thyme, Dave.',
  ferns: 'Ferns in baskets, leaning out to see who has come in.',
  bigLeaves: 'The leaves are as big as umbrellas. One has been used as an umbrella.',
  hammock: [
    'Poppy’s hammock. Poppy gave the bed to the tomatoes.',
    'It is swinging a little, as if somebody had only just got up.',
  ],
  pots: 'A palm, a cactus in a red hat, and something with a tendril round the watering can.',
  table:
    'Half of the table is laid for tea, with the spoon dead straight. The other half is a forest.',
} as const;
