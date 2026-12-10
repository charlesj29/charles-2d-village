// The boat: on some mornings a little sailboat comes across the lake, moors beside the
// end of the dock, leaves a few crates on the shore and sails off again before noon.
// The keeper walks down to meet it. Pure: where it all is, and where the boat is at a time.
import { toIndex, type TilePoint } from '@/shared/engine/grid';
import type { IslandConfig } from '../config';
import type { Direction } from '../entities/player';
import type { Errand } from '../entities/villager';
import { isWalkableTile, TileId } from '../world/tiles';
import type { World } from '../world/world';

type BoatSettings = IslandConfig['boat'];

export interface BoatPlaces {
  /** Where it comes from, out on the lake, and where it moors (beside the dock's end). */
  readonly from: TilePoint;
  readonly moor: TilePoint;
  /** The way it sails in (towards the shore). */
  readonly heading: Direction;
  /** Where whoever meets it stands, on the shore by the dock, facing it; and another such spot,
   * for when someone (the player) stands on the first. */
  readonly meet: Errand;
  readonly meetElse: Errand | null;
  /** Where the crates are left. */
  readonly crates: readonly TilePoint[];
  /** Another spot on the shore by the dock (the cat watches the fishing from it), facing the dock. */
  readonly watch: { readonly tile: TilePoint; readonly facing: Direction } | null;
  /**
   * Where a visitor steps ashore (and waits to leave): on the shore where the dock starts, facing
   * out along it (null if that is not open ground).
   */
  readonly landing: { readonly tile: TilePoint; readonly facing: Direction } | null;
}

/** A run of the boat: island times it sets out, moors by the dock, casts off and is gone. */
export interface BoatRun {
  readonly arriveAt: number;
  readonly mooredAt: number;
  readonly leaveAt: number;
  readonly goneAt: number;
}

/** It sails in from at most this far out (tiles). */
const FAR_OUT = 10;
const STEP: Readonly<Record<Direction, TilePoint>> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};
const BACK: Readonly<Record<Direction, Direction>> = {
  up: 'down',
  down: 'up',
  left: 'right',
  right: 'left',
};

function facingTowards(from: TilePoint, to: TilePoint): Direction {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
}

export function boatDay(day: number, settings: BoatSettings): boolean {
  return settings.everyDays > 0 && day % settings.everyDays === settings.offsetDays;
}

