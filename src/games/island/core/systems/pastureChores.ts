// Old Tom's chores in the pasture: hay in the rack (the animals come to it),
// milking the cow, brushing the llama, and a look over the gate in the evening.
// The gate stays shut for everyone else (so nobody is ever shut in): only Tom
// lets himself through, and it stands open while he does. Pure.
import { toIndex, type TilePoint } from '@/shared/engine/grid';
import type { IslandConfig } from '../config';
import type { Direction } from '../entities/player';
import type { Villager } from '../entities/villager';
import type { World } from '../world/world';
import type { Animal } from './animals';
import { sitHere, standUp } from './seat';

interface StandSpot {
  readonly tile: TilePoint;
  readonly facing: Direction;
}

/** Where Tom and the animals stand for each chore. */
export interface PastureSpots {
  readonly gate: TilePoint;
  /** Outside, before the gate (the evening look). */
  readonly front: StandSpot;
  /** Beside the shelter, reaching into the hay rack. */
  readonly rack: StandSpot;
  readonly milk: StandSpot;
  readonly brush: StandSpot;
  /** Beside the animals in their shelter, until the rain stops. */
  readonly rainWait: StandSpot;
  /** Where the cow stands to be milked, and the llama to be brushed. */
  readonly cow: StandSpot;
  readonly llama: StandSpot;
}

export interface PastureState {
  /** Seconds of fresh hay left in the rack. */
  haySeconds: number;
  /** Tom is going through the gate. */
  gateOpen: boolean;
  /** Milking or brushing under way: Tom and the animal are both in place. */
  tending: 'cow' | 'llama' | null;
}

/**
 * An animal wanted somewhere (by Old Tom, or the cat by its own day: see `catDay`): at a spot (map pixels), or at any free place along the rack
 * (`spot` null); and which way to stand there.
 */
export interface Call {
  readonly spot: { readonly x: number; readonly y: number } | null;
  readonly facing: Animal['facing'];
  /** How it settles there (the cat curls up to nap); standing, by default. */
  readonly pose?: Animal['pose'];
}

/** How many tiles ahead of him Tom swings the gate open. */
const GATE_AHEAD_TILES = 2;

/** The chore spots, worked out from the shelter (see `PASTURE_ROWS`); null without a pasture. */
export function pastureSpots(world: World): PastureSpots | null {
  const shelter = world.objects.find((o) => o.kind === 'field_shelter');
  const gate = world.objects.find((o) => o.kind === 'pasture_gate');
  if (!shelter || !gate) return null;
  const at = (dx: number, dy: number, facing: Direction): StandSpot => ({
    tile: { x: shelter.x + dx, y: shelter.y + dy },
    facing,
  });
  return {
    gate: { x: gate.x, y: gate.y },
    front: { tile: { x: gate.x, y: gate.y + 1 }, facing: 'up' },
    rack: at(3, 0, 'left'),
    milk: at(5, 2, 'left'),
    cow: at(4, 2, 'left'),
    brush: at(0, 2, 'right'),
    rainWait: at(3, 1, 'left'),
    llama: at(1, 2, 'left'),
  };
}

/** The island as Tom may walk it: with the pasture gate open. */
export function worldThroughGate(world: World, spots: PastureSpots | null): World {
  if (!spots) return world;
  const blocked = world.blocked.slice();
  blocked[toIndex(world, spots.gate.x, spots.gate.y)] = 0;
  return { ...world, blocked };
}

/** Which animal Tom is seeing to: only once it stands in its place beside him. */
function tendedBy(
  tom: Villager,
  animals: readonly Animal[],
  tileSizePx: number,
): PastureState['tending'] {
  if (!tom.atErrand) return null;
  const kind = choreAnimal(tom);
  const animal = animals.find((a) => a.kind === kind);
  if (!kind || !animal) return null;
  // Come to its place beside him; or, in the rain, under the roof right in front of him.
  const at = (n: number): number => Math.floor(n / tileSizePx);
  const infront =
    animal.pose === 'huddle' && at(animal.x) === at(tom.x) && at(animal.y) === at(tom.y) - 1;
  return animal.tended || infront ? kind : null;
}

/** The animal his chore is about. */
function choreAnimal(tom: Villager): 'cow' | 'llama' | null {
  return tom.activity === 'milk' ? 'cow' : tom.activity === 'brush' ? 'llama' : null;
}

