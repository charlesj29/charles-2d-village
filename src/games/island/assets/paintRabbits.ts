// Wild rabbits, 16×16, built from soft round shapes (a plump body with a round
// thigh, a head level with it, long ears, a cotton tail) and lit and outlined
// by `paintCreature.ts`, so every pose stays smooth and chubby. Three views: side (facing left; mirrored
// for right), front (hopping towards the viewer) and back (hopping away). Each
// view has the same ten frames: sit, sit with an ear twitched, two nibble
// frames, a four-frame hop (crouch, push off, airborne, land) with squash
// and stretch, then huddled (low, ears laid back: sheltering from the rain)
// and asleep (the same, eyes closed). The renderer adds a small arc to the hop; the shadow stays down.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import { hexToRgba, type Rgba } from '@/shared/render/pixelCanvas';
import { eye, paintCreature } from './paintCreature';
import { capsule, ellipse, outline, put, softGrid, type SoftGrid } from './softShapes';

/** Frame indexes in each rabbit strip (the same for every view). */
export const RABBIT_FRAMES = {
  sit: 0,
  twitch: 1,
  nibble: [2, 3],
  hop: [4, 5, 6, 7],
  huddle: 8,
  sleep: 9,
} as const;
export const RABBIT_FRAME_COUNT = 10;
export const RABBIT_VIEWS = ['side', 'front', 'back'] as const;
export type RabbitView = (typeof RABBIT_VIEWS)[number];

const SIZE = 16;
interface Pose {
  readonly body: readonly [cx: number, cy: number, rx: number, ry: number];
  readonly head: readonly [cx: number, cy: number, r: number];
  /** Ears: base and tip of the far (back) ear and the near (front) ear. */
  readonly ears: readonly [
    readonly [number, number, number, number],
    readonly [number, number, number, number],
  ];
  /** The front paws, as strokes under the body. */
  readonly paws?: readonly (readonly [number, number, number, number])[];
  /** The hind foot, from heel to toe (or stretched out behind). */
  readonly hind?: readonly [number, number, number, number];
  /** Asleep: the eyes are closed (little dashes). */
  readonly closed?: boolean;
}

/** Side view, facing left. */
// prettier-ignore
const SIDE: readonly Pose[] = [
  // sit; twitch (the far ear tips back)
  { body: [9, 10.6, 4.6, 3.8], head: [4.8, 8.2, 3], ears: [[6.2, 5.6, 8, 1.8], [4.6, 5.4, 4.8, 1.4]], paws: [[4.6, 12, 4.2, 14]], hind: [8.4, 14, 11, 14] },
  { body: [9, 10.6, 4.6, 3.8], head: [4.8, 8.2, 3], ears: [[6.2, 5.6, 9.6, 3.4], [4.6, 5.4, 4.8, 1.4]], paws: [[4.6, 12, 4.2, 14]], hind: [8.4, 14, 11, 14] },
  // nibble: head down to the grass, ears back along the neck
  { body: [9.2, 10.2, 4.6, 4], head: [4.4, 11, 2.9], ears: [[6, 9, 9.2, 5.8], [4.8, 8.8, 7, 5]], paws: [[5.4, 12.6, 5, 14]], hind: [8.6, 14, 11.2, 14] },
  { body: [9.2, 10.4, 4.6, 3.9], head: [4.2, 11.4, 2.9], ears: [[6, 9.4, 9.4, 6.4], [4.8, 9.2, 7.2, 5.6]], paws: [[5.4, 12.6, 5, 14]], hind: [8.6, 14, 11.2, 14] },
  // hop: crouch (squashed, ears laid back)
  { body: [9.2, 11.2, 4.8, 3.1], head: [4.6, 9.8, 2.9], ears: [[6.6, 8, 10.6, 6.8], [5.4, 7.6, 9.4, 5.8]], paws: [[5, 13, 4.6, 14]], hind: [8.4, 14, 11.4, 14] },
  // push off: stretched forward, hind leg pushing back
  { body: [8.8, 10, 5, 3], head: [4, 8.2, 2.8], ears: [[5.8, 6.4, 10, 5], [4.6, 6, 8.8, 4]], paws: [[4, 11.4, 2.8, 12.6]], hind: [11.4, 12, 13.4, 13.8] },
  // airborne: long and level, paws forward, legs back
  { body: [8.6, 8.8, 5, 2.8], head: [3.8, 7.4, 2.8], ears: [[5.6, 5.6, 10, 4.4], [4.4, 5.2, 8.8, 3.4]], paws: [[3.6, 10.2, 1.8, 11.4]], hind: [11.6, 10.4, 13.8, 11.2] },
  // land: front paws down, rump up
  { body: [9.2, 9.6, 4.8, 3.2], head: [4.4, 9.8, 2.8], ears: [[6, 7.6, 10, 5.8], [4.8, 7.2, 8.8, 4.8]], paws: [[5, 11.8, 4.4, 14]], hind: [11.4, 11.2, 12.8, 12.2] },
  // huddle: low and round, ears laid flat along the back; asleep: the same, eyes closed
  { body: [9, 11.4, 4.8, 3], head: [4.6, 10.6, 2.9], ears: [[6.4, 8.8, 10.4, 8.4], [5.4, 8.4, 9.6, 7.2]] },
  { body: [9, 11.4, 4.8, 3], head: [4.6, 10.6, 2.9], ears: [[6.4, 8.8, 10.4, 8.4], [5.4, 8.4, 9.6, 7.2]], closed: true },
];

