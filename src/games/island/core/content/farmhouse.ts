// Inside Old Tom's farmhouse: what stands in it and what you read there, what Old Tom says at each job,
// the season's stew, and what the guests round his table say.
import type { VillagerRole } from '../entities/villager';
import type { Season } from '../systems/seasons';
import type { InnJob } from './inn';

/** At the door, once Old Tom has gone to bed. */
export const FARMHOUSE_CLOSED =
  'The farmhouse is dark. Somebody in there is snoring, and it might be the hen.';

export const FARM_THINGS = {
  dresser: [
    'The good plates, one for every neighbour. Two of them have been glued back together, very carefully.',
    'A bowl of this morning’s eggs. Each has a name on it in pencil. This one is "Doris, 7:10".',
  ],
  clock: 'Tick... tock. It is eleven minutes slow. Old Tom says it is the day that is fast.',
  pantry: 'Onions, a ham, lavender and sage, hung up to dry. The whole room smells of supper.',
  crate: 'Carrots and apples. The llama knows about this crate.',
  /** The worktable, with Old Tom in but busy. */
  worktable: 'Half a loaf, half a carrot, a whole lot of onions. Dinner is on its way.',
  table: 'A long table with a checked cloth. There is always one more place at it.',
  hen: [
    'A hen, fast asleep in a basket of straw.',
    'She has a perfectly good hen house outside. She has been shown it many times.',
  ],
  boots: 'Two pairs of clean boots, and one honest one.',
} as const;

/** The worktable while he is out with the animals. */
export const FARM_NOTE: readonly string[] = [
  'A note under the breadboard: "With the animals. The pot is warm, so help yourself. Tom"',
];

/** Hello from Old Tom, by what he is doing... */
export const TOM_AT_WORK: Readonly<Record<InnJob, string>> = {
  counter: 'Boots off or boots on, all the same to me. Sit yourself down, there’s plenty.',
  stir: 'The secret is to forget about it for three hours. I’m very good at that part.',
  ladle: 'One bowl, filled to the top. We don’t do half bowls on a farm.',
  serve: 'Mind your elbows, hot stew coming through!',
};
/** ...with the rain on the windows... */
export const TOM_IN_RAIN = 'Rain’s good for the carrots, and a stew’s good for the rain. Sit down!';
/** ...or late, with you still in there. */
export const TOM_LATE =
  'I’m up with the hens, so I’m off to bed with them too. Pull the door to, will you?';

/** What is in the pot, by the season. */
const STEW_OF: Readonly<Record<Season, string>> = {
  spring: 'new potatoes, peas and mint',
  summer: 'tomatoes, beans and sweetcorn',
  autumn: 'pumpkin, carrots and sage',
  winter: 'mushrooms, onions and dumplings',
};
/** Your bowl arrives... */
export const stewServed = (season: Season): string =>
  `There you go: ${STEW_OF[season]}. All from just outside that door.`;
/** ...or you filled it yourself. */
export const stewHelped = (season: Season): string =>
  `You help yourself to a bowl of stew: ${STEW_OF[season]}. It is very good.`;
export const potToday = (season: Season): string =>
  `The big pot bubbles on the range. Today: ${STEW_OF[season]}.`;

/** What each one says when you say hello to them in here. */
export const FARM_GUEST_GREETINGS: Readonly<Partial<Record<VillagerRole, string>>> = {
  mother: 'Somebody else cooked. Do you know how good that tastes?',
  father: 'I made this table. It wobbled once, in the spring. We don’t talk about it.',
  grandmother: 'Tom still won’t tell me what’s in it. I’ve been asking for thirty years.',
  owl: 'Dinner at noon! For me that is breakfast. Best breakfast on the island.',
  gardener: 'He grows the carrots, I grow the sage. Between us we’re a very good stew.',
};
export const FARM_GUEST_GREETING = 'Pull up a stool! There’s always one more place here.';
export const FARM_GUEST_RAIN = 'Nobody’s going back out in that before seconds.';
