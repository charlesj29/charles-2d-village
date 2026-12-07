// Where the lighthouse may stand: on the shore (sand best, grass will do), with the sea all round
// and right behind it, its door facing inland. Nature makes way for it (but not the brook); nothing
// built ever moves. Every island gets one: the search loosens until something fits.
import { distanceField, EIGHT_DIRECTIONS, toIndex } from '@/shared/engine/grid';
import { LIGHTHOUSE_DOOR, LIGHTHOUSE_FOOTPRINT, LIGHTHOUSE_RISES_TILES } from '../world/lighthouse';
import { OBJECT_REGISTRY, type ObjectKind } from '../world/objects';
import { getTileDefinition, TileId } from '../world/tiles';
import { NO_OBJECT, type WorldObject } from '../world/world';
import type { GenerationContext } from './context';
import { clearsForGlade, distanceFromBusy, reachedFromCabin } from './quietSpots';

const { width: WIDE, height: DEEP } = LIGHTHOUSE_FOOTPRINT;
/** The other quiet places (and lights): the lighthouse keeps away from them too. */
const ELSEWHERE: readonly ObjectKind[] = [
  'hot_spring',
  'campfire',
  'lookout_left',
  'lookout_up',
  'lookout_right',
  'chicken_coop',
  'field_shelter',
];
/** How much of the land round it (this far) is sea: worth this much. */
const VIEW_TILES = 9;
const VIEW_SCORE = 12;
/** Sea right behind the tower (it stands at the water's edge). */
const SEA_BEHIND_SCORE = 6;
/** Standing on sand rather than grass. */
const SAND_SCORE = 3;
/** Each thing of nature it would clear, and each tile from a trail, costs this. */
const CLEARING_COST = 1;
const TRAIL_COST = 0.2;

export interface LighthouseSpot {
  /** Its footprint's top-left tile. */
  readonly x: number;
  readonly y: number;
  readonly score: number;
}

/** Natural things make way for it; not the brook, its spring or its footbridge. */
export function makesWayForLighthouse(object: WorldObject): boolean {
  return (
    clearsForGlade(object) &&
    OBJECT_REGISTRY[object.kind].category !== 'water' &&
    !object.kind.startsWith('brook') &&
    object.kind !== 'footbridge'
  );
}

/** Its own tiles, and the ones behind that the tower rises over (cleared of nature). */
export function lighthouseArea(spot: { readonly x: number; readonly y: number }): {
  x: number;
  y: number;
  width: number;
  height: number;
} {
  return {
    x: spot.x,
    y: spot.y - LIGHTHOUSE_RISES_TILES,
    width: WIDE,
    height: DEEP + LIGHTHOUSE_RISES_TILES,
  };
}

/**
 * Every spot that fits, best first. `gap`: tiles from the busy places; `grassToo`: grass will do
 * as well as sand.
 */
export function lighthouseSpots(
  context: GenerationContext,
  gap: number,
  grassToo: boolean,
): LighthouseSpot[] {
  const { size, terrain, objects, occupancy, reserved } = context;
  const fromBusy = distanceFromBusy(context, ELSEWHERE);
  const fromTrail = distanceField(size, (i) => terrain[i] === TileId.Path, EIGHT_DIRECTIONS);
  const reached = reachedFromCabin(context);
  const inside = (x: number, y: number): boolean =>
    x >= 0 && y >= 0 && x < size.width && y < size.height;
  const isSea = (x: number, y: number): boolean =>
    !inside(x, y) || getTileDefinition(terrain[toIndex(size, x, y)] ?? 0).waterBody === 'sea';
  const objectAt = (x: number, y: number): WorldObject | undefined =>
    objects[occupancy[toIndex(size, x, y)] ?? NO_OBJECT];
  const seaShare = (cx: number, cy: number): number => {
    let sea = 0;
    let all = 0;
    for (let dy = -VIEW_TILES; dy <= VIEW_TILES; dy++) {
      for (let dx = -VIEW_TILES; dx <= VIEW_TILES; dx++) {
        if (Math.hypot(dx, dy) > VIEW_TILES) continue;
        all++;
        if (isSea(Math.floor(cx + dx), Math.floor(cy + dy))) sea++;
      }
    }
    return sea / all;
  };
  const spots: LighthouseSpot[] = [];
  for (let y = 0; y + DEEP < size.height; y++) {
    for (let x = 0; x + WIDE <= size.width; x++) {
      let ok = true;
      let cleared = 0;
      let sand = 0;
      for (let dy = 0; ok && dy < DEEP; dy++) {
        for (let dx = 0; dx < WIDE; dx++) {
          const i = toIndex(size, x + dx, y + dy);
          const tile = terrain[i];
          const object = objectAt(x + dx, y + dy);
          if (
            (tile !== TileId.Sand && (!grassToo || tile !== TileId.Grass)) ||
            reserved[i] === 1 ||
            (fromBusy[i] ?? 0) < gap ||
            (object && !makesWayForLighthouse(object))
          ) {
            ok = false;
            break;
          }
          if (tile === TileId.Sand) sand++;
          if (object && OBJECT_REGISTRY[object.kind].blocksMovement) cleared++;
        }
      }
      // The door opens onto ground someone can already walk to.
      const front = toIndex(size, x + LIGHTHOUSE_DOOR.x, y + DEEP);
      if (!ok || reached[front] !== 1) continue;
      // Behind: whatever stands there must make way (the tower would hide it).
      let behindSea = 0;
      for (let dy = 1; ok && dy <= LIGHTHOUSE_RISES_TILES; dy++) {
        for (let dx = 0; dx < WIDE; dx++) {
          if (isSea(x + dx, y - dy)) {
            if (dy === 1) behindSea++;
            continue;
          }
          const object = inside(x + dx, y - dy) ? objectAt(x + dx, y - dy) : undefined;
          if (!object) continue;
          if (!makesWayForLighthouse(object)) ok = false;
          else if (OBJECT_REGISTRY[object.kind].blocksMovement) cleared++;
        }
      }
      if (!ok) continue;
      spots.push({
        x,
        y,
        score:
          seaShare(x + WIDE / 2, y + DEEP / 2) * VIEW_SCORE +
          (behindSea / WIDE) * SEA_BEHIND_SCORE +
          (sand / (WIDE * DEEP)) * SAND_SCORE -
          cleared * CLEARING_COST -
          (fromTrail[front] ?? 0) * TRAIL_COST,
      });
    }
  }
  return spots.sort((a, b) => b.score - a.score || a.y - b.y || a.x - b.x);
}
