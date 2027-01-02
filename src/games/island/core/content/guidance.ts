// What the villagers and signposts say to guide visitors to the studio.
// `{studio}` becomes the compass direction from the speaker to the studio
// ("east", "north-west", …), worked out for each island.

import type { Season } from '../systems/seasons';

/**
 * A villager's first words, for what they're doing right now (the greeting
 * comes before their conversation). Wandering, it's just the time of day.
 */
export const ACTIVITY_GREETINGS: Readonly<Record<string, string>> = {
  call: 'Just dropping in on a friend. That is what an afternoon is for!',
  bake: "Morning! The bread's still warm.",
  water: 'Morning! Just fetching water for the day.',
  sweep: "Keeping the doorstep tidy. Lovely day, isn't it?",
  fish: "Shh... I think something's biting. Fancy a go? Face the water from the dock and cast.",
  read: 'Just a few more pages. Slow afternoons are the best.',
  gather: "Lovely evening, isn't it? The lights are coming on.",
  soak: 'Ahh... nothing like a warm soak before the evening. Hop in!',
  laundry: 'The washing will not hang itself! Or take itself in, for that matter.',
  coopOpen: 'Up you get, girls! Morning!',
  feed: 'Breakfast time. Look at them come running!',
  refill: 'Fresh water for the hens. They are fussy about it.',
  eggs: 'Let us see what the hens left me this morning...',
  watch: 'I could watch them all day. Some days I do.',
  eggRun: 'Fresh eggs for the market stall!',
  mingle: 'Everyone is here in the mornings. Have you heard the news?',
  hay: 'Hay time, you three. No pushing.',
  milk: 'Easy, girl. Nearly done.',
  brush: 'Hold still, you. You will thank me later.',
  pastureCheck: 'One cow, one sheep, one llama. All present.',
  tea: 'Tea? Sit down, there is always another cup.',
  skate: 'The ice is thick as a door this winter! Round and round we go... mind the bumpy bit.',
  cocoa: 'Nothing beats cocoa after the ice. There is plenty in the pot: help yourself!',
  picnic: 'Come and sit with us! There is far too much cake for us.',
  harvest: 'Harvest table today! Find a seat, there is plenty for everyone.',
  shop: 'The rye goes fast in the mornings. Fingers crossed!',
  chop: 'Stand back, chips fly! This lot is for the bakery oven.',
  forest: 'Only the fallen ones. The forest gives plenty, if you let it.',
  firewood: 'Firewood for the bakery! That bread does not bake itself.',
  stack: 'Stack it tight, keep it dry. That is the whole secret.',
  sort: 'This one for the farm, that one for the cottage... Morning!',
  deliver: 'Morning post! Nobody is ever sorry to see me.',
  lunch: 'Best bench on the island, and a cheese sandwich.',
  mail: 'Just seeing what is in the letterbox, and then in to sort it. Come and see!',
  coopClose: 'All in? One, two, three... good night, hens.',
  tend: 'These hedges grow when nobody is looking. I keep an eye on them.',
  mend: 'One more nail and it will stand another winter. Mind your thumbs!',
  posy: 'Picking a little something for the kitchen table. Smell this one!',
  mind: 'Just watching the children run about. Where do they get the energy?',
  knit: 'Knit one, purl one... Sit down, dear, I can talk and count.',
  ducks: 'I come to see the ducks every day. They know me by my shawl.',
  serve: 'Welcome to the tea house! Any table you like, they all have the good view.',
  brew: 'The kettle is calling me. Come in for a cup, the door is open!',
  inn: 'Off to the Sleepy Fox for a bowl of soup. Come along!',
  browse: 'Just looking, just looking. Well... maybe one little thing.',
  visit: 'Hello! I came over on the boat this morning. What a lovely little island!',
  leave: 'Waiting for the boat home. I will be sorry to go!',
};

/** The keeper at her door with the season's tool (the broom's line is the sweep greeting above). */
export const DOORSTEP_GREETINGS = {
  can: 'Watering the flowers by my door. Spring makes them thirsty!',
  rake: 'Raking up the leaves before the wind brings them all back.',
  shovel: 'Clearing a path to my door. Mind the ice!',
} as const;

