// The frozen lake as somewhere to be. Which tiles are ice (lake water and shallows with nothing on
// them: where the brook comes in it still runs), the island with the ice to walk on, and a loop for
// the villagers to skate: the biggest oval that fits well out on the ice (a tile clear of every
// bank), a place on the bank to step on and off from, and gentle curves out to the loop and back
// that meet it running its way (no sharp turn anywhere). Pure.
import {
  cellCount,
  floodFill,
  isInBounds,
  toIndex,
  toPoint,
  type TilePoint,
} from '@/shared/engine/grid';
import { hitboxAt, type Direction, type HitboxSize } from '../entities/player';
import { isLakeTile, TileId } from '../world/tiles';
import { NO_OBJECT, type World } from '../world/world';
import { boxHitsBlocked } from './movement';
import { biggestOval } from './rinkOval';
import { curveLine, headingOn, ovalLine, pointOn, type Line, type Point } from './rinkPaths';

export type { Point } from './rinkPaths';

export interface IceSheet {
  /** 1 on a tile of ice. */
  readonly ice: Uint8Array;
  /** The island with its ice to walk on (only `blocked` differs). */
  readonly world: World;
  /** 1 where you can get to on foot without crossing the ice (from the spawn). */
  readonly onFoot: Uint8Array;
}

/** Where the villagers skate: a loop out on the ice, and the ways to it from the bank and back. */
export interface Rink {
  /** Closed; skated the way it runs (px along it grow). */
  readonly loop: Line;
  /** The bank tile they step on from (and off onto), and which way the ice lies from it. */
  readonly entry: TilePoint;
  readonly facing: Direction;
  /** From the entry tile's middle out to the loop, meeting it `join` px along it. */
  readonly wayIn: Line;
  readonly join: number;
  /** Px along the way in from where it runs close by the loop (closer than `MERGE_PX`). */
  readonly mergeAt: number;
  /** Off the loop `leaveAt` px along it, back to the entry tile's middle. */
  readonly wayOut: Line;
  readonly leaveAt: number;
}

export interface RinkSettings {
  readonly minRadiusTiles: number;
  readonly maxRadiusTiles: number;
}

export function iceSheet(island: World): IceSheet | null {
  const size = island;
  const ice = new Uint8Array(cellCount(size));
  const blocked = Uint8Array.from(island.blocked);
  let any = false;
  for (let i = 0; i < ice.length; i++) {
    if (isLakeTile(island.terrain[i] ?? 0) && island.occupancy[i] === NO_OBJECT) {
      ice[i] = 1;
      blocked[i] = 0;
      any = true;
    }
  }
  if (!any) return null;
  const spawn = toIndex(size, island.spawn.x, island.spawn.y);
  const onFoot = floodFill(size, [spawn], (i) => island.blocked[i] === 0);
  return { ice, world: { ...island, blocked }, onFoot };
}

export function isIceAt(sheet: IceSheet, x: number, y: number, tileSizePx: number): boolean {
  const tx = Math.floor(x / tileSizePx);
  const ty = Math.floor(y / tileSizePx);
  return isInBounds(sheet.world, tx, ty) && sheet.ice[toIndex(sheet.world, tx, ty)] === 1;
}

/**
 * How far (px) along the loop past the nearest point the way in meets it (and before it, the way
 * out leaves it): longer is gentler. Tried in turn until the curves fit on the ice.
 */
const BLENDS_PX = [40, 32, 24, 16, 8, 0];
/** Nearer the loop than this (px), a skater coming out is in the way of those going round. */
export const MERGE_PX = 14;
/** How hard a way leans into its ends' directions (share of the straight distance). */
const CURVE_PULL = 0.45;

const FACING_TO: readonly (readonly [Direction, number, number])[] = [
  ['up', 0, -1],
  ['down', 0, 1],
  ['left', -1, 0],
  ['right', 1, 0],
];

/** Px along the loop to its point nearest `from`, and how far away that is. */
function nearestOnLoop(loop: Line, from: Point): { along: number; distance: number } {
  let along = 0;
  let distance = Infinity;
  loop.points.forEach((p, n) => {
    const d = Math.hypot(p.x - from.x, p.y - from.y);
    if (d < distance) {
      distance = d;
      along = n * loop.spacing;
    }
  });
  return { along, distance };
}

function wrap(along: number, length: number): number {
  return ((along % length) + length) % length;
}

/** A bank tile beside the ice: its middle, and which way the ice lies. */
interface Bank {
  readonly tile: TilePoint;
  readonly facing: Direction;
  readonly from: Point;
  readonly out: Point;
}

