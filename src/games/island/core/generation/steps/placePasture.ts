import { distanceField, EIGHT_DIRECTIONS, toIndex } from '@/shared/engine/grid';
import { OBJECT_REGISTRY, type ObjectKind } from '../../world/objects';
import { isWalkableTile, TileId } from '../../world/tiles';
import { villageTiles } from '../../world/village';
import { NO_OBJECT, type WorldObject } from '../../world/world';
import { createStepRng, type GenerationContext, type GenerationStep } from '../context';
import { addObject, objectLayerWithout } from '../objectLayer';
import { clearsForGlade, reachedFromCabin, staysConnected } from '../quietSpots';

/**
 * The pasture (tiles from its top-left): F fence, G the gate, . grass inside.
 * The field shelter (S, 3×1) stands along the back fence on the left, the
 * water trough (T, 2×1) on the right; the animals graze the rest.
 *
 *     F F F F F F F F
 *     F S S S . T T F
 *     F . . . . . . F
 *     F . . . . . . F
 *     F . . . . . . F
 *     F F F G F F F F
 */
export const PASTURE_ROWS: readonly string[] = [
  'FFFFFFFF',
  'F......F',
  'F......F',
  'F......F',
  'F......F',
  'FFFGFFFF',
];
export const PASTURE = { width: 8, height: PASTURE_ROWS.length } as const;
const PIECES: readonly { readonly kind: ObjectKind; readonly x: number; readonly y: number }[] = [
  { kind: 'field_shelter', x: 1, y: 1 },
  { kind: 'pasture_trough', x: 5, y: 1 },
];
const GATE = { x: 3, y: PASTURE.height - 1 } as const;
/** A clear walkway round the fence. */
const MARGIN = 1;
/** Each tree, bush or rock the glade would clear counts like this many tiles further away. */
const CLEARING_COST = 2;
/** Only this many of the best spots are checked for cutting anyone off; a few of them are picked from. */
const CONNECTED_CHECKS = 40;
const BEST_CHOICES = 3;
/** Open land under the pasture (never a trail or water). */
const LAND = new Set<number>([TileId.Grass, TileId.Sand]);

interface Spot {
  readonly x: number;
  readonly y: number;
  readonly score: number;
  /** Its fence comes within `NEAR_FARM_TILES` of the farm (preferred). */
  readonly near: boolean;
}

/** "Beside the farm": the pasture's fence this close to the run or the farmhouse (tiles). */
const NEAR_FARM_TILES = 3;

function findSpots(context: GenerationContext, farm: WorldObject, homesGap: number): Spot[] {
  const { size, terrain, occupancy, objects, village } = context;
  const inVillage = new Set(village ? villageTiles(village, size) : []);
  const homes = new Set<number>();
  for (const o of objects) {
    if (o.kind !== 'cabin' && o.kind !== 'studio') continue;
    const { footprint } = OBJECT_REGISTRY[o.kind];
    for (let dy = 0; dy < footprint.height; dy++) {
      for (let dx = 0; dx < footprint.width; dx++) homes.add(toIndex(size, o.x + dx, o.y + dy));
    }
  }
  const fromHomes = distanceField(size, (i) => homes.has(i), EIGHT_DIRECTIONS);
  /** 0: free; 1: nature that would be cleared; -1: something built. */
  const clearing = (i: number): number => {
    const id = occupancy[i] ?? NO_OBJECT;
    const object = id === NO_OBJECT ? undefined : objects[id];
    if (!object) return 0;
    if (!clearsForGlade(object)) return -1;
    return OBJECT_REGISTRY[object.kind].blocksMovement ? 1 : 0;
  };
  const farmMiddle = { x: farm.x + 2.5, y: farm.y + 1.5 };
  // The farm: the farmhouse and the chicken run (its fence and gate).
  const farmTiles = new Set<number>();
  const coop = objects.find((o) => o.kind === 'chicken_coop');
  for (const o of objects) {
    const isRun =
      coop &&
      (o.kind === 'fence' || o.kind === 'fence_gate') &&
      Math.abs(o.x - coop.x) <= 8 &&
      Math.abs(o.y - coop.y) <= 8;
    if (o !== farm && !isRun) continue;
    const { footprint } = OBJECT_REGISTRY[o.kind];
    for (let dy = 0; dy < footprint.height; dy++) {
      for (let dx = 0; dx < footprint.width; dx++) farmTiles.add(toIndex(size, o.x + dx, o.y + dy));
    }
  }
  const fromFarm = distanceField(size, (i) => farmTiles.has(i), EIGHT_DIRECTIONS);
  const spots: Spot[] = [];
  for (let top = MARGIN; top + PASTURE.height + MARGIN <= size.height; top++) {
    for (let left = MARGIN; left + PASTURE.width + MARGIN <= size.width; left++) {
      let cleared = 0;
      let nearest = Infinity;
      let ok = true;
      for (let y = top - MARGIN; ok && y < top + PASTURE.height + MARGIN; y++) {
        for (let x = left - MARGIN; x < left + PASTURE.width + MARGIN; x++) {
          const i = toIndex(size, x, y);
          const inside =
            x >= left && y >= top && x < left + PASTURE.width && y < top + PASTURE.height;
          const clear = clearing(i);
          const tile = terrain[i] ?? 0;
          if (
            (fromHomes[i] ?? 0) < homesGap ||
            inVillage.has(i) ||
            clear < 0 ||
            (inside ? !LAND.has(tile) : !isWalkableTile(tile))
          ) {
            ok = false;
            break;
          }
          cleared += clear;
          if (inside) nearest = Math.min(nearest, fromFarm[i] ?? Infinity);
        }
      }
      if (!ok) continue;
      const cx = left + PASTURE.width / 2;
      const cy = top + PASTURE.height / 2;
      spots.push({
        x: left,
        y: top,
        score: Math.hypot(cx - farmMiddle.x, cy - farmMiddle.y) + CLEARING_COST * cleared,
        near: nearest <= NEAR_FARM_TILES,
      });
    }
  }
  return spots;
}

