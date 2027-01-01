// The ducks' trip for the winter: they fly off the lake the evening before it freezes over, stay
// away while there is ice, and come back when it has melted. Only how far along the trip is; the
// flight itself is worked out by `render/duckFlight.ts`. Pure, apart from `trip` itself.

export interface DuckTrip {
  mode: 'here' | 'leaving' | 'away' | 'returning';
  /** Seconds into the flight (and one step ago, for smooth drawing). */
  seconds: number;
  previousSeconds: number;
  /** Which way this flight goes: -1 left, 1 right. */
  direction: -1 | 1;
}

/** How long the whole family takes: the last duckling is off a little after its mother. */
export function familyFlightSeconds(
  ducks: number,
  settings: { readonly flightSeconds: number; readonly flightGapSeconds: number },
): number {
  return settings.flightSeconds + Math.max(0, ducks - 1) * settings.flightGapSeconds;
}

/**
 * One step on, and the trip as it is now. Before the first look (`trip` null) they are simply on
 * the lake, or not. A flight once begun is flown to its end.
 */
export function stepDuckTrip(
  trip: DuckTrip | null,
  away: boolean,
  facing: 'left' | 'right',
  stepSeconds: number,
  flightSeconds: number,
): DuckTrip {
  if (!trip) {
    return { mode: away ? 'away' : 'here', seconds: 0, previousSeconds: 0, direction: -1 };
  }
  trip.previousSeconds = trip.seconds;
  if (trip.mode === 'leaving' || trip.mode === 'returning') {
    trip.seconds += stepSeconds;
    if (trip.seconds >= flightSeconds) trip.mode = trip.mode === 'leaving' ? 'away' : 'here';
  } else if (away !== (trip.mode === 'away')) {
    trip.mode = away ? 'leaving' : 'returning';
    trip.seconds = 0;
    trip.previousSeconds = 0;
    trip.direction = facing === 'left' ? -1 : 1;
  }
  return trip;
}

/** On the water, all of them (not away for the winter, nor on the wing). */
export const areOnTheLake = (trip: DuckTrip | null): boolean => !trip || trip.mode === 'here';
