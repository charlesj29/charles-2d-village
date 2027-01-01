// The words on your cottage's keepsakes: the plaque for your best fish, the board of little pictures,
// the case of beach finds and the apple bowl. Bare, each says what it is waiting for.
import { FISH, type FishId } from './fish';
import { MOMENT_IDS } from './moments';
import { SHORE_FIND_IDS } from './shore';

/** The apples the bowl holds: picked more, it stays heaped. */
export const BOWL_APPLES = 5;

/** With nothing on them yet. */
export const KEEPSAKES_BARE = {
  plaque: 'An empty plaque, just the right size for a fish. The lake might have one to spare.',
  photos: 'A cork board and a box of pins. The island will give you something to put up.',
  shells: 'A glass case lined with velvet, and nothing in it. The sea leaves things on the beach.',
  apples: 'An empty bowl. Old Tom’s orchard is full of apples in autumn.',
} as const;

const count = (shown: number, of: number, things: string): string =>
  `${String(shown)} of ${String(of)} ${things} so far.`;

export function plaqueLine(best: FishId): string {
  if (best === 'goldenCarp') return 'The golden carp. It lights up that whole side of the room.';
  if (best === 'boot') return 'An old boot, proudly mounted. Everybody starts somewhere.';
  return `Your best catch so far: ${FISH[best].name}. It looks even bigger on the wall.`;
}

export function photosLine(seen: number): string {
  return seen >= MOMENT_IDS.length
    ? 'Every picture is up. The whole island, one good moment at a time.'
    : `Little pictures of what you were there to see. ${count(seen, MOMENT_IDS.length, 'moments')}`;
}

export function shellsLine(kinds: number): string {
  return kinds >= SHORE_FIND_IDS.length
    ? 'A find in every square. Hold one to your ear: yes, that’s the sea.'
    : `What the tide left for you, under glass. ${count(kinds, SHORE_FIND_IDS.length, 'finds')}`;
}

export function applesLine(picked: number): string {
  if (picked === 1) return 'One apple from Old Tom’s orchard. It looks a little lonely.';
  return picked >= BOWL_APPLES
    ? 'A bowl heaped with apples from Old Tom’s orchard. The whole room smells of autumn.'
    : 'A few apples from Old Tom’s orchard. There’s room for more.';
}
