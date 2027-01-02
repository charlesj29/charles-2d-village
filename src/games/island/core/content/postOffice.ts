// Inside the post office: what Pip says at each job, the counter while Pip is out, and what you read on the
// shelves, the map and the pigeonholes.
import type { PostJob } from '../world/postOffice';

/** At the door, once Pip has gone to bed. */
export const POST_OFFICE_CLOSED =
  'The post office is shut for the night. The letterbox beside the door never closes.';

export const PIP_AT_WORK: Readonly<Record<PostJob, string>> = {
  sort: 'Come in! Village, farm, village... and this one has only a drawing of a duck on it. Lake, then.',
  pigeonholes: 'Everybody has their own little box. Most people are tidy. I name no names.',
  parcels: 'This one rattles, this one smells of cheese, and this one I carry with two hands.',
  counter: 'Good day! A stamp, a parcel, or just a chat? All three are free today.',
};
export const PIP_AFTER_HOURS = 'We are closed, but stay a moment. I am only counting the stamps.';

/** Ringing the bell on the counter: Pip is in, but busy... */
export const BELL_ANSWERED: readonly string[] = ['Ding!', '"With you in a moment!" calls Pip.'];
/** ...or out. */
export const BELL_ALONE: readonly string[] = [
  'Ding! Nobody comes.',
  'A note under the bell: "Out with the letters. Back around noon, and again in the afternoon. Pip"',
];

export const POST_THINGS = {
  parcels: [
    'Parcels of every size, waiting for their day out.',
    'One is marked "FRAGILE", and then "very", and then "VERY".',
  ],
  sacks:
    'Two full sacks, straight off the boat. One of them is a very good pillow, by the look of it.',
  sorting: 'Letters in neat rows: the village, the farm, the workspace. And one pile called "Hmm".',
  pile: 'Parcels ready to go out. The one on top is addressed to "Whoever needs it".',
} as const;

/** The pigeonholes: another one catches your eye every day. */
export const PIGEONHOLES: readonly string[] = [
  'A box for everyone on the island. In Granny May’s: wool catalogues, four of them.',
  'A box for everyone on the island. In Old Tom’s: a postcard with a cow on it.',
  'A box for everyone on the island. Finn’s is full. Finn never gets up before the post does.',
  'A box for everyone on the island. In Poppy’s: seeds, more seeds, and a letter about seeds.',
  'A box for everyone on the island. In the baker’s: a recipe, with "NO!" written next to the raisins.',
];

/** The map on the wall: how many doors there are on the round. */
export const routeMap = (stops: number): string =>
  `Pip's round, in red wool on a map of the island. ${String(stops)} stops, and a duck drawn by the lake.`;
