// Where the sun and the moon stand in the views over the sea. Both rise on the left and set on the right.
// Positions are shares of the view's width and of its sky's height (1: on the horizon). Pure.

export interface SkyBody {
  readonly x: number;
  readonly y: number;
  /** 1 on the horizon, 0 well up. */
  readonly low: number;
}

interface Course {
  readonly rises: number;
  readonly sets: number;
  /** Its height as it rises and sets (past 1: under the horizon), and at its highest. */
  readonly from: number;
  readonly top: number;
  /** Below 1: it climbs quickly and stays up long. */
  readonly bow: number;
}

const SUN: Course = { rises: 0.225, sets: 0.79, from: 1.12, top: 0.14, bow: 0.7 };
const MOON: Course = { rises: 0.79, sets: 1.25, from: 0.9, top: 0.24, bow: 0.6 };
const SIDE = 0.1;
/** From this height down a body counts as low. */
const LOW_FROM = 0.4;

function onCourse(time: number, course: Course): SkyBody | null {
  const day = time - Math.floor(time);
  const t = day < course.rises ? day + 1 : day;
  if (t > course.sets) return null;
  const along = (t - course.rises) / (course.sets - course.rises);
  const y = course.from - (course.from - course.top) * Math.sin(along * Math.PI) ** course.bow;
  const low = Math.max(0, Math.min(1, (y - LOW_FROM) / (1 - LOW_FROM)));
  return { x: SIDE + along * (1 - SIDE * 2), y, low };
}

export const sunAt = (time: number): SkyBody | null => onCourse(time, SUN);
export const moonAt = (time: number): SkyBody | null => onCourse(time, MOON);
