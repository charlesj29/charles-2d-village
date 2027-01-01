// The quick tour for busy visitors (`game/quickTour.ts`): what the keeper asks on a first visit, the
// buttons, and the last word. `{studio}` becomes the way from where you stand to the workspace.

export const QUICK_TOUR = {
  offer: 'Welcome to the island! Short on time? I can walk you straight to Charles’s work.',
  show: 'Show me the work',
  showHint: 'About a minute',
  explore: 'Explore the island',
  exploreHint: 'Take your time',
  walking: 'Following the keeper to the workspace',
  skipWalk: 'Skip the walk',
  leave: 'Leave the tour',
  toContact: 'Contact and CV',
} as const;

/** Chose to explore: where the work is, for later. */
export const EXPLORE_LINE =
  'Lovely, take your time! Charles’s workspace is the log lodge {studio} of here, whenever you like.';

/** After the contact page. */
export const TOUR_DONE =
  'That was the quick tour. There is more round this room, and a whole island outside the door.';
