// What happens when you stroke the village cat or the puppy, or throw the ducks some crumbs: a line
// each, warmer once they know you (`petting.fondAfter` in the config). In turn, never twice running.

/** Who remembers you. */
export const FRIEND_IDS = ['cat', 'puppy', 'ducks'] as const;
export type FriendId = (typeof FRIEND_IDS)[number];

interface FriendLines {
  /** The first time. */
  readonly first: string;
  /** Getting to know you. */
  readonly knows: readonly string[];
  /** Friends. */
  readonly fond: readonly string[];
}

export const FRIEND_LINES: Readonly<Record<FriendId, FriendLines>> = {
  cat: {
    first: 'The cat sniffs your hand, thinks it over, and allows one stroke.',
    knows: [
      'A scratch behind the ear. The cat shuts its eyes and pretends it isn’t enjoying this.',
      'The cat leans into your hand. There it is, a small purr.',
      'You stroke the cat from ears to tail. It gives you a slow blink.',
    ],
    fond: [
      'The cat bumps its head against your hand before you have even crouched down.',
      'A purr like a tiny engine. You are its favourite, though it would never say so.',
      'The cat leans on you with its whole round weight. That is a very great honour.',
    ],
  },
  puppy: {
    first: 'The puppy licks your hand all over. Hello, hello, hello!',
    knows: [
      'You rub its ears. The tail goes so fast that the whole puppy wags.',
      'The puppy leans on your leg and looks up. More, please.',
      'Good dog! It knows. It wants to hear it again anyway.',
    ],
    fond: [
      'The puppy is wagging before your hand gets there. Its best friend is here!',
      'A wet nose, right in your palm. It was saving that one for you.',
      'You stop. The puppy nudges your hand. You start again.',
    ],
  },
  ducks: {
    first: 'You throw a few crumbs on the water. The mother duck looks up at once.',
    knows: [
      'Crumbs! Here they come, the little ones paddling their hardest to keep up.',
      'A handful of crumbs, and a lot of happy quacking.',
      'You throw the crumbs well out, so that everybody gets some.',
    ],
    fond: [
      'They were on their way before you threw a single crumb. They know you now.',
      'The ducklings come first these days. They aren’t shy of you at all any more.',
      'Quack, says the mother duck. It sounds a lot like thank you.',
    ],
  },
};

/** Stroked in its sleep. */
export const ASLEEP_LINES: Readonly<Record<Exclude<FriendId, 'ducks'>, string>> = {
  cat: 'You stroke the cat very gently. It purrs in its sleep.',
  puppy: 'Fast asleep. You pat its back, and one paw gives a little twitch.',
};

/** The line for stroking or feeding them now, `times` times before. */
export function friendLine(id: FriendId, times: number, fondAfter: number): string {
  const { first, knows, fond } = FRIEND_LINES[id];
  if (times === 0) return first;
  const lines = times >= fondAfter ? fond : knows;
  return lines[times % lines.length] ?? first;
}