/** Curves from the bank out onto the loop and back off it, or null if none fits on the ice. */
function waysFor(
  sheet: IceSheet,
  loop: Line,
  bank: Bank,
  hitbox: HitboxSize,
  tile: number,
): Pick<Rink, 'wayIn' | 'join' | 'mergeAt' | 'wayOut' | 'leaveAt'> | null {
  const { from, out } = bank;
  const nearest = nearestOnLoop(loop, from).along;
  for (const blend of BLENDS_PX) {
    const join = wrap(nearest + blend, loop.length);
    const leaveAt = wrap(nearest - blend, loop.length);
    const to = pointOn(loop, join, true);
    const toHeading = headingOn(loop, join);
    const pullIn = Math.hypot(to.x - from.x, to.y - from.y) * CURVE_PULL;
    const wayIn = curveLine(
      from,
      { x: from.x + out.x * pullIn, y: from.y + out.y * pullIn },
      { x: to.x - toHeading.x * pullIn, y: to.y - toHeading.y * pullIn },
      to,
    );
    if (!clearGlide(sheet, wayIn, bank.tile, hitbox, tile)) continue;
    const off = pointOn(loop, leaveAt, true);
    const offHeading = headingOn(loop, leaveAt);
    const pullOut = Math.hypot(off.x - from.x, off.y - from.y) * CURVE_PULL;
    const wayOut = curveLine(
      off,
      { x: off.x + offHeading.x * pullOut, y: off.y + offHeading.y * pullOut },
      { x: from.x + out.x * pullOut, y: from.y + out.y * pullOut },
      from,
    );
    if (!clearGlide(sheet, wayOut, bank.tile, hitbox, tile)) continue;
    return { wayIn, join, mergeAt: mergeAlong(wayIn, loop), wayOut, leaveAt };
  }
  return null;
}

/** Open ground the villagers walk (`roam`; not the dock) beside the ice, nearest the loop first. */
function banksBeside(
  sheet: IceSheet,
  island: World,
  roam: ReadonlySet<number>,
  loop: Line,
  tile: number,
): Bank[] {
  const { world, ice } = sheet;
  const banks: { bank: Bank; distance: number }[] = [];
  for (const i of roam) {
    if (island.blocked[i] !== 0 || island.terrain[i] === TileId.Dock || ice[i] === 1) continue;
    const { x, y } = toPoint(world, i);
    const side = FACING_TO.find(
      ([, dx, dy]) =>
        isInBounds(world, x + dx, y + dy) && ice[toIndex(world, x + dx, y + dy)] === 1,
    );
    if (!side) continue;
    const from = { x: (x + 0.5) * tile, y: (y + 0.5) * tile };
    banks.push({
      bank: { tile: { x, y }, facing: side[0], from, out: { x: side[1], y: side[2] } },
      distance: nearestOnLoop(loop, from).distance,
    });
  }
  // (Ties go to the earlier tile, so the choice never depends on the set's order.)
  banks.sort(
    (a, b) =>
      a.distance - b.distance || a.bank.tile.y - b.bank.tile.y || a.bank.tile.x - b.bank.tile.x,
  );
  return banks.map((b) => b.bank);
}

/** How far along the way in it first comes within `MERGE_PX` of the loop. */
function mergeAlong(wayIn: Line, loop: Line): number {
  const at = wayIn.points.findIndex((p) => nearestOnLoop(loop, p).distance < MERGE_PX);
  return at < 0 ? wayIn.length : at * wayIn.spacing;
}

/** Along a way: on the ice (once off the bank tile), the skater's feet never on anything blocked. */
function clearGlide(
  sheet: IceSheet,
  way: Line,
  bank: TilePoint,
  hitbox: HitboxSize,
  tile: number,
): boolean {
  return way.points.every(({ x, y }) => {
    if (boxHitsBlocked(sheet.world, hitboxAt(x, y, hitbox), tile)) return false;
    const tx = Math.floor(x / tile);
    const ty = Math.floor(y / tile);
    if (tx === bank.x && ty === bank.y) return true;
    return isInBounds(sheet.world, tx, ty) && sheet.ice[toIndex(sheet.world, tx, ty)] === 1;
  });
}

/** The villagers' rink on this island's ice, or null if there is no room for one. */
export function iceRink(
  sheet: IceSheet,
  island: World,
  roam: ReadonlySet<number>,
  hitbox: HitboxSize,
  settings: RinkSettings,
  tileSizePx: number,
): Rink | null {
  const oval = biggestOval(sheet, settings, tileSizePx);
  if (!oval) return null;
  const loop = ovalLine(oval.cx, oval.cy, oval.rx, oval.ry);
  for (const bank of banksBeside(sheet, island, roam, loop, tileSizePx)) {
    const ways = waysFor(sheet, loop, bank, hitbox, tileSizePx);
    if (ways) return { loop, entry: bank.tile, facing: bank.facing, ...ways };
  }
  return null;
}
