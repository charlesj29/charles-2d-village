// Inside the bakery: what the baker says at each job, the counter's words, and the chalkboard.
import type { BakerJob } from '../world/bakery';
import type { Season } from '../systems/seasons';

/** Hello from the baker at work in here. */
export const BAKER_AT_WORK: Readonly<Record<BakerJob, string>> = {
  knead: 'Come in, come in! Mind the flour. The secret is all in the kneading.',
  oven: 'Careful, the oven is hot! That smell, though. Wonderful, every time.',
  shelf: 'Straight out of the oven, these. Listen: the crust is still crackling.',
  counter: 'Welcome! What will it be? The buns are still warm.',
};
/** The shop is shut, and you are still in here. */
export const BAKER_AFTER_HOURS = 'We are closed, but stay and get warm. I am just tidying up.';

/** Taking a bun from the counter: the baker is behind it... */
export const BUN_SERVED: readonly string[] = [
  '"One warm bun, on the house!"',
  'You take the bun. It is soft, and warm all the way through.',
];
/** ...in here, but busy at something else... */
export const BUN_CALLED: readonly string[] = [
  '"Help yourself!" calls the baker, up to the elbows in flour.',
  'You take a bun. It is soft, and warm all the way through.',
];
/** ...or out: there is a note. */
export const BUN_NOTE: readonly string[] = [
  'A note on the counter: "I am out just now. Please take a warm bun. The baker"',
  'You take a bun. It is soft, and warm all the way through.',
];
export const BUN_ENOUGH = 'There is still some bun in your hand. One at a time!';

/** The chalkboard: always these, then the season's own. */
export const MENU_ALWAYS =
  "Today's bread, in chalk: round loaves, tin loaves, croissants, cherry pie.";
export const MENU_TODAY: Readonly<Record<Season, string>> = {
  spring: "And for spring: strawberry tarts, with Old Tom's cream.",
  summer: 'And for summer: lemon cake, and seeded rolls for the beach.',
  autumn: 'And for autumn: pumpkin bread, and apple turnovers with cinnamon.',
  winter: 'And for winter: gingerbread, still warm, and spiced fruit loaf.',
};