/**
 * Old Tom's pasture: a fenced field with a gate, a field shelter with a hay
 * rack and a water trough, as near his farmhouse as there is room (clearing a
 * little glade if trees stand in the way; nothing built ever moves), away from
 * the cottage and the workspace, with a walkway round it. Comes right after the
 * farm (only the quiet places and the spawn come later), so nothing else moves.
 * No farm, no pasture.
 */
export const placePasture: GenerationStep = (context) => {
  const { size, config } = context;
  const farm = context.objects.find((o) => o.kind === 'farmhouse');
  if (!farm) return context;
  const reached = reachedFromCabin(context);
  const area = (spot: Spot, ring: boolean): Set<number> => {
    const tiles = new Set<number>();
    const m = ring ? MARGIN : 0;
    for (let y = spot.y - m; y < spot.y + PASTURE.height + m; y++) {
      for (let x = spot.x - m; x < spot.x + PASTURE.width + m; x++) tiles.add(toIndex(size, x, y));
    }
    return tiles;
  };
  let chosen: Spot[] = [];
  // Beside the farm first (clearing trees if it must); further out only if nothing fits there.
  for (const homesGap of [config.village.pastureHomesGapTiles, 2]) {
    const spots = findSpots(context, farm, homesGap);
    for (const nearOnly of [true, false]) {
      chosen = spots
        .filter((s) => !nearOnly || s.near)
        .sort((a, b) => a.score - b.score)
        .slice(0, CONNECTED_CHECKS)
        .filter((s) => {
          const front = toIndex(size, s.x + GATE.x, s.y + GATE.y + 1);
          return reached[front] === 1 && staysConnected(context, reached, area(s, false));
        })
        .slice(0, BEST_CHOICES);
      if (chosen.length > 0) break;
    }
    if (chosen.length > 0) break;
  }
  if (chosen.length === 0) return context;
  const spot = createStepRng(context, 'placePasture').pick(chosen);
  const glade = area(spot, true);
  const inGlade = (o: WorldObject): boolean => {
    const { footprint } = OBJECT_REGISTRY[o.kind];
    for (let dy = 0; dy < footprint.height; dy++) {
      for (let dx = 0; dx < footprint.width; dx++) {
        if (glade.has(toIndex(size, o.x + dx, o.y + dy))) return true;
      }
    }
    return false;
  };
  const layer = objectLayerWithout(context, (o) => clearsForGlade(o) && inGlade(o));
  PASTURE_ROWS.forEach((row, dy) => {
    [...row].forEach((cell, dx) => {
      if (cell === 'F') addObject(layer, 'fence', spot.x + dx, spot.y + dy);
      if (cell === 'G') addObject(layer, 'pasture_gate', spot.x + dx, spot.y + dy);
    });
  });
  for (const piece of PIECES) addObject(layer, piece.kind, spot.x + piece.x, spot.y + piece.y);
  return { ...context, objects: layer.objects, occupancy: layer.occupancy };
};
