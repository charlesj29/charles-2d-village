// The brook's invariants (see carveStream.ts), part of `validateMap`. An island needn't have a
// brook; if it has one, it runs in one unbroken line from its spring to the lake, never on a trail
// except under its footbridge (which carries a trail straight across), never beside the sea (the
// lake must never join it), and never cuts any land off from the rest of the island.
import {
  EIGHT_DIRECTIONS,
  floodFill,
  forEachNeighbor,
  toIndex,
  type GridSize,
  type TilePoint,
} from '@/shared/engine/grid';
import { computeBlockedMask } from '../world/collision';
import { OBJECT_REGISTRY, type ObjectKind } from '../world/objects';
import { isLakeTile, isSeaTile, TileId } from '../world/tiles';
import type { WorldObject } from '../world/world';

export type StreamIssueCode =
  'stream-broken' | 'stream-on-trail' | 'stream-touches-sea' | 'stream-cuts-off-land';

export interface StreamIssue {
  readonly code: StreamIssueCode;
  readonly message: string;
}

export interface StreamMap {
  readonly size: GridSize;
  readonly terrain: Uint8Array;
  readonly objects: readonly WorldObject[];
  readonly spawn: TilePoint | null;
}

const PIECES: ReadonlySet<ObjectKind> = new Set([
  'brook',
  'brook_inlet',
  'brook_spring',
  'footbridge',
]);
const SIDES: readonly TilePoint[] = [
  { x: 0, y: -1 },
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
];

const issue = (code: StreamIssueCode, message: string): StreamIssue => ({ code, message });

/** The tile index of every piece of brook, with the object it belongs to. */
function pieceTiles(map: StreamMap): Map<number, WorldObject> {
  const tiles = new Map<number, WorldObject>();
  for (const object of map.objects) {
    if (!PIECES.has(object.kind)) continue;
    const { width, height } = OBJECT_REGISTRY[object.kind].footprint;
    for (let dy = 0; dy < height; dy++) {
      for (let dx = 0; dx < width; dx++) {
        tiles.set(toIndex(map.size, object.x + dx, object.y + dy), object);
      }
    }
  }
  return tiles;
}

/** The sides of an object (tile by tile round its footprint) with another piece of brook. */
function linkedSides(map: StreamMap, tiles: Map<number, WorldObject>, of: WorldObject): number[] {
  const { width, height } = OBJECT_REGISTRY[of.kind].footprint;
  const sides: number[] = [];
  for (let dy = 0; dy < height; dy++) {
    for (let dx = 0; dx < width; dx++) {
      SIDES.forEach((side, s) => {
        const x = of.x + dx + side.x;
        const y = of.y + dy + side.y;
        const inside = x >= of.x && x < of.x + width && y >= of.y && y < of.y + height;
        if (!inside && tiles.has(toIndex(map.size, x, y))) sides.push(s);
      });
    }
  }
  return sides;
}

function checkUnbroken(map: StreamMap, tiles: Map<number, WorldObject>): StreamIssue | null {
  const objects = [...new Set(tiles.values())];
  const count = (kind: ObjectKind): number => objects.filter((o) => o.kind === kind).length;
  if (count('brook_spring') !== 1 || count('brook_inlet') !== 1) {
    return issue('stream-broken', 'The brook needs one spring and one way into the lake');
  }
  for (const object of objects) {
    const sides = linkedSides(map, tiles, object);
    const ends = object.kind === 'brook_spring' || object.kind === 'brook_inlet';
    const straight =
      object.kind !== 'footbridge' || Math.abs((sides[0] ?? 0) - (sides[1] ?? 0)) === 2;
    if (sides.length !== (ends ? 1 : 2) || !straight) {
      return issue(
        'stream-broken',
        `The brook is broken at (${String(object.x)}, ${String(object.y)})`,
      );
    }
    const ground = map.terrain[toIndex(map.size, object.x, object.y)] ?? 0;
    if (object.kind === 'brook_inlet' && !isLakeTile(ground)) {
      return issue('stream-broken', 'The brook does not reach the lake');
    }
  }
  const start = [...tiles.keys()][0] ?? 0;
  const reached = floodFill(map.size, [start], (i) => tiles.has(i));
  return [...tiles.keys()].every((i) => reached[i] === 1)
    ? null
    : issue('stream-broken', 'The brook is in pieces');
}

