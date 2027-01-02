import { toIndex } from '@/shared/engine/grid';
import type { ObjectKind } from '../../world/objects';
import { isWalkableTile, TileId } from '../../world/tiles';
import type { GenerationContext, GenerationStep } from '../context';
import { addObject, objectLayerWithout } from '../objectLayer';
import { isClear, reachedFromCabin, staysConnected } from '../quietSpots';

interface Place {
  readonly kind: ObjectKind;
  /** Tiles from the fire ring's top-left (see placeCampfire.ts). */
  readonly x: number;
  readonly y: number;
}

/** The seats already round the fire, with the lumberjack's stump. */
const FIRST_SEATS = 7;

/**
 * Where more seats can go, best first: a second ring round the first, every one of them facing the
 * fire, with a lane left open behind the stools. Where the sea or the trees take a side, further back.
 */
const PLACES: readonly Place[] = [
  { kind: 'log_stool_right', x: -3, y: -1 },
  { kind: 'log_stool_left', x: 4, y: -1 },
  { kind: 'stump_seat_right', x: -3, y: 1 },
  { kind: 'stump_seat_left', x: 4, y: 1 },
  { kind: 'stump_seat_up', x: 0, y: 2 },
  { kind: 'stump_seat_up', x: 1, y: 2 },
  { kind: 'stump_seat_up', x: -1, y: 3 },
  { kind: 'stump_seat_up', x: 2, y: 3 },
  { kind: 'log_bench', x: -3, y: -3 },
  { kind: 'log_bench', x: 3, y: -3 },
  { kind: 'log_bench', x: 0, y: -4 },
  { kind: 'stump_seat_right', x: -3, y: 3 },
  { kind: 'stump_seat_left', x: 4, y: 3 },
  { kind: 'log_stool_right', x: -5, y: 0 },
  { kind: 'log_stool_left', x: 6, y: 0 },
  { kind: 'stump_seat_right', x: -5, y: 2 },
  { kind: 'stump_seat_left', x: 6, y: 2 },
  { kind: 'stump_seat_up', x: 0, y: 5 },
  { kind: 'stump_seat_up', x: 2, y: 5 },
];

const widthOf = (kind: ObjectKind): number => (kind === 'log_bench' ? 2 : 1);

/** The tiles a seat takes, and the ones below it where people stand before they sit down. */
const seatTiles = ({ kind, x, y }: Place, dy = 0): [number, number][] =>
  Array.from({ length: widthOf(kind) }, (_, i) => [x + i, y + dy]);

const isSeat = (kind: ObjectKind): boolean => /^(log_bench|log_stool_|stump_seat_)/.test(kind);

/**
 * More seats round the beach campfire, so the whole village can sit there and you as well
 * (`campfire.seats`). It only adds them: nothing else moves, and what grows wild makes way.
 */
export const addCampfireSeats: GenerationStep = (start) => {
  const fire = start.objects.find((o) => o.kind === 'campfire');
  if (!fire) return start;
  let context: GenerationContext = start;
  let seats = FIRST_SEATS;
  for (const offset of PLACES) {
    if (seats >= start.config.campfire.seats) break;
    const place = { ...offset, x: fire.x + offset.x, y: fire.y + offset.y };
    if (!fits(context, place)) continue;
    const taken = new Set(seatTiles(place).map(([x, y]) => toIndex(start.size, x, y)));
    const layer = objectLayerWithout(context, (o) => taken.has(toIndex(start.size, o.x, o.y)));
    addObject(layer, place.kind, place.x, place.y);
    context = { ...context, objects: layer.objects, occupancy: layer.occupancy };
    seats += widthOf(place.kind);
  }
  return context;
};

function fits(context: GenerationContext, place: Place): boolean {
  const { size, terrain, objects } = context;
  const reached = reachedFromCabin(context);
  const open = ([x, y]: readonly [number, number]): boolean => {
    if (x < 0 || y < 0 || x >= size.width || y >= size.height) return false;
    const i = toIndex(size, x, y);
    const tile = terrain[i] ?? 0;
    return isWalkableTile(tile) && tile !== TileId.Dock && reached[i] === 1 && isClear(context, i);
  };
  const tiles = seatTiles(place);
  if (!tiles.every(open) || !seatTiles(place, 1).every(open)) return false;
  // Trails stay free, and so does the ground before the seats already there.
  const closed = new Set(tiles.map(([x, y]) => toIndex(size, x, y)));
  if ([...closed].some((i) => terrain[i] === TileId.Path)) return false;
  const stoodOn = objects.some(
    (o) => isSeat(o.kind) && seatTiles(o, 1).some(([x, y]) => closed.has(toIndex(size, x, y))),
  );
  return !stoodOn && staysConnected(context, reached, closed);
}
