// Assembles a character's body parts (the explorer's in explorerParts.ts, the
// villagers' in their own files, see villagerParts.ts) into animation strips, laid out as
// `PLAYER_FRAMES` says: idle (stand, breath, blink), an 8-frame
// walk cycle, an 8-frame run cycle, a sitting frame, and skating (a 4-frame
// stroke and a glide) per direction.
//
// Smoothness comes from small, consistent moves: the upper body bobs one
// pixel (down on contact, up while passing), arms swing against the legs,
// and running adds pumping arms, a lifted knee, a moment in the air and (side
// view) a forward lean.

import { EXPLORER_PARTS } from './explorerParts';
import {
  EMPTY_ROW,
  EYE_ROW,
  FRONT_LEGS,
  SIDE_LEGS,
  type OverlayPixel,
  type Rows,
} from './playerPixels';
import { sideLegs, type FootPose } from './sideLegs';
import { FRONT_SKATE_PUSH, withBlades } from './skateLegs';

/** Upper-body offset in pixels: +1 sinks into the legs (bent knees), -1 rises (legs stretch). */
type Bob = -1 | 0 | 1;

/** Everything that differs between characters; legs and timing are shared. */
export interface CharacterParts {
  readonly frontHead: Rows;
  readonly backHead: Rows;
  readonly sideHead: Rows;
  readonly frontTorso: { readonly stand: Rows; readonly swing: Rows; readonly pump: Rows };
  readonly backTorso: { readonly stand: Rows; readonly swing: Rows; readonly pump: Rows };
  /** Facing right. */
  readonly sideTorso: { readonly stand: Rows; readonly forward: Rows; readonly back: Rows };
  /** Painted over every frame, front and back (the mirrored steps too: it never changes sides). */
  readonly frontOverlay?: readonly OverlayPixel[];
  readonly backOverlay?: readonly OverlayPixel[];
  /** The head row the eyes are on, when not the explorer's (a cap pulled lower, say). */
  readonly eyeRow?: number;
  /** Legs from the front and the back, when not the explorer's. */
  readonly legs?: typeof FRONT_LEGS;
  /** Painted over the legs from the hips down (a skirt, coat tails), as many rows as it is long. */
  readonly skirt?: { readonly front: Rows; readonly back: Rows; readonly side: Rows };
}

interface Pose {
  readonly torso: Rows;
  readonly legs: Rows;
  readonly bob: Bob;
  /** Both feet off the ground: the whole figure rises a pixel above its shadow. */
  readonly airborne?: boolean;
}

const mirror = (rows: Rows): string[] => rows.map((row) => [...row].reverse().join(''));

/** Legs under a skirt (or coat tails): its rows hide theirs. */
const under = (skirt: Rows | undefined, legs: Rows): Rows =>
  skirt ? legs.map((row, y) => skirt[y] ?? row) : legs;

/** Head (13 rows) + torso (6) + legs (5) = 24 rows, with the upper body bobbed. */
function compose(head: Rows, { torso, legs, bob, airborne = false }: Pose): string[] {
  const upper = [...head, ...torso];
  const [hip = EMPTY_ROW] = legs;
  const rows =
    bob === 1
      ? [EMPTY_ROW, ...upper, ...legs.slice(1)]
      : bob === -1
        ? [...upper.slice(1), hip, ...legs]
        : [...upper, ...legs];
  return airborne ? [...rows.slice(1), EMPTY_ROW] : rows;
}

/**
 * Sitting (on a bench, seen from the front): the same upper body two rows
 * lower, on legs with the thigh rows dropped, so the knees seem to point at
 * the viewer and the feet stay at the bottom.
 */
function sitting(head: Rows, torso: Rows, legs: Rows): string[] {
  const [hip = EMPTY_ROW] = legs;
  return [EMPTY_ROW, EMPTY_ROW, ...head, ...torso, hip, ...legs.slice(3)];
}

/**
 * Sitting, seen from the side (facing right): the thighs reach forward from the hips to the knee,
 * the shins drop straight down to the feet in front, the upper body one row lower than standing.
 */
const SIDE_SITTING_LEGS: Rows = [
  '...opppppppppo..',
  '..........oPpo..',
  '.........okkkko.',
  '.........oooooo.',
];

function sideSitting(head: Rows, torso: Rows): string[] {
  return [EMPTY_ROW, ...head, ...torso, ...SIDE_SITTING_LEGS];
}

