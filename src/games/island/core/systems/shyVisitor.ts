// A shy animal that now and then comes by: the fox in the sleeping village (`fox.ts`), the deer at the edge
// of the woods and the hedgehog under the trees (`forestVisitors.ts`). It slips out from behind a tree, wanders
// to a stop or two, and slips away behind another tree. It is wary: it stops and looks at you when it notices you, and
// bolts for the nearest cover if you come close (or curls up until you have gone). Stand (or sit) still for a
// moment and it lets you be a lot nearer. Where and when it comes is worked out from the island
// and the stretch of the day (its own dice), so nothing else on the island changes because of it. Pure.
import { approach } from '@/shared/engine/math';
import { createRng, hashCoords, type Rng } from '@/shared/engine/random';
import type { World } from '../world/world';
import { tileUnder } from './bodies';
import { foxWays, wayTo, type Den, type FoxWays, type Scare, type Waypoint } from './foxWays';

export type VisitorFacing = 'left' | 'right' | 'up' | 'down';
/** What it does while it stands still: looks at you (or about), noses the ground, sits down, lies curled up. */
export type VisitorPause = 'look' | 'sniff' | 'sit' | 'curl';

interface Span {
  readonly min: number;
  readonly max: number;
}

/** How it comes and goes, and how shy it is (the config says what each means: `fox`, `deer`, `hedgehog`). */
export interface VisitorSettings {
  readonly slotsPerDay: number;
  readonly chance: number;
  readonly stops: Span;
  readonly pauseSeconds: Span;
  readonly sniffChance: number;
  readonly trotTilesPerSecond: number;
  readonly boltTilesPerSecond: number;
  readonly noticeTiles: number;
  readonly shyTiles: number;
  readonly stillShyTiles: number;
  readonly stillSeconds: number;
  readonly villagerShyTiles: number;
  /** Set: it comes only where you are, out of a den and to stops at most this far from you (tiles). */
  readonly nearYouTiles?: { readonly den: number; readonly stop: number };
  /** Set: it never bolts, but curls up, until nobody has been near for this long. */
  readonly curlSeconds?: number;
}

/** What makes it itself: its own dice, and what it does at its stops (one of these, at random). */
export interface VisitorHabits {
  readonly salt: number;
  readonly pauses: readonly VisitorPause[];
}

/** Where it hides and where it stops. */
export interface VisitorPlaces {
  readonly dens: readonly Den[];
  readonly stops: readonly number[];
  /** Stops with something worth a sniff. */
  readonly sniffs: ReadonlyMap<number, unknown>;
}

interface Point {
  readonly x: number;
  readonly y: number;
}

/** The animal while it is out. */
export interface Visit {
  x: number;
  y: number;
  previousX: number;
  previousY: number;
  facing: VisitorFacing;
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
  pause: { kind: VisitorPause; seconds: number } | null;
  /** Tiles it still means to stop on. */
  stops: number[];
  /** Off home (to a den), and whether it is running for it. */
  homeward: boolean;
  bolting: boolean;
  /** It has stopped to look at you already. */
  noticedYou: boolean;
  /** Seconds before it may think again about which way to run. */
  rethink: number;
  /** How long it has stood waiting for somebody in its way (seconds). */
  waited: number;
  /** The den it came out of. */
  readonly from: Den;
  readonly rng: Rng;
}

export interface ShyVisitor {
  visit: Visit | null;
  /** The stretch of the day last looked at (null: not yet). */
  slot: number | null;
  /** How long the player has kept still (seconds). */
  stillSeconds: number;
}

/** How things are for it just now. */
export interface VisitorScene {
  readonly world: World;
  readonly places: VisitorPlaces;
  readonly day: number;
  /** The clock (0..1). */
  readonly time: number;
  /** Its hour, its season and its weather: it may come (once not, it makes for home). */
  readonly isTime: boolean;
  /** The player (map px), or null while indoors. */
  readonly player: (Point & { readonly moving: boolean }) | null;
  /** Who else is about that it keeps clear of (map px). */
  readonly others: readonly Point[];
  /** Tiles taken by sleeping animals, the snowman, the fir tree (asked only when it plans a way). */
  readonly taken: () => ReadonlySet<number>;
}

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
/** Somebody this far ahead on its way (tiles), and it waits this long (seconds), then goes round. */
const WAIT_TILES = 0.9;
const WAIT_SECONDS = 1;
const HEADED_OFF_TILES = 2.2;
/** A way out right beside somebody is no way out: dens this much further than shy are better. */
const DEN_CLEAR_TILES = 1.5;

