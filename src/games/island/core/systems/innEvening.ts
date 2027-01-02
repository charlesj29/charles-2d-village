// Who drops in at the inn, and when: out of the rain instead of home; a few by turns on the dry
// evenings when nothing is on out of doors (with the night owl to play by the fire: music night), and
// for a late bowl after a campfire or a festival. Pure: the
// game sends them there as an outing (see `outingFor` in core/game/gameState.ts).
import type { IslandConfig } from '../config';
import { isNeighbour, type Villager, type VillagerRole } from '../entities/villager';
import { duringTimes } from './dayNight';
import { activityAt, timeLeftAt } from './routine';

type InnSettings = IslandConfig['inn'];
type Role = keyof InnSettings['homeAt'];

/** What they were going to do that the rain would spoil: they go to the inn instead. */
const RAINED_OFF: ReadonlySet<string> = new Set(['gather', 'lunch', 'read', 'wander', 'owl']);
/** Those who take turns (in this order); the night owl comes on every music night. */
const LATE_TURNS: readonly VillagerRole[] = ['keeper', 'postman', 'lumberjack', 'baker', 'rancher'];

export interface InnFacts {
  readonly day: number;
  readonly time: number;
  readonly raining: boolean;
  /** Something is on tonight out of doors (the festival, the campfire, the lakeshore). */
  readonly party: boolean;
  readonly schedule: IslandConfig['villagerDay'];
  /** After a shower, back out only for at least this much of the day (config `rainyDay`). */
  readonly comeBackFor: number;
}

/** Is the inn's door open at this time? */
export const innOpen = (time: number, settings: InnSettings): boolean =>
  duringTimes(time, settings.open);

/** The clock counted from noon, so an evening and its small hours run on without a break. */
const sinceNoon = (time: number): number => (time - Math.floor(time) + 0.5) % 1;

/** One of the inn's regulars: not somebody off the boat, nor the neighbours (home to their own soup). */
export const isRegular = (role: VillagerRole): role is Role =>
  role !== 'visitor' && role !== 'merchant' && role !== 'innkeeper' && !isNeighbour(role);

/** Tonight's late guests (`night`: the day the evening began on). */
export function lateGuests(night: number, settings: InnSettings): readonly VillagerRole[] {
  const from = night * settings.lateGuests;
  return Array.from(
    { length: settings.lateGuests },
    (_, i) => LATE_TURNS[(from + i) % LATE_TURNS.length] ?? 'keeper',
  );
}

/** Should they be at the inn now (or on the way)? */
export function belongsAtInn(villager: Villager, facts: InnFacts, settings: InnSettings): boolean {
  const { role } = villager;
  const { day, time, raining, party } = facts;
  if (!isRegular(role) || !innOpen(time, settings)) return false;
  const already = villager.activity === 'inn';
  const scheduled = activityAt(facts.schedule[role], time);
  const clock = sinceNoon(time);
  const late = clock >= sinceNoon(settings.lateFrom);
  const bedtime = clock >= sinceNoon(settings.homeAt[role]);
  // In bed already, or on their way there.
  if (scheduled === 'home' && bedtime) return false;
  if (raining && RAINED_OFF.has(scheduled)) return true;
  // The rain is over: out again, unless there is hardly any time left for it.
  const staysOn =
    already &&
    (scheduled === 'home' ||
      (RAINED_OFF.has(scheduled) && timeLeftAt(facts.schedule[role], time) < facts.comeBackFor));
  if (staysOn) return true;
  if (role === 'owl') {
    // (Setting off in the evening, and staying on past midnight, when tomorrow's plans hold already.)
    const plays = scheduled === 'owl' && duringTimes(time, settings.music);
    return plays && (time < 0.5 ? already : !party);
  }
  // (Nobody gets up again to go after midnight.)
  const night = time < 0.5 ? null : day;
  if (night === null || !late || !lateGuests(night, settings).includes(role)) return false;
  // (Not Old Tom while the hen house is still to be shut.)
  const done = facts.schedule[role].every(([from, what]) => from <= time || what === 'home');
  return scheduled === 'home' || (scheduled === 'gather' && !party && done);
}
