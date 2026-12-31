// The journal's Moments page: things you can see happen on the island, if you're in the right
// place at the right time (see systems/moments.ts for when each counts). Each one's name, its
// line once you've seen it, and a hint for when (and where) to look before you have.

export const MOMENT_IDS = [
  'storm',
  'snowfall',
  'geese',
  'picnic',
  'fireflies',
  'fox',
  'kite',
  'harvest',
  'skating',
  'visitor',
  'merchant',
  'inn',
  'campfire',
  'festival',
  'lanterns',
  'glowingSea',
  'meteorShower',
  'northernLights',
  'newYear',
] as const;
export type MomentId = (typeof MOMENT_IDS)[number];

export interface Moment {
  readonly title: string;
  /** Its line once seen. */
  readonly line: string;
  /** Before it's seen: when, and where, to look. */
  readonly hint: string;
}

export const MOMENTS: Readonly<Record<MomentId, Moment>> = {
  storm: {
    title: 'Summer Storm',
    line: 'Lightning over the island, and the thunder rolling in after it.',
    hint: 'Summer, when a shower turns stormy.',
  },
  snowfall: {
    title: 'Snowfall',
    line: 'Big soft flakes, and the whole island going quiet.',
    hint: 'Winter, when the clouds come in.',
  },
  geese: {
    title: 'Geese Flying South',
    line: 'A V of geese overhead, calling to each other as they go.',
    hint: 'Autumn days, now and then. Listen for them.',
  },
  picnic: {
    title: 'Spring Picnic',
    line: 'A blanket under the trees, cake, and petals in everything.',
    hint: 'Dry spring afternoons, on the grass near the village.',
  },
  fireflies: {
    title: 'Fireflies',
    line: 'Little lights drifting over the grass by the lake.',
    hint: 'Spring and summer nights, by the lake.',
  },
  fox: {
    title: 'A Fox at Night',
    line: 'A fox trotting through the sleeping village, eyes shining.',
    hint: 'Some dry nights, in the village. Stand still, or it runs off.',
  },
  kite: {
    title: 'A Kite in the Sky',
    line: "The kid's kite, dancing high on the breeze.",
    hint: 'Dry afternoons, when the kid is in the mood.',
  },
  harvest: {
    title: 'Harvest Table',
    line: 'One long table, a dish from every house, and a pumpkin the size of a footstool.',
    hint: 'One dry autumn afternoon, on the grass near the well.',
  },
  skating: {
    title: 'Skating on the Lake',
    line: 'Villagers gliding round and round the frozen lake.',
    hint: 'Dry winter afternoons, once the lake has frozen.',
  },
  visitor: {
    title: 'A Visitor',
    line: 'Someone new off the morning boat, seeing the sights.',
    hint: 'Some boat days, outside winter. The notice board says when the boat comes.',
  },
  merchant: {
    title: 'The Travelling Merchant',
    line: 'A striped awning in the village, and a whole stall out of one tall pack.',
    hint: 'One day each season, but never in winter. The notice board says when.',
  },
  inn: {
    title: 'An Evening at the Inn',
    line: 'A chair by the fire, a bowl of soup, and nobody in a hurry to go home.',
    hint: 'When it rains, or late in the evening, at the Sleepy Fox. Take a seat.',
  },
  campfire: {
    title: 'Campfire Evening',
    line: 'Everyone round the fire on the beach, and a guitar.',
    hint: 'Some evenings, down by the campfire. The notice board says which.',
  },
  festival: {
    title: 'Festival Night',
    line: 'Lanterns over the plaza, music, and everyone dancing.',
    hint: 'Every few evenings, on the plaza. The notice board says which.',
  },
  lanterns: {
    title: 'Lanterns on the Lake',
    line: 'Little paper lanterns drifting out over the dark water, to see the summer off.',
    hint: 'The last evening of summer, on the lakeshore by the dock.',
  },
  glowingSea: {
    title: 'Glowing Waves',
    line: 'Every wave breaking soft blue, as if the stars had fallen in.',
    hint: 'Some summer nights, down by the sea.',
  },
  meteorShower: {
    title: 'Meteor Shower',
    line: 'Shooting stars, one after another. Too many to wish on.',
    hint: 'Some clear nights, from the lookout or the lighthouse. The notice board knows which.',
  },
  northernLights: {
    title: 'Northern Lights',
    line: 'Green and violet curtains, rippling slowly over the stars.',
    hint: 'Some winter nights, from the lookout or the lighthouse.',
  },
  newYear: {
    title: 'New Year by the Lake',
    line: 'Fireworks over the lake, and every one of them twice in the water.',
    hint: 'Once a year, at the very end of it.',
  },
};

/** The journal's Moments page. */
export const MOMENTS_JOURNAL = {
  tab: 'Moments',
  heading: 'Moments',
  empty: 'Nothing yet. Keep your eyes open: some things only happen now and then.',
  notYet: '???',
} as const;

/** How many you've seen: "3 of 14 moments". */
export function momentsTally(seen: number): string {
  return `${String(seen)} of ${String(MOMENT_IDS.length)} moments`;
}

/** The note on screen as a new one goes into the journal. */
export function newMomentNote(id: MomentId): string {
  return `New in your journal: ${MOMENTS[id].title}`;
}
