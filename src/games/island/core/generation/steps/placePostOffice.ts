import { distanceField, EIGHT_DIRECTIONS, toIndex } from '@/shared/engine/grid';
import { OBJECT_REGISTRY } from '../../world/objects';
import { isWalkableTile, TileId } from '../../world/tiles';
import { villageTiles } from '../../world/village';
import { NO_OBJECT, type WorldObject } from '../../world/world';
import { createStepRng, type GenerationContext, type GenerationStep } from '../context';
import { addObject, objectLayerWithout } from '../objectLayer';
import { clearsForGlade, makesWay, reachedFromCabin, staysConnected } from '../quietSpots';

const HOUSE = OBJECT_REGISTRY.post_office.footprint;
/**
 * A clear walkway round it: one tile on every side, two behind (its roof rises over them) and
 * three in front (trees there would stand before its door). It may lie on sand or a path, or
 * reach to the village: only nature outside ever makes way.
 */
export const POST_OFFICE_MARGIN = { left: 1, right: 1, top: 2, bottom: 3 } as const;
const AREA = {
  width: HOUSE.width + POST_OFFICE_MARGIN.left + POST_OFFICE_MARGIN.right,
  height: HOUSE.height + POST_OFFICE_MARGIN.top + POST_OFFICE_MARGIN.bottom,
} as const;
/** Each tree, bush or rock it would clear counts like this many tiles further from the village. */
const CLEARING_COST = 1.5;
/** Each tile from the nearest trail costs this much (people should come by). */
const TRAIL_COST = 0.4;
/** Closer than this to something else built (the lookout, say) looks crowded: each tile costs this. */
const ROOM = 6;
const CROWDED_COST = 2;
/** Only this many of the best spots are checked for cutting anyone off; a few are picked from. */
const CONNECTED_CHECKS = 40;
const BEST_CHOICES = 3;

interface Spot {
  readonly x: number;
  readonly y: number;
  readonly score: number;
}

function findSpots(context: GenerationContext, homesGap: number, reach: number): Spot[] {
  const { size, terrain, occupancy, objects, reserved, village } = context;
  const inVillage = new Set(village ? villageTiles(village, size) : []);
  const fromVillage = distanceField(size, (i) => inVillage.has(i), EIGHT_DIRECTIONS);
  const fromTrail = distanceField(size, (i) => terrain[i] === TileId.Path, EIGHT_DIRECTIONS);
  const homes = new Set<number>();
  for (const o of objects) {
    if (o.kind !== 'cabin' && o.kind !== 'studio') continue;
    const { footprint } = OBJECT_REGISTRY[o.kind];
    for (let dy = 0; dy < footprint.height; dy++) {
      for (let dx = 0; dx < footprint.width; dx++) homes.add(toIndex(size, o.x + dx, o.y + dy));
    }
  }
  const built = (i: number): boolean => {
    const id = occupancy[i] ?? NO_OBJECT;
    const object = id === NO_OBJECT ? undefined : objects[id];
    return object !== undefined && !clearsForGlade(object) && !inVillage.has(i);
  };
  const fromBuilt = distanceField(size, built, EIGHT_DIRECTIONS);
  const fromHomes = distanceField(size, (i) => homes.has(i), EIGHT_DIRECTIONS);
  /** 0: free; 1: nature that would be cleared; -1: something built. */
  const clearing = (i: number): number => {
    const id = occupancy[i] ?? NO_OBJECT;
    const object = id === NO_OBJECT ? undefined : objects[id];
    if (!object) return 0;
    if (!clearsForGlade(object)) return -1;
    return OBJECT_REGISTRY[object.kind].blocksMovement ? 1 : 0;
  };
  const spots: Spot[] = [];
  for (let top = 0; top + AREA.height <= size.height; top++) {
    for (let left = 0; left + AREA.width <= size.width; left++) {
      let ok = true;
      let cleared = 0;
      let nearest = Infinity;
      let room = Infinity;
      for (let y = top; ok && y < top + AREA.height; y++) {
        for (let x = left; x < left + AREA.width; x++) {
          const i = toIndex(size, x, y);
          const clear = clearing(i);
          const kept = reserved[i] === 1 || inVillage.has(i);
          const house =
            x > left &&
            x < left + AREA.width - 1 &&
            y >= top + POST_OFFICE_MARGIN.top &&
            y < top + POST_OFFICE_MARGIN.top + HOUSE.height;
          if (
            (house && (kept || terrain[i] !== TileId.Grass)) ||
            !isWalkableTile(terrain[i] ?? 0) ||
            terrain[i] === TileId.Dock ||
            clear < 0 ||
            (kept && clear > 0) ||
            (fromHomes[i] ?? 0) < homesGap
          ) {
            ok = false;
            break;
          }
          cleared += clear;
          if (!house) continue;
          nearest = Math.min(nearest, fromVillage[i] ?? Infinity);
          room = Math.min(room, fromBuilt[i] ?? Infinity);
        }
      }
      if (!ok || nearest > reach) continue;
      const door = toIndex(
        size,
        left + Math.floor(AREA.width / 2),
        top + POST_OFFICE_MARGIN.top + HOUSE.height,
      );
      spots.push({
        x: left,
        y: top,
        score:
          CROWDED_COST * Math.max(0, ROOM - Math.max(0, room)) +
          nearest +
          CLEARING_COST * cleared +
          TRAIL_COST * Math.max(0, fromTrail[door] ?? 0),
      });
    }
  }
  return spots;
}