export function createVisitor(): ShyVisitor {
  return { visit: null, slot: null, stillSeconds: 0 };
}

/** Out where it can be seen (not behind the tree it has just come out from). */
export function visitInView(visit: Visit, tileSizePx: number): boolean {
  return Math.hypot(visit.x - visit.from.x, visit.y - visit.from.y) > tileSizePx * 1.5;
}

/** One fixed step: it goes about its visit, or a new one may begin. */
export function updateVisitor(
  animal: ShyVisitor,
  scene: VisitorScene,
  habits: VisitorHabits,
  stepSeconds: number,
  settings: VisitorSettings,
  tileSizePx: number,
): void {
  animal.stillSeconds =
    scene.player && !scene.player.moving ? animal.stillSeconds + stepSeconds : 0;
  if (animal.visit) {
    if (stepVisit(animal.visit, animal, scene, habits, stepSeconds, settings, tileSizePx))
      animal.visit = null;
  }
  const slot = scene.day * settings.slotsPerDay + Math.floor(scene.time * settings.slotsPerDay);
  if (slot === animal.slot) return;
  // (Arriving partway through a stretch of the day: the next one may bring it.)
  const arriving = animal.slot === null;
  animal.slot = slot;
  if (arriving || animal.visit || !scene.player || !scene.isTime) return;
  const { generationSeed } = scene.world;
  if (hashCoords(slot, 1, generationSeed ^ habits.salt) / UINT32 >= settings.chance) return;
  const rng = createRng(hashCoords(slot, 2, generationSeed ^ habits.salt));
  animal.visit = setOut(animal, scene, rng, settings, tileSizePx);
}

/** Who it keeps clear of, and by how much (in tiles; you less once you've kept still a while). */
function scaresNow(
  animal: ShyVisitor,
  scene: VisitorScene,
  settings: VisitorSettings,
  tileSizePx: number,
): Scare[] {
  const at = (p: Point, tiles: number): Scare => ({
    x: p.x / tileSizePx - 0.5,
    y: p.y / tileSizePx - 0.5,
    tiles,
  });
  const still = animal.stillSeconds >= settings.stillSeconds;
  return [
    ...(scene.player ? [at(scene.player, still ? settings.stillShyTiles : settings.shyTiles)] : []),
    ...scene.others.map((v) => at(v, settings.villagerShyTiles)),
  ];
}

const tilesAway = (p: Point, scare: Scare, tileSizePx: number): number =>
  Math.hypot(p.x / tileSizePx - 0.5 - scare.x, p.y / tileSizePx - 0.5 - scare.y);

/** A visit setting out: from behind a tree, to a stop or two (null: no way there). */
function setOut(
  animal: ShyVisitor,
  scene: VisitorScene,
  rng: Rng,
  settings: VisitorSettings,
  tileSizePx: number,
): Visit | null {
  const { world, places } = scene;
  const scares = scaresNow(animal, scene, settings, tileSizePx);
  const clear = (p: Point, extra: number): boolean =>
    scares.every((s) => tilesAway(p, s, tileSizePx) > s.tiles + extra);
  const { player } = scene;
  const { nearYouTiles } = settings;
  const nearYou = (p: Point, tiles = Infinity): boolean =>
    !player || Math.hypot(p.x - player.x, p.y - player.y) <= tiles * tileSizePx;
  const dens = places.dens.filter(
    (den) => clear(den, DEN_CLEAR_TILES) && nearYou(den, nearYouTiles?.den),
  );
  const spots = places.stops.filter((tile) => {
    const middle = middleOf(world, tile, tileSizePx);
    return clear(middle, 1) && nearYou(middle, nearYouTiles?.stop);
  });
  if (dens.length === 0 || spots.length === 0) return null;
  const from = rng.pick(dens);
  // (Mostly something smells too good to pass by.)
  const smells = spots.filter((tile) => places.sniffs.has(tile));
  const stops = Array.from({ length: rng.int(settings.stops.min, settings.stops.max) }, (_, i) =>
    rng.pick(i === 0 && smells.length > 0 && rng.chance(settings.sniffChance) ? smells : spots),
  );
  const visit: Visit = {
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
    waited: 0,
    from,
    rng,
  };
  return nextStop(visit, animal, scene, settings, tileSizePx) ? visit : null;
}

