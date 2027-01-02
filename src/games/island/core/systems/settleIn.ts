// A visit begins in the middle of a morning, not at the start of one: whoever has an errand at
// that hour stands at it already, instead of only now stepping out of their door. Those whose
// errands the game hands out as it goes (the post, the boat) set off from home as ever. Pure.
import type { TilePoint } from '@/shared/engine/grid';
import type { IslandConfig } from '../config';
import type { Activity, Villager } from '../entities/villager';
import { activityAt, errandFor, type RoutinePlaces } from './routine';

/** Errands to find them at when the visit begins. */
const SETTLED: ReadonlySet<Activity> = new Set<Activity>([
  'bake',
  'water',
  'mingle',
  'shop',
  'eggRun',
  'tend',
  'mend',
  'posy',
  'mind',
  'knit',
  'ducks',
  'serve',
]);
/** Nobody starts this close to you (tiles). */
const ELBOW_ROOM_TILES = 2;

/** Puts them there (`except`: the boat is in, say, and the keeper is off to meet it). */
export function settleIn(
  villagers: readonly Villager[],
  places: RoutinePlaces,
  time: number,
  schedule: IslandConfig['villagerDay'],
  player: TilePoint,
  tileSizePx: number,
  except: (villager: Villager) => boolean = () => false,
): void {
  const taken = new Set<string>();
  // (The one at the counter first, the next in line behind.)
  let inLine = 0;
  for (const villager of villagers) {
    const activity = activityAt(schedule[villager.role], time);
    if (villager.hidden || !SETTLED.has(activity) || except(villager)) continue;
    const errand =
      activity === 'shop' && inLine > 0
        ? (places.market?.line[inLine - 1] ?? null)
        : errandFor(villager, activity, places, villager.id);
    if (!errand) continue;
    const { x, y } = errand.goal;
    const key = `${String(x)},${String(y)}`;
    if (taken.has(key) || Math.hypot(x - player.x, y - player.y) < ELBOW_ROOM_TILES) continue;
    taken.add(key);
    if (activity === 'shop') inLine += 1;
    Object.assign(villager, {
      activity,
      errand,
      atErrand: true,
      facing: errand.facing,
      x: (x + 0.5) * tileSizePx,
      y: (y + 0.5) * tileSizePx,
      previousX: (x + 0.5) * tileSizePx,
      previousY: (y + 0.5) * tileSizePx,
    });
  }
}
