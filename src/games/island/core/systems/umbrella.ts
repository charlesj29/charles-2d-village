// Umbrellas in the rain: the keeper, the night owl, the baker, the neighbours and the visitor put one up when
// they're out in a shower (walking home, strolling, waiting by the dock), but not with their hands
// full at a chore, under a roof, in the hot spring or sitting down. Old Tom, the postman and the
// lumberjack keep to their oilskin, hood and rain jacket. Not in the snow. Pure.
import type { Activity, Villager, VillagerRole } from '../entities/villager';

/** Who carries an umbrella (each their own colour, see `paintUmbrella.ts`). */
const UMBRELLA_ROLES: ReadonlySet<VillagerRole> = new Set([
  'keeper',
  'owl',
  'baker',
  'visitor',
  'mother',
  'father',
  'grandmother',
  'gardener',
  'teaHost',
]);
/** Hands busy once there (the raincoat does instead), or under a roof. */
const HANDS_BUSY: ReadonlySet<Activity> = new Set<Activity>([
  'bake',
  'water',
  'sweep',
  'fish',
  'laundry',
  'shop',
  'tea',
  'read',
]);

export function carriesUmbrella(villager: Villager, raining: boolean, snowing: boolean): boolean {
  if (!raining || snowing || villager.hidden || villager.sitting || villager.carrying) return false;
  if (!UMBRELLA_ROLES.has(villager.role)) return false;
  if (villager.activity === 'soak' || villager.activity === 'shelter') return false;
  return !(villager.atErrand && HANDS_BUSY.has(villager.activity));
}
