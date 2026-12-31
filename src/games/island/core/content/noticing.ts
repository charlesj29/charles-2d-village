// What villagers say about what you've been up to: your latest fish, shell or journal moment, the
// bun or apple in your hand, a long lie-in, coming back after days away (who says it, and when, is in
// systems/noticing.ts). Each list is said one line at a time, each by a different villager, so
// nobody repeats another's words. Short, one page each.
import { FISH, type FishId } from './fish';
import type { MomentId } from './moments';
import { SHORE_FINDS, type ShoreFindId } from './shore';

const FISH_WORDS: Readonly<Record<FishId, string>> = {
  perch: 'A perch, was it? Mind that spiky fin. Mine got me right in the thumb.',
  roach: 'I hear you caught a roach! Small, silver, and still better than my last try.',
  carp: 'Somebody saw you with a great big carp! You must have arms like the lumberjack.',
  trout: "A trout! They're quick, those. You must be quicker.",
  pike: 'You pulled up a pike? With all those teeth? Count your fingers for me.',
  eel: "An eel in the moonlight! I wouldn't have dared to hold on.",
  catfish: "Caught a catfish, did you? Our own cat won't know what to make of it.",
  char: 'An arctic char, up through the ice! My toes go numb just hearing about it.',
  burbot: 'A burbot! You sat out on the ice after dark for that? Hats off to you.',
  boot: "Was that you who fished up a boot? It's not mine. Mine has a hole in it.",
  goldenCarp: 'Is it true? A golden carp? My grandmother told stories about that fish!',
};

/** Said of a fish by the second villager who mentions it (not of a boot). */
const fishAgain = (id: FishId): string =>
  `So you're the one who caught ${FISH[id].name}! The dock suits you.`;
const BOOT_AGAIN = "Any luck finding the other boot? One's no use to anybody.";

const SHORE_WORDS: Readonly<Record<ShoreFindId, string>> = {
  cockle: 'Been down on the beach? I line cockle shells up on my windowsill too.',
  scallop: 'A pink scallop, I hear! Hold it up to the sun. Go on, try it.',
  whelk: 'You found a whelk shell! Put it to your ear, and there is the sea.',
  starfish: 'A starfish, all five arms? The kids will want to see that.',
  greenGlass: "You found green sea glass! Somebody's old bottle, and now it's treasure.",
  sandDollar: "A sand dollar! Lovely. The baker still won't take it for a loaf, I tried.",
  blueGlass: "Blue sea glass! I've walked that beach for years and never found a piece.",
  cowrie: 'A spotted cowrie? Here? Keep that one somewhere safe!',
};
const shoreAgain = (id: ShoreFindId): string =>
  `I heard about ${SHORE_FINDS[id].name} in your pocket. You have sharp eyes!`;

