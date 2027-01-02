// Dropping in on friends: a villager with nothing to do walks over to somebody at work out of doors (the
// gardener at a hedge, the grandmother on her bench), stops beside them for a chat, and strolls on. Pure.
import { toIndex, type TilePoint } from '@/shared/engine/grid';
import type { IslandConfig } from '../config';
import type { Activity, Errand, Villager, VillagerRole } from '../entities/villager';
import type { World } from '../world/world';
import { leavesAWay } from './elbowRoom';

type Settings = IslandConfig['friends'];

/** Work with room for a word over the fence (`villagerSocial.ts` starts the chat). */
export const CHATTY_CHORES: ReadonlySet<Activity> = new Set<Activity>([
  'tend',
  'mend',
  'posy',
  'mind',
  'knit',
  'ducks',
  'serve',
  'sweep',
  'stack',
  'read',
]);

/** Whoever is nearest, but for these they walk this much further. */
const FRIEND_WORTH_TILES = 8;
/** The way there is about this much longer than as the crow flies; a word takes this long. */
const ROUNDABOUT = 1.3;
const WORD_SECONDS = 5;
const FRIENDS: Readonly<Partial<Record<VillagerRole, readonly VillagerRole[]>>> = {
  keeper: ['grandmother', 'gardener', 'mother'],
  mother: ['grandmother', 'keeper', 'gardener'],
  gardener: ['teaHost', 'keeper', 'father'],
  grandmother: ['mother', 'keeper', 'gardener'],
  lumberjack: ['father', 'rancher'],
  owl: ['teaHost', 'lumberjack'],
};

interface Call {
  readonly friend: number;
  readonly errand: Errand;
  /** Seconds on the way, and there. */
  walked: number;
  stayed: number;
}
/** Who is calling on whom, and how long each rests before the next call (by villager id). */
export interface Calls {
  readonly out: Map<number, Call>;
  readonly rest: Map<number, number>;
}
export const createCalls = (): Calls => ({ out: new Map(), rest: new Map() });

export interface CallScene {
  readonly world: World;
  readonly villagers: readonly Villager[];
  /** Nobody stands here (doorsteps, other people's places). */
  readonly keepOff: ReadonlySet<number>;
  /** How long each goes on with what they are doing now. */
  readonly secondsLeft: (villager: Villager) => number;
  readonly tileSizePx: number;
  /** An ordinary stroll (tiles a second). */
  readonly walkTilesPerSecond: number;
}

const BESIDE = [
  [-1, 0, 'right'],
  [1, 0, 'left'],
  [0, 1, 'up'],
  [0, -1, 'down'],
  // (Or a step further off, still within a word's reach: across a hedge or a tea table.)
  [-2, 0, 'right'],
  [2, 0, 'left'],
  [0, 2, 'up'],
] as const;

const tileOf = (v: Villager, size: number): TilePoint => ({
  x: Math.floor(v.x / size),
  y: Math.floor(v.y / size),
});

/** At it, or on the way there. */
const atWork = (v: Villager): boolean =>
  !v.hidden && v.errand !== null && CHATTY_CHORES.has(v.activity);

/** Where they work (or sit). */
const workplace = (v: Villager, tileSizePx: number): TilePoint =>
  v.sitting || !v.errand ? tileOf(v, tileSizePx) : v.errand.goal;

/** Is somebody calling on them? (They stay where they are till their friend has been.) */
export const expectsCaller = (calls: Calls, id: number): boolean =>
  [...calls.out.values()].some((call) => call.friend === id);

