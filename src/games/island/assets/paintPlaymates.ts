// The village kid and their ball. The kid (drawn like the villagers: `paintKid.ts`) has three
// views (front, back, side facing left) of five frames: stand, two walk steps, throw (an arm up)
// and cheer (both arms up). The ball is soft and round like the rabbits; the puppy is in
// paintPuppy.ts.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import { hexToRgba, type Rgba } from '@/shared/render/pixelCanvas';
import { paintKid } from './paintKid';
import { ellipse, outline, put, softCanvas, softGrid, type SoftGrid } from './softShapes';

export const KID_FRAMES = { stand: 0, walk: [1, 2], throw: 3, cheer: 4 } as const;
export const KID_FRAME_COUNT = 5;
export const KID_VIEWS = ['front', 'back', 'side'] as const;
export type KidView = (typeof KID_VIEWS)[number];
export const kidKey = (view: KidView): string => `kid_${view}`;
/** The kid in winter clothes (a red coat, a blue knitted bobble hat, a yellow scarf). */
export const kidWinterKey = (view: KidView): string => `kid_winter_${view}`;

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
    ...KID_VIEWS.map((view) => ({
      key: kidKey(view),
      frames: Array.from({ length: KID_FRAME_COUNT }, (_, frame) => paintKid(view, frame)),
    })),
    ...KID_VIEWS.map((view) => ({
      key: kidWinterKey(view),
      frames: Array.from({ length: KID_FRAME_COUNT }, (_, frame) => paintKid(view, frame, true)),
    })),
    { key: BALL_KEY, frames: [softCanvas(ball(), BALL_COLORS)] },
  ];
}
