import { isInBounds, toIndex, type TilePoint } from '@/shared/engine/grid';
import { FLOWER_KINDS, OBJECT_REGISTRY, type ObjectKind } from '../../world/objects';
import { TileId } from '../../world/tiles';
import { getDoorFrontTile, type WorldObject } from '../../world/world';
import type { GenerationContext, GenerationStep } from '../context';
import { addObject, copyObjectLayer, objectLayerWithout } from '../objectLayer';
import { isClear, reachedFromCabin, staysConnected } from '../quietSpots';
import { validateMap } from '../validate';
import { placesOn, playgroundOn, samePlaces } from '../villagePlaces';
import { objectAt, reachesInto } from '../villageWay';
import { WINDMILL_MARGIN } from './placeWindmill';

/** What each house has standing beside it. (A house without anything here still gets its flowers.) */
const OUTSIDE: Partial<Readonly<Record<ObjectKind, ObjectKind>>> = {
  house_bakery: 'bicycle',
  house_thatch: 'flower_barrow',
  house_stone: 'bird_bath',
  house_log: 'watering_can',
  post_office: 'parcel_cart',
  farmhouse: 'milk_churns',
  cabin: 'watering_can',
  inn: 'flower_barrow',
  tea_house: 'big_pot',
};
/** The houses with a garden: not the windmill, nor the lumberjack's cabin out in the forest. */
const GARDENLESS: ReadonlySet<ObjectKind> = new Set<ObjectKind>(['windmill', 'woodcutter_cabin']);
/** Everything the gardens add that is solid (flowers aside). */
export const GARDEN_KINDS: ReadonlySet<ObjectKind> = new Set<ObjectKind>([
  'hedge',
  ...Object.values(OUTSIDE),
]);
/** A tree's crown hides what stands this near behind it (rows), and a tile to either side. */
const CROWN_ROWS = 2;
/** A hedge is at least this long (tiles). */
const SHORTEST_HEDGE = 2;
/** A fence this near before a house is its garden's (rows). */
const FRONT_ROWS = 4;
/** Nothing solid this close before a door (rows). */
const DOORWAY_ROWS = 2;

/** One of a hedge's or a cart's tiles, and what goes there. */
interface Piece extends TilePoint {
  readonly kind: ObjectKind;
}

const tilesOf = ({ kind, x, y }: Piece): TilePoint[] =>
  Array.from({ length: OBJECT_REGISTRY[kind].footprint.width }, (_, i) => ({ x: x + i, y }));

/** Flowers along the foot of a house's front wall, wherever there is grass and nothing else. */
function plantBorders(context: GenerationContext, houses: readonly WorldObject[]) {
  const layer = copyObjectLayer(context);
  for (const house of houses) {
    const door = getDoorFrontTile(house);
    for (let i = 0; i < OBJECT_REGISTRY[house.kind].footprint.width; i++) {
      const [x, y] = [house.x + i, door.y];
      if (x === door.x || !isInBounds(context.size, x, y)) continue;
      const tile = toIndex(context.size, x, y);
      const bare = layer.occupancy[tile] === -1 && context.terrain[tile] === TileId.Grass;
      if (bare) {
        addObject(layer, FLOWER_KINDS[(x + house.y) % FLOWER_KINDS.length] ?? 'flower_red', x, y);
      }
    }
  }
  return { ...context, objects: layer.objects, occupancy: layer.occupancy };
}

/**
 * The gardens: flowers along the front of the houses, clipped hedges down their sides, and beside each
 * something of whoever lives there (the baker's bicycle, the postman's cart). Comes last and takes
 * no randomness, so nothing else moves; a hedge or a cart that would change where anyone in the village
 * goes, take from the field the kids play in, or close a way, isn't put there.
 */
