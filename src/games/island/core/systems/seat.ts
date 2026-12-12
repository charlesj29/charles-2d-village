// Benches: sitting down and standing up again. Anyone can sit (the player,
// villagers): on the free bench tile nearest them, facing out (or the way the
// seat faces: the stools by the campfire face the fire), feet just in front of
// the bench row (so they're drawn in front of it; the renderer lifts the sitting
// sprite onto the seat). Where they stood is remembered for standing up.
// The hot spring works the same way, with seats in the water instead. On the lookout they
// walk up its steps, then stand on top looking out (one at a time).
import type { Direction, Player } from '../entities/player';
import { OBJECT_REGISTRY } from '../world/objects';
import { lighthouseClimb } from '../world/lighthouse';
import { lookoutClimb, seaSide } from '../world/lookout';
import type { WorldObject } from '../world/world';

/** Sitting, the feet rest just in front of the bench row (so the sitter draws in front of it). */
const SEAT_IN_FRONT_PX = 1;

/**
 * The hot spring's two seats in the water (map px from its top-left, where the feet are):
 * side by side, low enough in the pool that its near rim is drawn in front of the soaker.
 */
export const SOAK_SEATS_PX: readonly { readonly x: number; readonly y: number }[] = [
  { x: 22, y: 37 },
  { x: 42, y: 37 },
];

/** True for things you climb (the lookout, the lighthouse). */
export function isLookoutSeat(seat: WorldObject): boolean {
  const interaction = OBJECT_REGISTRY[seat.kind].interaction;
  return interaction !== undefined && 'sit' in interaction && interaction.climb === true;
}

/** True for things you sit in rather than on (the hot spring). */
export function isSoakSeat(seat: WorldObject): boolean {
  const interaction = OBJECT_REGISTRY[seat.kind].interaction;
  return interaction !== undefined && 'sit' in interaction && interaction.soak === true;
}

/**
 * Sits down on a bench (or chair, or log seat), or into the hot spring: on the
 * free spot nearest where they stand (`others`: who else might be sitting
 * there already, so two never share a spot). False if every spot is taken.
 */
export function sitOn(
  body: Player,
  bench: WorldObject,
  tileSizePx: number,
  others: readonly Player[] = [],
): boolean {
  const interaction = OBJECT_REGISTRY[bench.kind].interaction;
  const faces = interaction && 'sit' in interaction ? (interaction.faces ?? 'down') : 'down';
  if (isLookoutSeat(bench)) return startClimb(body, bench, tileSizePx, others);
  const spots = freeSpots(body, bench, tileSizePx, others);
  const byDistance = [...spots].sort((a, b) => Math.abs(a.x - body.x) - Math.abs(b.x - body.x));
  const spot = byDistance[0];
  if (!spot) return false;
  settle(body, spot.x, spot.y, isSoakSeat(bench), faces);
  return true;
}

/** The places on a seat nobody else sits on. */
export function freeSpots(
  body: Player,
  bench: WorldObject,
  tileSizePx: number,
  others: readonly Player[],
): { x: number; y: number }[] {
  const spots = isSoakSeat(bench) ? soakSpots(bench, tileSizePx) : benchSpots(bench, tileSizePx);
  return spots.filter(
    (spot) =>
      !others.some((o) => o !== body && o.sitting !== null && o.x === spot.x && o.y === spot.y),
  );
}

/** One spot per bench tile: feet just in front of the bench row. */
function benchSpots(bench: WorldObject, tileSizePx: number): { x: number; y: number }[] {
  const { footprint } = OBJECT_REGISTRY[bench.kind];
  return Array.from({ length: footprint.width }, (_, i) => ({
    x: (bench.x + i + 0.5) * tileSizePx,
    y: (bench.y + footprint.height) * tileSizePx + SEAT_IN_FRONT_PX,
  }));
}

/** The hot spring's seats in the water. */
function soakSpots(spring: WorldObject, tileSizePx: number): { x: number; y: number }[] {
  const left = spring.x * tileSizePx;
  const top = spring.y * tileSizePx;
  return SOAK_SEATS_PX.map((seat) => ({ x: left + seat.x, y: top + seat.y }));
}

/** Sets off up the lookout's steps, or in at the lighthouse door (if nobody else is up there). */
function startClimb(
  body: Player,
  lookout: WorldObject,
  tileSizePx: number,
  others: readonly Player[],
): boolean {
  if (others.some((o) => o !== body && o.sitting?.climb)) return false;
  const interaction = OBJECT_REGISTRY[lookout.kind].interaction;
  const view = interaction && 'sit' in interaction ? (interaction.view ?? 'sky') : 'sky';
  const sea = view === 'sea';
  const { path, top } = (sea ? lighthouseClimb : lookoutClimb)(lookout, body, tileSizePx);
  body.sitting = {
    standX: body.x,
    standY: body.y,
    soaking: false,
    climb: {
      path,
      top,
      seaward: sea ? 'up' : seaSide(lookout.kind),
      footY: (lookout.y + OBJECT_REGISTRY[lookout.kind].footprint.height) * tileSizePx,
      view,
      walked: 0,
      onTop: false,
    },
  };
  return true;
}

/** One step of the way up, at a stroll; on top, stands looking out to sea. */
export function stepClimb(body: Player, stepSeconds: number, speedPx: number): void {
  const climb = body.sitting?.climb;
  body.moving = false;
  if (!climb || climb.onTop) return;
  climb.walked += speedPx * stepSeconds;
  let left = climb.walked;
  for (let i = 1; i < climb.path.length; i++) {
    const from = climb.path[i - 1];
    const to = climb.path[i];
    if (!from || !to) break;
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    if (left > length) {
      left -= length;
      continue;
    }
    const k = length > 0 ? left / length : 1;
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    body.x = from.x + dx * k;
    body.y = from.y + dy * k;
    body.facing =
      Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
    body.moving = true;
    body.running = false;
    return;
  }
  climb.onTop = true;
  body.x = climb.top.x;
  body.y = climb.top.y;
  body.facing = climb.seaward;
}

function settle(
  body: Player,
  x: number,
  y: number,
  soaking: boolean,
  facing: Direction,
  onGround = false,
): void {
  body.sitting = { standX: body.x, standY: body.y, soaking, ...(onGround ? { onGround } : {}) };
  body.x = x;
  body.y = y;
  body.previousX = body.x;
  body.previousY = body.y;
  body.facing = facing;
  body.moving = false;
}

/** Sits down right where they stand, on a stool of their own. */
export function sitHere(body: Player, facing: Direction): void {
  settle(body, body.x, body.y, false, facing);
}

/** Sits down on the ground (a picnic blanket), there. */
export function sitOnGround(body: Player, x: number, y: number, facing: Direction): void {
  settle(body, x, y, false, facing, true);
}

/** Stands up from a bench, back where they were before sitting down. */
export function standUp(body: Player): void {
  if (!body.sitting) return;
  body.x = body.sitting.standX;
  body.y = body.sitting.standY;
  body.previousX = body.x;
  body.previousY = body.y;
  // Back at the foot of the steps, facing the way they came.
  if (body.sitting.climb) body.facing = 'down';
  body.sitting = null;
}
