// The baker at work inside the bakery: kneading, dough into the oven, bread onto the shelves, a while
// behind the counter, and round again (`roomShift.ts`). Pure.
import type { Rng } from '@/shared/engine/random';
import type { IslandConfig } from '../config';
import type { Player } from '../entities/player';
import { BAKERY_WORK, type BakerJob } from '../world/bakery';
import type { World } from '../world/world';
import { stationOf, stepShift, stepShiftUnseen, workingAt, type RoomShift } from './roomShift';

export type BakerShift = RoomShift;

/** What the baker is doing, or on the way to do. */
export const bakerJob = (shift: BakerShift): BakerJob => stationOf(shift, BAKERY_WORK).job;

/** In, and busy with a job right now (not walking to it, nor talking to you). */
export const bakerWorkingAt = (shift: BakerShift, job: BakerJob): boolean =>
  workingAt(shift, BAKERY_WORK, job);

/** What they carry on the way: dough to the oven, bread to the shelves (null: nothing). */
export function bakerCarries(shift: BakerShift): 'dough' | 'bread' | null {
  if (shift.body.hidden || shift.body.atErrand) return null;
  const job = bakerJob(shift);
  return job === 'oven' ? 'dough' : job === 'shelf' ? 'bread' : null;
}

/** Nobody there to see it: the work goes on, without the walking. */
export const stepBakerUnseen = (
  shift: BakerShift,
  onDuty: boolean,
  stepSeconds: number,
  { workSeconds }: IslandConfig['bakery'],
  tileSizePx: number,
): void => {
  stepShiftUnseen(shift, BAKERY_WORK, onDuty, workSeconds, stepSeconds, tileSizePx);
};

/** One fixed step while the player is in the bakery too (they walk in and out by the door). */
export function stepBaker(
  shift: BakerShift,
  onDuty: boolean,
  room: World,
  player: Player,
  rng: Rng,
  stepSeconds: number,
  config: IslandConfig,
): void {
  const { body: baker } = shift;
  const { bakery, social } = config;
  stepShift(
    shift,
    BAKERY_WORK,
    onDuty,
    bakery.workSeconds,
    room,
    player,
    rng,
    stepSeconds,
    config,
    {
      arrive: (job) => {
        if (job === 'shelf') baker.bubble = { kind: 'bread', seconds: social.waveSeconds };
      },
      work: (job) => {
        if (job !== 'knead') return;
        // Leaning into the dough: the breath's little dip, in quick time.
        baker.idleTime += stepSeconds * (bakery.kneadPace - 1);
        // A tune over it, every now and then.
        baker.humIn -= stepSeconds;
        if (baker.humIn > 0) return;
        baker.bubble ??= { kind: 'note', seconds: social.humSeconds };
        baker.humIn = rng.range(social.humMinSeconds, social.humMaxSeconds);
      },
    },
  );
}