export const dressGardens: GenerationStep = (context) => {
  const { cabin, village, size, terrain, config } = context;
  if (!cabin || !village) return context;
  const spawn = getDoorFrontTile(cabin);
  const places = placesOn(context, spawn);
  if (!places) return context;
  const issues = (island: GenerationContext): string[] =>
    validateMap({ ...island, spawn }, config.validation).map((found) => found.code);
  const before = new Set(issues(context));
  const playground = playgroundOn(context, spawn);
  const houses = context.objects.filter(
    (o) => OBJECT_REGISTRY[o.kind].category === 'building' && !GARDENLESS.has(o.kind),
  );
  let island = plantBorders(context, houses);

  const doorways = new Set<number>();
  for (const object of context.objects) {
    if (!OBJECT_REGISTRY[object.kind].door) continue;
    const { x, y } = getDoorFrontTile(object);
    for (let dy = 0; dy < DOORWAY_ROWS; dy++) doorways.add(toIndex(size, x, y + dy));
  }
  const keepClear = new Set<number>();
  const clear = (left: number, top: number, right: number, bottom: number): void => {
    for (let y = top; y <= bottom; y++) {
      for (let x = left; x <= right; x++) {
        if (isInBounds(size, x, y)) keepClear.add(toIndex(size, x, y));
      }
    }
  };
  for (const { kind, x, y } of context.objects) {
    const { category, footprint } = OBJECT_REGISTRY[kind];
    const [right, bottom] = [x + footprint.width - 1, y + footprint.height - 1];
    if (category === 'tree') clear(x - 1, y - CROWN_ROWS, right + 1, bottom);
    if (kind === 'windmill') {
      const m = WINDMILL_MARGIN;
      clear(x - m.left, y - m.top, right + m.right, bottom + m.bottom);
    }
  }
  const free = ({ x, y }: TilePoint): boolean => {
    if (!isInBounds(size, x, y)) return false;
    const i = toIndex(size, x, y);
    return (
      terrain[i] === TileId.Grass && !doorways.has(i) && !keepClear.has(i) && isClear(island, i)
    );
  };
  const reached = reachedFromCabin(island);
  const closed = new Set<number>();

  /** Puts them there if there is room and nobody is the worse for it. */
  const place = (pieces: readonly Piece[]): boolean => {
    const tiles = pieces.flatMap(tilesOf);
    if (!tiles.every(free)) return false;
    const own = tiles.map(({ x, y }) => toIndex(size, x, y));
    if (!staysConnected(island, reached, new Set([...closed, ...own]))) return false;
    const layer = objectLayerWithout(island, (o) =>
      tiles.some(({ x, y }) => reachesInto(o, x, y, x, y)),
    );
    for (const { kind, x, y } of pieces) addObject(layer, kind, x, y);
    const next = { ...island, objects: layer.objects, occupancy: layer.occupancy };
    const after = placesOn(next, spawn);
    if (!after || !samePlaces(places, after)) return false;
    if (playgroundOn(next, spawn) !== playground) return false;
    island = next;
    for (const i of own) closed.add(i);
    return true;
  };

  /** A hedge over the first free stretch of these tiles, a little shorter if need be. */
  const hedgeAlong = (tiles: readonly TilePoint[], least = SHORTEST_HEDGE): void => {
    const start = tiles.findIndex(free);
    if (start < 0) return;
    const length = tiles.slice(start).findIndex((tile) => !free(tile));
    const run = tiles.slice(start, length < 0 ? undefined : start + length);
    for (let most = run.length; most >= least; most--) {
      if (place(run.slice(0, most).map((tile) => ({ ...tile, kind: 'hedge' })))) return;
    }
  };

  const isHedge = (x: number, y: number): boolean => objectAt(island, x, y)?.kind === 'hedge';

  for (const house of houses) {
    const { width, height } = OBJECT_REGISTRY[house.kind].footprint;
    const foot = house.y + height - 1;
    const sides = [house.x + width, house.x - 1] as const;
    const thing = OUTSIDE[house.kind];
    if (thing) {
      const reach = OBJECT_REGISTRY[thing].footprint.width;
      const spots = [foot, foot + 1, foot - 1].flatMap((y) => [
        { kind: thing, x: house.x + width, y },
        { kind: thing, x: house.x - reach, y },
      ]);
      spots.some((spot) => place([spot]));
    }
    const door = getDoorFrontTile(house).x;
    // (A picket fence has its own corners.)
    const fenced = context.objects.some(
      ({ kind, x, y }) =>
        kind === 'fence' &&
        y > foot &&
        y <= foot + FRONT_ROWS &&
        x >= house.x &&
        x < house.x + width,
    );
    for (const x of sides) {
      // From the front corner back, as far as there is room.
      const corner = foot + (fenced ? 1 : 2);
      hedgeAlong(Array.from({ length: corner - house.y + 1 }, (_, i) => ({ x, y: corner - i })));
      if (fenced || !isHedge(x, corner)) continue;
      // And round the corner along the front, up to the way to the door.
      const inwards = x < door ? 1 : -1;
      const front = Array.from({ length: Math.abs(door - x) - 2 }, (_, i) => ({
        x: x + inwards * (i + 1),
        y: corner,
      }));
      hedgeAlong(front, 1);
    }
  }
  return issues(island).every((code) => before.has(code)) ? island : context;
};