/**
 * Front view (facing the viewer), symmetric round x 7.5: a round body under a
 * smaller head (a little neck shows between them) and ears that splay outward.
 */
// prettier-ignore
const FRONT: readonly Pose[] = [
  { body: [7.5, 11, 4.4, 3.4], head: [7.5, 7, 3], ears: [[6, 4.4, 4.8, 1.4], [9, 4.4, 10.2, 1.4]] },
  { body: [7.5, 11, 4.4, 3.4], head: [7.5, 7, 3], ears: [[6, 4.4, 4.8, 1.4], [9, 4.4, 11.8, 2.8]] },
  { body: [7.5, 10.6, 4.4, 3.7], head: [7.5, 10, 3], ears: [[6, 7.6, 4.4, 5], [9, 7.6, 10.6, 5]] },
  { body: [7.5, 10.6, 4.4, 3.7], head: [7.5, 10.4, 3], ears: [[6, 8, 4.4, 5.4], [9, 8, 10.6, 5.4]] },
  { body: [7.5, 11.6, 4.8, 2.9], head: [7.5, 8.6, 3], ears: [[6, 6.4, 3.4, 5], [9, 6.4, 11.6, 5]] },
  { body: [7.5, 10.4, 4, 3.8], head: [7.5, 6.6, 3], ears: [[6.1, 4, 5.2, 1.2], [8.9, 4, 9.8, 1.2]] },
  { body: [7.5, 9.4, 4.2, 3.4], head: [7.5, 6, 3], ears: [[6.1, 3.6, 4.4, 1.2], [8.9, 3.6, 10.6, 1.2]] },
  { body: [7.5, 11.2, 4.8, 3.1], head: [7.5, 8, 3], ears: [[6, 5.8, 4, 2.8], [9, 5.8, 11, 2.8]] },
  { body: [7.5, 11.4, 4.8, 3], head: [7.5, 9.2, 3], ears: [[6, 7.2, 3.8, 6.4], [9, 7.2, 11.2, 6.4]] },
  { body: [7.5, 11.4, 4.8, 3], head: [7.5, 9.2, 3], ears: [[6, 7.2, 3.8, 6.4], [9, 7.2, 11.2, 6.4]], closed: true },
];

/** Back view (hopping away): the same shapes as the front, seen from behind. */
const BACK: readonly Pose[] = FRONT;

/** How much rounder than its pose a rabbit is drawn: the body, the cheeks. */
const PLUMP = { wide: 0.5, tall: 0.5, front: 1.1, cheeks: 0.4 } as const;

function drawSide(pose: Pose): SoftGrid {
  const g = softGrid(SIZE, SIZE);
  const [bx, by, brx, bry] = [
    pose.body[0] - 0.2,
    pose.body[1] - 0.4,
    pose.body[2] + PLUMP.wide,
    pose.body[3] + PLUMP.tall,
  ];
  const [hx, hy] = pose.head;
  const hr = pose.head[2] + PLUMP.cheeks;
  const [far, near] = pose.ears;
  capsule(g, far[0], far[1], far[2], far[3], 0.9, 's');
  for (const leg of pose.paws ?? []) capsule(g, leg[0], leg[1], leg[2], leg[3], 0.8, 'b');
  ellipse(g, bx + brx - 0.9, by, 1.5, 1.6, 't'); // the cotton tail
  ellipse(g, bx, by, brx, bry, 'w', 's');
  // The haunch: a round thigh with the fold of its edge, over a long hind foot.
  ellipse(g, bx + 1.6, by + 1, 2.9, bry - 0.9, 's');
  ellipse(g, bx + 1.9, by + 1.2, 2.5, bry - 1.2, 'w', 's');
  if (pose.hind) capsule(g, pose.hind[0], pose.hind[1], pose.hind[2], pose.hind[3], 0.7, 'b');
  ellipse(g, hx + 0.9, hy + 1, hr, hr - 0.4, 's'); // the head's soft shadow on the body
  ellipse(g, hx, hy, hr, hr - 0.3, 'w');
  capsule(g, near[0], near[1], near[2], near[3], 1, 'w');
  capsule(g, near[0], near[1] - 0.6, near[2], near[3] + 0.6, 0.35, 'p');
  ellipse(g, hx - hr + 1.3, hy + 1, 1.3, 1, 'b'); // muzzle
  put(g, hx - hr + 0.2, hy + 0.4, 'n');
  put(g, hx + 0.6, hy + 1.2, 'c'); // a rosy cheek
  eye((x, y, l) => put(g, x, y, l), hx - 0.7, hy - 1, pose.closed);
  outline(g);
  return g;
}