/** On the ground, from the front or the back: legs crossed before them, three rows lower. */
const GROUND_LEGS: Rows = ['..oppppppppppo..', '.okkkooooookkko.'];
/** ...and from the side (facing right): legs straight out. */
const SIDE_GROUND_LEGS: Rows = ['..oppppppppokko.', '..ooooooooookko.'];

function onGround(head: Rows, torso: Rows, legs: Rows): string[] {
  return [EMPTY_ROW, EMPTY_ROW, EMPTY_ROW, ...head, ...torso, ...legs];
}

/** Paints over a frame whose upper body sits `down` rows lower than usual. */
function overlay(rows: Rows, pixels: readonly OverlayPixel[], down: number): string[] {
  const grid = rows.map((row) => [...row]);
  for (const [x, y, letter] of pixels) {
    const row = grid[y + down];
    if (row && x < row.length) row[x] = letter;
  }
  return grid.map((row) => row.join(''));
}

/** Closes the eyes: the upper eye pixels become skin, leaving a one-pixel line. */
function blink(head: Rows, eyeRow = EYE_ROW): string[] {
  return head.map((row, y) =>
    y === eyeRow ? row.replace(/X/g, 's') : y === eyeRow + 1 ? row.replace(/i/g, 'X') : row,
  );
}

/** Front and back are symmetric: the second step is the first, mirrored. */
function symmetricStrip(
  head: Rows,
  torso: CharacterParts['frontTorso'],
  eyes: boolean,
  pixels: readonly OverlayPixel[] = [],
  eyeRow = EYE_ROW,
  ownLegs = FRONT_LEGS,
  skirt?: Rows,
): string[][] {
  const legs = {
    stand: under(skirt, ownLegs.stand),
    step: under(skirt, ownLegs.step),
    stepHigh: under(skirt, ownLegs.stepHigh),
  };
  const stand: Pose = { torso: torso.stand, legs: legs.stand, bob: 0 };
  const walkStep: Pose[] = [
    stand,
    { torso: torso.swing, legs: legs.step, bob: 0 },
    { torso: torso.swing, legs: legs.stepHigh, bob: -1 },
    { torso: torso.swing, legs: legs.step, bob: 0 },
  ];
  const runStep: Pose[] = [
    { torso: torso.stand, legs: legs.stand, bob: 1 },
    { torso: torso.pump, legs: legs.stepHigh, bob: 0 },
    { torso: torso.pump, legs: legs.stepHigh, bob: -1, airborne: true },
    { torso: torso.swing, legs: legs.step, bob: 0 },
  ];
  const cycle = (step: Pose[]): string[][] => {
    const half = step.map((pose) => compose(head, pose));
    const down = step.map((pose) => pose.bob - (pose.airborne ? 1 : 0));
    return [...half, ...half.map(mirror)].map((rows, i) =>
      overlay(rows, pixels, down[i % step.length] ?? 0),
    );
  };
  return [
    overlay(compose(head, stand), pixels, 0),
    overlay(compose(head, { ...stand, bob: 1 }), pixels, 1),
    overlay(compose(eyes ? blink(head, eyeRow) : head, stand), pixels, 0),
    ...cycle(walkStep),
    ...cycle(runStep),
    overlay(sitting(head, torso.stand, legs.stand), pixels, 2),
    // Skating: low on the knees, a push out to the side and the foot brought back in, then the
    // other; gliding on both feet.
    ...cycle([
      { torso: torso.swing, legs: under(skirt, FRONT_SKATE_PUSH), bob: 1 },
      { torso: torso.stand, legs: mirror(legs.step), bob: 0 },
    ]).map(withBlades),
    withBlades(overlay(compose(head, { ...stand, bob: 1 }), pixels, 1)),
    overlay(onGround(head, torso.stand, GROUND_LEGS), pixels, 3),
  ];
}

/** One side-view frame: near foot, far foot, body bob, airborne. */
type SideStep = readonly [FootPose, FootPose, Bob, boolean];
const foot = (x: number, lift: FootPose['lift'] = 0): FootPose => ({ x, lift });

/**
 * Walk: contact (near leg forward), push down, the far leg swings through
 * just clear of the ground, reach; then the same with the legs swapped.
 * Feet stay low: only the swinging foot lifts, one pixel, as it passes.
 */
const SIDE_WALK: readonly SideStep[] = [
  [foot(9), foot(3), 0, false],
  [foot(8), foot(4), 1, false],
  [foot(5), foot(7, 1), 0, false],
  [foot(4), foot(8), -1, false],
  [foot(3), foot(9), 0, false],
  [foot(4), foot(8), 1, false],
  [foot(7, 1), foot(5), 0, false],
  [foot(8), foot(4), -1, false],
];