/** The gardener, once there is nothing to water. */
export const GARDEN_GREETINGS = {
  rake: 'Leaves, leaves, leaves. They make good blankets for the flower beds.',
  shovel: 'The snow is heavy on the hedges. I give them a little shake, and off it comes.',
} as const;

/** The same, out in the rain (or the snow). */
export const DOORSTEP_RAIN_GREETINGS = {
  rake: 'Wet leaves stick to everything. One more heap!',
  shovel: 'Shovelling as fast as it falls. The snow is winning.',
} as const;

/** Out in the rain: what they say about it (the rest as usual). */
export const RAIN_GREETINGS: Readonly<Record<string, string>> = {
  water: 'Fetching water in the rain. Yes, I see the funny side.',
  sweep: 'Sweeping is easier when the rain helps.',
  wander: 'A little rain never hurt anyone. Lovely smell, too.',
  bake: 'Come in under the awning! The bread is warm and dry.',
  shelter: 'Dry enough under here. Stay as long as you like.',
  visit: 'A shower on my day out! Good thing I packed an umbrella.',
  fish: 'They bite better in the rain. Shh... grab a spot on the dock and try!',
  owl: 'Nobody about but us and the rain. I like it.',
  feed: 'Hens do not like the rain. They like breakfast more.',
  hay: 'Dry hay on a wet day. They know how good they have it.',
  milk: 'Nice and dry under the roof, all of them. Not me.',
  brush: 'A wet day is a good day for a brush.',
  shop: 'Bread is worth getting a little wet for.',
  chop: 'Wet wood, dry axe. We manage.',
  forest: 'The forest smells best in the rain.',
  firewood: 'Keeping the bundle dry under my arm. Mostly.',
  stack: 'In under the roof, out of the wet.',
  sort: 'Keeping the letters dry. Me, not so much.',
  deliver: 'Rain or shine, the post goes out!',
  mail: 'The letters are dry. That is what the hood is for.',
  eggRun: 'Eggs do not mind the rain. Off to the stall!',
  inn: 'Quick, in to the inn! There is soup on the fire.',
};

/** By the part of the day: for wandering villagers, and the night owl after dark. */
export const TIME_GREETINGS: Readonly<Record<string, string>> = {
  dawn: "You're up early!",
  morning: 'Good morning!',
  afternoon: 'Good afternoon!',
  evening: "Good evening! Lovely, isn't it?",
  night: "Can't sleep either? The stars are lovely tonight.",
};

/**
 * Each villager's conversations, by look (farmer, the angler, baker, Old Tom, the postman, the lumberjack, the
 * visitor off the boat, the travelling merchant, the innkeeper, then the neighbours). Talking again
 * moves on to the next one; each conversation is the pages of one message.
 */
