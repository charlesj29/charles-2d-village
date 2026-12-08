import {
  EIGHT_DIRECTIONS,
  floodFill,
  forEachNeighbor,
  isInBounds,
  isOnBorder,
  labelRegions,
  toIndex,
  type GridSize,
  type TilePoint,
} from '@/shared/engine/grid';
import type { IslandConfig } from '../config';
import { computeBlockedMask } from '../world/collision';
import { OBJECT_REGISTRY } from '../world/objects';
import { isLakeTile, isLandTile, isSeaTile, isWalkableTile, TileId } from '../world/tiles';
import type { Village } from '../world/village';
import { getDoorFrontTile, type WorldObject } from '../world/world';
import type { GenerationContext } from './context';
import { streamIssues, type StreamIssueCode } from './validateStream';

export type ValidationIssueCode =
  | 'border-not-deep-sea'
  | 'land-share-out-of-range'
  | 'lake-count'
  | 'lake-touches-sea'
  | 'dock-missing'
  | 'cabin-missing'
  | 'cabin-not-on-land'
  | 'spawn-missing'
  | 'door-unreachable'
  | 'trail-unreachable'
  | 'beach-cut-off'
  | 'reachable-area-too-small'
  | 'village-missing'
  | 'studio-missing'
  | 'hot-spring-missing'
  | 'campfire-missing'
  | 'stargazing-missing'
  | 'lighthouse-missing'
  | 'post-office-missing'
  | 'woodcutter-missing'
  | 'campfire-stump-missing'
  | 'chicken-coop-missing'
  | 'pasture-missing'
  | 'notice-board-missing'
  | 'windmill-missing'
  | StreamIssueCode;

export interface ValidationIssue {
  readonly code: ValidationIssueCode;
  readonly message: string;
}

/** What validation needs: satisfied by a generation context and by a loaded map. */
export interface MapSnapshot {
  readonly size: GridSize;
  readonly terrain: Uint8Array;
  readonly objects: readonly WorldObject[];
  readonly cabin: WorldObject | null;
  readonly spawn: TilePoint | null;
  readonly village: Village | null;
}

type ValidationRules = IslandConfig['validation'];
type Check = (map: MapSnapshot, rules: ValidationRules) => ValidationIssue | null;

const issue = (code: ValidationIssueCode, message: string): ValidationIssue => ({ code, message });
const countWhere = (terrain: Uint8Array, predicate: (id: number) => boolean): number =>
  terrain.reduce((count, id) => count + (predicate(id) ? 1 : 0), 0);

const checkBorders: Check = ({ size, terrain }) => {
  for (let y = 0; y < size.height; y++) {
    for (let x = 0; x < size.width; x++) {
      if (isOnBorder(size, x, y) && terrain[toIndex(size, x, y)] !== TileId.DeepSea) {
        return issue(
          'border-not-deep-sea',
          `Border tile (${String(x)}, ${String(y)}) is not deep sea`,
        );
      }
    }
  }
  return null;
};

const checkLandShare: Check = ({ terrain }, rules) => {
  const share = countWhere(terrain, isLandTile) / terrain.length;
  return share < rules.minLandShare || share > rules.maxLandShare
    ? issue('land-share-out-of-range', `Land covers ${(share * 100).toFixed(1)}% of the map`)
    : null;
};

const checkLakeCount: Check = ({ size, terrain }) => {
  const { regionSizes } = labelRegions(size, (i) => isLakeTile(terrain[i] ?? 0));
  return regionSizes.length === 1
    ? null
    : issue('lake-count', `Expected exactly one lake, found ${String(regionSizes.length)}`);
};

const checkLakeIsolatedFromSea: Check = ({ size, terrain }) => {
  for (let i = 0; i < terrain.length; i++) {
    if (!isLakeTile(terrain[i] ?? 0)) continue;
    let touchesSea = false;
    forEachNeighbor(size, i, EIGHT_DIRECTIONS, (n) => {
      touchesSea ||= isSeaTile(terrain[n] ?? 0);
    });
    if (touchesSea) return issue('lake-touches-sea', 'The lake touches the sea');
  }
  return null;
};

const checkDock: Check = ({ terrain }) =>
  terrain.includes(TileId.Dock) ? null : issue('dock-missing', 'The lake has no dock');

