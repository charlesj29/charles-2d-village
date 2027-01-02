// What villagers say to each other when they stop for a chat, for whoever stands near enough to overhear
// (`systems/overhearing.ts`). The speakers take turns, the first of `who` first. Two to four short lines
// each: a glimpse of village life, never anything you need to know.
import type { VillagerRole } from '../entities/villager';
import type { Season } from '../systems/seasons';

export interface Conversation {
  /** Only between these two, the first speaking first (left out: between anybody). */
  readonly who?: readonly [VillagerRole, VillagerRole];
  /** Only in this season, or between these times of the day (0..1). */
  readonly season?: Season;
  /** Not in this one. */
  readonly notIn?: Season;
  readonly hours?: readonly [from: number, to: number];
  readonly lines: readonly string[];
}

const MORNING = [0.2, 0.5] as const;
const AFTERNOON = [0.5, 0.7] as const;
const EVENING = [0.68, 1] as const;

export const CONVERSATIONS: readonly Conversation[] = [
  // At the heart of the village.
  {
    who: ['grandmother', 'baker'],
    lines: [
      'A little more salt next time, Oscar.',
      'You say that every day, May.',
      'And every day it is better.',
    ],
  },
  {
    who: ['baker', 'rancher'],
    lines: ['Twelve eggs, Tom? You promised me fourteen.', 'Two of the girls are on holiday.'],
  },
  {
    who: ['baker', 'lumberjack'],
    lines: [
      'This wood burns beautifully, Bram.',
      'Birch. Only the best for the bread.',
      'There is a loaf in it for you.',
    ],
  },
  {
    who: ['mother', 'baker'],
    lines: [
      'Two loaves today, please. Milo ate the last one.',
      'The whole thing?',
      'The puppy helped.',
    ],
  },
  {
    who: ['father', 'baker'],
    lines: ['Is your shelf still wobbling?', 'Not since you leaned on it and said "hmm".'],
  },
  {
    who: ['keeper', 'baker'],
    lines: ['Save me a rye, will you?', 'Already under the counter, Nell.'],
  },
  {
    who: ['mother', 'father'],
    lines: [
      'Did you mend the gate?',
      'Nearly.',
      'You said nearly on Monday.',
      'It was nearly on Monday, too.',
    ],
  },
  {
    who: ['mother', 'father'],
    hours: EVENING,
    lines: ['Is Milo asleep?', 'Out like a lamp. The puppy as well.'],
  },
  {
    who: ['mother', 'grandmother'],
    lines: ['Milo lost a mitten again.', 'I knit them in threes now, dear.'],
  },
  {
    who: ['mother', 'grandmother'],
    lines: ['How do you get it so even, May?', 'Fifty years, and nobody counting but me.'],
  },
  {
    who: ['mother', 'father'],
    season: 'summer',
    lines: ['The sea is lovely today.', 'You said that last time.', 'And was I wrong?'],
  },
  {
    who: ['keeper', 'lumberjack'],
    lines: [
      'Will you put me in the picture, Bram?',
      'The sea is easier. It never asks how it looks.',
      'So how do I look?',
    ],
  },
  {
    who: ['father', 'grandmother'],
    lines: ['Is that bench comfortable enough?', 'It is perfect, Bruno. Stop measuring it.'],
  },
  {
    who: ['father', 'lumberjack'],
    lines: [
      'Have you got a straight plank, this long?',
      'How long?',
      'About... this long.',
      'I will bring two.',
    ],
  },
  {
    who: ['father', 'gardener'],
    lines: ['I can fix that wheelbarrow for you.', 'It only squeaks. I would miss it.'],
  },
  {
    who: ['gardener', 'mother'],
    notIn: 'winter',
    lines: [
      'Those are lovely. Where did you pick them?',
      'By the wood. I left the best ones standing.',
      'Good. So do I.',
    ],
  },
  {
    who: ['gardener', 'keeper'],
    season: 'summer',
    lines: [
      'Your roses are ahead of mine, Nell.',
      'I talk to them while I sweep.',
      'So that is the trick!',
    ],
  },
  {
    who: ['gardener', 'grandmother'],
    notIn: 'winter',
    lines: [
      'Somebody has been at my herbs, May.',
      'I only took a sprig.',
      'Take two. It grows back.',
    ],
  },
  {
    who: ['gardener', 'teaHost'],
    lines: ['I brought you some fresh mint.', 'It will be in the pot before you sit down.'],
  },
  {
    who: ['teaHost', 'grandmother'],
    lines: ['The usual, May?', 'With a little honey. Do not tell the baker.'],
  },
  {
    who: ['teaHost', 'keeper'],
    lines: [
      'You look as if you could use a cup.',
      'You say that to everybody.',
      'And I am always right.',
    ],
  },
  {
    who: ['teaHost', 'owl'],
    lines: [
      'You played well last night, Finn.',
      'You could hear it from up there?',
      'I left the window open.',
    ],
  },
  {
    who: ['keeper', 'grandmother'],
    lines: ['Sit down, Nell. You never sit.', 'I am sitting in my head.'],
  },
  {
    who: ['keeper', 'mother'],
    lines: ['Was that you singing this morning?', 'It was Bruno.', 'Oh. Well, it was very loud.'],
  },
  {
    who: ['keeper', 'postman'],
    lines: [
      'Anything for me, Pip?',
      'A postcard. It says the weather is nice.',
      'You read it?',
      'It was a very short postcard.',
    ],
  },
  {
    who: ['postman', 'owl'],
    lines: ['Morning, Finn. Or is it still night for you?', 'Ask me after lunch.'],
  },
  {
    who: ['postman', 'rancher'],
    lines: [
      'The rooster chased me again, Tom.',
      'He likes you.',
      'He has a funny way of showing it.',
    ],
  },
  {
    who: ['postman', 'grandmother'],
    lines: [
      'A parcel for you, May. It is very soft.',
      'That will be the wool.',
      'More wool?',
      'It gets cold, dear.',
    ],
  },
  {
    who: ['postman', 'lumberjack'],
    lines: ['How do you carry all that?', 'One log at a time. You?', 'One letter at a time.'],
  },
  {
    who: ['rancher', 'owl'],
    lines: ['Catch anything?', 'A perch. And a cold.'],
  },
  {
    who: ['rancher', 'lumberjack'],
    lines: ['Quiet in the woods today?', 'A squirrel threw a nut at me.', 'Did you throw it back?'],
  },
  {
    who: ['rancher', 'grandmother'],
    lines: [
      'The llama was humming all morning.',
      'What was the tune?',
      'Hard to say. It forgets the words.',
    ],
  },
  {
    who: ['rancher', 'father'],
    lines: ['That fence of yours has held all year, Bruno.', 'Did the llama try it?', 'Twice.'],
  },
  {
    who: ['keeper', 'rancher'],
    lines: ['One of your hens was on my doorstep.', 'Did she wipe her feet?'],
  },
  {
    who: ['owl', 'lumberjack'],
    lines: ['Keep me a good log for tonight?', 'The one that crackles. I know.'],
  },
  {
    who: ['visitor', 'keeper'],
    lines: ['Do you ever get tired of this view?', 'I have only looked at it for thirty years.'],
  },
  {
    who: ['visitor', 'grandmother'],
    lines: ['I only came for the day.', 'That is what I said, dear. I was twenty.'],
  },
  // Anybody.
  {
    hours: MORNING,
    lines: [
      'Morning! Did you sleep well?',
      'Like a log. And you?',
      'Like a log with a rooster on it.',
    ],
  },
  { hours: MORNING, lines: ['Can you smell that bread?', 'Why do you think I am standing here?'] },
  { hours: MORNING, lines: ['You are early today.', 'The cat walked over my face.'] },
  { hours: AFTERNOON, lines: ['Is it three already?', 'It was three when I last asked you.'] },
  { hours: AFTERNOON, lines: ['Are the kids being good?', 'They are being quiet.', 'Oh dear.'] },
  { hours: EVENING, lines: ['Long day?', 'A good one, though.'] },
  { hours: EVENING, lines: ['Look at that sky.', 'Every evening I think it is the best one yet.'] },
  {
    hours: EVENING,
    lines: [
      'Are you staying for a song?',
      'One. Two at the very most.',
      'You said that yesterday.',
    ],
  },
  {
    season: 'spring',
    lines: [
      'Everything is coming up at once!',
      'Including the weeds.',
      'They have to live somewhere.',
    ],
  },
  {
    season: 'spring',
    lines: ['There is blossom in my hair, is there not?', 'Leave it. It suits you.'],
  },
  { season: 'summer', lines: ['Too warm to work.', 'Too warm to argue about it, too.'] },
  {
    season: 'summer',
    lines: ['I put my feet in the lake at lunch.', 'So that is why the fish were complaining.'],
  },
  {
    season: 'autumn',
    lines: ['I raked that whole path this morning.', 'When? I see only leaves.', 'This morning.'],
  },
  {
    season: 'autumn',
    lines: [
      'You can smell the apples from here.',
      'Shall we go and help with the picking?',
      'With the eating, you mean.',
    ],
  },
  { season: 'winter', lines: ['My nose has gone numb.', 'It is still there. I can see it.'] },
  {
    season: 'winter',
    lines: ['Is that another new scarf?', 'One can never have enough.', 'In this wind? True.'],
  },
  {
    lines: [
      'Was that your sandwich the puppy had?',
      'It was.',
      'A good sandwich, by the look of that puppy.',
    ],
  },
  { lines: ['Did you hear that?', 'What?', 'Nothing. Lovely, is it not?'] },
  { lines: ['I forgot what I came out for.', 'So did I. Good to see you, anyway.'] },
  {
    lines: [
      'How is the knee?',
      'It says it will rain.',
      'It says that every day.',
      'Some day it will be right.',
    ],
  },
  {
    lines: [
      'There is still a light on in the workspace.',
      'Something new, I expect.',
      'There always is.',
    ],
  },
];
