// The shy fox. On some dry nights, once the village has gone to bed, it slips out from behind a
// tree, trots in over the fence, stops for a sniff or a sit-down here and there, and slips away
// behind another tree. It is wary: it stops and looks at you when it notices you, and bolts for the
// nearest cover if you come close. Stand (or sit) still for a moment and it lets you be a lot
// nearer. Where and when it comes is worked out from the island and the stretch of the day (its
// own dice), so nothing else on the island changes because of it. Pure.
import { approach } from '@/shared/engine/math';
import { createRng, hashCoords, type Rng } from '@/shared/engine/random';
import type { IslandConfig } from '../config';
import type { World } from '../world/world';
import { tileUnder } from './bodies';
import { duringTimes } from './dayNight';
import {
  foxWays,
  wayTo,
  type Den,
  type FoxPlaces,
  type FoxWays,
  type Scare,
  type Waypoint,
} from './foxWays';

export type FoxFacing = 'left' | 'right' | 'up' | 'down';
/** What it does while it stands still: looks at you (or about), noses the ground, sits down. */
export type FoxPause = 'look' | 'sniff' | 'sit';
type FoxSettings = IslandConfig['fox'];

interface Point {
  readonly x: number;
  readonly y: number;
}

/** The fox while it is out. */
export interface FoxVisit {
  x: number;
  y: number;
  previousX: number;
  previousY: number;
  facing: FoxFacing;
  /** What is left of its way. */
  way: Waypoint[];
  /** Where the bit of way it is on began (for the arc of a leap). */
  legFrom: Point;
  speedPx: number;
  /** Map px covered so far (its legs keep time with the ground). */
  stridePx: number;
  /** How high a leap has taken it (0 on the ground .. 1 at the top), now and a step ago. */
  lift: number;
  previousLift: number;
  pause: { kind: FoxPause; seconds: number } | null;
  /** Tiles it still means to stop on. */
  stops: number[];
  /** Off home (to a den), and whether it is running for it. */
  homeward: boolean;
  bolting: boolean;
  /** It has stopped to look at you already. */
  noticedYou: boolean;
  /** Seconds before it may think again about which way to run. */
  rethink: number;
  /** The den it came out of. */
  readonly from: Den;
  readonly rng: Rng;
}

export interface Fox {
  visit: FoxVisit | null;
  /** The stretch of the day last looked at (null: not yet). */
  slot: number | null;
  /** How long the player has kept still (seconds). */
  stillSeconds: number;
}

/** What the night is like for a fox just now. */
export interface FoxNight {
  readonly world: World;
  readonly places: FoxPlaces;
  readonly day: number;
  /** The clock (0..1), and the time the scene shows (the same unless day or night is held). */
  readonly time: number;
  readonly shownTime: number;
  readonly dry: boolean;
  /** The player (map px), or null while indoors. */
  readonly player: (Point & { readonly moving: boolean }) | null;
  /** Villagers out of doors (map px). */
  readonly villagers: readonly Point[];
  /** Tiles taken by sleeping animals, the snowman, the fir tree (asked only when it plans a way). */
  readonly taken: () => ReadonlySet<number>;
}

const FOX_SALT = 0xf0c5;
const UINT32 = 0x1_0000_0000;
/** How quickly it gets up to speed, trotting and bolting (higher = quicker). */
const TROT_EASE = 5;
const BOLT_EASE = 14;
/** It slows to a stop over the last bit before a pause: at most this many times what's left, per second. */
const BRAKE_PER_SECOND = 4;
const SLOWEST_TILES_PER_SECOND = 0.6;
/** It looks this far along its way to decide which way to face (tiles): no flickering on diagonals. */
const LOOK_AHEAD_TILES = 1.5;
/** It turns from sideways to up or down (or back) only when that is clearly the way it goes. */
const TURN_BIAS = 1.35;
/** How long it stands looking at you when it first notices you (seconds). */
const NOTICE_SECONDS = 1.4;
/** While bolting it looks again for a way out this often (seconds), if someone heads it off. */
const RETHINK_SECONDS = 0.5;
const HEADED_OFF_TILES = 2.2;
/** A way out right beside somebody is no way out: dens this much further than shy are better. */
const DEN_CLEAR_TILES = 1.5;

export function createFox(): Fox {
  return { visit: null, slot: null, stillSeconds: 0 };
}

/** Out where it can be seen (not behind the tree it has just come out from). */
export function foxInView(visit: FoxVisit, tileSizePx: number): boolean {
  return Math.hypot(visit.x - visit.from.x, visit.y - visit.from.y) > tileSizePx * 1.5;
}