const MOMENT_WORDS: Readonly<Record<MomentId, readonly string[]>> = {
  storm: [
    'You were out in that storm too? I counted the seconds after every flash.',
    'What thunder that was! The hens are still talking about it.',
  ],
  snowfall: [
    'Did you stand and watch the snow come down? I always do. Every single time.',
    'I saw you out in the snow, looking up. Did you catch one on your tongue?',
  ],
  geese: [
    'You saw the geese go over? Then it really is autumn.',
    'I heard the geese and ran out too late. You saw them, though? Lucky!',
  ],
  picnic: [
    'You found us at the picnic! I was picking petals out of the cake all afternoon.',
    'That picnic went by too fast. Did you try the cake?',
  ],
  fireflies: [
    'You saw the fireflies by the lake? I could watch them until morning.',
    'Fireflies, was it? Hold still long enough and one lands on your sleeve.',
  ],
  fox: [
    'You saw the fox? With your own eyes? I only ever find its paw prints!',
    'They say you stood so still that the fox walked right by. Is it true?',
  ],
  kite: [
    'You saw the kite go up? I had one just like it when I was small.',
    'That kite nearly had my hat last week. Pretty, though, isn’t it?',
  ],
  harvest: [
    'You came to the harvest table! I’m still full. Are you still full?',
    'Good to see you at the long table. There’s pie left, if you know who to ask.',
  ],
  skating: [
    'You watched us skate? I hope you were looking the other way when I fell.',
    'Been down at the rink? Next time bring a scarf. And a cushion.',
  ],
  visitor: [
    "You met our traveller off the boat? They'll tell everyone about us now.",
    'I hear you found our visitor. Did you see the size of that backpack?',
  ],
  merchant: [
    "You found the merchant's stall! I only meant to look, and look at me now.",
    "Did you see how that stall folds out of one pack? I still don't know how.",
  ],
  inn: [
    'Good to see you at the Sleepy Fox! That chair by the fire suits you.',
    'You tried the soup at the inn? Then we have the same favourite now.',
  ],
  campfire: [
    'It was good to see you at the campfire. My coat still smells of smoke.',
    'You came to the campfire! That guitar has been in my head ever since.',
  ],
  festival: [
    "Didn't I see you at the festival? My feet are still sore from dancing.",
    'What a festival! Did you see the fireworks over the roofs?',
  ],
  lanterns: [
    'You saw our lanterns on the lake. I watched mine until I lost it among the stars.',
    'I made a wish on my lantern. Did you? No, no, don’t tell me.',
  ],
  glowingSea: [
    'You saw the waves glow? I put my feet in once, and my toes lit up!',
    'Blue as a lamp, the whole shore. My gran said the sea was dreaming.',
  ],
  meteorShower: [
    'You climbed up for the shooting stars? How many did you count?',
    'I hear you saw the shooting stars. I hope you kept a wish for me!',
  ],
  northernLights: [
    'You saw the northern lights? I ran out in my slippers for them once.',
    'Green lights, right across the sky! They say it’s luck to see them.',
  ],
  newYear: [
    'You saw the New Year in with us! May it be a kind one.',
    'Those fireworks on the water! A proper start to a year.',
  ],
};

export const fishLines = (id: FishId): readonly string[] => [
  FISH_WORDS[id],
  id === 'boot' ? BOOT_AGAIN : fishAgain(id),
];
export const shoreLines = (id: ShoreFindId): readonly string[] => [SHORE_WORDS[id], shoreAgain(id)];
export const momentLines = (id: MomentId): readonly string[] => MOMENT_WORDS[id];

/** With a warm bun in your hand. */
export const BUN_LINES: readonly string[] = [
  'Is that a bun, still warm? I could smell it from round the corner.',
  "Ooh, you've been to the bakery! No, no, I had mine this morning. Well... no.",
  'Eat it while it’s warm! That is the only rule about buns.',
];
/** The baker, of their own bun. */
export const BUN_BAKER = 'One of my buns! Go on, have a bite. I like to see their faces.';

/** With an apple in your hand, picked in Old Tom's orchard. */
export const APPLE_LINES: readonly string[] = [
  "One of Old Tom's apples! He grumbles, but he likes it when people help themselves.",
  'I heard that crunch from here. Red ones are the sweetest, aren’t they?',
  'You’ve been to the orchard! Bring me one next time, would you?',
];
/** Old Tom, of his own apples. */
export const APPLE_RANCHER =
  'Good, eh? My grandfather planted those trees. The bees do most of the work, mind.';

/** The morning you slept in. */
export const SLEPT_IN_LINES: readonly string[] = [
  'There you are! I saw your lamp on till all hours. Did you sleep well?',
  'Good morning, sleepyhead! Half the bread is gone already.',
  'Late night, was it? The best mornings start slowly.',
];

/** Back after some days away. */
export const AWAY_LINES: readonly string[] = [
  "Well, look who's back! We were wondering where you had got to.",
  "It's been a while! Nothing much has changed. That's the nice thing about it.",
  "There you are! It's been quiet without you.",
];
