// The little stone lanterns along the village paths, and along the way to your cottage: right at the
// path's edge, now on one side and now on the other, off the doorsteps and what goes on on the grass
// (`keepOff`), the other lamps and the wide paving round the well. Worked out from the world as it
// is, the same every visit, so the map file knows nothing of them. They stand on the corners between
// tiles: villagers and animals walk from the middle of one tile to the next, so none ever walks
// through one, and nobody's way changes. Only you, who walk anywhere, bump into them.
import {
  CARDINAL_DIRECTIONS,
  forEachNeighbor,
  isInBounds,
  toIndex,
  toPoint,
  type TilePoint,
} from '@/shared/engine/grid';
import type { IslandConfig } from '../config';
import { OBJECT_REGISTRY } from '../world/objects';
import { TileId } from '../world/tiles';
import { villageTiles } from '../world/village';
import { getDoorFrontTile, type World } from '../world/world';
import type { Spot } from './bodies';

export type PathLanternSettings = IslandConfig['pathLanterns'];

export interface PathLantern {
  /** The corner it stands on: the top left one of this tile. */
  readonly corner: TilePoint;
  /** The two grass tiles beside the path that share the corner. */
  readonly grass: readonly TilePoint[];
  /** On the near side of a path that runs across: a little further down, off the path. */
  readonly below: boolean;
}

/** How much further down (px): still clear of anyone walking along the middle of the grass there. */
const BELOW_PX = 3;

/** Trees and roofs rise over this many rows behind them. */
const RISES_OVER_ROWS = 2;
/** What lights the paths already. */
const OTHER_LAMPS: ReadonlySet<string> = new Set(['lamp_post', 'stone_lantern', 'arch_top']);
/** Its solid foot (map pixels): narrow enough to pass on either side along the middle of the tiles. */
export const LANTERN_BODY = { width: 6, height: 4 } as const;

const isPath = (world: World, x: number, y: number): boolean =>
  isInBounds(world, x, y) && world.terrain[toIndex(world, x, y)] === TileId.Path;

/** Each path tile's step back towards `from`, along the paths. */
function alongPaths(world: World, from: number): Map<number, number | null> {
  const back = new Map<number, number | null>([[from, null]]);
  for (const tile of back.keys()) {
    forEachNeighbor(world, tile, CARDINAL_DIRECTIONS, (next) => {
      if (!back.has(next) && world.terrain[next] === TileId.Path) back.set(next, tile);
    });
  }
  return back;
}

/** The path tiles to light: the village's, and the way from there to the cottage's door. */
function litPaths(world: World): Set<number> {
  if (!world.village) return new Set();
  const lit = new Set(
    villageTiles(world.village, world).filter((tile) => world.terrain[tile] === TileId.Path),
  );
  if (world.cabin) {
    const door = getDoorFrontTile(world.cabin);
    const back = alongPaths(world, toIndex(world, door.x, door.y));
    // (The first village tile met is the nearest one.)
    let step = [...back.keys()].find((tile) => lit.has(tile)) ?? null;
    while (step !== null) {
      if (world.terrain[step] === TileId.Path) lit.add(step);
      step = back.get(step) ?? null;
    }
  }
  return lit;
}

/** The tiles that trees and buildings rise in front of. */
function hiddenTiles(world: World): Set<number> {
  const hidden = new Set<number>();
  for (const { kind, x, y } of world.objects) {
    const { category, footprint } = OBJECT_REGISTRY[kind];
    if (category !== 'tree' && category !== 'building') continue;
    for (let ty = y - RISES_OVER_ROWS; ty < y; ty++) {
      for (let tx = x - 1; tx <= x + footprint.width; tx++) {
        if (isInBounds(world, tx, ty)) hidden.add(toIndex(world, tx, ty));
      }
    }
  }
  return hidden;
}

const apart = (a: TilePoint, b: TilePoint): number =>
  Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

/** Part of a wide paving (a 2×2 of path), not of a path. */
function isPaved(world: World, x: number, y: number): boolean {
  return [-1, 1].some((dx) =>
    [-1, 1].some(
      (dy) => isPath(world, x + dx, y) && isPath(world, x, y + dy) && isPath(world, x + dx, y + dy),
    ),
  );
}

/** The corners beside a straight stretch of path at this tile, with the grass there. */
function cornersBeside(world: World, x: number, y: number): PathLantern[] {
  const beside: PathLantern[] = [];
  if (isPath(world, x, y + 1)) {
    for (const [corner, side] of [
      [x, x - 1],
      [x + 1, x + 1],
    ] as const) {
      const grass = [
        { x: side, y },
        { x: side, y: y + 1 },
      ];
      beside.push({ corner: { x: corner, y: y + 1 }, grass, below: false });
    }
  }
  if (isPath(world, x + 1, y)) {
    for (const [corner, side] of [
      [y, y - 1],
      [y + 1, y + 1],
    ] as const) {
      const grass = [
        { x, y: side },
        { x: x + 1, y: side },
      ];
      beside.push({ corner: { x: x + 1, y: corner }, grass, below: side > y });
    }
  }
  return beside;
}

export function pathLanterns(
  world: World,
  keepOff: ReadonlySet<number>,
  settings: PathLanternSettings,
): PathLantern[] {
  const paths = litPaths(world);
  const [first] = paths;
  if (first === undefined) return [];
  const hidden = hiddenTiles(world);
  const lamps = world.objects.filter((object) => OTHER_LAMPS.has(object.kind));
  const lanterns: PathLantern[] = [];

  const isOpenGrass = ({ x, y }: TilePoint): boolean => {
    if (!isInBounds(world, x, y)) return false;
    const tile = toIndex(world, x, y);
    return world.terrain[tile] === TileId.Grass && world.blocked[tile] === 0 && !keepOff.has(tile);
  };
  // (It rises over the row above its corner; below a path, its foot is in the row under it.)
  const inView = ({ corner, grass, below }: PathLantern): boolean =>
    grass.every(({ x, y }) => (!below && y >= corner.y) || !hidden.has(toIndex(world, x, y)));
  const fits = (lantern: PathLantern): boolean => {
    const { corner, grass } = lantern;
    return (
      grass.every(isOpenGrass) &&
      inView(lantern) &&
      lamps.every((lamp) => apart(lamp, corner) >= settings.fromLamps) &&
      lanterns.every((other) => apart(other.corner, corner) >= settings.spacing)
    );
  };

  // Along the paths from one end, so they come at an even pace.
  for (const tile of alongPaths(world, first).keys()) {
    const { x, y } = toPoint(world, tile);
    if (!paths.has(tile) || isPaved(world, x, y)) continue;
    const corners = cornersBeside(world, x, y);
    // (By turns on one side and the other.)
    if (lanterns.length % 2 === 1) corners.reverse();
    const lantern = corners.find(fits);
    if (lantern) lanterns.push(lantern);
  }
  return lanterns;
}

/** Where a lantern's foot is (map pixels). */
export function lanternFoot({ corner, below }: PathLantern, tileSizePx: number): Spot {
  return { x: corner.x * tileSizePx, y: corner.y * tileSizePx + (below ? BELOW_PX : 0) };
}
