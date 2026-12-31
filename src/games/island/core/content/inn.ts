// The village inn, the Sleepy Fox: what stands in it and what you read there, what the innkeeper
// says at each job, the soup of the season, and what the guests say.
import type { VillagerRole } from '../entities/villager';
import type { Season } from '../systems/seasons';

/** At the door, once the last guest has gone. */
export const INN_CLOSED =
  'The Sleepy Fox is shut. A card in the window: "Soup from the morning until late. Come back soon!"';

/** Looking at things in there. */
export const INN_THINGS = {
  hearth: 'A big fire, and a bigger pot. Whatever is in it, it smells wonderful.',
  stairs: 'Up to the three little rooms, for anyone the evening boat leaves behind.',
  shelf: 'Mugs, jugs, and a row of bottles: cider, elderflower, ginger beer.',
  bar: 'The counter, polished by years of elbows. Take a seat, and the soup comes to you.',
  table: 'A sturdy oak table with a candle in a bottle.',
  draughts: [
    'A game of draughts, left half-way through.',
    'A note under the board: "My move. Do NOT touch. I am winning."',
  ],
  keys: 'Three keys on three hooks, each with a little wooden acorn on it.',
  painting: [
    'A fox, curled up asleep by a fire. This fire, by the look of it.',
    'The story goes that it walked in one snowy night, and nobody had the heart to wake it.',
  ],
} as const;

export type InnJob = 'counter' | 'stir' | 'ladle' | 'serve';

/** Hello from the innkeeper, by what they are doing... */
export const INNKEEPER_AT_WORK: Readonly<Record<InnJob, string>> = {
  counter: 'Welcome to the Sleepy Fox! Sit anywhere you like, and I will bring you some soup.',
  stir: 'Slow and steady, that is how you treat a soup. Take a seat, it is nearly ready!',
  ladle: 'One bowl, coming up! Find yourself a chair.',
  serve: 'Mind your elbows, hot soup coming through!',
};
/** ...in the rain, behind the counter... */
export const INNKEEPER_IN_RAIN =
  'Come in, come in, out of the wet! Sit by the fire, and I will bring you some soup.';
/** ...or after closing time, with you still in there. */
export const INNKEEPER_AFTER_HOURS =
  'We are closed, strictly speaking. But that chair is still warm, so stay a while.';

/** Your bowl arrives: the season's soup. */
export const SOUP_SERVED: Readonly<Record<Season, string>> = {
  spring: '"Here you are! Spring greens and new potatoes. Careful, it is hot."',
  summer: '"Here you are! Tomato and basil, from the village gardens. Careful, it is hot."',
  autumn: '"Here you are! Pumpkin, with a little cream on top. Careful, it is hot."',
  winter: '"Here you are! Leek, barley, and plenty of pepper. Careful, it is hot."',
};
/** The pot, once you look closer. */
export const SOUP_IN_POT: Readonly<Record<Season, string>> = {
  spring: 'Today in the pot: spring greens and new potatoes.',
  summer: 'Today in the pot: tomato and basil.',
  autumn: 'Today in the pot: pumpkin, with a little cream.',
  winter: 'Today in the pot: leek and barley, with plenty of pepper.',
};

/** What each regular says when you say hello to them in here. */
export const GUEST_GREETINGS: Readonly<Partial<Record<VillagerRole, string>>> = {
  keeper: 'My feet have earned this chair. Sit down, sit down!',
  owl: 'Best place to be up late, apart from the plaza. Any requests?',
  baker: 'Soup that somebody else made! You have no idea how good that is.',
  rancher: 'The hens are in, so here I am. Do not tell the llama where I go.',
  postman: 'No letters, no doors, no stairs. Just soup.',
  lumberjack: 'I bring the wood, I get the soup. Best deal on the island.',
};
/** The same, with the rain on the windows. */
export const GUEST_RAIN_GREETING =
  "Listen to that rain! I'm not moving from this chair until it stops.";
