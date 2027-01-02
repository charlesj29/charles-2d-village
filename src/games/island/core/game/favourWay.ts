// The way to do a favour: where whoever it is for is right now (out and about, or behind which door),
// where to get what they'd like, and so what to walk up to next from where you are. The note, the
// marker and the walk there (favourWalk.ts) all ask here.
import { toPoint, type TilePoint } from '@/shared/engine/grid';
import type { IslandConfig } from '../config';
import {
  FAVOURS,
  SHELLS,
  type FetchItem,
  type NeighbourlyRole,
  type Whereabouts,
} from '../content/favours';
import { BY_THE_DOCK, LANDMARKS } from '../content/whereabouts';
import type { Direction } from '../entities/player';
import type { Villager } from '../entities/villager';
import { fishableWater } from '../systems/fishing';
import { tileOf } from '../systems/tapToWalk';
import { BAKERY_MAP } from '../world/bakery';
import { OBJECT_REGISTRY } from '../world/objects';
import { TileId } from '../world/tiles';
import { getDoorFrontTile, type World, type WorldObject } from '../world/world';
import { swimmingNow } from './daysOut';
import { isAsleep } from './favourRound';
import { onIsland, peopleHere, playerTile, type GameState } from './gameState';
import { ISLAND_MAP } from './mapTravel';

const isSame = (a: TilePoint, b: TilePoint): boolean => a.x === b.x && a.y === b.y;
const islandOf = (state: GameState): World => state.maps.get(ISLAND_MAP) ?? state.world;

/** The tile somebody is on (in for a swim: where they went in, and will come out again). */
const standsAt = (state: GameState, who: Villager, config: IslandConfig): TilePoint =>
  (swimmingNow(state, who) ? state.daysOut.places.beach?.swim?.shore.goal : undefined) ??
  tileOf(who, config.map.tileSizePx);

/** Where somebody is: the tile to walk to, and (out of sight) what place that is. */
export function whereIs(
  state: GameState,
  role: NeighbourlyRole,
  config: IslandConfig,
): { readonly tile: TilePoint | null; readonly place: Whereabouts | null } {
  const inn = state.inn.visit?.goal ?? null;
  if (role === 'innkeeper') return { tile: inn, place: 'inn' };
  const who = state.villagers.find((v) => v.role === role);
  if (!who) return { tile: null, place: null };
  if (!who.hidden) return { tile: standsAt(state, who, config), place: null };
  const tile = who.indoorsAt ?? who.door;
  const isAt = (other: TilePoint | null | undefined): boolean =>
    other ? isSame(other, tile) : false;
  if (isAt(inn)) return { tile, place: 'inn' };
  if (isAsleep(state, config)) return { tile, place: 'asleep' };
  if (isAt(state.bakery.resident?.door)) return { tile, place: 'bakery' };
  if (isAt(state.teaRoom.visit?.goal)) return { tile, place: 'teaHouse' };
  if (isAt(state.postOffice.resident?.door)) return { tile, place: 'postOffice' };
  if (isAt(state.farmhouse.visit?.goal)) return { tile, place: 'farmhouse' };
  return { tile, place: isAt(who.door) ? 'home' : 'friend' };
}

/** What they are near, out on the island (null: nothing to find them by). */
export function landmarkNear(
  state: GameState,
  tile: TilePoint,
  withinTiles: number,
): string | null {
  const dock = state.routinePlaces.dock?.tile;
  let best = dock ? Math.hypot(dock.x - tile.x, dock.y - tile.y) : Infinity;
  let words: string | null = BY_THE_DOCK;
  for (const object of islandOf(state).objects) {
    const name = LANDMARKS[object.kind];
    if (!name) continue;
    const { width, height } = OBJECT_REGISTRY[object.kind].footprint;
    const dx = Math.max(object.x - tile.x, 0, tile.x - (object.x + width - 1));
    const dy = Math.max(object.y - tile.y, 0, tile.y - (object.y + height - 1));
    const away = Math.hypot(dx, dy);
    if (away < best) [best, words] = [away, name];
  }
  return best <= withinTiles ? words : null;
}

/** What to walk up to next. */
export type FavourGoal =
  | { readonly kind: 'person'; readonly who: Villager; readonly tile: TilePoint }
  /** A door to go in at or knock at, a tree, a find, a counter: the tile to tap for it. */
  | { readonly kind: 'thing'; readonly object: WorldObject | null; readonly tile: TilePoint }
  /** A free place on the dock, facing the water. */
  | { readonly kind: 'dock'; readonly tile: TilePoint; readonly facing: Direction }
  /** Out of the room you are in. */
  | { readonly kind: 'exit'; readonly tile: TilePoint };

