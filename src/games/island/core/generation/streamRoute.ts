// Where a brook could run (see carveStream.ts): every way from the lake's shore straight inland,
// turning at most once (it runs up and down or across, never slanting), to a spring two tiles wide
// lying across the last stretch's end. Grass or beach all the way, clear of the cottage's yard,
// the village, the sea and the dock, with room to walk round anything built; anything natural on
// the way makes room. It crosses exactly one trail, square on, where the trail runs straight:
// there goes the footbridge. Pure.
import { EIGHT_DIRECTIONS, isInBounds, toIndex, type TilePoint } from '@/shared/engine/grid';
import type { IslandConfig } from '../config';
import { OBJECT_REGISTRY, type ObjectCategory } from '../world/objects';
import { isLakeTile, isSeaTile, TileId } from '../world/tiles';
import { villageTiles } from '../world/village';
import { NO_OBJECT, type WorldObject } from '../world/world';
import type { GenerationContext } from './context';

export interface StreamRoute {
  /** The lake tile it runs into. */
  readonly inlet: TilePoint;
  /** Its tiles from the lake up to the spring, the footbridge's among them. */
  readonly tiles: readonly TilePoint[];
  readonly bridge: TilePoint;
  /** The spring's left tile (it is two wide). */
  readonly spring: TilePoint;
}

type Settings = IslandConfig['stream'];

/**
 * Nature on the way makes room for the brook (nothing anyone uses: no seats, no signs), and things
 * lying in the grass you could walk over (a fallen branch).
 */
const MAKES_ROOM: ReadonlySet<ObjectCategory> = new Set([
  'tree',
  'bush',
  'rock',
  'deadwood',
  'flower',
  'grass',
]);

export function makesRoomForBrook(object: WorldObject): boolean {
  const definition = OBJECT_REGISTRY[object.kind];
  const lying = definition.category === 'ground' && !definition.blocksMovement;
  return (MAKES_ROOM.has(definition.category) || lying) && definition.interaction === undefined;
}

const STEPS: readonly TilePoint[] = [
  { x: 0, y: -1 },
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
];
/** East and west: the last stretch runs across (the spring lies across its end). */
const ACROSS: readonly TilePoint[] = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
];

interface Ground {
  /** Brook may lie here (grass or beach, clear, away from the sea, the lake and the dock). */
  readonly brook: (x: number, y: number) => boolean;
  /** The spring may lie here (as brook, but on grass). */
  readonly spring: (x: number, y: number) => boolean;
  readonly path: (x: number, y: number) => boolean;
  /** An open trail tile (nothing standing on it). */
  readonly trail: (x: number, y: number) => boolean;
  readonly lake: (x: number, y: number) => boolean;
}

/** Room left round what people built (tiles all round): there should be room to walk round it. */
const ROOM_ROUND = 1;
const BUILT: ReadonlySet<ObjectCategory> = new Set(['structure', 'building']);

/** 1 on every tile within `room` tiles (square) of something people built. */
export function nearBuilt(context: GenerationContext, room: number): Uint8Array {
  const { size, objects } = context;
  const crowded = new Uint8Array(size.width * size.height);
  for (const object of objects) {
    const definition = OBJECT_REGISTRY[object.kind];
    if (!BUILT.has(definition.category)) continue;
    const { width, height } = definition.footprint;
    for (let y = object.y - room; y < object.y + height + room; y++) {
      for (let x = object.x - room; x < object.x + width + room; x++) {
        if (isInBounds(size, x, y)) crowded[toIndex(size, x, y)] = 1;
      }
    }
  }
  return crowded;
}

function groundOf(context: GenerationContext): Ground {
  const { size, terrain, occupancy, objects, reserved } = context;
  const village = new Set(context.village ? villageTiles(context.village, size) : []);
  const crowded = nearBuilt(context, ROOM_ROUND);
  const terrainAt = (x: number, y: number): number =>
    isInBounds(size, x, y) ? (terrain[toIndex(size, x, y)] ?? 0) : TileId.DeepSea;
  const near = (x: number, y: number, test: (id: number) => boolean, steps: readonly TilePoint[]) =>
    steps.some((d) => test(terrainAt(x + d.x, y + d.y)));
  const clear = (i: number): boolean => {
    const id = occupancy[i] ?? NO_OBJECT;
    const object = id === NO_OBJECT ? undefined : objects[id];
    return !object || makesRoomForBrook(object);
  };
  const land = (x: number, y: number, ids: readonly number[]): boolean => {
    if (!isInBounds(size, x, y)) return false;
    const i = toIndex(size, x, y);
    return (
      ids.includes(terrain[i] ?? 0) &&
      reserved[i] === 0 &&
      crowded[i] === 0 &&
      !village.has(i) &&
      clear(i) &&
      !near(x, y, isSeaTile, EIGHT_DIRECTIONS) &&
      !near(x, y, (id) => id === TileId.Dock, STEPS)
    );
  };
  const path = (x: number, y: number): boolean => terrainAt(x, y) === TileId.Path;
  return {
    brook: (x, y) => land(x, y, [TileId.Grass, TileId.Sand]),
    spring: (x, y) => land(x, y, [TileId.Grass]) && !near(x, y, isLakeTile, STEPS),
    path,
    trail: (x, y) => path(x, y) && occupancy[toIndex(size, x, y)] === NO_OBJECT,
    lake: (x, y) => isLakeTile(terrainAt(x, y)),
  };
}