/** One fixed step: the fox goes about its visit, or a new one may begin. */
export function updateFox(
  fox: Fox,
  night: FoxNight,
  stepSeconds: number,
  settings: FoxSettings,
  tileSizePx: number,
): void {
  fox.stillSeconds = night.player && !night.player.moving ? fox.stillSeconds + stepSeconds : 0;
  if (fox.visit) {
    if (stepVisit(fox.visit, fox, night, stepSeconds, settings, tileSizePx)) fox.visit = null;
  }
  const slot = night.day * settings.slotsPerDay + Math.floor(night.time * settings.slotsPerDay);
  if (slot === fox.slot) return;
  // (Arriving partway through a stretch of the night: the next one may bring it.)
  const arriving = fox.slot === null;
  fox.slot = slot;
  if (arriving || fox.visit || !night.player || !foxHour(night, settings)) return;
  const { generationSeed } = night.world;
  if (hashCoords(slot, 1, generationSeed ^ FOX_SALT) / UINT32 >= settings.chance) return;
  const rng = createRng(hashCoords(slot, 2, generationSeed ^ FOX_SALT));
  fox.visit = setOut(fox, night, rng, settings, tileSizePx);
}

const foxHour = (night: FoxNight, settings: FoxSettings): boolean =>
  night.dry && duringTimes(night.shownTime, settings.hours);

/** Who it keeps clear of, and by how much (in tiles; you less once you've kept still a while). */
function scaresNow(fox: Fox, night: FoxNight, settings: FoxSettings, tileSizePx: number): Scare[] {
  const at = (p: Point, tiles: number): Scare => ({
    x: p.x / tileSizePx - 0.5,
    y: p.y / tileSizePx - 0.5,
    tiles,
  });
  const still = fox.stillSeconds >= settings.stillSeconds;
  return [
    ...(night.player ? [at(night.player, still ? settings.stillShyTiles : settings.shyTiles)] : []),
    ...night.villagers.map((v) => at(v, settings.villagerShyTiles)),
  ];
}

const tilesAway = (p: Point, scare: Scare, tileSizePx: number): number =>
  Math.hypot(p.x / tileSizePx - 0.5 - scare.x, p.y / tileSizePx - 0.5 - scare.y);

/** A visit setting out: from behind a tree, to a stop or two in the village (null: no way there). */
function setOut(
  fox: Fox,
  night: FoxNight,
  rng: Rng,
  settings: FoxSettings,
  tileSizePx: number,
): FoxVisit | null {
  const { world, places } = night;
  const scares = scaresNow(fox, night, settings, tileSizePx);
  const clear = (p: Point, extra: number): boolean =>
    scares.every((s) => tilesAway(p, s, tileSizePx) > s.tiles + extra);
  const dens = places.dens.filter((den) => clear(den, DEN_CLEAR_TILES));
  const spots = places.stops.filter((tile) => clear(middleOf(world, tile, tileSizePx), 1));
  if (dens.length === 0 || spots.length === 0) return null;
  const from = rng.pick(dens);
  // (Most nights something in the village smells too good to pass by.)
  const smells = spots.filter((tile) => places.sniffs.has(tile));
  const stops = Array.from({ length: rng.int(settings.stops.min, settings.stops.max) }, (_, i) =>
    rng.pick(i === 0 && smells.length > 0 && rng.chance(settings.sniffChance) ? smells : spots),
  );
  const visit: FoxVisit = {
    x: from.x,
    y: from.y,
    previousX: from.x,
    previousY: from.y,
    facing: 'up',
    way: [],
    legFrom: from,
    speedPx: 0,
    stridePx: 0,
    lift: 0,
    previousLift: 0,
    pause: null,
    stops,
    homeward: false,
    bolting: false,
    noticedYou: false,
    rethink: 0,
    from,
    rng,
  };
  return nextStop(visit, fox, night, settings, tileSizePx) ? visit : null;
}

/** On to the next stop it can get to (false: none left). */
function nextStop(
  visit: FoxVisit,
  fox: Fox,
  night: FoxNight,
  settings: FoxSettings,
  tileSizePx: number,
): boolean {
  if (visit.stops.length === 0) return false;
  const ways = waysFrom(visit, night, scaresNow(fox, night, settings, tileSizePx), tileSizePx);
  for (let stop = visit.stops.shift(); stop !== undefined; stop = visit.stops.shift()) {
    const way = wayTo(night.world, ways, stop, tileSizePx);
    if (way && way.length > 0) {
      setOff(visit, way);
      return true;
    }
  }
  return false;
}