function nearest<T extends TilePoint>(from: TilePoint, things: readonly T[]): T | null {
  const away = (thing: T): number => Math.hypot(thing.x - from.x, thing.y - from.y);
  return things.reduce<T | null>(
    (best, thing) => (!best || away(thing) < away(best) ? thing : best),
    null,
  );
}

const thing = (object: WorldObject | null | undefined): FavourGoal | null =>
  object ? { kind: 'thing', object, tile: { x: object.x, y: object.y } } : null;

/** The building whose door this is the doorstep of. */
function atTheDoor({ objects }: World, doorstep: TilePoint | null): FavourGoal | null {
  const house =
    doorstep &&
    objects.find((o) => OBJECT_REGISTRY[o.kind].door && isSame(getDoorFrontTile(o), doorstep));
  return house ? { kind: 'thing', object: house, tile: { ...doorstep, y: doorstep.y - 1 } } : null;
}

const SIDES: readonly (TilePoint & { readonly facing: Direction })[] = [
  { x: 0, y: 1, facing: 'down' },
  { x: 0, y: -1, facing: 'up' },
  { x: -1, y: 0, facing: 'left' },
  { x: 1, y: 0, facing: 'right' },
];

/** Somewhere on the dock with water before you and nobody on it: as far out as there is. */
function onTheDock(state: GameState, config: IslandConfig): FavourGoal | null {
  const { dock, dockTiles } = state.routinePlaces;
  if (!dock) return null;
  const world = islandOf(state);
  const taken = state.villagers
    .filter((v) => !v.hidden)
    .map((v) => tileOf(v, config.map.tileSizePx));
  const spots = [...dockTiles]
    .map((index) => toPoint(world, index))
    .filter((tile) => !taken.some((other) => isSame(other, tile)))
    .flatMap((tile) =>
      SIDES.filter((side) =>
        fishableWater(world, tile, { x: tile.x + side.x, y: tile.y + side.y }, false),
      ).map(({ facing }) => ({ ...tile, facing })),
    );
  const spot = nearest(dock.tile, spots);
  return spot && { kind: 'dock', tile: { x: spot.x, y: spot.y }, facing: spot.facing };
}

/** Where to get it. */
function sourceOf(state: GameState, item: FetchItem, config: IslandConfig): FavourGoal | null {
  const { objects } = islandOf(state);
  const from = playerTile(state, config.map.tileSizePx);
  switch (item) {
    case 'apple':
      return thing(
        nearest(
          from,
          objects.filter((o) => o.kind === 'tree_apple'),
        ),
      );
    case 'bun': {
      const shop = objects.find((o) => o.kind === 'house_bakery');
      return shop ? atTheDoor(islandOf(state), getDoorFrontTile(shop)) : null;
    }
    case 'shell': {
      const shells = state.shore.finds.filter((find) => !find.taken && SHELLS.has(find.kind));
      const shell = nearest(from, shells);
      return shell && { kind: 'thing', object: null, tile: { x: shell.x, y: shell.y } };
    }
    case 'fish':
      return onTheDock(state, config);
  }
}

function wayOut({ width, terrain }: World): FavourGoal | null {
  const mat = terrain.indexOf(TileId.Doormat);
  return mat < 0 ? null : { kind: 'exit', tile: { x: mat % width, y: Math.floor(mat / width) } };
}

const personGoal = (state: GameState, who: Villager, config: IslandConfig): FavourGoal => ({
  kind: 'person',
  who,
  tile: standsAt(state, who, config),
});

/** What to walk up to next for the favour you're on, from where you are (null: none, or nowhere). */
export function favourGoal(state: GameState, config: IslandConfig): FavourGoal | null {
  const { active } = state.favours;
  if (!active || !config.favours.enabled) return null;
  const { to, fetch } = FAVOURS[active.id];
  const toFetch = active.step === 'fetch' ? fetch : undefined;
  const who = toFetch ? undefined : peopleHere(state).find((v) => v.role === to);
  if (who) return personGoal(state, who, config);
  if (onIsland(state)) {
    if (toFetch) return sourceOf(state, toFetch, config);
    return atTheDoor(islandOf(state), whereIs(state, to, config).tile);
  }
  // (Whoever lives over the bakery is called down at its counter.)
  const atCounter = toFetch ? toFetch === 'bun' : whereIs(state, to, config).place === 'bakery';
  const counter =
    state.mapId === BAKERY_MAP && atCounter
      ? state.world.objects.find((o) => o.kind === 'bakery_counter')
      : undefined;
  return thing(counter) ?? wayOut(state.world);
}
