// The orchard's words: the apple trees and Old Tom's beehives through the year, and an apple picked
// in autumn. Short, a page or two each.
import type { Season } from '../systems/seasons';

/** Looking at an apple tree (in autumn you pick one: see `APPLE_PICKED`). */
export const APPLE_TREE_LOOK: Readonly<Record<Exclude<Season, 'autumn'>, string>> = {
  spring: 'An apple tree in blossom, white with a blush of pink. Every flower could be an apple.',
  summer: 'Little green apples, hard as pebbles. Give them until autumn.',
  winter: 'An apple tree under the snow. Next spring’s buds are already on it, shut tight.',
};

/** Picking one, a different line from tree to tree. */
export const APPLE_PICKED: readonly string[] = [
  'You reach up and twist. A red apple, cold from the morning and warm on one side.',
  'It comes away with one leaf still on the stalk. You give it a rub on your sleeve.',
  'The best ones are always just out of reach. You jump, and get it anyway.',
];
export const APPLE_ENOUGH = 'You still have an apple. The rest will keep on the branch.';
export const APPLE_HANDS_FULL = 'Ripe red apples! Finish what is in your hands first.';

/** The hives by day. */
export const HIVE_LOOK: Readonly<Record<Season, string>> = {
  spring: 'The first bees are out, dusted yellow, off to the apple blossom and back.',
  summer: 'The whole hive hums. Bees come and go by the dozen, and none of them minds you.',
  autumn: 'Heavy with honey. The bees have earned a rest, and Old Tom has left them plenty.',
  winter: 'Snow on the roof, and a warm huddle of bees inside. Put your ear close: a tiny hum.',
};
/** After dark, or in the rain, while they would be out. */
export const HIVE_ASLEEP = 'All the bees are home. The hive gives off a low, sleepy hum.';
export const HIVE_RAIN = 'Bees don’t care for rain. They are all indoors, humming about it.';