/** The tile before its door. */
function doorFront(house: { x: number; y: number }): { x: number; y: number } {
  const { door } = OBJECT_REGISTRY.post_office;
  return { x: house.x + (door?.x ?? 0), y: house.y + (door?.y ?? 0) + 1 };
}

/**
 * The post office, just outside the village: on grass, its door within reach, a
 * clear walkway round it, away from the cottage and the workspace.
 * Nature makes way for it, nothing built ever moves. Comes last (only the spawn
 * is chosen after it), so nothing else moves. If nothing fits by the village it
 * goes further out.
 */
export const placePostOffice: GenerationStep = (context) => {
  if (!context.village) return context;
  const { size } = context;
  const { postOfficeHomesGapTiles, postOfficeReachTiles } = context.config.village;
  const reached = reachedFromCabin(context);
  const houseAt = (spot: Spot): { x: number; y: number } => ({
    x: spot.x + POST_OFFICE_MARGIN.left,
    y: spot.y + POST_OFFICE_MARGIN.top,
  });
  const houseTiles = (spot: Spot): Set<number> => {
    const { x, y } = houseAt(spot);
    const tiles = new Set<number>();
    for (let dy = 0; dy < HOUSE.height; dy++) {
      for (let dx = 0; dx < HOUSE.width; dx++) tiles.add(toIndex(size, x + dx, y + dy));
    }
    return tiles;
  };
  let spots: Spot[] = [];
  for (const [gap, reach] of [
    [postOfficeHomesGapTiles, postOfficeReachTiles],
    [2, postOfficeReachTiles],
    [2, Infinity],
  ] as const) {
    spots = findSpots(context, gap, reach)
      .sort((a, b) => a.score - b.score)
      .slice(0, CONNECTED_CHECKS)
      .filter((s) => {
        const door = doorFront(houseAt(s));
        return (
          reached[toIndex(size, door.x, door.y)] === 1 &&
          staysConnected(context, reached, houseTiles(s))
        );
      })
      .slice(0, BEST_CHOICES);
    if (spots.length > 0) break;
  }
  if (spots.length === 0) return context;
  const spot = createStepRng(context, 'placePostOffice').pick(spots);
  const house = houseAt(spot);
  const touches = (
    o: WorldObject,
    x: number,
    y: number,
    width: number,
    height: number,
  ): boolean => {
    const { footprint } = OBJECT_REGISTRY[o.kind];
    return (
      o.x + footprint.width > x && o.y + footprint.height > y && o.x < x + width && o.y < y + height
    );
  };
  // Solid nature goes from the whole area; flowers and tufts only from under it, and from its step.
  const layer = objectLayerWithout(context, (o) =>
    makesWay(o)
      ? touches(
          o,
          house.x,
          house.y - POST_OFFICE_MARGIN.top,
          HOUSE.width,
          HOUSE.height + POST_OFFICE_MARGIN.top + POST_OFFICE_MARGIN.bottom,
        )
      : clearsForGlade(o) && touches(o, spot.x, spot.y, AREA.width, AREA.height),
  );
  addObject(layer, 'post_office', house.x, house.y);
  return { ...context, objects: layer.objects, occupancy: layer.occupancy };
};
