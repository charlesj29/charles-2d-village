// Inside the kid's family's house: what Rosa and Bruno say at each job, the kid over the crayons, the toy
// Bruno is making (with your help), and what you read on everything else.
import type { FamilyJob } from '../world/familyHouse';

/** At the door, once they have gone to bed. */
export const FAMILY_ASLEEP = 'All quiet. There is a family asleep in there.';

type ParentJob = Exclude<FamilyJob, 'visit'>;
export const ROSA_AT_HOME_WORDS: Readonly<Partial<Record<ParentJob, string>>> = {
  flowers: 'Come in, come in! Tell me: does the blue one go on the left, or is it happier here?',
  table: 'There is always a cup too many on this table. Good thing, too: it is yours.',
  fire: 'Mind the step stool. Somebody small likes to help with the soup.',
  kid: 'That is me, the one with the very long arms. Apparently I am holding a cloud.',
};
export const BRUNO_AT_HOME_WORDS: Readonly<Partial<Record<ParentJob, string>>> = {
  bench: 'Good timing! Hold the other end of this, will you? It is a toy. Hush, it is a secret.',
  table: 'This table wobbled for a year. I mend everybody else’s first, you see.',
  window: 'You can see the whole village from here. Mostly I look at the fences.',
};
export const FAMILY_HELLO = 'Come in and warm your hands!';
export const FAMILY_LATE = 'Shh, not so loud: the little one has only just dropped off.';
/** Somebody else who is in: they live here too, or have dropped in. */
export const FAMILY_GUEST =
  'I only came in for a minute. That was a while ago. It is that kind of house.';

/** The kid, drawing: another picture every day. */
export const KID_DRAWING: readonly string[] = [
  'The kid holds up a picture. "It is the puppy. He is this big in real life, too."',
  'The kid holds up a picture. "That is you! I ran out of brown, so you are green."',
  'The kid holds up a picture. "It is a whale in the lake. You have to look at night."',
  'The kid holds up a picture. "This is our house, and that is the sun helping with the roof."',
];
export const CRAYONS = [
  'Crayons, paper and half a biscuit.',
  'A note says: "DO NOT TIDY. I AM COMING BACK."',
] as const;

/** The table while nobody is home. */
export const FAMILY_NOTE: readonly string[] = [
  'A note under the jug: "Out till lunch or so. The door is open and the cake is for visitors. Rosa"',
];

export const TOYS = ['duck', 'boat', 'train'] as const;
export type Toy = (typeof TOYS)[number];
/** How many times it takes a pair of hands: from a block of wood to a finished toy. */
export const TOY_STEPS = 3;
const TOY_NAMES: Readonly<Record<Toy, string>> = {
  duck: 'a duck on wheels',
  boat: 'a little sailing boat',
  train: 'a wooden train',
};
const TOY_LAST: Readonly<Record<Toy, string>> = {
  duck: 'Four wheels go on, and off it waddles along the bench.',
  boat: 'Up goes the sail. A puff of breath, and it leans into the wind.',
  train: 'The wheels go on, and the funnel. "Choo," somebody has to say, and you do.',
};

/** At the bench: the next step of today's toy, or (all done) what becomes of it. */
export function toyWords(toy: Toy, steps: number, brunoIsHere: boolean): readonly string[] {
  const name = TOY_NAMES[toy];
  switch (steps) {
    case 0:
      return [
        brunoIsHere
          ? `"Lend me a hand?" says Bruno. It is going to be ${name}.`
          : `A block of wood with a pencil line round it, and a note: "Going to be ${name}. Help yourself to the saw. B."`,
        'You saw along the line, and there it is, hiding in the wood all along.',
      ];
    case 1:
      return ['You sand it smooth and give it a coat of paint. Only a little goes on your sleeve.'];
    case 2:
      return [TOY_LAST[toy], `Finished: ${name}! It goes on the toy box, where it will be found.`];
    default:
      return ['The bench is swept and empty. Tomorrow there is another toy to make.'];
  }
}
/** The toy box: how many of the toys you've helped make stand on it. */
export const toyBox = (made: number): string =>
  made === 0
    ? 'The toy box. Bruno made it, and nearly everything in it. There is room on the lid for more.'
    : made === 1
      ? 'On the lid of the toy box stands the toy you helped to make. It has been played with already.'
      : 'The toys you helped to make stand on the lid, lined up in order of who wins the race.';

/** Strumming the guitar; whose it is depends on who lives here. */
export const guitarWords = (finns: boolean): readonly string[] => [
  finns
    ? 'Finn’s guitar, the one from the evenings by the well. You strum it, softly.'
    : 'Bruno’s guitar. He only knows the one song. You strum it, softly.',
];
export const rodWords = (finns: boolean): string =>
  finns
    ? 'Finn’s fishing rods, all in a row. Finn is out with the best one, as ever.'
    : 'Two fishing rods, a big one and a very small one. Sundays are for the dock.';

export const FAMILY_THINGS = {
  bench: 'Bruno’s bench: a vice, a pot of glue, and sawdust on everything.',
  drawings: [
    'The kid’s drawings: the puppy, the puppy, a boat, and the puppy in a boat.',
    'One is signed by the puppy. At least, there is a paw on it.',
  ],
  flowers: 'Wildflowers in every jug and jar in the house, and one in an egg cup.',
  bunk: [
    'A bunk bed under two patchwork quilts. The top bunk is a ship, so mind the sea.',
    'Pencil marks climb the bedpost, one for every birthday. Lowest of all: "PUPPY".',
  ],
  table: 'Cups, a jug and a cake with one slice gone. Nobody will say who.',
} as const;