function checkTrails(map: StreamMap, tiles: Map<number, WorldObject>): StreamIssue | null {
  const at = (x: number, y: number): number => map.terrain[toIndex(map.size, x, y)] ?? 0;
  const objects = [...new Set(tiles.values())];
  for (const object of objects) {
    const ground = at(object.x, object.y);
    if (object.kind === 'brook' && ground !== TileId.Grass && ground !== TileId.Sand) {
      return issue(
        'stream-on-trail',
        `The brook lies across a trail at (${String(object.x)}, ${String(object.y)})`,
      );
    }
    if (object.kind !== 'footbridge') continue;
    // The trail runs on across the bridge, square to the brook.
    const brookAcross = tiles.has(toIndex(map.size, object.x - 1, object.y));
    const [a, b] = brookAcross
      ? [
          [0, -1],
          [0, 1],
        ]
      : [
          [-1, 0],
          [1, 0],
        ];
    const carries =
      ground === TileId.Path &&
      at(object.x + (a?.[0] ?? 0), object.y + (a?.[1] ?? 0)) === TileId.Path &&
      at(object.x + (b?.[0] ?? 0), object.y + (b?.[1] ?? 0)) === TileId.Path;
    if (!carries) return issue('stream-on-trail', 'The footbridge does not carry a trail across');
  }
  return objects.some((o) => o.kind === 'footbridge')
    ? null
    : issue('stream-on-trail', 'No trail crosses the brook');
}

function checkSea(map: StreamMap, tiles: Map<number, WorldObject>): StreamIssue | null {
  for (const i of tiles.keys()) {
    let sea = false;
    forEachNeighbor(map.size, i, EIGHT_DIRECTIONS, (n) => {
      sea ||= isSeaTile(map.terrain[n] ?? 0);
    });
    if (sea) return issue('stream-touches-sea', 'The brook runs beside the sea');
  }
  return null;
}

/**
 * A place beside the brook you could stand on but can't walk to from the cottage (you would have
 * to cross the water), or null if there is none.
 */
export function cutOffBesideStream(map: StreamMap): TilePoint | null {
  const tiles = pieceTiles(map);
  if (tiles.size === 0 || !map.spawn) return null;
  const blocked = computeBlockedMask(map.size, map.terrain, map.objects);
  const reached = floodFill(
    map.size,
    [toIndex(map.size, map.spawn.x, map.spawn.y)],
    (i) => blocked[i] === 0,
  );
  for (const i of tiles.keys()) {
    let stranded = -1;
    forEachNeighbor(map.size, i, SIDES, (n) => {
      if (blocked[n] === 0 && reached[n] !== 1) stranded = n;
    });
    if (stranded !== -1) {
      return { x: stranded % map.size.width, y: Math.floor(stranded / map.size.width) };
    }
  }
  return null;
}

/** Everywhere you could stand beside the brook can still be walked to from the cottage. */
function checkCutOff(map: StreamMap): StreamIssue | null {
  const stranded = cutOffBesideStream(map);
  return stranded
    ? issue(
        'stream-cuts-off-land',
        `The brook cuts off (${String(stranded.x)}, ${String(stranded.y)})`,
      )
    : null;
}

/** Every brook invariant the map breaks (none without a brook). */
export function streamIssues(map: StreamMap): StreamIssue[] {
  const tiles = pieceTiles(map);
  if (tiles.size === 0) return [];
  return [checkUnbroken, checkTrails, checkSea, checkCutOff]
    .map((check) => check(map, tiles))
    .filter((found) => found !== null);
}