const checkCabin: Check = ({ size, terrain, cabin }) => {
  if (!cabin) return issue('cabin-missing', 'No suitable spot for the cabin was found');
  const { footprint } = OBJECT_REGISTRY[cabin.kind];
  for (let dy = 0; dy < footprint.height; dy++) {
    for (let dx = 0; dx < footprint.width; dx++) {
      const x = cabin.x + dx;
      const y = cabin.y + dy;
      if (!isInBounds(size, x, y) || !isLandTile(terrain[toIndex(size, x, y)] ?? 0)) {
        return issue('cabin-not-on-land', 'The cabin is not fully on land');
      }
    }
  }
  return null;
};

/**
 * BFS from the spawn: door, every trail and dock plank reachable; player not
 * boxed in; and every beach tile below a ledge still reachable.
 */
const checkReachability: Check = ({ size, terrain, objects, cabin, spawn }, rules) => {
  if (!spawn || !cabin) {
    return issue('spawn-missing', 'No walkable spawn tile in front of the door');
  }
  const blocked = computeBlockedMask(size, terrain, objects);
  const reached = floodFill(size, [toIndex(size, spawn.x, spawn.y)], (i) => blocked[i] === 0);

  const doorOf = (building: WorldObject): number => {
    const door = getDoorFrontTile(building);
    return toIndex(size, door.x, door.y);
  };
  if (reached[doorOf(cabin)] !== 1) {
    return issue('door-unreachable', 'The cabin door cannot be reached from the spawn');
  }
  const strandedTrail = terrain.findIndex(
    // Paving under a well or a stall is not a way to anywhere: only open trail counts.
    (id, i) => (id === TileId.Path || id === TileId.Dock) && blocked[i] === 0 && reached[i] !== 1,
  );
  if (strandedTrail !== -1) {
    return issue('trail-unreachable', 'Part of a trail or the dock cannot be reached');
  }
  const share =
    reached.reduce((sum, v) => sum + v, 0) / Math.max(1, countWhere(terrain, isWalkableTile));
  if (share < rules.minReachableShare) {
    return issue(
      'reachable-area-too-small',
      `Only ${(share * 100).toFixed(1)}% of land is reachable`,
    );
  }
  // The village houses' doors must be reachable too.
  const unreachableHouse = objects.find(
    (o) => OBJECT_REGISTRY[o.kind].category === 'building' && reached[doorOf(o)] !== 1,
  );
  if (unreachableHouse) {
    return issue('door-unreachable', `The door of ${unreachableHouse.kind} cannot be reached`);
  }
  // The hot spring: someone must be able to walk up to it (a tile beside it reachable).
  const spring = objects.find((o) => o.kind === 'hot_spring');
  if (spring && !besideReached(spring, size, reached)) {
    return issue('door-unreachable', 'Nobody can walk up to the hot spring');
  }
  const lookout = objects.find((o) => o.kind.startsWith('lookout_'));
  const foot = lookout && getDoorFrontTile(lookout);
  if (foot && reached[toIndex(size, foot.x, foot.y)] !== 1) {
    return issue('door-unreachable', 'Nobody can walk up to the lookout');
  }
  const lighthouse = objects.find((o) => o.kind === 'lighthouse');
  const step = lighthouse && getDoorFrontTile(lighthouse);
  if (step && reached[toIndex(size, step.x, step.y)] !== 1) {
    return issue('door-unreachable', 'Nobody can walk up to the lighthouse door');
  }
  // The campfire's seats: someone must be able to walk up to each one.
  const seat = objects.find(
    (o) =>
      OBJECT_REGISTRY[o.kind].interaction !== undefined &&
      o.kind.startsWith('log_') &&
      !besideReached(o, size, reached),
  );
  if (seat) return issue('door-unreachable', 'Nobody can walk up to a seat by the campfire');
  // Ledges are impassable: the beach below one must still be reachable around its ends.
  const cutOffBeach = terrain.findIndex(
    (id, i) =>
      id === TileId.Sand &&
      blocked[i] === 0 &&
      reached[i] !== 1 &&
      terrain[i - size.width] === TileId.Cliff,
  );
  return cutOffBeach === -1
    ? null
    : issue('beach-cut-off', 'A beach below a rocky ledge cannot be reached');
};

/** Every island has the village: the villagers hint at where to go next. */
const checkVillage: Check = ({ village }) =>
  village ? null : issue('village-missing', 'No room for the village near the cabin');