/** Where the boat comes, from the dock (null without a dock with open lake beside its end). */
export function boatPlaces(
  world: World,
  roam: ReadonlySet<number>,
  /** Spots kept clear (where the fisher waits for the dock). */
  avoid: readonly TilePoint[] = [],
): BoatPlaces | null {
  const at = (x: number, y: number): number | undefined =>
    x >= 0 && y >= 0 && x < world.width && y < world.height
      ? world.terrain[toIndex(world, x, y)]
      : undefined;
  const isDock = (x: number, y: number): boolean => at(x, y) === TileId.Dock;
  const isWater = (x: number, y: number): boolean => {
    const id = at(x, y);
    return id === TileId.LakeShallow || id === TileId.LakeWater;
  };
  const dock: TilePoint[] = [];
  for (let y = 0; y < world.height; y++) {
    for (let x = 0; x < world.width; x++) if (isDock(x, y)) dock.push({ x, y });
  }
  const land = (x: number, y: number): boolean => {
    const id = at(x, y);
    return id !== undefined && id !== TileId.Dock && isWalkableTile(id);
  };
  const root = dock.find((d) => Object.values(STEP).some((s) => land(d.x + s.x, d.y + s.y)));
  if (!root) return null;
  const end = dock.reduce((far, d) =>
    Math.hypot(d.x - root.x, d.y - root.y) > Math.hypot(far.x - root.x, far.y - root.y) ? d : far,
  );
  const dx = end.x - root.x;
  const dy = end.y - root.y;
  const out: Direction =
    Math.abs(dy) >= Math.abs(dx) ? (dy >= 0 ? 'down' : 'up') : dx > 0 ? 'right' : 'left';
  // Beside the end, on whichever side the lake is open.
  const sides: Direction[] = out === 'up' || out === 'down' ? ['right', 'left'] : ['down', 'up'];
  const moor = sides
    .map((side) => ({ x: end.x + STEP[side].x, y: end.y + STEP[side].y }))
    .find((t) => isWater(t.x, t.y));
  if (!moor) return null;
  let from = moor;
  for (let i = 1; i <= FAR_OUT; i++) {
    const t = { x: moor.x + STEP[out].x * i, y: moor.y + STEP[out].y * i };
    if (!isWater(t.x, t.y)) break;
    from = t;
  }
  // On the shore: beside where the dock starts (not on the way onto it), and the crates near by.
  const shore = { x: root.x - STEP[out].x, y: root.y - STEP[out].y };
  const open = (x: number, y: number): boolean =>
    roam.has(toIndex(world, x, y)) &&
    at(x, y) !== TileId.Path &&
    !isDock(x, y) &&
    !avoid.some((a) => a.x === x && a.y === y);
  const near: TilePoint[] = [];
  for (let r = 1; r <= 2; r++) {
    for (let oy = -r; oy <= r; oy++) {
      for (let ox = -r; ox <= r; ox++) {
        if (Math.max(Math.abs(ox), Math.abs(oy)) !== r) continue;
        const t = { x: shore.x + ox, y: shore.y + oy };
        const inLine = out === 'up' || out === 'down' ? t.x === shore.x : t.y === shore.y;
        if (!inLine && open(t.x, t.y)) near.push(t);
      }
    }
  }
  const [meetTile, crateA, crateB, watchTile, elseTile] = near;
  const shoreOpen =
    shore.x >= 0 &&
    shore.y >= 0 &&
    shore.x < world.width &&
    shore.y < world.height &&
    roam.has(toIndex(world, shore.x, shore.y)) &&
    !isDock(shore.x, shore.y);
  if (!meetTile) return null;
  const meetAt = (tile: TilePoint): Errand => ({
    goal: tile,
    facing: facingTowards(tile, moor),
    bench: null,
    goInside: false,
  });
  return {
    from,
    moor,
    heading: BACK[out],
    meet: meetAt(meetTile),
    meetElse: elseTile ? meetAt(elseTile) : null,
    crates: [crateA, crateB].filter((t) => t !== undefined),
    watch: watchTile ? { tile: watchTile, facing: facingTowards(watchTile, root) } : null,
    landing: shoreOpen ? { tile: shore, facing: out } : null,
  };
}

/** Where the boat is on a run (tile units, fractional), or null while away. */
export function boatAt(
  time: number,
  places: BoatPlaces,
  run: BoatRun,
): { x: number; y: number; facing: Direction; moored: boolean } | null {
  const { arriveAt, mooredAt, leaveAt, goneAt } = run;
  if (time < arriveAt || time >= goneAt) return null;
  const lerp = (t: number): { x: number; y: number } => ({
    x: places.from.x + (places.moor.x - places.from.x) * t,
    y: places.from.y + (places.moor.y - places.from.y) * t,
  });
  if (time < mooredAt) {
    return {
      ...lerp((time - arriveAt) / (mooredAt - arriveAt)),
      facing: places.heading,
      moored: false,
    };
  }
  if (time < leaveAt) return { ...places.moor, facing: places.heading, moored: true };
  return {
    ...lerp(1 - (time - leaveAt) / (goneAt - leaveAt)),
    facing: BACK[places.heading],
    moored: false,
  };
}

/** How many crates stand on the shore at a time of day (on a boat day). */
export function cratesAt(time: number, places: BoatPlaces, settings: BoatSettings): number {
  if (time < settings.mooredAt || time >= settings.cratesGoneAt) return 0;
  const set = Math.floor((time - settings.mooredAt) / settings.crateEvery);
  return Math.min(places.crates.length, set);
}

/**
 * The keeper goes down to meet it (from a little before it comes until just before it leaves); to
 * the other spot while `taken` (the player stands on the first).
 */
export function boatVisit(
  day: number,
  time: number,
  places: BoatPlaces | null,
  settings: BoatSettings,
  taken: TilePoint | null = null,
): Errand | null {
  if (!places || !boatDay(day, settings)) return null;
  const [from, to] = settings.meet;
  if (time < from || time >= to) return null;
  const first = places.meet.goal;
  const blocked = taken !== null && taken.x === first.x && taken.y === first.y;
  return blocked && places.meetElse ? places.meetElse : places.meet;
}
