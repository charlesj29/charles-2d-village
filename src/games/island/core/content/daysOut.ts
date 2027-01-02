// Days out to the quiet ends of the island: what there is to pick in the woods by season, and what you
// see on the painter's easel. What the villagers say out there is with the other greetings (guidance.ts).
import type { Season } from '../systems/seasons';

/** Where a day out goes. */
export type DayOutTo = 'lookout' | 'woods' | 'beach' | 'meadow';

interface Pickings {
  /** One for each patch you pick, in turn. */
  readonly lines: readonly string[];
  /** After the last of the day. */
  readonly last: string;
}

/** What grows (or lies) among the trees. */
export const PICKINGS: Readonly<Record<Season, Pickings>> = {
  spring: {
    lines: [
      'You pick a handful of *wild garlic*. Your fingers will smell of soup all day.',
      'More *wild garlic*. You take a few leaves from each, so it comes back next spring.',
      'The softest *wild garlic* grows here, right by the roots.',
    ],
    last: 'That is enough for today. The rest can keep growing.',
  },
  summer: {
    lines: [
      'You pick some *blueberries*. One for the basket, one for you.',
      'Ripe *blueberries*! Your fingertips have gone quite purple.',
      'The best *blueberries* hide under the leaves. You find them all the same.',
    ],
    last: 'You have picked the lot. The bushes will have more tomorrow.',
  },
  autumn: {
    lines: [
      'You pick a few *mushrooms*. They smell of rain and leaves.',
      'A whole family of *mushrooms*. You leave the smallest one to grow.',
      'You nearly walked past these *mushrooms*. They look just like fallen leaves.',
    ],
    last: 'No more mushrooms today. After a night like this there will be new ones.',
  },
  winter: {
    lines: [
      'You shake the snow off a few *pine cones*. They are good for lighting a stove.',
      'More *pine cones*. Something small has nibbled one already.',
      'A perfect *pine cone*, not one scale missing.',
    ],
    last: 'You have found them all. The squirrels can have whatever falls tonight.',
  },
};
/** (Never seen: every season has lines.) */
export const BARE_PATCH = 'Nothing left here today.';

/** The sheep in the far meadow, each with its own. */
const FLOCK_LINES = [
  ['Baa. This one is all wool and no worries.'],
  ['The sheep leans on you a little, and goes on chewing.'],
  ['You scratch its woolly head. It closes its eyes.'],
  ['Baa! It looks behind you, to see whether you have brought anything.'],
] as const;
export const flockLines = (id: number): readonly string[] =>
  FLOCK_LINES[id % FLOCK_LINES.length] ?? FLOCK_LINES[0];

/** Where somebody is who is out there, for whoever is looking for them. */
export const OUT_THERE: Readonly<Record<DayOutTo, string>> = {
  lookout: 'painting by the lookout',
  woods: 'in the woods',
  beach: 'by the sea',
  meadow: 'out with the sheep',
};

/** The picture on the easel: just begun, half done, finished. */
export const EASEL_PAGES = [
  'Mostly white paper so far, and one careful line where the sea stops.',
  'The sea is done, and half of the sky. You can nearly hear the gulls.',
  'Finished! It is the view from right here, only a little bluer than it really is.',
] as const;