export const VILLAGER_TALKS: readonly (readonly (readonly string[])[])[] = [
  // The farmer.
  [
    [
      'New on the island?',
      "Charles works in his workspace, the log lodge {studio} of here. That's where he keeps his apps.",
    ],
    [
      'The lanterns at the workspace glow late most nights.',
      'If you want to see what Charles builds, head {studio}.',
    ],
    ['Mind the haystacks.'],
  ],
  // The night owl, a young angler.
  [
    [
      "Have you been to Charles's Workspace yet?",
      "It's the log lodge with the cedar roof, {studio} of here. Charles's work is all inside.",
    ],
    ['I love the phones on the shelf in the workspace. Each one is a project of his!'],
    [
      'Have you found the hot spring? It sits out among the trees, with a little stone lantern.',
      'I go for a soak every afternoon. Step in, the water is lovely and warm.',
    ],
    [
      'There is a lookout by the sea, away from all the lamps, with a brass telescope.',
      'Climb up and look at the sky. At night you can find the Cat, and a llama. Really!',
    ],
    ['Say hello to Charles if you see him.'],
  ],
  // The baker.
  [
    [
      'Fresh bread every morning!',
      "Charles came by for a loaf. He's busy in his workspace, {studio} of here.",
    ],
    ["Looking for Charles's work? Walk {studio} to the log lodge with the carved sign."],
    [
      'Some evenings we light the campfire down by the beach.',
      'Come and sit with us when the sun goes down. There is always a seat for you!',
    ],
    [
      'Come in and take a warm bun! My door is open from before the sun until late.',
      "The flour comes from Old Tom's windmill, ground fresh from his own grain.",
    ],
  ],
  // Old Tom, who keeps the animals.
  [
    [
      'Old Tom. I look after the hens, the farm and anything with feathers.',
      'The run is just over there, by my farmhouse. Mind the rooster, he thinks he owns the place.',
      'Looking for Charles? His workspace is {studio} of here. Full of apps, that place.',
    ],
    [
      'Up before the rooster every day. Well, nearly every day.',
      'Then the grain goes to the windmill. The baker gets the flour, and I get a loaf. Fair trade.',
    ],
    [
      'The cow, the sheep and the llama. Best company there is.',
      'The llama hums when it likes you. Or when it does not. Hard to say.',
    ],
  ],
  // The postman.
  [
    [
      'Every door on the island, every day. Somebody has to!',
      "Charles's Workspace is on the round as well: the log lodge, {studio} of here.",
    ],
    ['The mailbox by the cottage is always my first stop.'],
    [
      'My post office is the one with the red roof and the envelope over the door.',
      'Letters go in the orange box. I empty it every afternoon.',
    ],
  ],
  // The lumberjack.
  [
    [
      'I keep the whole island in firewood: the bakery oven, the fireplaces, the campfire.',
      'Looking for Charles? His workspace is {studio} of here. Fine logs on that lodge, I must say.',
    ],
    ['I only take the fallen trees. The forest gives plenty, if you let it.'],
    [
      'On campfire evenings I bring the wood, and I have my own stump by the fire.',
      'Come and sit with us when the sun goes down!',
    ],
  ],
  // The visitor off the boat.
  [
    [
      'Just here for the day. Everyone said I had to see this island!',
      "I hear Charles's Workspace is {studio} of here. I mean to take a look before my boat.",
    ],
    [
      "I'm going round all the sights: the windmill, the lighthouse, the notice board...",
      'And a sit on the plaza bench, of course. Every good day out needs one.',
    ],
    ['The boat comes back for me this evening. Maybe I will come again next week!'],
  ],
  // The travelling merchant.
  [
    [
      'One season, one island, one day. Then the wind takes me somewhere else.',
      "I always pass Charles's Workspace on my rounds: the log lodge, {studio} of here. Worth a look!",
    ],
    [
      'Everything you see here fits in the pack on my back. Do not ask me how.',
      'The trick is to put the pumpkins in first.',
    ],
    ['Never in winter, no. The boat stays home, and so do my toes.'],
    ['The hat? A gift from an island where the parrots choose the hats.'],
  ],
  // The innkeeper.
  [
    [
      'Three rooms upstairs, and never a bill. Where would the boat people sleep otherwise?',
      "Charles's Workspace is {studio} of here, if you were looking. The light is on late there, too.",
    ],
    [
      'A fox slept by that fire one whole winter. So the inn got its name, and I got a rug full of hair.',
    ],
    [
      'When it rains, everybody ends up in here. I put the big pot on as soon as I smell it coming.',
      'Late in the evening is nice too. One or two always stay for one more bowl.',
    ],
    ['The owl plays by the fire some nights. No bird. Our angler! You will see.'],
  ],
  // The kid's mother.
  [
    [
      'The one running about with the puppy is ours. The mud is ours as well.',
      "Charles's Workspace is {studio} of here. Every phone on that shelf has an app in it!",
    ],
    [
      'I pick flowers before breakfast, while the dew is still on them.',
      'A jam jar on the kitchen table, and the whole house feels like spring.',
    ],
    ['The whole village comes to the well in the evening. Stay a while, somebody always sings.'],
  ],
  // The kid's father, the carpenter.
  [
    [
      'If it creaks, wobbles or squeaks on this island, it is mine to fix.',
      "I had a good look at Charles's Workspace, {studio} of here. He finishes what he starts. I respect that.",
    ],
    ['Measure twice, cut once. Then the puppy runs off with the pencil.'],
    [
      'The lumberjack brings me the good planks. I built the benches in the square with them.',
      'Go on, sit on one. Not a squeak.',
    ],
  ],
  // The grandmother.
  [
    [
      'Everybody calls me Granny May. You may as well, dear.',
      'Charles is in his workspace, {studio} of here. Tell him he is to wear a scarf.',
    ],
    ['I taught the baker that loaf. Now it is better than mine, and I do not mind a bit.'],
    ['A scarf for everyone before winter. That is the plan. I am on the ninth.'],
  ],
  // The gardener.
  [
    [
      'Plants are easy. Water, sun, and a kind word. People are about the same.',
      'The path to the workspace runs {studio} of here. Mind the flowers along the way!',
    ],
    ['Look under the trees in the forest. Ferns, mushrooms, and not one of them planted by me.'],
    [
      'The hedges by the houses are my pride. Straight as a ruler!',
      'An hour a day, they take. Two, if somebody stops to talk.',
    ],
  ],
  // The tea house's host.
  [
    [
      'The water has to sing, but never shout. That is the secret of good tea.',
      'Charles comes by when he is stuck on something. His workspace is {studio} of here.',
    ],
    ['Two neighbours take tea here most afternoons. They solve everything, and then forget it.'],
    ['In the evening I close up and go down to the well. Even tea people need company.'],
  ],
];

