// "Island Breeze" for festival evenings: the same tune, quicker and brighter. Up a whole
// tone, nearly straight instead of the lazy swing, a kick on every beat and a hat on
// every off-beat (the snare keeps its places). Derived from the chill tune: no samples,
// no third-party music.
import type { Song, SongEvent } from '@/shared/audio/song';
import { CHILL_TUNE } from './chillTune';

const BPM = 112;
const SWING = 0.54;
/** A whole tone up. */
const TRANSPOSE = 2;
const KICK_VELOCITY = 0.5;
const HAT_VELOCITY = 0.28;
const DRUM_BEATS = 0.25;

function festiveEvents(): SongEvent[] {
  const tune = CHILL_TUNE.events
    .filter((e) => e.voice !== 'kick' && e.voice !== 'hat' && e.voice !== 'openHat')
    .map((e) => (e.voice === 'snare' ? e : { ...e, notes: e.notes.map((n) => n + TRANSPOSE) }));
  const drums: SongEvent[] = [];
  for (let beat = 0; beat < CHILL_TUNE.loopBeats; beat++) {
    drums.push({ beat, voice: 'kick', notes: [], beats: DRUM_BEATS, velocity: KICK_VELOCITY });
    drums.push({
      beat: beat + 0.5,
      voice: 'hat',
      notes: [],
      beats: DRUM_BEATS,
      velocity: HAT_VELOCITY,
    });
  }
  return [...tune, ...drums].sort((a, b) => a.beat - b.beat);
}

export const FESTIVE_TUNE: Song = {
  bpm: BPM,
  swing: SWING,
  loopBeats: CHILL_TUNE.loopBeats,
  events: festiveEvents(),
};