const waysFrom = (
  visit: Point,
  night: FoxNight,
  scares: readonly Scare[],
  tileSizePx: number,
): FoxWays =>
  foxWays(night.world, tileUnder(visit, night.world, tileSizePx), night.taken(), scares);

function setOff(visit: FoxVisit, way: Waypoint[]): void {
  visit.way = way;
  visit.legFrom = { x: visit.x, y: visit.y };
  visit.pause = null;
}

/** Makes for a den: strolling home, another than it came from; bolting, the quickest to reach. */
function goHome(
  visit: FoxVisit,
  bolting: boolean,
  fox: Fox,
  night: FoxNight,
  settings: FoxSettings,
  tileSizePx: number,
): void {
  visit.homeward = true;
  visit.bolting = bolting;
  visit.rethink = RETHINK_SECONDS;
  visit.stops = [];
  const { world, places } = night;
  const scares = scaresNow(fox, night, settings, tileSizePx);
  const clear = (den: Den): boolean =>
    scares.every((s) => tilesAway(den, s, tileSizePx) > s.tiles + DEN_CLEAR_TILES);
  // (Hemmed in on all sides it makes a dash for it, past whoever is there.)
  for (const heeded of [scares, []]) {
    const ways = waysFrom(visit, night, heeded, tileSizePx);
    const within = places.dens.filter((den) => Number.isFinite(ways.cost[den.tile] ?? Infinity));
    const away = within.filter((den) => clear(den) && (bolting || den !== visit.from));
    const dens = away.length > 0 ? away : within;
    if (dens.length === 0) continue;
    const costOf = (den: Den): number => ways.cost[den.tile] ?? Infinity;
    const den = bolting
      ? dens.reduce((best, d) => (costOf(d) < costOf(best) ? d : best))
      : visit.rng.pick(dens);
    const way = wayTo(world, ways, den.tile, tileSizePx) ?? [];
    setOff(visit, [...way, { x: den.x, y: den.y, leap: false }]);
    return;
  }
}

/** One step of a visit; true once it has slipped out of sight again. */
function stepVisit(
  visit: FoxVisit,
  fox: Fox,
  night: FoxNight,
  stepSeconds: number,
  settings: FoxSettings,
  tileSizePx: number,
): boolean {
  visit.previousX = visit.x;
  visit.previousY = visit.y;
  visit.previousLift = visit.lift;
  visit.rethink = Math.max(0, visit.rethink - stepSeconds);
  // (In the air there's no changing its mind.)
  if (visit.lift === 0) mindOthers(visit, fox, night, settings, tileSizePx);
  if (visit.pause) {
    visit.speedPx = 0;
    visit.pause.seconds -= stepSeconds;
    if (visit.pause.seconds > 0) return false;
    visit.pause = null;
    // (It only stopped to look at you: on with its way.)
    if (visit.way.length > 0) return false;
    if (!nextStop(visit, fox, night, settings, tileSizePx)) {
      goHome(visit, false, fox, night, settings, tileSizePx);
    }
    return false;
  }
  walk(visit, stepSeconds, settings, tileSizePx);
  if (visit.way.length > 0) return false;
  if (visit.homeward) return true;
  const smell = night.places.sniffs.has(tileUnder(visit, night.world, tileSizePx));
  visit.pause = {
    kind: smell ? 'sniff' : visit.rng.pick(['sniff', 'sniff', 'sit', 'look'] as const),
    seconds: visit.rng.range(settings.pauseSeconds.min, settings.pauseSeconds.max),
  };
  return false;
}

/** Anybody too close, and it bolts; you a little further off, and it stops to look; day or rain, home. */
function mindOthers(
  visit: FoxVisit,
  fox: Fox,
  night: FoxNight,
  settings: FoxSettings,
  tileSizePx: number,
): void {
  const scares = scaresNow(fox, night, settings, tileSizePx);
  const nearer = (tiles: (scare: Scare) => number): boolean =>
    scares.some((s) => tilesAway(visit, s, tileSizePx) < tiles(s));
  if (visit.bolting) {
    if (visit.rethink === 0 && nearer(() => HEADED_OFF_TILES)) {
      goHome(visit, true, fox, night, settings, tileSizePx);
    }
    return;
  }
  if (nearer((s) => s.tiles)) {
    goHome(visit, true, fox, night, settings, tileSizePx);
    return;
  }
  if (!visit.homeward && !foxHour(night, settings)) {
    goHome(visit, false, fox, night, settings, tileSizePx);
    return;
  }
  const { player } = night;
  if (!player || visit.noticedYou || !foxInView(visit, tileSizePx)) return;
  if (Math.hypot(player.x - visit.x, player.y - visit.y) > settings.noticeTiles * tileSizePx)
    return;
  visit.noticedYou = true;
  visit.facing = facingFor(player.x - visit.x, player.y - visit.y, visit.facing, 1);
  visit.pause = { kind: 'look', seconds: Math.max(NOTICE_SECONDS, visit.pause?.seconds ?? 0) };
}