/**
 * Milking and brushing go where the animal is: at its usual place, or (in the rain) at the shelter,
 * in front of where it stands under the roof; until it has settled there he waits beside it.
 */
function choreErrand(
  tom: Villager,
  spots: PastureSpots,
  animals: readonly Animal[],
  raining: boolean,
  tileSizePx: number,
): StandSpot | null {
  const kind = choreAnimal(tom);
  if (!kind) return null;
  if (!raining) return kind === 'cow' ? spots.milk : spots.brush;
  const animal = animals.find((a) => a.kind === kind);
  if (animal?.pose !== 'huddle') return spots.rainWait;
  return {
    tile: { x: Math.floor(animal.x / tileSizePx), y: Math.floor(animal.y / tileSizePx) + 1 },
    facing: 'up',
  };
}

/**
 * One step: the hay gets eaten (or Tom brings more), the gate opens for him, and he sits down on
 * his stool once the cow is there to be milked.
 */
export function updatePasture(
  pasture: PastureState,
  tom: Villager | null,
  spots: PastureSpots | null,
  animals: readonly Animal[],
  /** Raining, as the villagers take it. */
  raining: boolean,
  stepSeconds: number,
  settings: IslandConfig['farm'],
  tileSizePx: number,
): void {
  pasture.haySeconds = Math.max(0, pasture.haySeconds - stepSeconds);
  if (!tom || !spots || tom.hidden) {
    pasture.gateOpen = false;
    pasture.tending = null;
    return;
  }
  const errand = tom.talking ? null : choreErrand(tom, spots, animals, raining, tileSizePx);
  if (errand && (tom.errand?.goal.x !== errand.tile.x || tom.errand.goal.y !== errand.tile.y)) {
    standUp(tom);
    tom.errand = { goal: errand.tile, facing: errand.facing, bench: null, goInside: false };
    tom.atErrand = false;
    tom.route = [];
  }
  pasture.tending = tendedBy(tom, animals, tileSizePx);
  if (pasture.tending === 'cow' && !tom.sitting) {
    sitHere(tom, tom.errand?.facing ?? spots.milk.facing);
  }
  if (tom.activity === 'milk' && pasture.tending !== 'cow') standUp(tom);
  if (tom.activity === 'hay' && tom.atErrand) pasture.haySeconds = settings.haySeconds;
  const isGate = (t: TilePoint): boolean => t.x === spots.gate.x && t.y === spots.gate.y;
  const here = { x: Math.floor(tom.x / tileSizePx), y: Math.floor(tom.y / tileSizePx) };
  pasture.gateOpen = isGate(here) || tom.route.slice(0, GATE_AHEAD_TILES).some(isGate);
}

/**
 * Where an animal is wanted now: the cow for milking, the llama for brushing, all for hay; and
 * anyone standing where Tom (or the animal he is seeing to) has to be makes way.
 */
export function callFor(
  animal: Animal,
  pasture: PastureState,
  tom: Villager | null,
  spots: PastureSpots | null,
  tileSizePx: number,
): Call | null {
  if (!spots) return null;
  const at = (spot: StandSpot): Call => ({
    spot: { x: (spot.tile.x + 0.5) * tileSizePx, y: (spot.tile.y + 0.5) * tileSizePx },
    facing: spot.facing,
  });
  // The animal comes over once he is in place: its spot is on his way in, so if it got there first
  // it would stand between him and his.
  if (tom?.atErrand && animal.kind === 'cow' && tom.activity === 'milk') return at(spots.cow);
  if (tom?.atErrand && animal.kind === 'llama' && tom.activity === 'brush') return at(spots.llama);
  const stands = (tile: TilePoint | undefined): boolean =>
    tile?.x === Math.floor(animal.x / tileSizePx) && tile.y === Math.floor(animal.y / tileSizePx);
  const inTheWay =
    stands(tom?.errand?.goal) ||
    // (On his way there: from the milking stool to the brush he passes the cow's place.)
    (tom?.route.some(stands) ?? false) ||
    (tom?.activity === 'milk' && stands(spots.cow.tile)) ||
    (tom?.activity === 'brush' && stands(spots.llama.tile));
  // Along the rack, head down in the hay.
  return pasture.haySeconds > 0 || inTheWay ? { spot: null, facing: 'up' } : null;
}