/**
 * Run: a longer reach, the back foot pushes off, the knee comes through
 * and both feet leave the ground in a scissor; then legs swapped. Feet lift
 * at most one pixel (more looks like kicking on a sprite this small); the
 * hips sit a pixel back, so the body leans into the run.
 */
const SIDE_RUN: readonly SideStep[] = [
  [foot(9), foot(2, 1), 0, false],
  [foot(7), foot(3, 1), 1, false],
  [foot(4), foot(7, 1), 0, false],
  [foot(3), foot(9, 1), -1, true],
  [foot(2, 1), foot(9), 0, false],
  [foot(3, 1), foot(7), 1, false],
  [foot(7, 1), foot(4), 0, false],
  [foot(9, 1), foot(3), -1, true],
];
const WALK_HIP_X = 6;
const RUN_HIP_X = 5;

/**
 * Skating: leaning in, one foot under the body while the other pushes out behind, then comes back
 * through just off the ice; then the other foot. Gliding: both feet on the ice, knees bent.
 */
const SIDE_SKATE: readonly SideStep[] = [
  [foot(7), foot(2), 1, false],
  [foot(7), foot(5, 1), 0, false],
  [foot(2), foot(7), 1, false],
  [foot(5, 1), foot(7), 0, false],
];
const SIDE_GLIDE: SideStep = [foot(8), foot(6), 1, false];
const SKATE_HIP_X = 5;

/** Facing right; facing left is the mirror image. */
function sideStrip(parts: CharacterParts): string[][] {
  const t = parts.sideTorso;
  const head = parts.sideHead;
  const hang = (legs: Rows): Rows => under(parts.skirt?.side, legs);
  const stand: Pose = { torso: t.stand, legs: hang(SIDE_LEGS.stand), bob: 0 };
  // Arms swing against the near leg: back while it reaches forward, forward while it trails.
  const arms = [t.back, t.back, t.stand, t.forward, t.forward, t.forward, t.stand, t.back];
  const cycle = (steps: readonly SideStep[], hipX: number): Pose[] =>
    steps.map(([near, far, bob, airborne], i) => ({
      torso: arms[i] ?? t.stand,
      legs: hang(sideLegs(near, far, hipX)),
      bob,
      airborne,
    }));
  const walk = cycle(SIDE_WALK, WALK_HIP_X);
  const run = cycle(SIDE_RUN, RUN_HIP_X);
  // (The arms swing against the pushing foot.)
  const skateArms = [t.forward, t.stand, t.back, t.stand];
  const skatePose = ([near, far, bob]: SideStep, torso: Rows): Pose => ({
    torso,
    legs: hang(sideLegs(near, far, SKATE_HIP_X)),
    bob,
  });
  const skate = SIDE_SKATE.map((step, i) => skatePose(step, skateArms[i] ?? t.stand));
  return [
    compose(head, stand),
    compose(head, { ...stand, bob: 1 }),
    compose(blink(head, parts.eyeRow), stand),
    ...walk.map((pose) => compose(head, pose)),
    ...run.map((pose) => compose(head, pose)),
    sideSitting(head, t.stand),
    ...skate.map((pose) => withBlades(compose(head, pose))),
    withBlades(compose(head, skatePose(SIDE_GLIDE, t.stand))),
    onGround(head, t.stand, SIDE_GROUND_LEGS),
  ];
}

export type CharacterMaps = Readonly<Record<'down' | 'up' | 'left' | 'right', readonly Rows[]>>;

/** Pixel maps per direction, in `PLAYER_FRAMES` order (`PLAYER_FRAME_COUNT` each). */
export function buildCharacterMaps(parts: CharacterParts): CharacterMaps {
  const side = sideStrip(parts);
  return {
    down: symmetricStrip(
      parts.frontHead,
      parts.frontTorso,
      true,
      parts.frontOverlay,
      parts.eyeRow,
      parts.legs,
      parts.skirt?.front,
    ),
    up: symmetricStrip(
      parts.backHead,
      parts.backTorso,
      false,
      parts.backOverlay,
      undefined,
      parts.legs,
      parts.skirt?.back,
    ),
    right: side,
    left: side.map(mirror),
  };
}

export const PLAYER_PIXEL_MAPS: CharacterMaps = buildCharacterMaps(EXPLORER_PARTS);