/** On to the next stop it can get to (false: none left). */
function nextStop(
  visit: Visit,
  animal: ShyVisitor,
  scene: VisitorScene,
  settings: VisitorSettings,
  tileSizePx: number,
): boolean {
  if (visit.stops.length === 0) return false;
  const ways = waysFrom(visit, scene, scaresNow(animal, scene, settings, tileSizePx), tileSizePx);
  for (let stop = visit.stops.shift(); stop !== undefined; stop = visit.stops.shift()) {
    const way = wayTo(scene.world, ways, stop, tileSizePx);
    if (way && way.length > 0) {
      setOff(visit, way);
      return true;
    }
  }
  return false;
}

const waysFrom = (
  visit: Point,
  scene: VisitorScene,
  scares: readonly Scare[],
  tileSizePx: number,
): FoxWays =>
  foxWays(scene.world, tileUnder(visit, scene.world, tileSizePx), scene.taken(), scares);

function setOff(visit: Visit, way: Waypoint[]): void {
  visit.way = way;
  visit.legFrom = { x: visit.x, y: visit.y };
  visit.pause = null;
}

/** Makes for a den: strolling home, another than it came from; bolting, the quickest to reach. */
function goHome(
  visit: Visit,
  bolting: boolean,
  animal: ShyVisitor,
  scene: VisitorScene,
  settings: VisitorSettings,
  tileSizePx: number,
): void {
  visit.homeward = true;
  visit.bolting = bolting;
  visit.rethink = RETHINK_SECONDS;
  visit.stops = [];
  const { world, places } = scene;
  const scares = scaresNow(animal, scene, settings, tileSizePx);
  const clear = (den: Den): boolean =>
    scares.every((s) => tilesAway(den, s, tileSizePx) > s.tiles + DEN_CLEAR_TILES);
  // (Hemmed in on all sides it makes a dash for it, past whoever is there.)
  for (const heeded of [scares, []]) {
    const ways = waysFrom(visit, scene, heeded, tileSizePx);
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
  visit: Visit,
  animal: ShyVisitor,
  scene: VisitorScene,
  habits: VisitorHabits,
  stepSeconds: number,
  settings: VisitorSettings,
  tileSizePx: number,
): boolean {
  visit.previousX = visit.x;
  visit.previousY = visit.y;
  visit.previousLift = visit.lift;
  visit.rethink = Math.max(0, visit.rethink - stepSeconds);
  // (In the air there's no changing its mind.)
  if (visit.lift === 0) mindOthers(visit, animal, scene, settings, tileSizePx);
  if (visit.pause) {
    visit.speedPx = 0;
    visit.pause.seconds -= stepSeconds;
    if (visit.pause.seconds > 0) return false;
    visit.pause = null;
    // (It only stopped to look at you: on with its way.)
    if (visit.way.length > 0) return false;
    if (!nextStop(visit, animal, scene, settings, tileSizePx)) {
      goHome(visit, false, animal, scene, settings, tileSizePx);
    }
    return false;
  }
  if (!visit.bolting && somebodyAhead(visit, scene, tileSizePx)) {
    visit.speedPx = 0;
    visit.waited += stepSeconds;
    if (visit.waited < WAIT_SECONDS) return false;
    visit.waited = 0;
    goRound(visit, animal, scene, settings, tileSizePx);
    return false;
  }
  visit.waited = 0;
  walk(visit, stepSeconds, settings, tileSizePx);
  if (visit.way.length > 0) return false;
  if (visit.homeward) return true;
  const smell = scene.places.sniffs.has(tileUnder(visit, scene.world, tileSizePx));
  visit.pause = {
    kind: smell ? 'sniff' : visit.rng.pick(habits.pauses),
    seconds: visit.rng.range(settings.pauseSeconds.min, settings.pauseSeconds.max),
  };
  return false;
}

/** Is another animal (or something set up on the grass) standing right where it would step? */
function somebodyAhead(visit: Visit, scene: VisitorScene, tileSizePx: number): boolean {
  const next = visit.way[0];
  if (!next || next.leap || visit.lift > 0) return false;
  const away = Math.hypot(next.x - visit.x, next.y - visit.y) || 1;
  const reach = WAIT_TILES * tileSizePx;
  const ahead = {
    x: visit.x + ((next.x - visit.x) / away) * reach,
    y: visit.y + ((next.y - visit.y) / away) * reach,
  };
  const tile = tileUnder(ahead, scene.world, tileSizePx);
  return tile !== tileUnder(visit, scene.world, tileSizePx) && scene.taken().has(tile);
}

/** They won't move: another way to where it was going, or on to the next thing. */
function goRound(
  visit: Visit,
  animal: ShyVisitor,
  scene: VisitorScene,
  settings: VisitorSettings,
  tileSizePx: number,
): void {
  const goal = visit.way.at(-1);
  if (goal && !visit.homeward) {
    const ways = waysFrom(visit, scene, scaresNow(animal, scene, settings, tileSizePx), tileSizePx);
    const way = wayTo(scene.world, ways, tileUnder(goal, scene.world, tileSizePx), tileSizePx);
    if (way && way.length > 0) {
      setOff(visit, way);
      return;
    }
    if (nextStop(visit, animal, scene, settings, tileSizePx)) return;
  }
  goHome(visit, false, animal, scene, settings, tileSizePx);
}

/** Anybody too close, and it bolts (or curls up); you a little further off, and it stops to look; its hour over, home. */
function mindOthers(
  visit: Visit,
  animal: ShyVisitor,
  scene: VisitorScene,
  settings: VisitorSettings,
  tileSizePx: number,
): void {
  const scares = scaresNow(animal, scene, settings, tileSizePx);
  const nearer = (tiles: (scare: Scare) => number): boolean =>
    scares.some((s) => tilesAway(visit, s, tileSizePx) < tiles(s));
  if (visit.bolting) {
    if (visit.rethink === 0 && nearer(() => HEADED_OFF_TILES)) {
      goHome(visit, true, animal, scene, settings, tileSizePx);
    }
    return;
  }
  if (nearer((s) => s.tiles)) {
    if (settings.curlSeconds !== undefined) {
      // (Its way is kept: it goes on with it once they have gone.)
      visit.pause = { kind: 'curl', seconds: settings.curlSeconds };
      return;
    }
    goHome(visit, true, animal, scene, settings, tileSizePx);
    return;
  }
  if (visit.pause?.kind === 'curl') return;
  if (!visit.homeward && !scene.isTime) {
    goHome(visit, false, animal, scene, settings, tileSizePx);
    return;
  }
  const { player } = scene;
  if (!player || visit.noticedYou || !visitInView(visit, tileSizePx)) return;
  if (Math.hypot(player.x - visit.x, player.y - visit.y) > settings.noticeTiles * tileSizePx)
    return;
  visit.noticedYou = true;
  visit.facing = facingFor(player.x - visit.x, player.y - visit.y, visit.facing, 1);
  visit.pause = { kind: 'look', seconds: Math.max(NOTICE_SECONDS, visit.pause?.seconds ?? 0) };
}

/** Along its way, easing up to speed and slowing before a pause; leaping where a fence is in it. */
function walk(
  visit: Visit,
  stepSeconds: number,
  settings: VisitorSettings,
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
function liftNow(visit: Visit): number {
  const next = visit.way[0];
  if (!next?.leap) return 0;
  const { legFrom } = visit;
  const whole = Math.hypot(next.x - legFrom.x, next.y - legFrom.y);
  const done = Math.hypot(visit.x - legFrom.x, visit.y - legFrom.y);
  return whole > 0 ? Math.sin(Math.PI * Math.min(1, done / whole)) : 0;
}

function wayLeftPx(visit: Visit): number {
  let at: Point = visit;
  let sum = 0;
  for (const point of visit.way) {
    sum += Math.hypot(point.x - at.x, point.y - at.y);
    at = point;
  }
  return sum;
}

/** Faces where it will be in a moment (in a leap, where it lands), so a zigzag way doesn't show. */
function faceAhead(visit: Visit, tileSizePx: number): void {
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

function facingFor(dx: number, dy: number, now: VisitorFacing, bias: number): VisitorFacing {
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