/** A free tile beside them, out of everybody's way, looking at them. */
function besideFriend(caller: Villager, friend: Villager, scene: CallScene): Errand | null {
  const { world, villagers, keepOff, tileSizePx } = scene;
  const at = workplace(friend, tileSizePx);
  const taken = new Set(
    villagers
      .filter((v) => v !== caller && !v.hidden)
      .flatMap((v) => [tileOf(v, tileSizePx), ...(v.errand ? [v.errand.goal] : [])])
      .map((t) => toIndex(world, t.x, t.y)),
  );
  for (const [dx, dy, facing] of BESIDE) {
    const goal = { x: at.x + dx, y: at.y + dy };
    const index = toIndex(world, goal.x, goal.y);
    // (Before the bench they sit on is fine: that is where one stands to talk.)
    const kept = keepOff.has(index) && !(friend.sitting && dy > 0);
    if (!caller.roam.has(index) || taken.has(index) || kept) continue;
    // (On the tea house's terrace there is no way through anyway.)
    if (friend.activity !== 'serve' && !leavesAWay(world, caller.roam, goal)) continue;
    return { goal, facing, bench: null, goInside: false };
  }
  return null;
}

function newCall(
  calls: Calls,
  caller: Villager,
  scene: CallScene,
  settings: Settings,
): Call | null {
  const calledOn = new Set([...calls.out.values()].map((call) => call.friend));
  const wish = FRIENDS[caller.role] ?? [];
  const { tileSizePx } = scene;
  const far = (v: Villager): number => {
    const at = workplace(v, tileSizePx);
    return Math.hypot(at.x + 0.5 - caller.x / tileSizePx, at.y + 0.5 - caller.y / tileSizePx);
  };
  // (Worth setting out only if both still have the time for a word when they get there.)
  const inTime = (v: Villager): boolean => {
    const walk = (far(v) * ROUNDABOUT) / (scene.walkTilesPerSecond * settings.pace);
    return walk + WORD_SECONDS <= Math.min(scene.secondsLeft(v), scene.secondsLeft(caller));
  };
  // (A good friend is worth a longer walk.)
  const walk = (v: Villager): number => far(v) - (wish.includes(v.role) ? FRIEND_WORTH_TILES : 0);
  const friends = scene.villagers
    .filter((v) => v !== caller && atWork(v) && !calledOn.has(v.id))
    .filter((v) => far(v) <= settings.withinTiles && inTime(v))
    .sort((a, b) => walk(a) - walk(b));
  for (const friend of friends) {
    const errand = besideFriend(caller, friend, scene);
    if (errand) return { friend: friend.id, errand, walked: 0, stayed: 0 };
  }
  return null;
}

/**
 * Where a stroller is off to (null: nowhere, just strolling). `strolling`: whether they have nothing else
 * to do just now.
 */
export function callOnFriend(
  calls: Calls,
  caller: Villager,
  strolling: boolean,
  scene: CallScene,
  stepSeconds: number,
  settings: Settings,
): Errand | null {
  if (!strolling) {
    calls.out.delete(caller.id);
    return null;
  }
  const rest = calls.rest.get(caller.id) ?? 0;
  const call = calls.out.get(caller.id);
  if (!call) {
    calls.rest.set(caller.id, rest - stepSeconds);
    if (rest > 0 || caller.chat || caller.talking) return null;
    const next = newCall(calls, caller, scene, settings);
    // (Nobody to call on: another look round later.)
    if (next) calls.out.set(caller.id, next);
    else calls.rest.set(caller.id, settings.restSeconds / 2);
    return next?.errand ?? null;
  }
  const there = caller.atErrand && caller.errand === call.errand;
  if (there) call.stayed += stepSeconds;
  else call.walked += stepSeconds;
  const friend = scene.villagers.find((v) => v.id === call.friend);
  const over =
    !friend ||
    !atWork(friend) ||
    call.walked > settings.giveUpSeconds ||
    // (They have had their chat, or it never came to one.)
    (there && caller.chatCooldown > 0 && call.stayed > settings.staySeconds / 2) ||
    call.stayed > settings.staySeconds;
  if (!over || caller.chat) return call.errand;
  calls.out.delete(caller.id);
  calls.rest.set(caller.id, settings.restSeconds);
  return null;
}
