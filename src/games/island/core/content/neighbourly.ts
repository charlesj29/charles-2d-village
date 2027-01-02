// Being friends with the villagers: what each says the moment you become friends, how they greet you
// from then on, and the journal's Friends page (where to find them, and what they do once they know
// you). You get there by doing them favours (content/favours.ts).
import type { NeighbourlyRole } from './favours';

interface FriendWords {
  /** Said as you become friends. */
  readonly made: string;
  /** Their hellos from then on, in turn with their usual ones. */
  readonly hellos: readonly string[];
  /** The journal: where they are to be found. */
  readonly where: string;
  /** The journal, once you are friends. */
  readonly line: string;
}

/** In the order the journal shows them. */
export const NEIGHBOURLY_ROLES: readonly NeighbourlyRole[] = [
  'keeper',
  'baker',
  'rancher',
  'postman',
  'owl',
  'lumberjack',
  'mother',
  'father',
  'grandmother',
  'gardener',
  'teaHost',
  'innkeeper',
];

export const FRIEND_WORDS: Readonly<Record<NeighbourlyRole, FriendWords>> = {
  keeper: {
    made: "You know, the village feels right with you in it. I'm glad you came.",
    hellos: [
      "There you are! I was hoping you'd come by.",
      'Hello, you! It’s always nice to see you.',
    ],
    where: 'Sweeps the doorstep, and fetches water from the well.',
    line: "Sweeps your step too, when you're not looking.",
  },
  baker: {
    made: "From now on the end piece is yours. That's what friends get.",
    hellos: [
      "My favourite customer! Don't tell the others.",
      'Hello, friend! Hungry? Of course you are.',
    ],
    where: 'In the bakery before sunrise, and at the stall in the morning.',
    line: 'Saves you the end piece of every loaf.',
  },
  rancher: {
    made: "You're good people. The hens think so too, and they're fussy.",
    hellos: [
      "Well, if it isn't my friend! How are you keeping?",
      'Ah, good. The day just got better.',
    ],
    where: 'On the farm, with the hens and the llama.',
    line: 'Says the hens ask after you.',
  },
  postman: {
    made: "I'm putting you on my round. Friends get a wave every day!",
    hellos: [
      "There's my friend! I walk faster when I see you.",
      'Hello, hello! One wave, special delivery.',
    ],
    where: 'Out on the round all morning. Look for the blue cap.',
    line: 'Waves from two fences away.',
  },
  owl: {
    made: "There's always room on the dock for you. I don't say that to many people.",
    hellos: ["Oh, it's you! Good.", 'You again! The fish like you, you know.'],
    where: 'Fishes off the dock in the early morning.',
    line: 'Keeps a place for you on the dock.',
  },
  lumberjack: {
    made: "Anything heavy, you come to me. That's what friends are for.",
    hellos: [
      "Ha, there you are! I'd shake your hand, but mine's all sap.",
      'Good to see you, friend!',
    ],
    where: 'Chops wood, and walks out to the forest.',
    line: 'Says you are stronger than you look.',
  },
  mother: {
    made: "Come by whenever you like. Friends don't have to knock.",
    hellos: [
      "Oh, good, it's you! How is your day going?",
      'We were just talking about you. Nicely!',
    ],
    where: 'Picks wild flowers, and watches the kids play.',
    line: "Says you needn't knock.",
  },
  father: {
    made: "If anything of yours ever breaks, bring it here. Friends don't pay.",
    hellos: ["There's a friendly face!", 'Hello, you! Nothing broken, I hope?'],
    where: 'Mends the fences around the village.',
    line: 'Has promised to mend anything you break.',
  },
  grandmother: {
    made: 'You remind me of somebody I was very fond of. Come and sit with me sometimes.',
    hellos: ['There you are, my dear! Let me look at you.', 'Hello, dear heart. Have you eaten?'],
    where: 'Knits on a bench, and looks in on the ducks.',
    line: 'Always asks if you have eaten.',
  },
  gardener: {
    made: "I'm naming a flower after you. A tall one, I think.",
    hellos: [
      "Hello, friend! Your flower's doing well, by the way.",
      "Oh, it's you! The sun came out too.",
    ],
    where: 'Looks after the hedges, all over the village.',
    line: 'Has named a tall flower after you.',
  },
  teaHost: {
    made: "I've put a cup aside for you. It's the blue one.",
    hellos: [
      'Hello! I had just reached for the blue cup.',
      'I knew it was you. I know your footsteps.',
    ],
    where: 'At the tea house, with the kettle on.',
    line: 'Keeps the blue cup for you.',
  },
  innkeeper: {
    made: 'The chair by the fire is yours. If anybody asks, I said so.',
    hellos: ["Your chair's still warm! Well, the fire did that.", "There's my friend! Soup?"],
    where: 'Behind the counter at the Sleepy Fox.',
    line: 'Keeps the chair by the fire for you.',
  },
};

export const FRIENDS_JOURNAL = {
  tab: 'Friends',
  heading: 'Friends',
  /** Helped once, not friends yet. */
  gettingThere: "You're getting to know each other.",
  empty:
    'Talk to the villagers. When one has a little mark over their head, they could use a hand.',
} as const;

export const friendsTally = (friends: number, people: number): string =>
  friends === people
    ? `Friends with all ${String(people)}. You belong here.`
    : `Friends with ${String(friends)} of ${String(people)} villagers.`;

/** The note at the top as it happens. */
export const newFriendNote = (name: string): string => `You and ${name} are friends now`;
