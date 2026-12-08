import { isInBounds, toIndex, type TilePoint } from '@/shared/engine/grid';
import { MARKET_LINE_LENGTH } from '../../systems/market';
import { OBJECT_REGISTRY } from '../../world/objects';
import { TileId } from '../../world/tiles';
import { villageTiles, wanderTiles } from '../../world/village';
import { getDoorFrontTile, NO_OBJECT, type WorldObject } from '../../world/world';
import { createStepRng, type GenerationContext, type GenerationStep } from '../context';
import { addObject, objectLayerWithout } from '../objectLayer';
import { makesWay, reachedFromCabin, staysConnected } from '../quietSpots';
import { validateMap } from '../validate';

const { width: WIDE, height: DEEP } = OBJECT_REGISTRY.notice_board.footprint;
/** A spot whose front is on a path (people read it on their way past) counts this much nearer. */
const ON_PATH_WORTH = 1.5;
/** Picks at random among this many of the best spots. */
const CHOICES = 3;
/**
 * Nothing solid this close all round (tiles): one keeps it off doors, benches and the well; two
 * also leave no squeeze one tile wide beside it for the villagers to jam in (preferred).
 */
const ROOM_TILES = 2;
const LEAST_ROOM_TILES = 1;
/** Spots tried in each round (the rest are hardly worse, just slower to check). */
const MOST_TRIES = 12;

/** One round of the search: how far from the well (or the gate), on which side of the fence. */
interface Round {
  readonly reach: number;
  readonly outside: boolean;
  readonly room: number;
}

interface BoardSpot {
  readonly x: number;
  readonly y: number;
  readonly score: number;
}

/** The tiles in front of the market stall where shoppers queue (kept clear). */
function marketLine(context: GenerationContext): Set<number> {
  const line = new Set<number>();
  const stall = context.objects.find((o) => o.kind === 'market_stall');
  if (!stall) return line;
  const { width, height } = OBJECT_REGISTRY.market_stall.footprint;
  for (let dy = 0; dy <= MARKET_LINE_LENGTH; dy++) {
    for (let dx = 0; dx < width; dx++) {
      const x = stall.x + dx;
      const y = stall.y + height + dy;
      if (isInBounds(context.size, x, y)) line.add(toIndex(context.size, x, y));
    }
  }
  return line;
}

/**
 * Columns either side of the well and rows behind and before it: kept clear, so the board neither
 * hides the well nor stands behind its roof and the lights strung over the plaza.
 */
const WELL_SIDE_TILES = 2;
const WELL_BEHIND_ROWS = 3;
const WELL_BEFORE_ROWS = 3;

function beforeOrBehindWell(well: WorldObject, x: number, y: number): boolean {
  const { width } = OBJECT_REGISTRY.well.footprint;
  return (
    x >= well.x - WELL_SIDE_TILES &&
    x < well.x + width + WELL_SIDE_TILES &&
    y >= well.y - WELL_BEHIND_ROWS &&
    y <= well.y + WELL_BEFORE_ROWS
  );
}

/**
 * Where the board may stand, best first: on grass where villagers walk (inside the village, or
 * near the gate when `outside`), with room all round (see ROOM_TILES; the tiles right round it
 * on the same side of the fence), off the market queue, its front open and reached from the cottage.
 */
