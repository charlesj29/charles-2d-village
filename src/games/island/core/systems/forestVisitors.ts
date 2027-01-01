// The shy deer and the hedgehog of the woods: where they hide and stop, and when they come. How they go about it is
// in `shyVisitor.ts`, as the fox's. The deer comes to the edge of the trees at first light (and some evenings),
// grazes, lifts its head, and is gone in a few bounds if you come near. The hedgehog potters about the forest floor from
// dusk, and curls up until you have gone on; it sleeps the winter away. Pure.
import { toIndex } from '@/shared/engine/grid';
import type { IslandConfig } from '../config';
import { OBJECT_REGISTRY } from '../world/objects';
import { TileId } from '../world/tiles';
import type { World } from '../world/world';
import { duringTimes } from './dayNight';
import { densBehindTrees, isOpen, type Den } from './foxWays';
import type { VisitorHabits, VisitorPlaces } from './shyVisitor';

/** (Nose down, the deer grazes; looking about, it listens.) */
export const DEER_HABITS: VisitorHabits = {
  salt: 0xdee2,
  pauses: ['sniff', 'sniff', 'look'],
};
export const HEDGEHOG_HABITS: VisitorHabits = {
  salt: 0x4ed6e,
  pauses: ['sniff', 'sniff', 'look'],
};

/** A deer is tall: only a great tree's crown hides it, its hooves this far down beside the trunk (px). */
const DEER_FOOT_PX = 4;
/** In plain view: nothing solid this many tiles in front (a crown there would cover it). */
const DEER_CLEAR_TILES = 3;
const HEDGEHOG_CLEAR_TILES = 1;

const NO_SNIFFS: VisitorPlaces['sniffs'] = new Map();

/** Under the trees or at their edge, on open grass in plain view, and clear of what the days need. */
function forestStops(
  world: World,
  depth: Float32Array,
  keepOff: ReadonlySet<number>,
  from: number,
  clearTiles: number,
): number[] {
  const stops: number[] = [];
  depth.forEach((here, tile) => {
    if (here < from || keepOff.has(tile) || world.terrain[tile] !== TileId.Grass) return;
    const [x, y] = [tile % world.width, Math.floor(tile / world.width)];
    for (let ahead = 0; ahead <= clearTiles; ahead++) {
      if (!isOpen(world, x, y + ahead)) return;
    }
    stops.push(tile);
  });
  return stops;
}

export function deerPlaces(
  world: World,
  depth: Float32Array,
  keepOff: ReadonlySet<number>,
  settings: IslandConfig['deer'],
  tileSizePx: number,
): VisitorPlaces {
  const dens: Den[] = [];
  for (const { kind, x, y } of world.objects) {
    if (kind !== 'tree_giant') continue;
    const { width } = OBJECT_REGISTRY[kind].footprint;
    const way = [x, x + 1].find((tx) => isOpen(world, tx, y - 1));
    if (way === undefined) continue;
    dens.push({
      tile: toIndex(world, way, y - 1),
      x: (x + width / 2) * tileSizePx,
      y: y * tileSizePx + DEER_FOOT_PX,
    });
  }
  const stops = forestStops(world, depth, keepOff, settings.stopsFromDepth, DEER_CLEAR_TILES);
  return { dens, stops, sniffs: NO_SNIFFS };
}

export function hedgehogPlaces(
  world: World,
  depth: Float32Array,
  keepOff: ReadonlySet<number>,
  settings: IslandConfig['hedgehog'],
  tileSizePx: number,
): VisitorPlaces {
  return {
    dens: densBehindTrees(world, tileSizePx),
    stops: forestStops(world, depth, keepOff, settings.stopsFromDepth, HEDGEHOG_CLEAR_TILES),
    sniffs: NO_SNIFFS,
  };
}

/** The time the scene shows, the weather and how deep in winter it is. */
export interface ForestHour {
  readonly shownTime: number;
  readonly dry: boolean;
  readonly winter: number;
}

export const deerTime = (hour: ForestHour, settings: IslandConfig['deer']): boolean =>
  hour.dry && [settings.dawn, settings.dusk].some((hours) => duringTimes(hour.shownTime, hours));

export const hedgehogTime = (hour: ForestHour, settings: IslandConfig['hedgehog']): boolean =>
  hour.dry &&
  hour.winter < settings.sleepsFromWinter &&
  duringTimes(hour.shownTime, settings.hours);
