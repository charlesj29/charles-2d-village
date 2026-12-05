// "Island Breeze" at dawn: the island tune on a soft piano, slow and without drums. The chords
// are broken into gentle rising arpeggios, the melody sings an octave up, the bass only marks the
// bar. Derived from the chill tune: no samples, no third-party music.
import type { Song, SongEvent } from '@/shared/audio/song';
import { CHILL_TUNE } from './chillTune';

const BPM = 60;
/** Nearly straight: an unhurried morning. */
const SWING = 0.52;
/** Each chord note a half beat after the one below it. */
const ARPEGGIO_STEP = 0.5;
const CHORD_VELOCITY = 0.55;
const MELODY_VELOCITY = 0.7;
const BASS_VELOCITY = 0.5;
const OCTAVE = 12;

/** Only the chords on the downbeat are kept (the lazy re-strikes are left out). */
const onTheBar = (e: SongEvent): boolean => Math.abs(e.beat % 2) < 1e-6;

function dawnEvents(): SongEvent[] {
  const loop = CHILL_TUNE.loopBeats;
  const wrap = (beat: number): number => beat % loop;
  const events: SongEvent[] = [];
  for (const e of CHILL_TUNE.events) {
    if (e.voice === 'keys' && onTheBar(e)) {
      [...e.notes]
        .sort((a, b) => a - b)
        .forEach((note, i) => {
          events.push({
            beat: wrap(e.beat + i * ARPEGGIO_STEP),
            voice: 'piano',
            notes: [note],
            beats: Math.max(0.5, e.beats - i * ARPEGGIO_STEP),
            velocity: CHORD_VELOCITY * e.velocity,
          });
        });
    } else if (e.voice === 'lead') {
      events.push({
        ...e,
        voice: 'piano',
        notes: e.notes.map((n) => n + OCTAVE),
        velocity: MELODY_VELOCITY * e.velocity,
      });
    } else if (e.voice === 'bass' && onTheBar(e)) {
      events.push({ ...e, velocity: BASS_VELOCITY * e.velocity });
    }
  }
  return events.sort((a, b) => a.beat - b.beat);
}

export const DAWN_TUNE: Song = {
  bpm: BPM,
  swing: SWING,
  loopBeats: CHILL_TUNE.loopBeats,
  events: dawnEvents(),
};