function boardSpots(
  context: GenerationContext,
  well: WorldObject,
  gate: TilePoint,
  { reach, outside, room }: Round,
): BoardSpot[] {
  const { size, terrain, objects, occupancy, reserved, village } = context;
  if (!village) return [];
  const inside = new Set(villageTiles(village, size));
  const walked = new Set(wanderTiles({ objects, width: size.width, height: size.height, village }));
  const queue = marketLine(context);
  const reached = reachedFromCabin(context);
  const blocking = (i: number): boolean => {
    const object = objects[occupancy[i] ?? NO_OBJECT];
    return object !== undefined && OBJECT_REGISTRY[object.kind].blocksMovement;
  };
  const free = (i: number): boolean => {
    const object = objects[occupancy[i] ?? NO_OBJECT];
    return !object || makesWay(object);
  };
  const wellMiddle = { x: well.x + 1, y: well.y };
  const spots: BoardSpot[] = [];
  for (let y = room; y + DEEP + room <= size.height; y++) {
    for (let x = room; x + WIDE + room <= size.width; x++) {
      const anchor = outside ? gate : wellMiddle;
      const far = Math.max(
        Math.max(0, anchor.x - (x + WIDE - 1), x - anchor.x),
        Math.max(0, anchor.y - (y + DEEP - 1), y - anchor.y),
      );
      if (far > reach) continue;
      let ok = true;
      for (let dy = -room; ok && dy < DEEP + room; dy++) {
        for (let dx = -room; dx < WIDE + room; dx++) {
          const i = toIndex(size, x + dx, y + dy);
          const own = dx >= 0 && dx < WIDE && dy >= 0 && dy < DEEP;
          const near = dx >= -1 && dx <= WIDE && dy >= -1 && dy <= DEEP;
          const allowed =
            !near ||
            (outside
              ? !inside.has(i) && reserved[i] !== 1
              : inside.has(i) && (!own || walked.has(i)));
          // (Right round it, nothing standing at all, walk-through or not: no washing line or
          // garland before it.)
          const clear = near ? free(i) : !blocking(i);
          if (!allowed || !clear || (own && terrain[i] !== TileId.Grass)) {
            ok = false;
            break;
          }
          if (own && (queue.has(i) || beforeOrBehindWell(well, x + dx, y + dy))) ok = false;
        }
      }
      if (!ok) continue;
      const front = Array.from({ length: WIDE }, (_, dx) => toIndex(size, x + dx, y + DEEP));
      // (Read from where people walk: not from the strip behind a house, as if on its roof.)
      const readable = (i: number): boolean => reached[i] === 1 && (outside || walked.has(i));
      if (!front.some(readable)) continue;
      const onPath = front.some((i) => terrain[i] === TileId.Path);
      spots.push({ x, y, score: far - (onPath ? ON_PATH_WORTH : 0) });
    }
  }
  return spots.sort((a, b) => a.score - b.score);
}

/** The island with the board on a spot (flowers and tufts there make way). */
function withBoard(context: GenerationContext, spot: BoardSpot): GenerationContext {
  const covers = (o: WorldObject): boolean =>
    o.x >= spot.x && o.x < spot.x + WIDE && o.y >= spot.y && o.y < spot.y + DEEP;
  const layer = objectLayerWithout(context, (o) => makesWay(o) && covers(o));
  addObject(layer, 'notice_board', spot.x, spot.y);
  return { ...context, objects: layer.objects, occupancy: layer.occupancy };
}

/**
 * The village notice board, by the plaza: near the well, its front on a path if it can be, with
 * room all round (less if need be). Failing that anywhere in the village, then outside the gate. Only
 * taken if nobody is cut off and the island stays as valid as it was. Comes after everything but
 * the windmill and the spawn, so nothing else moves.
 */
export const placeNoticeBoard: GenerationStep = (context) => {
  const well = context.objects.find((o) => o.kind === 'well');
  if (!context.village || !context.cabin || !well) return context;
  const { gate } = context.village;
  const { nearWellTiles } = context.config.noticeBoard;
  const spawn = getDoorFrontTile(context.cabin);
  const issues = (island: GenerationContext): string[] =>
    validateMap({ ...island, spawn }, island.config.validation).map((found) => found.code);
  const before = new Set(issues(context));
  const reached = reachedFromCabin(context);
  const rng = createStepRng(context, 'placeNoticeBoard');
  const near = nearWellTiles;
  const rounds: readonly Round[] = [
    { reach: near, outside: false, room: ROOM_TILES },
    { reach: near, outside: false, room: LEAST_ROOM_TILES },
    { reach: Infinity, outside: false, room: ROOM_TILES },
    { reach: Infinity, outside: false, room: LEAST_ROOM_TILES },
    { reach: near, outside: true, room: LEAST_ROOM_TILES },
  ];
  const connected = (s: BoardSpot): boolean => {
    const tiles = new Set<number>();
    for (let dy = 0; dy < DEEP; dy++) {
      for (let dx = 0; dx < WIDE; dx++) tiles.add(toIndex(context.size, s.x + dx, s.y + dy));
    }
    return staysConnected(context, reached, tiles);
  };
  for (const round of rounds) {
    // (Best first; only as many checked as may be tried: each check walks the whole island.)
    const spots: BoardSpot[] = [];
    for (const spot of boardSpots(context, well, gate, round)) {
      if (spots.length >= MOST_TRIES) break;
      if (connected(spot)) spots.push(spot);
    }
    if (spots.length === 0) continue;
    const first = rng.pick(spots.slice(0, CHOICES));
    for (const spot of [first, ...spots.filter((s) => s !== first)]) {
      const next = withBoard(context, spot);
      if (issues(next).every((code) => before.has(code))) return next;
    }
  }
  return context;
};
