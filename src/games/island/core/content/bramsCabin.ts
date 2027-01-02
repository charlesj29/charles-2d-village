// Inside Bram's cabin: what Bram says at each job, the animal on the bench (another every day), the stove and
// its kettle, and what you read on everything else.
import type { BramJob } from '../world/bramsCabin';

/** At the door, once Bram has gone to bed. */
export const CABIN_ASLEEP = 'Somebody in there is sawing logs. No, wait. That is snoring.';

export const BRAM_AT_HOME_WORDS: Readonly<Partial<Record<BramJob, string>>> = {
  carve: 'You do not make the animal. You take off everything that is not the animal.',
  stove: 'Good dry birch. It talks a bit as it burns, and that is company enough.',
  logs: 'Cut it in summer, stack it in autumn, sit by it in winter. That is the whole job.',
  table: 'I am playing draughts against myself. I am losing.',
};
export const BRAM_HELLO = 'You came all the way out here! Sit, sit. The chair rocks, mind.';
export const BRAM_LATE = 'I was just banking the fire. Stay as long as it lasts.';
export const CABIN_GUEST = 'I came for firewood. That was two cups of tea ago.';

/** What Bram carves, one a day, round and round: everybody who lives in the forest. */
export const CARVINGS = ['squirrel', 'deer', 'hedgehog', 'owl', 'fox', 'rabbit'] as const;
export type Carving = (typeof CARVINGS)[number];
export const carvingOf = (day: number): Carving => CARVINGS[day % CARVINGS.length] ?? 'squirrel';

const CARVING_NOW: Readonly<Record<Carving, string>> = {
  squirrel: 'It is going to be a *squirrel*. Mostly tail, so far.',
  deer: 'It is going to be a *deer*. It already looks as if it has heard something.',
  hedgehog: 'It is going to be a *hedgehog*. Three hundred little cuts, and every one a prickle.',
  owl: 'It is going to be an *owl*. Whichever way you turn it, it is looking at you.',
  fox: 'It is going to be a *fox*. The ears came first, and the rest had to catch up.',
  rabbit: 'It is going to be a *rabbit*. Keep an eye on it, or it will be gone.',
};
/** At the bench: today's block of wood. */
export const benchWords = (day: number, bramIsHere: boolean): readonly string[] => [
  bramIsHere
    ? '"Hold it up to the light for me?" says Bram.'
    : 'A knife, a block of pine, and a note: "Turn it round and have a look. Mind the ears. Bram"',
  CARVING_NOW[carvingOf(day)],
];
export const shelfWords = (day: number): readonly string[] => [
  'Everybody who lives in the forest, carved out of what the forest dropped.',
  `There is a gap where the ${carvingOf(day)} goes. It is on the bench, having its ears done.`,
];

/** The stove: another log on it, and a while later the kettle sings. */
export const LOG_ON: readonly string[] = [
  'You put another log on. The fire grumbles, thinks about it, and then leaps up.',
  'On top, the kettle begins to hum.',
];
export const KETTLE_SINGS: readonly string[] = [
  'The kettle is singing. You pour yourself a cup of pine-needle tea.',
  'It tastes like a walk in the woods, with honey in it.',
];

export const CABIN_THINGS = {
  bed: [
    'A bed made of whole logs, with a blanket of brown wool, as thick as a bear.',
    'It has two round ears knitted on at the top. Nobody asked a bear.',
  ],
  stove: 'A black iron stove with a kettle on it, always just about to boil.',
  logs: 'Firewood, stacked so evenly that it seems a pity to burn it.',
  snowshoes: 'Snowshoes, waiting for the snow, and a lantern for the way home.',
  table: 'A game of draughts, with Bram’s mug on one side and Bram’s other mug on the other.',
} as const;
