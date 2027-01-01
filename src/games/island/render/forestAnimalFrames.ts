// Which picture each animal of the woods shows now: its view for the way it faces, and the frame of its strip.
// Legs keep time with the ground covered, so nobody slides. Pure.
import { DEER_FRAMES } from '../assets/paintDeer';
import { HEDGEHOG_FRAMES } from '../assets/paintHedgehog';
import { climbFrame, SQUIRREL_CLIMB_H, SQUIRREL_FRAMES } from '../assets/paintSquirrel';
import type { Visit, VisitorFacing } from '../core/systems/shyVisitor';
import type { Squirrel } from '../core/systems/squirrels';

export type AnimalView = 'side' | 'front' | 'back';

export function viewFor(facing: VisitorFacing): AnimalView {
  return facing === 'up' ? 'back' : facing === 'down' ? 'front' : 'side';
}

/** A new step every so many px. */
const DEER_WALK_PX = 6;
const DEER_RUN_PX = 18;
const HEDGEHOG_WALK_PX = 2.6;
const SQUIRREL_RUN_PX = 9;
const SQUIRREL_CLIMB_PX = 4;
/** Chewing, sniffing, nibbling and digging change frame this often (seconds). */
const CHEW_SECONDS = 0.45;
const NIBBLE_SECONDS = 0.16;
const DIG_SECONDS = 0.13;
/** Grazing, it lifts its head now and then; listening, an ear flicks; nose down, the hedgehog looks up. */
const LOOK_UP = { every: 3.4, for: 0.9 } as const;
const EAR_FLICK = { every: 1.3, for: 0.18 } as const;
const SNIFF_PAUSE = { every: 1.1, for: 0.4 } as const;
/** Curled up, the hedgehog peeps out for this long before it goes on (seconds). */
const PEEP_SECONDS = 1;

const during = (
  seconds: number,
  { every, for: lasts }: { readonly every: number; readonly for: number },
): boolean => seconds % every < lasts;

const turn = (frames: readonly number[], count: number): number =>
  frames[Math.floor(count) % frames.length] ?? 0;

export function deerFrame(visit: Visit, seconds: number): number {
  if (visit.lift > 0) return DEER_FRAMES.run[0];
  if (visit.pause) {
    const grazing = visit.pause.kind === 'sniff' && !during(seconds, LOOK_UP);
    if (grazing) return turn(DEER_FRAMES.graze, seconds / CHEW_SECONDS);
    return during(seconds, EAR_FLICK) ? DEER_FRAMES.listen : DEER_FRAMES.stand;
  }
  // (Waiting for somebody in its way.)
  if (visit.waited > 0) return DEER_FRAMES.stand;
  return visit.bolting
    ? turn(DEER_FRAMES.run, visit.stridePx / DEER_RUN_PX)
    : turn(DEER_FRAMES.walk, visit.stridePx / DEER_WALK_PX);
}

export function hedgehogFrame(visit: Visit, seconds: number): number {
  if (visit.pause?.kind === 'curl') {
    return visit.pause.seconds < PEEP_SECONDS ? HEDGEHOG_FRAMES.peep : HEDGEHOG_FRAMES.ball;
  }
  if (visit.pause) {
    const nosing = visit.pause.kind === 'sniff' && !during(seconds, SNIFF_PAUSE);
    return nosing ? HEDGEHOG_FRAMES.sniff : HEDGEHOG_FRAMES.stand;
  }
  if (visit.waited > 0) return HEDGEHOG_FRAMES.stand;
  return turn(HEDGEHOG_FRAMES.walk, visit.stridePx / HEDGEHOG_WALK_PX);
}

/** On the ground. */
export function squirrelFrame(squirrel: Squirrel, seconds: number): number {
  const { pause, hasNut } = squirrel;
  if (!pause) {
    return turn(
      hasNut ? SQUIRREL_FRAMES.runNut : SQUIRREL_FRAMES.run,
      squirrel.stridePx / SQUIRREL_RUN_PX,
    );
  }
  if (pause.kind === 'sit') return SQUIRREL_FRAMES.sit;
  if (pause.kind === 'nibble') return turn(SQUIRREL_FRAMES.nibble, seconds / NIBBLE_SECONDS);
  if (pause.kind === 'dig') return turn(SQUIRREL_FRAMES.dig, seconds / DIG_SECONDS);
  return hasNut ? SQUIRREL_FRAMES.standNut : SQUIRREL_FRAMES.stand;
}

/** On the trunk, `climbPx` up: what is in among the leaves already doesn't show. */
export function squirrelClimbFrame(squirrel: Squirrel, climbPx: number): number {
  const hidden = climbPx + SQUIRREL_CLIMB_H - squirrel.tree.leavesPx;
  const beat = Math.floor(squirrel.stridePx / SQUIRREL_CLIMB_PX);
  return climbFrame(squirrel.mode === 'down', beat, hidden);
}