/**
 * The trees standing in the `rows` in front of something `width` tiles wide from `at` (the
 * spring, the footbridge), whose crowns would hide it.
 */
export function treesHiding(
  context: GenerationContext,
  at: TilePoint,
  width: number,
  rows: number,
): number[] {
  const { size, occupancy, objects } = context;
  const ids = new Set<number>();
  for (let y = at.y + 1; y <= at.y + rows; y++) {
    // (A crown spreads a tile past its trunk either side.)
    for (let x = at.x - 1; x <= at.x + width; x++) {
      if (!isInBounds(size, x, y)) continue;
      const id = occupancy[toIndex(size, x, y)] ?? NO_OBJECT;
      const object = id === NO_OBJECT ? undefined : objects[id];
      if (object && OBJECT_REGISTRY[object.kind].category === 'tree') ids.add(id);
    }
  }
  return [...ids];
}

/** Within `reach` tiles (square) of a dock plank? */
function nearDock(context: GenerationContext, at: TilePoint, reach: number): boolean {
  const { size, terrain } = context;
  for (let dy = -reach; dy <= reach; dy++) {
    for (let dx = -reach; dx <= reach; dx++) {
      const x = at.x + dx;
      const y = at.y + dy;
      if (isInBounds(size, x, y) && terrain[toIndex(size, x, y)] === TileId.Dock) return true;
    }
  }
  return false;
}

/**
 * Walks a straight stretch from `from` in `step`, calling `visit` with the tiles so far after each
 * one that may carry brook (a trail tile may: the bridge). Stops at the first that may not.
 */
function stretch(
  ground: Ground,
  from: TilePoint,
  step: TilePoint,
  most: number,
  visit: (tiles: readonly TilePoint[], bridges: readonly TilePoint[]) => void,
  start: readonly TilePoint[] = [],
  startBridges: readonly TilePoint[] = [],
): void {
  const tiles = [...start];
  const bridges = [...startBridges];
  for (let k = 0; k < most; k++) {
    const at = { x: from.x + step.x * k, y: from.y + step.y * k };
    if (ground.path(at.x, at.y)) {
      // Square across a straight trail, between two tiles of brook (not its first or last).
      const across =
        ground.trail(at.x + step.y, at.y + step.x) && ground.trail(at.x - step.y, at.y - step.x);
      if (!across || !ground.trail(at.x, at.y) || bridges.length > 0 || k === 0) return;
      bridges.push(at);
      tiles.push(at);
      continue;
    } else if (!ground.brook(at.x, at.y)) {
      return;
    }
    // (Only after a tile of brook: a stretch never ends on the bridge.)
    tiles.push(at);
    visit(tiles, bridges);
  }
}

/** Every way a brook could run on this island. */
export function streamRoutes(context: GenerationContext, settings: Settings): StreamRoute[] {
  const ground = groundOf(context);
  const { size } = context;
  const { legTiles, lengthTiles } = settings;
  const routes: StreamRoute[] = [];
  const keep = (
    inlet: TilePoint,
    tiles: readonly TilePoint[],
    bridges: readonly TilePoint[],
    spring: TilePoint,
  ): void => {
    const bridge = bridges[0];
    if (!bridge || tiles.length < lengthTiles.min || tiles.length > lengthTiles.max) return;
    if (!ground.spring(spring.x, spring.y) || !ground.spring(spring.x + 1, spring.y)) return;
    // Only its first tile is beside the lake.
    if (tiles.slice(1).some((t) => STEPS.some((d) => ground.lake(t.x + d.x, t.y + d.y)))) return;
    routes.push({ inlet, tiles: [...tiles], bridge, spring });
  };
  for (let y = 1; y < size.height - 1; y++) {
    for (let x = 1; x < size.width - 1; x++) {
      if (!ground.lake(x, y) || context.occupancy[toIndex(size, x, y)] !== NO_OBJECT) continue;
      const inlet = { x, y };
      if (nearDock(context, inlet, settings.dockClearanceTiles)) continue;
      for (const out of STEPS) {
        const mouth = { x: x + out.x, y: y + out.y };
        if (out.x !== 0) {
          // Running across from the lake: straight to the spring at its end.
          stretch(ground, mouth, out, legTiles.max, (tiles, bridges) => {
            const end = tiles[tiles.length - 1] ?? mouth;
            if (tiles.length < legTiles.min) return;
            keep(inlet, tiles, bridges, { x: out.x > 0 ? end.x + 1 : end.x - 2, y: end.y });
          });
          continue;
        }
        // Running up or down from the lake, then turning across to the spring.
        stretch(ground, mouth, out, legTiles.max + 1, (first, bridges) => {
          if (first.length < legTiles.min + 1) return;
          const corner = first[first.length - 1] ?? mouth;
          for (const side of ACROSS) {
            const next = { x: corner.x + side.x, y: corner.y + side.y };
            stretch(
              ground,
              next,
              side,
              legTiles.max,
              (tiles, all) => {
                if (tiles.length - first.length < legTiles.min) return;
                const end = tiles[tiles.length - 1] ?? corner;
                keep(inlet, tiles, all, { x: side.x > 0 ? end.x + 1 : end.x - 2, y: end.y });
              },
              first,
              bridges,
            );
          }
        });
      }
    }
  }
  return routes;
}
