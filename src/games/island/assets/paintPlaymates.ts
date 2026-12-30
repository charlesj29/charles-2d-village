// The village kid, their friend and the ball. The kids (drawn like the villagers: `paintKid.ts`) have three
// views (front, back, side facing left) of five frames: stand, two walk steps, throw (an arm up)
// and cheer (both arms up). The ball is soft and round like the rabbits; the puppy is in
// paintPuppy.ts.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import { hexToRgba, type Rgba } from '@/shared/render/pixelCanvas';
import { FRIEND_LOOK } from './kidFriendParts';
import { KID_LOOK, paintKid } from './paintKid';
import { ellipse, outline, put, softCanvas, softGrid, type SoftGrid } from './softShapes';

export const KID_FRAMES = { stand: 0, walk: [1, 2], throw: 3, cheer: 4 } as const;
export const KID_FRAME_COUNT = 5;
export const KID_VIEWS = ['front', 'back', 'side'] as const;
export type KidView = (typeof KID_VIEWS)[number];
/** Which of the two: the kid with the puppy, or their friend. */
export type Child = 'kid' | 'friend';
const LOOKS = { kid: KID_LOOK, friend: FRIEND_LOOK } as const;
const CHILDREN = ['kid', 'friend'] as const;
const PREFIX = { kid: 'kid', friend: 'kid_friend' } as const;
export const kidKey = (view: KidView, child: Child = 'kid'): string => `${PREFIX[child]}_${view}`;
/** In winter clothes (the kid: a red coat, a blue knitted bobble hat, a yellow scarf). */
export const kidWinterKey = (view: KidView, child: Child = 'kid'): string =>
  `${PREFIX[child]}_winter_${view}`;

export const BALL_KEY = 'ball';

function ball(): SoftGrid {
  const g = softGrid(6, 6);
  ellipse(g, 2.5, 2.5, 2, 2, 'r');
  put(g, 1.6, 1.6, 'w');
  put(g, 2.5, 3.6, 'R');
  put(g, 3.5, 3, 'R');
  outline(g);
  return g;
}

const BALL_COLORS: Readonly<Record<string, Rgba>> = {
  o: hexToRgba('#5a2a24'),
  r: hexToRgba('#e8604c'),
  R: hexToRgba('#c24838'),
  w: hexToRgba('#ffe2d8'),
};

export function paintPlaymateSprites(): SpriteSource[] {
  return [
    ...CHILDREN.flatMap((child) =>
      [false, true].flatMap((winter) =>
        KID_VIEWS.map((view) => ({
          key: (winter ? kidWinterKey : kidKey)(view, child),
          frames: Array.from({ length: KID_FRAME_COUNT }, (_, frame) =>
            paintKid(view, frame, winter, LOOKS[child]),
          ),
        })),
      ),
    ),
    { key: BALL_KEY, frames: [softCanvas(ball(), BALL_COLORS)] },
  ];
}
