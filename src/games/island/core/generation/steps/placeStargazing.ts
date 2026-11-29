import { distanceField, EIGHT_DIRECTIONS, toIndex } from '@/shared/engine/grid';
import { OBJECT_REGISTRY, type ObjectKind } from '../../world/objects';
import { getTileDefinition, TileId } from '../../world/tiles';
import type { SeaSide } from '../../world/lookout';
import { NO_OBJECT, type WorldObject } from '../../world/world';
import { createStepRng, type GenerationContext, type GenerationStep } from '../context';
import { addObject, objectLayerWithout } from '../objectLayer';
import {
  clearsForGlade,
  distanceFromBusy,
  makesWay,
  reachedFromCabin,
  staysConnected,
} from '../quietSpots';

/**
 * The lookout's tiles with a clear walkway round them: one tile on every side, two behind (it rises
 * over the tiles behind it, so nothing stands half hidden there).
 */
const LOOKOUT = OBJECT_REGISTRY.lookout_up.footprint;
export const LOOKOUT_MARGIN = { left: 1, right: 1, top: 2, bottom: 1 } as const;
const AREA = {
  width: LOOKOUT.width + LOOKOUT_MARGIN.left + LOOKOUT_MARGIN.right,
  height: LOOKOUT.height + LOOKOUT_MARGIN.top + LOOKOUT_MARGIN.bottom,
} as const;
/** Places with their own light or company: the lookout keeps away from them too. */
const ELSEWHERE: readonly ObjectKind[] = [
  'hot_spring',
  'stone_lantern',
  'campfire',
  'lamp_post',
  'chicken_coop',
  'field_shelter',
];
/** Trees this near it hide the sky (each costs this much score). */
const TREE_RADIUS = 6;
const TREE_COST = 0.25;
/** Each tree, bush or rock it would have to clear, and each tile further from a trail, costs this. */
const CLEARING_COST = 1.5;
const TRAIL_COST = 0.05;
/** It looks out to sea: how much of the land round it (this far) is sea. */
const VIEW_TILES = 11;
const VIEW_SCORE = 14;
/** And it stands towards a corner of the map. */
const CORNER_SCORE = 5;

/** Only this many of the best spots are checked for cutting anyone off. */
const CONNECTED_CHECKS = 40;

interface Spot {
  readonly x: number;
  readonly y: number;
  readonly score: number;
  readonly sea: SeaSide;
}

