// Finding a site for a building outside the village (the post office, the lumberjack's
// cabin): on grass, its door within reach, a clear walkway round it, away from the
// cottage and the workspace. Only nature makes way; nothing built ever moves.
import { distanceField, EIGHT_DIRECTIONS, toIndex, type TilePoint } from '@/shared/engine/grid';
import { OBJECT_REGISTRY, type ObjectKind } from '../world/objects';
import { isWalkableTile, TileId } from '../world/tiles';
import { villageTiles } from '../world/village';
import { NO_OBJECT, type WorldObject } from '../world/world';
import { createStepRng, type GenerationContext } from './context';
import { addObject, objectLayerWithout } from './objectLayer';
import { clearsForGlade, makesWay, reachedFromCabin, staysConnected } from './quietSpots';

export interface Margin {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

export interface BuildingPlan {
  readonly kind: ObjectKind;
  /** The clear walkway round it. It may lie on sand or a path, or reach to the village. */
  readonly margin: Margin;
  readonly homesGapTiles: number;
  /** At most this far from the village (further only if nothing fits). */
  readonly reachTiles: number;
  /** Never further from the village than `reachTiles` (nothing is placed if nothing fits). */
  readonly withinReach?: boolean;
  /** Things in its yard (tiles from the house's top-left, inside the walkway): on grass of their own. */
  readonly yard?: readonly { readonly kind: ObjectKind; readonly x: number; readonly y: number }[];
  /** Added to a site's score (lower is better), given the house's top-left. */
  readonly extraScore?: (house: TilePoint) => number;
  /** The step's name, for its own randomness. */
  readonly stepName: string;
  /**
   * Nature that stays put all the same (counts as built): for steps after the brook, its water,
   * spring and footbridge.
   */
  readonly spares?: (object: WorldObject) => boolean;
}

/** May this object be cleared for the plan's building? */
function clears(plan: BuildingPlan, object: WorldObject): boolean {
  return clearsForGlade(object) && !(plan.spares?.(object) ?? false);
}

/** Each tree, bush or rock it would clear counts like this many tiles further from the village. */
const CLEARING_COST = 1.5;
/** Each tile from the nearest trail costs this much (people should come by). */
const TRAIL_COST = 0.4;
/** Closer than this to something else built (the lookout, say) looks crowded: each tile costs this. */
const ROOM = 6;
const CROWDED_COST = 2;
/** Only this many of the best sites are checked for cutting anyone off; a few are picked from. */
const CONNECTED_CHECKS = 40;
const BEST_CHOICES = 3;

interface Site {
  /** The area's top-left (the walkway included). */
  readonly x: number;
  readonly y: number;
  readonly score: number;
}

function findSites(
  context: GenerationContext,
  plan: BuildingPlan,
  homesGap: number,
  reach: number,
): Site[] {
  const { size, terrain, occupancy, objects, reserved, village } = context;
  const { footprint, door } = OBJECT_REGISTRY[plan.kind];
  const { margin } = plan;
  const area = {
    width: footprint.width + margin.left + margin.right,
    height: footprint.height + margin.top + margin.bottom,
  };
  const inVillage = new Set(village ? villageTiles(village, size) : []);
  const fromVillage = distanceField(size, (i) => inVillage.has(i), EIGHT_DIRECTIONS);
  const fromTrail = distanceField(size, (i) => terrain[i] === TileId.Path, EIGHT_DIRECTIONS);
  const homes = new Set<number>();
  for (const o of objects) {
    if (o.kind !== 'cabin' && o.kind !== 'studio') continue;
    const home = OBJECT_REGISTRY[o.kind].footprint;
    for (let dy = 0; dy < home.height; dy++) {
      for (let dx = 0; dx < home.width; dx++) homes.add(toIndex(size, o.x + dx, o.y + dy));
    }
  }
  const built = (i: number): boolean => {
    const id = occupancy[i] ?? NO_OBJECT;
    const object = id === NO_OBJECT ? undefined : objects[id];
    return object !== undefined && !clears(plan, object) && !inVillage.has(i);
  };
  const fromBuilt = distanceField(size, built, EIGHT_DIRECTIONS);
  const fromHomes = distanceField(size, (i) => homes.has(i), EIGHT_DIRECTIONS);
  /** 0: free; 1: nature that would be cleared; -1: something built. */
  const clearing = (i: number): number => {
    const id = occupancy[i] ?? NO_OBJECT;
    const object = id === NO_OBJECT ? undefined : objects[id];
    if (!object) return 0;
    if (!clears(plan, object)) return -1;
    return OBJECT_REGISTRY[object.kind].blocksMovement ? 1 : 0;
  };
  const yard = new Set((plan.yard ?? []).map((item) => `${String(item.x)},${String(item.y)}`));
  const sites: Site[] = [];
  for (let top = 0; top + area.height <= size.height; top++) {
    for (let left = 0; left + area.width <= size.width; left++) {
      let ok = true;
      let cleared = 0;
      let nearest = Infinity;
      let room = Infinity;
      for (let y = top; ok && y < top + area.height; y++) {
        for (let x = left; x < left + area.width; x++) {
          const i = toIndex(size, x, y);
          const clear = clearing(i);
          const kept = reserved[i] === 1 || inVillage.has(i);
          const dx = x - left - margin.left;
          const dy = y - top - margin.top;
          const house = dx >= 0 && dx < footprint.width && dy >= 0 && dy < footprint.height;
          const own = house || yard.has(`${String(dx)},${String(dy)}`);
          if (
            (own && (kept || terrain[i] !== TileId.Grass)) ||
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
      const houseAt = { x: left + margin.left, y: top + margin.top };
      const doorTile = toIndex(
        size,
        houseAt.x + (door?.x ?? Math.floor(footprint.width / 2)),
        houseAt.y + (door?.y ?? footprint.height - 1) + 1,
      );
      sites.push({
        x: left,
        y: top,
        score:
          CROWDED_COST * Math.max(0, ROOM - Math.max(0, room)) +
          nearest +
          CLEARING_COST * cleared +
          TRAIL_COST * Math.max(0, fromTrail[doorTile] ?? 0) +
          (plan.extraScore?.(houseAt) ?? 0),
      });
    }
  }
  return sites;
}

/**
 * Puts the building (and its yard) on the best site: tried with the plan's gap from home and reach,
 * then closer to home, then anywhere (unless kept within reach). Unchanged if nothing fits.
 */
export function placeBuilding(context: GenerationContext, plan: BuildingPlan): GenerationContext {
  const { size } = context;
  const { footprint, door } = OBJECT_REGISTRY[plan.kind];
  const { margin } = plan;
  const area = {
    width: footprint.width + margin.left + margin.right,
    height: footprint.height + margin.top + margin.bottom,
  };
  const reached = reachedFromCabin(context);
  const houseAt = (site: Site): TilePoint => ({ x: site.x + margin.left, y: site.y + margin.top });
  const doorFront = (house: TilePoint): TilePoint => ({
    x: house.x + (door?.x ?? 0),
    y: house.y + (door?.y ?? 0) + 1,
  });
  const closedTiles = (site: Site): Set<number> => {
    const { x, y } = houseAt(site);
    const tiles = new Set<number>();
    for (let dy = 0; dy < footprint.height; dy++) {
      for (let dx = 0; dx < footprint.width; dx++) tiles.add(toIndex(size, x + dx, y + dy));
    }
    for (const item of plan.yard ?? []) tiles.add(toIndex(size, x + item.x, y + item.y));
    return tiles;
  };
  let sites: Site[] = [];
  for (const [gap, reach] of [
    [plan.homesGapTiles, plan.reachTiles],
    [2, plan.reachTiles],
    ...(plan.withinReach ? [] : [[2, Infinity] as const]),
  ] as const) {
    sites = findSites(context, plan, gap, reach)
      .sort((a, b) => a.score - b.score)
      .slice(0, CONNECTED_CHECKS)
      .filter((s) => {
        const front = doorFront(houseAt(s));
        return (
          reached[toIndex(size, front.x, front.y)] === 1 &&
          staysConnected(context, reached, closedTiles(s))
        );
      })
      .slice(0, BEST_CHOICES);
    if (sites.length > 0) break;
  }
  if (sites.length === 0) return context;
  const site = createStepRng(context, plan.stepName).pick(sites);
  const house = houseAt(site);
  const touches = (
    o: WorldObject,
    x: number,
    y: number,
    width: number,
    height: number,
  ): boolean => {
    const { footprint: f } = OBJECT_REGISTRY[o.kind];
    return o.x + f.width > x && o.y + f.height > y && o.x < x + width && o.y < y + height;
  };
  const underYard = (o: WorldObject): boolean =>
    (plan.yard ?? []).some((item) => touches(o, house.x + item.x, house.y + item.y, 1, 1));
  // Solid nature goes from the whole area; flowers and tufts only from under it, its step and its yard.
  const goes = (o: WorldObject): boolean => {
    if (!clears(plan, o)) return false;
    if (!makesWay(o)) return touches(o, site.x, site.y, area.width, area.height);
    return (
      underYard(o) ||
      touches(
        o,
        house.x,
        house.y - margin.top,
        footprint.width,
        footprint.height + margin.top + margin.bottom,
      )
    );
  };
  const layer = objectLayerWithout(context, goes);
  addObject(layer, plan.kind, house.x, house.y);
  for (const item of plan.yard ?? [])
    addObject(layer, item.kind, house.x + item.x, house.y + item.y);
  return { ...context, objects: layer.objects, occupancy: layer.occupancy };
}
