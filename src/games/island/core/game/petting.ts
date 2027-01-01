// Making friends with the animals: stroking the village cat and the puppy, and crumbs for the ducks
// (`systems/ducks.ts` brings them over). Hearts float up (render/AnimalLove), they stay with you for a
// moment, and they remember you: once they are fond of you the cat looks up as you come by, and the
// ducks no longer paddle away.
import { isInBounds, toIndex, type TilePoint } from '@/shared/engine/grid';
import type { IslandConfig } from '../config';
import { ASLEEP_LINES, friendLine, type FriendId } from '../content/petting';
import type { Animal, AnimalKind } from '../systems/animals';
import { callDucks } from '../systems/ducks';
import { areOnTheLake } from '../systems/duckTrip';
import type { PetTarget } from '../systems/interaction';
import { facingTowards } from '../systems/playmateMotion';
import { patPuppy } from '../systems/playmates';
import { TileId } from '../world/tiles';
import type { GameState } from './gameState';
import { ISLAND_MAP } from './mapTravel';

/** Whose hearts they are (how high up they start is the drawing's business). */
export type Loved = AnimalKind | 'puppy' | 'ducks' | 'cottageCat';

export interface Petting {
  /** How many times you have stroked or fed each, kept between visits. */
  readonly times: Record<FriendId, number>;
  /** Hearts going up over somebody: where its feet were (map pixels), and for how long so far. */
  hearts: { readonly who: Loved; readonly x: number; readonly y: number; age: number } | null;
  /** The cat stays with you for this much longer (seconds). */
  catStays: number;
  /** Until a fond cat looks up at you again (seconds). */
  catGreets: number;
}

export const createPetting = (): Petting => ({
  times: { cat: 0, puppy: 0, ducks: 0 },
  hearts: null,
  catStays: 0,
  catGreets: 0,
});

/** Hearts have all gone by this age (seconds). */
export const HEARTS_SECONDS = 2.4;

const isFond = (state: GameState, id: FriendId, config: IslandConfig): boolean =>
  state.petting.times[id] >= config.petting.fondAfter;

/** The ducks aren't shy of somebody who feeds them. */
export const ducksTrustYou = (state: GameState, config: IslandConfig): boolean =>
  isFond(state, 'ducks', config);

const villageCat = (state: GameState): Animal | null =>
  state.animals.find((a) => a.kind === 'cat' && !a.hidden) ?? null;

/** The cat and the puppy, when out and about on the island you're on: to stroke, or to tap on. */
export function petsAbout(state: GameState): PetTarget[] {
  if (state.mapId !== ISLAND_MAP) return [];
  const cat = villageCat(state);
  const dog = state.playmates?.dog;
  return [
    ...(cat ? [{ who: 'cat' as const, at: cat }] : []),
    ...(dog ? [{ who: 'puppy' as const, at: dog }] : []),
  ];
}

export function loveHearts(
  state: GameState,
  who: Loved,
  at: { readonly x: number; readonly y: number },
): void {
  state.petting.hearts = { who, x: at.x, y: at.y, age: 0 };
}

/** You stroke it: what you see, in words. */
export function strokePet(state: GameState, pet: PetTarget, config: IslandConfig): string {
  const { petting, player } = state;
  const { who, at } = pet;
  const asleep =
    who === 'cat' ? villageCat(state)?.pose === 'sleep' : state.playmates?.dog.pose === 'sleep';
  const line = asleep
    ? ASLEEP_LINES[who]
    : friendLine(who, petting.times[who], config.petting.fondAfter);
  petting.times[who] += 1;
  loveHearts(state, who, at);
  if (who === 'cat') catStaysWithYou(state, config);
  else if (state.playmates) patPuppy(state.playmates, player);
  return line;
}

/** It stops where it is, awake, and turns to you (asleep or out of the rain, it stays as it is). */
function catStaysWithYou(state: GameState, config: IslandConfig): void {
  const cat = villageCat(state);
  if (!cat) return;
  state.petting.catStays = config.petting.staySeconds;
  state.petting.catGreets = config.petting.greetEverySeconds;
  if (cat.pose !== 'idle') return;
  cat.target = null;
  cat.restedFor = 0;
  cat.facing = facingTowards(cat, state.player);
}

/** The open water in front of you that crumbs would land on, if the ducks would come for them. */
export function crumbWater(
  state: GameState,
  stand: TilePoint,
  faced: TilePoint,
  config: IslandConfig,
): number | null {
  const { ducks, world } = state;
  const mother = ducks?.ducks[0];
  if (!ducks || !mother || state.mapId !== ISLAND_MAP) return null;
  // (Away for the winter; asleep by the shore at night; still busy with the last crumbs.)
  if (!areOnTheLake(ducks.trip) || ducks.asleep || ducks.meal) return null;
  if (!isInBounds(world, stand.x, stand.y) || !isInBounds(world, faced.x, faced.y)) return null;
  if (world.terrain[toIndex(world, stand.x, stand.y)] === TileId.Dock) return null;
  const water = world.terrain[toIndex(world, faced.x, faced.y)];
  if (water !== TileId.LakeWater && water !== TileId.LakeShallow) return null;
  const tile = config.map.tileSizePx;
  const comeFrom = config.petting.ducksComeFromTiles;
  if (Math.hypot(mother.x / tile - faced.x, mother.y / tile - faced.y) > comeFrom) return null;
  const ahead = { x: faced.x - stand.x, y: faced.y - stand.y };
  for (let far = 1; far <= config.petting.throwTiles; far++) {
    for (const aside of [0, -1, 1]) {
      const x = stand.x + ahead.x * far + ahead.y * aside;
      const y = stand.y + ahead.y * far + ahead.x * aside;
      if (!isInBounds(world, x, y)) continue;
      const index = toIndex(world, x, y);
      if (ducks.swims.has(index)) return index;
    }
  }
  return null;
}

/** A handful of crumbs onto the water: over they come. What you see, in words. */
export function throwCrumbs(state: GameState, landing: number, config: IslandConfig): string {
  const { petting, player, ducks } = state;
  const line = friendLine('ducks', petting.times.ducks, config.petting.fondAfter);
  if (!ducks) return line;
  petting.times.ducks += 1;
  callDucks(
    ducks,
    state.world,
    state.duckWater,
    landing,
    { x: player.x, y: player.y },
    config.petting.mealSeconds,
    config.map.tileSizePx,
  );
  return line;
}

/** One step: the hearts rise, the ducks reach their crumbs, and a fond cat notices you. */
export function stepPetting(state: GameState, stepSeconds: number, config: IslandConfig): void {
  const { petting, ducks } = state;
  petting.catStays = Math.max(0, petting.catStays - stepSeconds);
  petting.catGreets = Math.max(0, petting.catGreets - stepSeconds);
  if (petting.hearts) {
    petting.hearts.age += stepSeconds;
    if (petting.hearts.age >= HEARTS_SECONDS) petting.hearts = null;
  }
  const mother = ducks?.ducks[0];
  if (mother && ducks.meal?.justReached) {
    ducks.meal.justReached = false;
    loveHearts(state, 'ducks', mother);
  }
  if (petting.catGreets > 0 || !isFond(state, 'cat', config) || state.mapId !== ISLAND_MAP) return;
  const cat = villageCat(state);
  if (!cat || cat.pose !== 'idle' || state.dialog) return;
  const near = config.petting.greetTiles * config.map.tileSizePx;
  if (Math.hypot(cat.x - state.player.x, cat.y - state.player.y) > near) return;
  catStaysWithYou(state, config);
  loveHearts(state, 'cat', cat);
}