function findSpots(context: GenerationContext, gap: number): Spot[] {
  const { size, terrain, objects, occupancy, reserved } = context;
  const fromBusy = distanceFromBusy(context, ELSEWHERE);
  const fromTrail = distanceField(size, (i) => terrain[i] === TileId.Path, EIGHT_DIRECTIONS);
  const isSea = (x: number, y: number): boolean =>
    x < 0 ||
    y < 0 ||
    x >= size.width ||
    y >= size.height ||
    getTileDefinition(terrain[toIndex(size, x, y)] ?? 0).waterBody === 'sea';
  /** How much of the land round it is sea (0..1), and on which side most of it lies. */
  const seaRound = (cx: number, cy: number): { share: number; side: SeaSide } => {
    let sea = 0;
    let all = 0;
    const towards: Record<SeaSide, number> = { left: 0, up: 0, right: 0 };
    for (let dy = -VIEW_TILES; dy <= VIEW_TILES; dy++) {
      for (let dx = -VIEW_TILES; dx <= VIEW_TILES; dx++) {
        if (Math.hypot(dx, dy) > VIEW_TILES) continue;
        all++;
        if (!isSea(Math.floor(cx) + dx, Math.floor(cy) + dy)) continue;
        sea++;
        if (Math.abs(dx) >= Math.abs(dy)) towards[dx < 0 ? 'left' : 'right']++;
        else if (dy < 0) towards.up++;
      }
    }
    const { left, right, up } = towards;
    const side = up > left && up > right ? 'up' : left >= right ? 'left' : 'right';
    return { share: sea / all, side };
  };
  const reached = reachedFromCabin(context);
  const trees = objects.filter((o) => OBJECT_REGISTRY[o.kind].category === 'tree');
  /** 0: free; 1: nature that would be cleared; -1: something built. */
  const clearing = (i: number): number => {
    const id = occupancy[i] ?? NO_OBJECT;
    const object = id === NO_OBJECT ? undefined : objects[id];
    if (!object) return 0;
    if (!clearsForGlade(object)) return -1;
    return OBJECT_REGISTRY[object.kind].blocksMovement ? 1 : 0;
  };
  const touchesReached = (left: number, top: number): boolean => {
    for (let y = top; y < top + AREA.height; y++) {
      for (let x = left; x < left + AREA.width; x++) {
        const edge =
          x === left || y === top || x === left + AREA.width - 1 || y === top + AREA.height - 1;
        if (edge && reached[toIndex(size, x, y)] === 1) return true;
      }
    }
    return false;
  };
  const spots: Spot[] = [];
  for (let top = 0; top + AREA.height <= size.height; top++) {
    for (let left = 0; left + AREA.width <= size.width; left++) {
      let ok = true;
      let cleared = 0;
      for (let y = top; ok && y < top + AREA.height; y++) {
        for (let x = left; x < left + AREA.width; x++) {
          const i = toIndex(size, x, y);
          const clear = clearing(i);
          if (
            terrain[i] !== TileId.Grass ||
            reserved[i] === 1 ||
            clear < 0 ||
            (fromBusy[i] ?? 0) < gap
          ) {
            ok = false;
            break;
          }
          cleared += clear;
        }
      }
      // The walkway is all open once cleared; someone must be able to get to some of it.
      if (!ok || !touchesReached(left, top)) continue;
      const cx = left + AREA.width / 2;
      const cy = top + AREA.height / 2;
      const middle = toIndex(size, Math.floor(cx), Math.floor(cy));
      const nearTrees = trees.filter((t) => Math.hypot(t.x + 1 - cx, t.y - cy) <= TREE_RADIUS);
      const corner = Math.min(
        Math.abs((cx / size.width) * 2 - 1),
        Math.abs((cy / size.height) * 2 - 1),
      );
      const view = seaRound(cx, cy);
      spots.push({
        x: left,
        y: top,
        sea: view.side,
        score:
          view.share * VIEW_SCORE +
          corner * CORNER_SCORE -
          nearTrees.length * TREE_COST -
          cleared * CLEARING_COST -
          (fromTrail[middle] ?? 0) * TRAIL_COST,
      });
    }
  }
  return spots;
}

/**
 * The lookout: a wooden deck with a telescope, for looking at the sky, on open
 * ground in a corner of the island by the sea, away from the village lights,
 * the houses and the other quiet places. Nature makes way for it, nothing built
 * ever moves, and the walkway round it is all open, so it cuts nobody off. Comes
 * last (only the spawn is chosen after it), so nothing else moves. If nothing
 * fits, it settles for a spot closer in.
 */
export const placeStargazing: GenerationStep = (context) => {
  const { minGapTiles, choices } = context.config.stargazing;
  const reached = reachedFromCabin(context);
  const lookoutAt = (spot: Spot): { x: number; y: number } => ({
    x: spot.x + LOOKOUT_MARGIN.left,
    y: spot.y + LOOKOUT_MARGIN.top,
  });
  const lookoutTiles = (spot: Spot): Set<number> => {
    const { x, y } = lookoutAt(spot);
    const tiles = new Set<number>();
    for (let dy = 0; dy < LOOKOUT.height; dy++) {
      for (let dx = 0; dx < LOOKOUT.width; dx++) tiles.add(toIndex(context.size, x + dx, y + dy));
    }
    return tiles;
  };
  let spots: Spot[] = [];
  for (const gap of [minGapTiles, Math.ceil(minGapTiles / 2), 1]) {
    spots = findSpots(context, gap)
      .sort((a, b) => b.score - a.score)
      .slice(0, CONNECTED_CHECKS)
      .filter((s) => staysConnected(context, reached, lookoutTiles(s)));
    if (spots.length > 0) break;
  }
  if (spots.length === 0) return context;
  const spot = createStepRng(context, 'placeStargazing').pick(spots.slice(0, choices));
  const lookout = lookoutAt(spot);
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
  // Solid nature goes from the whole area; flowers and tufts only from under it and behind it.
  const layer = objectLayerWithout(context, (o) =>
    makesWay(o)
      ? touches(
          o,
          lookout.x,
          lookout.y - LOOKOUT_MARGIN.top,
          LOOKOUT.width,
          LOOKOUT.height + LOOKOUT_MARGIN.top,
        )
      : clearsForGlade(o) && touches(o, spot.x, spot.y, AREA.width, AREA.height),
  );
  addObject(layer, `lookout_${spot.sea}`, lookout.x, lookout.y);
  return { ...context, objects: layer.objects, occupancy: layer.occupancy };
};
