// Afternoon tea: on some afternoons two neighbours have tea at the host's doorstep, at
// a little table between two stools (only there while they do). The pairs take turns
// by the day. In the rain they have it indoors, in the host's house. Nothing here moves
// anyone: it says where each goes, and the routine takes them. Pure.
import { toIndex, type TilePoint } from '@/shared/engine/grid';
import type { IslandConfig } from '../config';
import type { Errand, Villager, VillagerRole } from '../entities/villager';
import { TileId } from '../world/tiles';
import type { World } from '../world/world';

type TeaSettings = IslandConfig['tea'];

/**
 * Who has tea with whom, in turn: the first is the host. (The lumberjack lives out by the forest:
 * he comes into the village for it.)
 */
const PAIRS: readonly (readonly [VillagerRole, VillagerRole])[] = [
  ['keeper', 'baker'],
  ['keeper', 'lumberjack'],
  ['baker', 'keeper'],
  ['baker', 'lumberjack'],
];
/** How far (tiles) from the host's door the table may stand. */
const NEAR_DOOR = 5;

/** A table between two stools, by a host's door: the stools' tiles left and right of it. */
export interface TeaSpot {
  /** The table's tile (the stools are either side of it). */
  readonly table: TilePoint;
  /** Sitting down at the left stool (facing right) and at the right one (facing left). */
  readonly left: Errand;
  readonly right: Errand;
  /** Into the host's house, for tea indoors. */
  readonly indoors: Errand;
}

/** Today's tea, if there is one. */
export interface Tea {
  readonly host: Villager;
  readonly guest: Villager;
  readonly spot: TeaSpot;
}

/**
 * Where each villager could host tea: three tiles in a row near their door, off the paths and the
 * door steps, with nothing solid touching them or the walk round them (no fence, wall or tree).
 */
export function teaSpots(
  world: World,
  roam: ReadonlySet<number>,
  villagers: readonly Villager[],
  doorSteps: readonly TilePoint[],
  /** Spots others need meanwhile (where the evening gathering stands): the table and stools keep off them. */
  keepClear: readonly TilePoint[] = [],
): ReadonlyMap<number, TeaSpot> {
  const steps = new Set(doorSteps.map((d) => toIndex(world, d.x, d.y)));
  const taken = new Set(keepClear.map((t) => toIndex(world, t.x, t.y)));
  const inside = (x: number, y: number): boolean =>
    x >= 0 && y >= 0 && x < world.width && y < world.height;
  const clear = (x: number, y: number): boolean =>
    inside(x, y) && world.blocked[toIndex(world, x, y)] === 0;
  const seat = (x: number, y: number): boolean => {
    if (!inside(x, y)) return false;
    const i = toIndex(world, x, y);
    return roam.has(i) && !steps.has(i) && !taken.has(i) && world.terrain[i] !== TileId.Path;
  };
  const spots = new Map<number, TeaSpot>();
  for (const host of villagers) {
    if (!PAIRS.some(([role]) => role === host.role)) continue;
    const door = host.door;
    let best: { table: TilePoint; distance: number } | null = null;
    for (let y = door.y - NEAR_DOOR; y <= door.y + NEAR_DOOR; y++) {
      for (let x = door.x - NEAR_DOOR - 1; x <= door.x + NEAR_DOOR - 1; x++) {
        if (![0, 1, 2].every((dx) => seat(x + dx, y))) continue;
        let roomy = true;
        for (let ny = y - 1; roomy && ny <= y + 1; ny++) {
          for (let nx = x - 1; nx <= x + 3; nx++) if (!clear(nx, ny)) roomy = false;
        }
        if (!roomy) continue;
        const distance = Math.abs(x + 1 - door.x) + Math.abs(y - door.y);
        if (!best || distance < best.distance) best = { table: { x: x + 1, y }, distance };
      }
    }
    if (!best) continue;
    const { table } = best;
    const sitAt = (dx: number, facing: 'left' | 'right'): Errand => ({
      goal: { x: table.x + dx, y: table.y },
      facing,
      bench: null,
      goInside: false,
      sitFacing: facing,
    });
    spots.set(host.id, {
      table,
      left: sitAt(-1, 'right'),
      right: sitAt(1, 'left'),
      indoors: { goal: door, facing: 'up', bench: null, goInside: true },
    });
  }
  return spots;
}

/** Today's pair (in turn by the day), among those who live here and have a place for it. */
export function teaToday(
  day: number,
  villagers: readonly Villager[],
  spots: ReadonlyMap<number, TeaSpot>,
): Tea | null {
  const byRole = (role: VillagerRole): Villager | undefined =>
    villagers.find((v) => v.role === role);
  const pairs = PAIRS.flatMap(([hostRole, guestRole]) => {
    const host = byRole(hostRole);
    const guest = byRole(guestRole);
    const spot = host ? spots.get(host.id) : undefined;
    return host && guest && spot ? [{ host, guest, spot }] : [];
  });
  return pairs[day % Math.max(1, pairs.length)] ?? null;
}

/** Where tea takes this villager now (null: not theirs, or not the time for it). */
export function teaErrand(
  tea: Tea | null,
  villager: Villager,
  time: number,
  raining: boolean,
  settings: TeaSettings,
): Errand | null {
  if (!tea || time < settings.from || time >= settings.to) return null;
  if (villager !== tea.host && villager !== tea.guest) return null;
  if (raining) return tea.spot.indoors;
  return villager === tea.host ? tea.spot.left : tea.spot.right;
}
