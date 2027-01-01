// What washes up on the beach for you to pick up (see `systems/shoreFinds.ts`): each find's words
// for the message and the journal's Shore page, and how often it turns up.

export const SHORE_FIND_IDS = [
  'cockle',
  'scallop',
  'whelk',
  'starfish',
  'greenGlass',
  'sandDollar',
  'blueGlass',
  'cowrie',
] as const;
export type ShoreFindId = (typeof SHORE_FIND_IDS)[number];

export interface ShoreFind {
  /** The journal's name for it, in Title Case. */
  readonly title: string;
  /** How the message names it: "a cockle shell". */
  readonly name: string;
  /** What the journal says once you've found one. */
  readonly line: string;
  /** How often it washes up, against the others (the rarest keep their secret in the journal). */
  readonly weight: number;
  /** Only right at the water's edge (a tile beside the sea). */
  readonly bySea: boolean;
}

export const SHORE_FINDS: Readonly<Record<ShoreFindId, ShoreFind>> = {
  cockle: {
    title: 'Cockle Shell',
    name: 'a cockle shell',
    line: 'Ribbed and creamy: the commonest shell on the beach, and still a nice one.',
    weight: 5,
    bySea: false,
  },
  scallop: {
    title: 'Pink Scallop',
    name: 'a pink scallop',
    line: 'A fan of pink ribs. Hold it up and the sun shows through.',
    weight: 3.5,
    bySea: false,
  },
  whelk: {
    title: 'Whelk',
    name: 'a whelk shell',
    line: "A spiral snail shell. Nobody's home any more.",
    weight: 3,
    bySea: false,
  },
  starfish: {
    title: 'Starfish',
    name: 'a dried starfish',
    line: 'Five arms, all there. Dried by the sun and light as paper.',
    weight: 2,
    bySea: true,
  },
  greenGlass: {
    title: 'Green Sea Glass',
    name: 'a piece of green sea glass',
    line: 'Once a bottle, worn smooth and frosty by years of waves.',
    weight: 2.5,
    bySea: true,
  },
  sandDollar: {
    title: 'Sand Dollar',
    name: 'a sand dollar',
    line: 'A flat white disc with a flower drawn on top. Not accepted at the market stall.',
    weight: 1.5,
    bySea: false,
  },
  blueGlass: {
    title: 'Blue Sea Glass',
    name: 'a piece of blue sea glass',
    line: 'Blue is the rarest sea glass of all. A lucky find.',
    weight: 0.8,
    bySea: true,
  },
  cowrie: {
    title: 'Spotted Cowrie',
    name: 'a spotted cowrie',
    line: "Glossy as porcelain and freckled brown. A collector's treasure.",
    weight: 0.5,
    bySea: false,
  },
};

/** Rarer than this (its weight) and the journal won't say where to look. */
export const SECRET_BELOW_WEIGHT = 1;

/** The journal's Shore page. */
export const SHORE_JOURNAL = {
  tab: 'Shore',
  heading: 'Shore Finds',
  empty: 'Nothing found yet. Walk along the beach and look for a glint in the sand.',
  notYet: '???',
  bySea: "Right at the water's edge",
  onBeach: 'Anywhere along the beach',
  luck: 'Hardly ever washes up.',
} as const;

/** "3 of 8 kinds · 12 found". */
export function shoreTally(kinds: number, found: number): string {
  return `${String(kinds)} of ${String(SHORE_FIND_IDS.length)} kinds · ${String(found)} found`;
}

/** The message as you pick it up (and a word when it's a new kind for the journal). */
export function pickUpPages(id: ShoreFindId, newKinds: number | null): readonly string[] {
  const picked = `You pick up *${SHORE_FINDS[id].name}*. Into your pocket it goes.`;
  return newKinds === null
    ? [picked]
    : [
        picked,
        `A new find for your journal: ${String(newKinds)} of ${String(SHORE_FIND_IDS.length)} kinds.`,
      ];
}
