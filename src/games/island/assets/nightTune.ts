// "Island Breeze" at night: the island tune on a nylon guitar, slow, with no drums. Each chord is
// strummed (its notes a moment apart, low to high), the melody is picked an octave down where it
// is high, and the bass is a soft low string. Derived from the chill tune: no samples, no
// third-party music.
import type { Song, SongEvent } from '@/shared/audio/song';
import { CHILL_TUNE } from './chillTune';

const BPM = 56;
const SWING = 0.58;
/** The strum: each string this much (beats) after the one below. */
const STRUM_STEP = 0.0625;
const CHORD_VELOCITY = 0.6;
const MELODY_VELOCITY = 0.75;
const BASS_VELOCITY = 0.45;
/** Melody notes above this (MIDI) are picked an octave lower: the guitar sits low and warm. */
const HIGHEST = 74;
const OCTAVE = 12;

function nightEvents(): SongEvent[] {
  const loop = CHILL_TUNE.loopBeats;
  const events: SongEvent[] = [];
  for (const e of CHILL_TUNE.events) {
    if (e.voice === 'keys') {
      [...e.notes]
        .sort((a, b) => a - b)
        .forEach((note, i) => {
          events.push({
            beat: (e.beat + i * STRUM_STEP) % loop,
            voice: 'guitar',
            notes: [note],
            beats: e.beats,
            velocity: CHORD_VELOCITY * e.velocity,
          });
        });
    } else if (e.voice === 'lead') {
      events.push({
        ...e,
        voice: 'guitar',
        notes: e.notes.map((n) => (n > HIGHEST ? n - OCTAVE : n)),
        velocity: MELODY_VELOCITY * e.velocity,
      });
    } else if (e.voice === 'bass') {
      events.push({ ...e, velocity: BASS_VELOCITY * e.velocity });
    }
  }
  return events.sort((a, b) => a.beat - b.beat);
}

export const NIGHT_TUNE: Song = {
  bpm: BPM,
  swing: SWING,
  loopBeats: CHILL_TUNE.loopBeats,
  events: nightEvents(),
};
