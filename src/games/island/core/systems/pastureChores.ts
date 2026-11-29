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
  /** Where the cow stands to be milked, and the llama to be brushed. */
  readonly cow: StandSpot;
  readonly llama: StandSpot;
}

export interface PastureState {
  /** Seconds of fresh hay left in the rack. */
  haySeconds: number;
  /** Tom is going through the gate. */
  gateOpen: boolean;
}

/**
 * An animal wanted somewhere: at a spot (map pixels), or at any free place along the rack
 * (`spot` null); and which way to stand there.
 */
export interface Call {
  readonly spot: { readonly x: number; readonly y: number } | null;
  readonly facing: Animal['facing'];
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

/** One step: the hay gets eaten (or Tom brings more), and the gate opens for him. */
export function updatePasture(
  pasture: PastureState,
  tom: Villager | null,
  spots: PastureSpots | null,
  stepSeconds: number,
  settings: IslandConfig['farm'],
  tileSizePx: number,
): void {
  pasture.haySeconds = Math.max(0, pasture.haySeconds - stepSeconds);
  if (!tom || !spots || tom.hidden) {
    pasture.gateOpen = false;
    return;
  }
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
  if (animal.kind === 'cow' && tom?.activity === 'milk') return at(spots.cow);
  if (animal.kind === 'llama' && tom?.activity === 'brush') return at(spots.llama);
  const stands = (tile: TilePoint | undefined): boolean =>
    tile?.x === Math.floor(animal.x / tileSizePx) && tile.y === Math.floor(animal.y / tileSizePx);
  const inTheWay =
    stands(tom?.errand?.goal) ||
    (tom?.activity === 'milk' && stands(spots.cow.tile)) ||
    (tom?.activity === 'brush' && stands(spots.llama.tile));
  // Along the rack, head down in the hay.
  return pasture.haySeconds > 0 || inTheWay ? { spot: null, facing: 'up' } : null;
}