/** Every island has the Developer's Studio: it holds the portfolio. */
const checkStudio: Check = ({ objects }) =>
  objects.some((object) => object.kind === 'studio')
    ? null
    : issue('studio-missing', 'No room for the studio near the cabin');

/** Every island has the hot spring (one of the places to relax). */
const checkHotSpring: Check = ({ objects }) =>
  objects.some((object) => object.kind === 'hot_spring')
    ? null
    : issue('hot-spring-missing', 'No room for the hot spring');

/** True if any tile right beside the object (not diagonal) is reached. */
function besideReached(object: WorldObject, size: GridSize, reached: Uint8Array): boolean {
  const { width, height } = OBJECT_REGISTRY[object.kind].footprint;
  const beside: [number, number][] = [];
  for (let dx = 0; dx < width; dx++)
    beside.push([object.x + dx, object.y - 1], [object.x + dx, object.y + height]);
  for (let dy = 0; dy < height; dy++)
    beside.push([object.x - 1, object.y + dy], [object.x + width, object.y + dy]);
  return beside.some(([x, y]) => isInBounds(size, x, y) && reached[toIndex(size, x, y)] === 1);
}

/** Every island has the lookout. */
const checkStargazing: Check = ({ objects }) =>
  objects.some((object) => object.kind.startsWith('lookout_'))
    ? null
    : issue('stargazing-missing', 'No room for the lookout');

/** Every island has its lighthouse on the shore. */
const checkLighthouse: Check = ({ objects }) =>
  objects.some((object) => object.kind === 'lighthouse')
    ? null
    : issue('lighthouse-missing', 'No room for the lighthouse');

/** Every island has the beach campfire (the village gathers there some evenings). */
const checkCampfire: Check = ({ objects }) =>
  objects.some((object) => object.kind === 'campfire')
    ? null
    : issue('campfire-missing', 'No room for the campfire');

const CHECKS: readonly Check[] = [
  checkBorders,
  checkLandShare,
  checkLakeCount,
  checkLakeIsolatedFromSea,
  checkDock,
  checkCabin,
  checkReachability,
  checkVillage,
  checkStudio,
  checkHotSpring,
  checkCampfire,
  checkStargazing,
  checkLighthouse,
];

/** Returns every invariant the map breaks; empty means valid. */
export function validateMap(map: MapSnapshot, rules: ValidationRules): ValidationIssue[] {
  return [
    ...CHECKS.map((check) => check(map, rules)).filter((found) => found !== null),
    ...streamIssues(map),
  ];
}

export function validateGeneration(context: GenerationContext): ValidationIssue[] {
  const issues = validateMap(context, context.config.validation);
  // The chicken run, when it is switched on, is on every island too.
  const coop = context.objects.some((object) => object.kind === 'chicken_coop');
  if (context.config.village.chickenCoop && context.village && !coop) {
    issues.push(issue('chicken-coop-missing', 'No room for the chicken run'));
  }
  // With the farm comes Old Tom's pasture.
  const farm = context.objects.some((object) => object.kind === 'farmhouse');
  const pasture = context.objects.some((object) => object.kind === 'field_shelter');
  if (farm && !pasture) issues.push(issue('pasture-missing', 'No room for the pasture'));
  // ...and his windmill.
  if (farm && !context.objects.some((object) => object.kind === 'windmill')) {
    issues.push(issue('windmill-missing', 'No room for the windmill by the farm'));
  }
  // Every village has its post office.
  const post = context.objects.some((object) => object.kind === 'post_office');
  if (context.village && !post) {
    issues.push(issue('post-office-missing', 'No room for the post office'));
  }
  // ...and its notice board.
  if (context.village && !context.objects.some((object) => object.kind === 'notice_board')) {
    issues.push(issue('notice-board-missing', 'No room for the notice board'));
  }
  // ...and its lumberjack, who has his own stump at the campfire.
  const has = (test: (kind: string) => boolean): boolean =>
    context.objects.some((object) => test(object.kind));
  if (context.village && !has((kind) => kind === 'woodcutter_cabin')) {
    issues.push(issue('woodcutter-missing', "No room for the lumberjack's cabin"));
  }
  if (has((kind) => kind === 'campfire') && !has((kind) => kind.startsWith('stump_seat_'))) {
    issues.push(issue('campfire-stump-missing', 'No room for a seventh place at the campfire'));
  }
  return issues;
}
