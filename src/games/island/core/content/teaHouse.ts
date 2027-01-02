// Inside the tea house: what stands in it and what you read there, what Hana says at each job, the
// season's tea, and what the guests say.
import type { VillagerRole } from '../entities/villager';
import type { Season } from '../systems/seasons';
import type { InnJob } from './inn';

/** At the door, once Hana has put the kettle away. */
export const TEA_HOUSE_CLOSED =
  'The tea house is shut for the night. A card in the window: "Back when the kettle sings."';

export const TEA_THINGS = {
  shelf: [
    'Little tins, each with its name in neat handwriting: mint, chamomile, smoky black, orange peel.',
    'One says "Do not open". Underneath, smaller: "It is only biscuits."',
  ],
  table: 'A low table, just the right height for a cushion. Sit down, and the tea comes to you.',
  screen: 'A paper screen, painted with cranes flying over the lake.',
  scroll: 'The brushwork says: "No hurry. The water boils when it boils."',
  bonsai: 'A tiny pine, older than anybody in the village. It gets a haircut once a year.',
  /** The counter, with Hana in but busy. */
  counter: 'Warm cups in a neat row. Pick a cushion, and Hana will bring you one.',
} as const;

/** The counter while she is out (on the terrace, or at the market). */
export const TEA_NOTE: readonly string[] = [
  'A note by the teapot: "I am out just now. Sit down and pour yourself a cup. Hana"',
];

/** Hello from Hana, by what she is doing... */
export const HANA_AT_WORK: Readonly<Record<InnJob, string>> = {
  counter: 'Welcome in! Shoes are fine. Pick any cushion, and I will bring you some tea.',
  stir: 'The water is nearly there. Listen: first it whispers, then it sings.',
  ladle: 'One cup, coming up. Find yourself a cushion.',
  serve: 'Careful, a full cup coming through!',
};
/** ...with the rain on the windows... */
export const HANA_IN_RAIN = 'Rain on the roof and a full pot. What could be better? Sit, sit!';
/** ...or after closing time, with you still in there. */
export const HANA_AFTER_HOURS = 'We are closed, really. But there is one more cup in the pot.';

/** What is in the cup, by the season. */
const TEA_OF: Readonly<Record<Season, string>> = {
  spring: 'green tea, with a blossom on top',
  summer: 'mint and honey',
  autumn: 'apple and cinnamon',
  winter: 'ginger, with a slice of orange',
};
/** Your cup arrives... */
export const teaServed = (season: Season): string =>
  `Here you are: ${TEA_OF[season]}. Take all the time you like.`;
/** ...or you poured it yourself. */
export const teaPoured = (season: Season): string =>
  `You pour yourself a cup: ${TEA_OF[season]}. It smells lovely.`;
export const kettleToday = (season: Season): string =>
  `The kettle hums on the stove. Today: ${TEA_OF[season]}.`;

/** What each one says when you say hello to them in here. */
export const TEA_GUEST_GREETINGS: Readonly<Partial<Record<VillagerRole, string>>> = {
  keeper: 'Ten minutes off my feet. Do not tell the broom.',
  owl: 'One cup, and then maybe I will wake up. Maybe.',
  baker: 'I brought the buns, Hana brings the tea. We have an understanding.',
  lumberjack: 'These cups are so small. I am very, very careful with them.',
  grandmother: 'I have had this cushion since before you were born, dear. Sit by me!',
  gardener: 'I grew the mint. Hana does the rest. Good, isn’t it?',
};
export const TEA_GUEST_GREETING = 'Come and sit down! Hana never lets a cup stay empty.';
export const TEA_GUEST_RAIN = 'Let it rain! I have a cushion and a full cup.';
