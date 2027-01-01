// How the owl comes to its tree at nightfall and leaves it at dawn: it drops off its branch,
// spreads its wings and glides away over the roofs, with a few slow beats; at dusk the same way in,
// swooping up onto its branch. Pure.
import { OWL_FLYING_FRAMES } from '../assets/paintCritters';

/** One flight takes this long (it never hurries). */
export const OWL_FLIGHT_SECONDS = 6.5;
/** How far it goes along and up (map pixels): out of the picture on a wide screen too. */
const FAR_PX = 600;
const HIGH_PX = 270;
/** It drops this far below its branch first (map pixels), over this share of the flight. */
const DROP_PX = 12;
const DROP_UNTIL = 0.3;
/** A few wing beats, then a long glide. */
const BEATS = [
  OWL_FLYING_FRAMES.up,
  OWL_FLYING_FRAMES.glide,
  OWL_FLYING_FRAMES.down,
  OWL_FLYING_FRAMES.glide,
] as const;
const BEAT_SECONDS = 0.13;
const BEATS_IN_A_ROW = 3;
const GLIDE_SECONDS = 1.1;

/** Where it is, `away` (0 on its branch .. 1 out of sight), measured from its branch (map pixels). */
export function owlFlight(away: number, direction: -1 | 1): { dx: number; lift: number } {
  const drop = away < DROP_UNTIL ? Math.sin((away / DROP_UNTIL) * Math.PI) * DROP_PX : 0;
  return {
    dx: direction * away * (0.35 + 0.65 * away) * FAR_PX,
    lift: away ** 1.8 * HIGH_PX - drop,
  };
}

/** Its wings, this many seconds into a flight. */
export function owlWings(seconds: number): number {
  const beating = BEATS_IN_A_ROW * BEATS.length * BEAT_SECONDS;
  const now = seconds % (beating + GLIDE_SECONDS);
  if (now >= beating) return OWL_FLYING_FRAMES.glide;
  return BEATS[Math.floor(now / BEAT_SECONDS) % BEATS.length] ?? OWL_FLYING_FRAMES.glide;
}