/** Along its way, easing up to speed and slowing before a pause; leaping where a fence is in it. */
function walk(
  visit: FoxVisit,
  stepSeconds: number,
  settings: FoxSettings,
  tileSizePx: number,
): void {
  const trot = settings.trotTilesPerSecond * tileSizePx;
  const pace = visit.bolting ? settings.boltTilesPerSecond * tileSizePx : trot;
  const brake = visit.homeward ? Infinity : wayLeftPx(visit) * BRAKE_PER_SECOND;
  const slowest = SLOWEST_TILES_PER_SECOND * tileSizePx;
  const eased = approach(visit.speedPx, pace, visit.bolting ? BOLT_EASE : TROT_EASE, stepSeconds);
  visit.speedPx = Math.max(slowest, Math.min(eased, brake));
  // (A leap is never slower than a trot: it would hang in the air.)
  if (visit.way[0]?.leap) visit.speedPx = Math.max(visit.speedPx, trot);
  faceAhead(visit, tileSizePx);
  let left = visit.speedPx * stepSeconds;
  visit.stridePx += left;
  for (let next = visit.way[0]; next && left > 0; next = visit.way[0]) {
    const away = Math.hypot(next.x - visit.x, next.y - visit.y);
    if (away > left) {
      visit.x += ((next.x - visit.x) / away) * left;
      visit.y += ((next.y - visit.y) / away) * left;
      break;
    }
    visit.x = next.x;
    visit.y = next.y;
    left -= away;
    visit.way.shift();
    visit.legFrom = { x: next.x, y: next.y };
  }
  visit.lift = liftNow(visit);
}

/** How high it is now: an even arc from where it leapt to where it lands. */
function liftNow(visit: FoxVisit): number {
  const next = visit.way[0];
  if (!next?.leap) return 0;
  const { legFrom } = visit;
  const whole = Math.hypot(next.x - legFrom.x, next.y - legFrom.y);
  const done = Math.hypot(visit.x - legFrom.x, visit.y - legFrom.y);
  return whole > 0 ? Math.sin(Math.PI * Math.min(1, done / whole)) : 0;
}

function wayLeftPx(visit: FoxVisit): number {
  let at: Point = visit;
  let sum = 0;
  for (const point of visit.way) {
    sum += Math.hypot(point.x - at.x, point.y - at.y);
    at = point;
  }
  return sum;
}

/** Faces where it will be in a moment (in a leap, where it lands), so a zigzag way doesn't show. */
function faceAhead(visit: FoxVisit, tileSizePx: number): void {
  let at: Point = visit;
  let left = LOOK_AHEAD_TILES * tileSizePx;
  for (const point of visit.way) {
    const away = Math.hypot(point.x - at.x, point.y - at.y);
    if (away >= left) {
      at = {
        x: at.x + ((point.x - at.x) / away) * left,
        y: at.y + ((point.y - at.y) / away) * left,
      };
      break;
    }
    at = point;
    left -= away;
    if (point.leap) break;
  }
  visit.facing = facingFor(at.x - visit.x, at.y - visit.y, visit.facing, TURN_BIAS);
}

function facingFor(dx: number, dy: number, now: FoxFacing, bias: number): FoxFacing {
  if (dx === 0 && dy === 0) return now;
  const sideways = now === 'left' || now === 'right';
  const across = Math.abs(dx) * (sideways ? bias : 1);
  const along = Math.abs(dy) * (sideways ? 1 : bias);
  if (across >= along) return dx < 0 ? 'left' : 'right';
  return dy < 0 ? 'up' : 'down';
}

const middleOf = (world: World, tile: number, tileSizePx: number): Point => ({
  x: ((tile % world.width) + 0.5) * tileSizePx,
  y: (Math.floor(tile / world.width) + 0.5) * tileSizePx,
});
