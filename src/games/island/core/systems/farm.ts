// The chicken run's day, as Old Tom keeps it: the hen house opens when he comes
// in the morning (the birds wait inside until then) and shuts once they are all
// in at night; grain he scatters draws the hens to the trough for a while; the
// eggs laid overnight wait in the nesting box until he collects them, and once
// he has taken them to the market stall it has fresh eggs. Pure.
import type { IslandConfig } from '../config';
import type { Activity, Villager } from '../entities/villager';

export interface FarmState {
  /** The hen house door is open: the birds may come out. */
  open: boolean;
  /** Seconds of grain left on the ground by the trough. */
  grainSeconds: number;
  /** Eggs in the nesting box. */
  eggs: number;
  /** Seconds spent collecting them (Old Tom at the nesting box). */
  collecting: number;
  /** Old Tom has brought today's eggs to the market stall. */
  eggsAtStall: boolean;
}

type Settings = IslandConfig['farm'];

/** His chores between opening up in the morning and the evening: the hen house is open. */
const DAYTIME_CHORES: ReadonlySet<Activity> = new Set([
  'coopOpen',
  'feed',
  'refill',
  'eggs',
  'hay',
  'milk',
  'brush',
  'rainWait',
  'pastureCheck',
  'watch',
  'eggRun',
  'gather',
]);

/** A visit starts in the morning: the hen house open, today's eggs still in the box. */
export function createFarm(settings: Settings): FarmState {
  return {
    open: true,
    grainSeconds: 0,
    eggs: settings.eggsPerMorning,
    collecting: 0,
    eggsAtStall: false,
  };
}

/**
 * One step of the run's day, by what Old Tom is doing (`tom`: null without a farmhouse, and then
 * the hen house just stays open). `birdsIn`: every bird is inside the hen house.
 */
export function updateFarm(
  farm: FarmState,
  tom: Villager | null,
  birdsIn: boolean,
  stepSeconds: number,
  settings: Settings,
): void {
  farm.grainSeconds = Math.max(0, farm.grainSeconds - stepSeconds);
  if (!tom) {
    farm.open = true;
    return;
  }
  const at = tom.atErrand && !tom.hidden && !tom.talking;
  // Morning: he opens up (or, if the day jumped ahead, it is open by the time he is at his chores);
  // the hens laid overnight.
  const opening =
    (tom.activity === 'coopOpen' && at) ||
    (DAYTIME_CHORES.has(tom.activity) && tom.activity !== 'coopOpen');
  if (opening && !farm.open) {
    farm.open = true;
    farm.eggs = settings.eggsPerMorning;
    farm.eggsAtStall = false;
  }
  // Night: once every bird is in, he shuts the door.
  if (tom.activity === 'coopClose' && at && birdsIn) farm.open = false;
  if (tom.activity === 'home' && birdsIn) farm.open = false;
  if (tom.activity === 'feed' && at) farm.grainSeconds = settings.grainSeconds;
  if (tom.activity === 'eggs' && at && farm.eggs > 0) {
    farm.collecting += stepSeconds;
    if (farm.collecting >= settings.collectSeconds) {
      farm.eggs = 0;
      farm.collecting = 0;
    }
  }
  if (tom.activity === 'eggRun' && at) farm.eggsAtStall = true;
}
