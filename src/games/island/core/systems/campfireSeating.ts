// Who sits where round the beach campfire (a seat of their own for everybody in the village), and how the
// day goes when there is one. Pure.
import type { TilePoint } from '@/shared/engine/grid';
import type { IslandConfig } from '../config';
import type { Errand, Villager, VillagerRole } from '../entities/villager';

/** The middle of the fire ring, from its top-left tile (it is two tiles each way). */
const FIRE_MIDDLE = 0.5;
/** Side by side on the two logs nearest the fire, left to right: the kid's parents, the grandmother and the baker. */
const ON_THE_LOGS: readonly VillagerRole[] = ['mother', 'father', 'grandmother', 'baker'];
/** The rest, the nearest to the fire first. */
const IN_THE_RING: readonly VillagerRole[] = ['rancher', 'gardener', 'teaHost', 'owl', 'postman'];
const EVERYBODY: readonly VillagerRole[] = [...ON_THE_LOGS, 'keeper', 'lumberjack', ...IN_THE_RING];

/**
 * Everybody's own seat (by villager id), as far as the seats go. The keeper is on one of the stools by
 * the fire and the other is left for you; the lumberjack has his own stump.
 */
export function campfireSeating(
  villagers: readonly Villager[],
  seats: readonly Errand[],
  fire: TilePoint,
): ReadonlyMap<number, Errand> {
  const away = ({ bench, goal }: Errand): number =>
    Math.hypot(goal.x - fire.x - FIRE_MIDDLE, (bench?.y ?? goal.y) - fire.y - FIRE_MIDDLE);
  const nearest = [...seats].sort(
    (a, b) => away(a) - away(b) || a.goal.y - b.goal.y || a.goal.x - b.goal.x,
  );
  const ofKind = (kind: string): Errand[] =>
    nearest.filter((seat) => seat.bench?.kind.startsWith(kind));
  const logs = ofKind('log_bench')
    .slice(0, ON_THE_LOGS.length)
    .sort((a, b) => a.goal.x - b.goal.x);
  const [keepers, yours] = ofKind('log_stool');
  const [stump] = ofKind('stump_seat');
  const taken = new Set([...logs, keepers, yours, stump]);
  const ring = nearest.filter((seat) => !taken.has(seat));
  const seatOf = new Map<VillagerRole, Errand | undefined>([
    ...ON_THE_LOGS.map((role, i) => [role, logs[i]] as const),
    ['keeper', keepers],
    ['lumberjack', stump],
    ...IN_THE_RING.map((role, i) => [role, ring[i]] as const),
  ]);
  return new Map(
    villagers.flatMap(({ id, role }) => {
      const seat = seatOf.get(role);
      return seat ? [[id, seat] as const] : [];
    }),
  );
}

type Days = IslandConfig['villagerDay'];
type Day = Days[VillagerRole];

/** (The postman sees his letters off first; he lives nearest, and walks briskly.) */
const WORK_FIRST: ReadonlySet<string> = new Set(['mail']);

/** They all set out in good time, and nobody goes home early. (Old Tom does: the hens want shutting in.) */
function campfireDay(
  day: Day,
  { setOut, homeFrom }: Pick<IslandConfig['campfire'], 'setOut' | 'homeFrom'>,
): Day {
  const at = day.findIndex(([, what]) => what === 'gather' || what === 'owl');
  const evening = day[at];
  if (!evening) return day;
  const from = WORK_FIRST.has(day[at - 1]?.[1] ?? '') ? evening[0] : Math.min(evening[0], setOut);
  return [
    ...day.slice(0, at).filter(([start]) => start < from),
    [from, evening[1]],
    ...day
      .slice(at + 1)
      .map(([start, what]): Day[number] => [
        what === 'home' ? Math.max(start, homeFrom) : start,
        what,
      ]),
  ];
}

/** Everyone's day, on a day that ends at the campfire. */
export const campfireDays = (days: Days, settings: IslandConfig['campfire']): Days => ({
  ...days,
  ...Object.fromEntries(EVERYBODY.map((role) => [role, campfireDay(days[role], settings)])),
});