function drawFrontOrBack(pose: Pose, front: boolean): SoftGrid {
  const g = softGrid(SIZE, SIZE);
  const [bx, by] = pose.body;
  const brx = pose.body[2] + PLUMP.front;
  const bry = pose.body[3] + PLUMP.tall;
  const [hx, hy] = pose.head;
  const hr = pose.head[2] + PLUMP.cheeks;
  for (const [x1, y1, x2, y2] of pose.ears) {
    capsule(g, x1, y1, x2, y2, 1, 'w');
    if (front) capsule(g, x1, y1 - 0.4, x2, y2 + 0.6, 0.35, 'p');
  }
  // Round thighs either side of the body, and the feet peeking out below.
  for (const way of [-1, 1]) ellipse(g, bx + way * (brx - 2.1), by + 0.7, 2.5, bry - 0.6, 's');
  ellipse(g, bx, by, brx - 0.6, bry, 'w', 's');
  for (const way of [-1, 1]) ellipse(g, bx + way * 2.5, by + bry - 0.5, 1.5, 0.9, 'b');
  if (front) ellipse(g, bx, by + 0.6, 2, bry * 0.6, 'b');
  else {
    // The tail, ringed in shade so it stands out.
    ellipse(g, bx, by + bry * 0.35, 2.4, 2.2, 's');
    ellipse(g, bx, by + bry * 0.3, 1.8, 1.7, 't');
  }
  ellipse(g, hx, hy + 0.9, hr + 0.5, hr - 0.5, 's');
  ellipse(g, hx, hy + 0.2, hr + 0.5, hr - 0.5, 'w');
  if (front) {
    ellipse(g, hx, hy + 1.4, 1.7, 1, 'b');
    for (const way of [-1, 1]) {
      eye((x, y, l) => put(g, x, y, l), hx + way * 2.4 - 0.1, hy - 1, pose.closed, way);
      put(g, hx + way * 2.9, hy + 1.3, 'c');
    }
    put(g, 7, hy + 0.8, 'n');
    put(g, 8, hy + 0.8, 'n');
  }
  outline(g);
  return g;
}

const COATS: Readonly<Record<'white' | 'brown', Readonly<Record<string, Rgba>>>> = {
  white: {
    w: hexToRgba('#f6f1ec'),
    s: hexToRgba('#d6cdd4'),
    b: hexToRgba('#fffaf4'),
    p: hexToRgba('#f3a3b3'),
    n: hexToRgba('#ee9aaa'),
    c: hexToRgba('#f8ccd0'),
    e: hexToRgba('#2b2026'),
    i: hexToRgba('#7a4650'),
    t: hexToRgba('#ffffff'),
  },
  brown: {
    w: hexToRgba('#b98252'),
    s: hexToRgba('#8c5d3a'),
    b: hexToRgba('#efdcbe'),
    p: hexToRgba('#e09aa3'),
    n: hexToRgba('#d48a90'),
    c: hexToRgba('#d49470'),
    e: hexToRgba('#1f140e'),
    i: hexToRgba('#6a4028'),
    t: hexToRgba('#fbf4e8'),
  },
};

/** Atlas key of a rabbit strip. */
export const rabbitKey = (coat: 'white' | 'brown', view: RabbitView): string =>
  `rabbit_${coat}_${view}`;

export function paintRabbitSprites(): SpriteSource[] {
  return (['white', 'brown'] as const).flatMap((coat) => [
    {
      key: rabbitKey(coat, 'side'),
      frames: SIDE.map((pose) => paintCreature(drawSide(pose), COATS[coat])),
    },
    {
      key: rabbitKey(coat, 'front'),
      frames: FRONT.map((pose) => paintCreature(drawFrontOrBack(pose, true), COATS[coat])),
    },
    {
      key: rabbitKey(coat, 'back'),
      frames: BACK.map((pose) => paintCreature(drawFrontOrBack(pose, false), COATS[coat])),
    },
  ]);
}
