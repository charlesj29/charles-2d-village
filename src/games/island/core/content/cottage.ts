// What you see at the cottage when you rest: the bed, waking up, and the quiet lines
// villagers say when you sit down beside them.

/** The bed by day. */
export const NOT_SLEEPY = "Not sleepy yet. It's a lovely day out there.";
/** Waking up in the morning. */
export const GOOD_MORNING = 'You slept well. Good morning! The birds are up already.';
/** Waking up after a very late night. */
export const SLEPT_IN = 'You slept in! Good morning. The rooster gave up on you hours ago.';
/** The table with nowhere to sit. */
export const NO_CHAIR = 'Somewhere to sit first, then tea.';

/** Where you sit together. */
export type SeatPlace =
  | 'bench'
  | 'campfire'
  | 'spring'
  | 'tea'
  | 'teaRoom'
  | 'farmhouse'
  | 'picnic'
  | 'harvest'
  | 'inn'
  | 'easel'
  | 'towel'
  | 'sheep';

/** A villager sitting beside you says one of these now and then (in turn), by place and time. */
export const SITTING_TOGETHER: Readonly<
  Record<SeatPlace, Readonly<Record<'day' | 'night', readonly string[]>>>
> = {
  bench: {
    day: [
      'Nice spot, this. You can hear the whole village from here.',
      'Sometimes I just sit and count the clouds. I lose count every time.',
      'No hurry today. There never is, really.',
      'Smell that? The bread must be out of the oven.',
    ],
    night: [
      'The lamps make everything look softer, don’t they?',
      'Listen... you can hear the sea from here.',
      'Can’t sleep either? Me neither. I like the quiet.',
    ],
  },
  campfire: {
    day: ['A fire is nice even in daylight. Just to sit by.'],
    night: [
      'Nothing beats a fire and good company.',
      'Look at the sparks go up. Like little stars going home.',
      'I could sit here all night. Some nights I do.',
      'Warm hands, full belly. That is a good day.',
    ],
  },
  spring: {
    day: ['Ahh... this is the life.', 'Careful, it’s warmer at the back.'],
    night: ['A soak under the stars. Can’t beat it.', 'I always sleep like a log after this.'],
  },
  // On the blanket, the first warm afternoons of the year.
  picnic: {
    day: [
      'There you are! We kept you a place. Have a sandwich.',
      'All winter I think about this: grass, sun, and somebody else’s cake.',
      'Hold still. There’s a petal on your hat.',
      'Shall we do this every day? Let’s do this every day.',
      'The ants can have the crusts. Fair is fair.',
    ],
    night: ['Getting dark already? We should do this again tomorrow.'],
  },
  // On the rug by the easel, up at the lookout.
  easel: {
    day: [
      'I can’t paint at all. I come for the flask.',
      'Same sea every time, and every time it is a different colour.',
      'Shh. This is the tricky bit, where the sky starts.',
      'It is so quiet up here. You would never know there was a village.',
    ],
    night: ['The light has nearly gone. Just one more minute.'],
  },
  // On the towel beside theirs.
  towel: {
    day: [
      'I said one hour. That was two hours ago.',
      'There is sand in the sandwiches. There is always sand in the sandwiches.',
      'The water is lovely once you are in. Getting in is the hard part.',
      'Close your eyes and listen. That is the best part of summer.',
    ],
    night: ['The sand is still warm. Feel it?'],
  },
  // In the grass with the flock.
  sheep: {
    day: [
      'I tried counting them once. Woke up two hours later.',
      'They follow the one in front. The one in front has no idea either.',
    ],
    night: ['They are settling down. So should we.'],
  },
  // At the long table, one autumn afternoon.
  harvest: {
    day: [
      'Sit, sit! Pass the bread down when you have had yours.',
      'Old Tom grew that pumpkin. He talks to it. Don’t tell him I told you.',
      'All year for one afternoon like this. Worth it every time.',
      'Try the pie while it’s warm. Then try it again, to be sure.',
      'Everybody brought something. That’s the whole trick.',
    ],
    night: ['Getting dark already. One more slice before we fold the table?'],
  },
  // At the inn, over a bowl of soup.
  inn: {
    day: [
      'Hear that on the roof? Best sound in the world, from in here.',
      'I only came in to dry my hat. That was two bowls ago.',
      'Mind the third step, if you ever stay upstairs. It sings.',
      'I had plans for today. This is better.',
    ],
    night: [
      'One more bowl, and then home. I said that an hour ago, too.',
      'Look at that fire. You could forget what time it is.',
      'Nobody ever says much in here this late. That’s the nice part.',
      'I was nearly asleep there. Don’t tell the others.',
    ],
  },
  // On a cushion inside the tea house.
  teaRoom: {
    day: [
      'Two hands round the cup. That is the whole secret, Hana says.',
      'I only meant to stay for one. This is my third.',
      'Listen. You can hear the kettle think.',
      'My knees are not made for cushions. The rest of me is.',
    ],
    night: [
      'It is so quiet in here with the lamp on.',
      'One more little cup, and then it is time to go.',
    ],
  },
  // At Old Tom's long table.
  farmhouse: {
    day: [
      'Pass the bread, would you? No, the other bread.',
      'Nobody talks much for the first bowl. That is how you can tell it is good.',
      'Is that hen looking at my dinner?',
      'Everything on this table grew within sight of it. Think about that.',
    ],
    night: [
      'The animals are in, the pot is empty. That is a good day.',
      'Listen to that clock. It has been eleven minutes late all my life.',
    ],
  },
  // On the tea house terrace (across the table, or at the next one).
  tea: {
    day: [
      'Milk, no sugar? The pot’s still warm.',
      'An afternoon cup on the terrace. The best hour of the day.',
      'They say the leaves come over on the boat, all the way from the hills.',
      'Mind the cup, it’s the good china.',
    ],
    night: ['Nobody minds if you sit out here after dark. It’s nice and quiet.'],
  },
};
