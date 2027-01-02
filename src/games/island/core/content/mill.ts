// Inside Old Tom's windmill: what you read at the gears, the stones, the rope and the flour.
/** At the gears, when the wind is up (in a shower). */
export const MILL_BLUSTERY = 'Blustery today! Everything up there is fairly racing round.';

export const MILL_THINGS = {
  gears: [
    "The sails outside turn the big wheel, and the big wheel turns the little one: twice as fast, and it can't stop telling everybody.",
    'The teeth are apple wood. Old Tom carves a new one whenever one wears thin.',
  ],
  ladder:
    'The ladder up to the cap. A note says: "Mind your head. Mind the other one too, if you brought a friend. Tom"',
  cart: 'The handcart that takes the flour down to the bakery.',
  table: 'A sieve, a scoop and a bowl. The bakery likes its flour fine as snow.',
  sacks: [
    'Sacks of grain from the farm, waiting their turn.',
    'Something small has been at the corner of one. Old Tom knows, and leaves it a handful.',
  ],
} as const;

export const STONES_STILL =
  'Two millstones, one on top of the other. They are resting: the rope by the window sets them going.';
export const STONES_TURNING =
  'The top stone rumbles round, and warm flour comes down the chute. It smells of summer.';

export const ROPE_PULLED = [
  'You pull the rope. Something clunks overhead, and the stones begin to turn.',
] as const;
export const ROPE_TURNING = 'The stones are turning already. Nothing to do but watch the flour.';
export const ROPE_ENOUGH = 'Three sacks: the cart is full, and so is the baker’s order for today.';

/** The cart: how many sacks are on it, and how many it holds. */
export const cartWords = (sacks: number, holds: number): string =>
  sacks === 0
    ? 'The handcart for the bakery, empty. There is no flour without somebody at the rope.'
    : sacks < holds
      ? `${sacks === 1 ? 'One sack' : 'Two sacks'} of flour on the cart. There is room for more.`
      : 'A full cart. Tomorrow morning’s bread, give or take an oven.';
