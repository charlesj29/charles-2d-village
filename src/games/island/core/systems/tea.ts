// Afternoon tea. On an island with a tea house, the day's two have it on its terrace, and the
// third of the regulars drops in at the other table (the stool across stays free: sit down
// with them). Without one, on some afternoons two neighbours have it at the host's doorstep,
// at a little table between two stools (only there while they do). The pairs take turns by the
// day. In the rain they have it indoors (in the tea house, or the host's). Nothing here moves
// anyone: it says where each goes, and the routine takes them. Pure.
import { toIndex, type TilePoint } from '@/shared/engine/grid';
import type { IslandConfig } from '../config';
import type { Errand, Villager, VillagerRole } from '../entities/villager';
import { OBJECT_REGISTRY } from '../world/objects';
import { TileId } from '../world/tiles';
import { getDoorFrontTile, type World, type WorldObject } from '../world/world';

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
/** Free in the afternoon: whoever of these is not in the day's pair drops in at the tea house. */
const REGULARS: readonly VillagerRole[] = ['keeper', 'baker', 'lumberjack'];
/** How far (tiles) from the host's door the table may stand. */
const NEAR_DOOR = 5;
/** The tea house terrace's row, below the house's top row (see placeTeaHouse.ts). */
const TERRACE_ROW = 4;

/** A table between two stools: the stools' tiles left and right of it. */
export interface TeaSpot {
  /** The table's tile (the stools are either side of it). */
  readonly table: TilePoint;
  /** Sitting down at the left stool (facing right) and at the right one (facing left). */
  readonly left: Errand;
  readonly right: Errand;
  /** Indoors, for tea in the rain: into the host's house (or the tea house). */
  readonly indoors: Errand;
  /** The tea house's: its table and stools stand there anyway (nothing to lay out). */
  readonly furnished: boolean;
}

/** Today's tea, if there is one. */
export interface Tea {
  readonly host: Villager;
  readonly guest: Villager;
  readonly spot: TeaSpot;
  /** At the tea house, whoever else drops in and their seat (at the other table). */
  readonly others: readonly { readonly villager: Villager; readonly seat: Errand }[];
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
      furnished: false,
    });
  }
  return spots;
}

/**
 * The tea house terrace's tables, left to right (none without a tea house): walk up to a stool
 * (from the walk in front of the terrace, or behind it), then sit on it facing the table.
 */
export function teaHouseTables(world: World, roam: ReadonlySet<number>): readonly TeaSpot[] {
  const house = world.objects.find((o) => o.kind === 'tea_house');
  if (!house) return [];
  const indoors: Errand = {
    goal: getDoorFrontTile(house),
    facing: 'up',
    bench: null,
    goInside: true,
  };
  const at = (kind: string, x: number, y: number): WorldObject | undefined =>
    world.objects.find((o) => o.kind === kind && o.x === x && o.y === y);
  const open = (x: number, y: number): boolean =>
    x >= 0 && y >= 0 && x < world.width && y < world.height && roam.has(toIndex(world, x, y));
  const sitOn = (stool: WorldObject): Errand | null => {
    const { footprint, interaction } = OBJECT_REGISTRY[stool.kind];
    const facing = interaction && 'sit' in interaction ? (interaction.faces ?? 'down') : 'down';
    const below = { x: stool.x, y: stool.y + footprint.height };
    const above = { x: stool.x, y: stool.y - 1 };
    const goal = open(below.x, below.y) ? below : open(above.x, above.y) ? above : null;
    return goal ? { goal, facing, bench: stool, goInside: false } : null;
  };
  const row = house.y + TERRACE_ROW;
  return world.objects
    .filter((o) => o.kind === 'tea_table' && o.y === row)
    .sort((a, b) => a.x - b.x)
    .flatMap((table) => {
      const leftStool = at('tea_stool_right', table.x - 1, row);
      const rightStool = at('tea_stool_left', table.x + 1, row);
      const left = leftStool ? sitOn(leftStool) : null;
      const right = rightStool ? sitOn(rightStool) : null;
      if (!left || !right) return [];
      return [{ table: { x: table.x, y: table.y }, left, right, indoors, furnished: true }];
    });
}

/**
 * Today's tea (the pairs in turn by the day), among those who live here: at the tea house if there
 * is one, else at the host's doorstep, if they have a place for it.
 */
export function teaToday(
  day: number,
  villagers: readonly Villager[],
  spots: ReadonlyMap<number, TeaSpot>,
  teaHouse: readonly TeaSpot[] = [],
): Tea | null {
  const byRole = (role: VillagerRole): Villager | undefined =>
    villagers.find((v) => v.role === role);
  const [first, second] = teaHouse;
  const pairs = PAIRS.flatMap(([hostRole, guestRole]) => {
    const host = byRole(hostRole);
    const guest = byRole(guestRole);
    const spot = first ?? (host ? spots.get(host.id) : undefined);
    return host && guest && spot ? [{ host, guest, spot }] : [];
  });
  const pair = pairs[day % Math.max(1, pairs.length)];
  if (!pair) return null;
  const others = second
    ? REGULARS.flatMap((role) => {
        const villager = byRole(role);
        return villager && villager !== pair.host && villager !== pair.guest
          ? [{ villager, seat: second.left }]
          : [];
      }).slice(0, 1)
    : [];
  return { ...pair, others };
}

/** Where tea takes this villager now (null: not theirs, or not the time for it). */
export function teaErrand(
  tea: Tea | null,
  villager: Villager,
  time: number,
  raining: boolean,
  settings: TeaSettings,
  /** There is a campfire this evening: tea is over sooner. */
  campfire = false,
  /** Snow on the terrace: inside the tea house, where there is one. */
  winter = false,
): Errand | null {
  const [from, to] = campfire ? settings.beforeCampfire : [settings.from, settings.to];
  if (!tea || time < from || time >= to) return null;
  const other = tea.others.find((o) => o.villager === villager);
  if (villager !== tea.host && villager !== tea.guest && !other) return null;
  if (raining || (winter && tea.spot.furnished)) return tea.spot.indoors;
  if (other) return other.seat;
  return villager === tea.host ? tea.spot.left : tea.spot.right;
}
