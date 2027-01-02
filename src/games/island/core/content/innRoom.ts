// Upstairs at the inn: waking up there, the guest book, and what you read on everything else.

/** Waking up in the room over the lake. */
export const WOKE_UPSTAIRS =
  'You slept like a boat in a harbour. Good morning! It smells of soup, and it is only breakfast.';
export const SLEPT_IN_UPSTAIRS =
  'You slept in! Somebody has left a cup of tea outside the door. It has been there some time.';

/** The guest book: who has stayed, and (once you have turned to it) you. */
export const GUEST_BOOK: readonly string[] = [
  '"Missed the boat. Missed it on purpose the day after, too." A visitor',
  '"Slept on my own sacks for twenty years. This is better." Marco',
  '"Came up to change the sheets. Lay down to test them. Will do the other rooms tomorrow." Greta',
];
export const BOOK_SIGNING =
  'There is a pen on a string. You write your name, and today’s weather, and "Lovely view".';
export const BOOK_SIGNED = 'Under those, in your own handwriting: "Lovely view."';

export const GUEST_ROOM_THINGS = {
  bedside: 'A little lamp, and a book with a ribbon in it, two pages from the end.',
  washstand: 'A jug, a basin, and a towel folded into something. A swan? A swan that has sat down.',
  suitcase: [
    'A suitcase somebody left behind, covered in labels: PARIS, LIMA, THE FARM.',
    'Inside there is only a pair of slippers. They know how to travel.',
  ],
} as const;