/** Looking in at the hen house: fresh eggs, collected, settling in, asleep. */
export const HEN_HOUSE_LINES: Readonly<Record<string, string>> = {
  morning: 'Fresh eggs in the straw this morning! Old Tom will be round for them.',
  collected: 'Old Tom has collected the eggs already. They go to the market stall.',
  evening: 'The hens are settling in for the night.',
  night: 'Shh... the door is shut and the hens are fast asleep inside.',
};

/** A washing line, by how much hangs on it (none, half, all). */
export const LAUNDRY_LINES: readonly [string, string, string] = [
  'An empty washing line. The washing has been taken in.',
  'Someone is busy with the washing.',
  'Fresh laundry, drying in the breeze.',
];

/** The market stall, and what it adds once Old Tom has brought the eggs. */
export const MARKET_STALL_LINES: readonly string[] = [
  'Fresh fruit and veg from the village gardens.',
  'Today: pumpkins!',
];
/** What the stall has today, by season (the pumpkins are autumn's: see the crate). */
export const MARKET_STALL_TODAY: Readonly<Record<Season, string>> = {
  spring: 'Today: the first strawberries, and fresh greens!',
  summer: 'Today: ripe tomatoes and sweet corn!',
  autumn: 'Today: pumpkins!',
  winter: 'Today: winter squash, and warm bread from the oven!',
};
export const STALL_EGGS = "And fresh eggs from Old Tom's hens!";

/** Looking at the pasture's animals over the fence. */
export const ANIMAL_LINES: Readonly<Record<string, readonly string[]>> = {
  cow: ['Moo.'],
  sheep: ['Baa!'],
  llama: ['The llama looks at you, unimpressed. Then hums.'],
};

/** Sitting down where every seat is taken. */
export const SEATS_TAKEN = 'Every seat is taken just now.';

/** The lighthouse door by day (it opens at dusk, when the lamp is lit). */
export const LIGHTHOUSE_LOCKED: readonly string[] = [
  'The lighthouse door is locked. The keeper opens it at dusk, when the lamp is lit.',
];

/** Old Tom's windmill, at its door. */
export const WINDMILL_LINES: readonly string[] = [
  "Old Tom's windmill. The sails turn with the wind, and the millstones inside grind his grain.",
  "The flour goes up to the bakery: that's where the village's bread comes from.",
];
/** Added on blustery days (in a shower the wind picks up and the sails race). */
export const WINDMILL_BLUSTERY = 'Blustery today! The sails are fairly racing round.';

/** The places signposts point to. */
export const SIGN_LABELS = {
  studio: "Charles's Workspace",
  village: 'The Village',
  cottage: "Charles's Cottage",
} as const;

export type SignPlace = keyof typeof SIGN_LABELS;
