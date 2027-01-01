// Where each duck is while the family flies off for the winter (or comes back): she runs along the
// water beating her wings, lifts off, and climbs away over the shore, her ducklings after her one
// by one. Coming back is the same flight the other way round: down over the shore and onto the
// water, still facing forwards. Measured from where the duck swims, so it always meets the water there.
import type { DuckTrip } from '../core/systems/duckTrip';

/** How far a flight goes along and up (map pixels): out of the picture on a wide screen too. */
const FAR_PX = 640;
const HIGH_PX = 430;
/** This share of the flight is the run along the water, feet still in it. */
const RUN = 0.16;
/** It sets off at this share of its average speed, and is fastest at the end. */
const START_SPEED = 0.25;

export interface DuckFlight {
  /** On the water as ever, running along it, in the air, or out of sight. */
  readonly stage: 'floating' | 'running' | 'flying' | 'away';
  /** Added to where it swims (map pixels). */
  readonly dx: number;
  readonly lift: number;
}

const FLOATING: DuckFlight = { stage: 'floating', dx: 0, lift: 0 };
const AWAY: DuckFlight = { stage: 'away', dx: 0, lift: 0 };

/** The flight of duck `id` (0 the mother), `t` (0..1) of the way into the current step. */
export function duckFlight(
  trip: DuckTrip | null,
  id: number,
  t: number,
  settings: { readonly flightSeconds: number; readonly flightGapSeconds: number },
): DuckFlight {
  if (!trip || trip.mode === 'here') return FLOATING;
  if (trip.mode === 'away') return AWAY;
  const seconds = trip.previousSeconds + (trip.seconds - trip.previousSeconds) * t;
  const flown = (seconds - id * settings.flightGapSeconds) / settings.flightSeconds;
  const leaving = trip.mode === 'leaving';
  // How far from its place on the water: 0 there, 1 out of sight.
  const gone = Math.min(1, Math.max(0, leaving ? flown : 1 - flown));
  if (gone === 0) return FLOATING;
  if (gone === 1) return AWAY;
  const along = gone * (START_SPEED + (1 - START_SPEED) * gone) * FAR_PX;
  const climb = Math.max(0, gone - RUN) / (1 - RUN);
  return {
    stage: climb > 0 ? 'flying' : 'running',
    dx: trip.direction * (leaving ? along : -along),
    lift: climb ** 1.6 * HIGH_PX,
  };
}
