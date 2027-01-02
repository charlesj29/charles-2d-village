// The postman's round: the cottage mailbox first, then door to door (the village,
// the farm, the workspace, the market stall), in the order that makes the shortest walk. At a stop he posts
// a letter, then goes on. Where someone stands in his place he posts it from beside
// the door, and what he can't get to he leaves for tomorrow. Nothing here moves
// him: it says where to go next, and the routine takes him there. Pure.
import { CARDINAL_DIRECTIONS, toIndex, toPoint, type TilePoint } from '@/shared/engine/grid';
import type { IslandConfig } from '../config';
import { LETTER_FOR_YOU, LETTERS } from '../content/letters';
import type { Direction } from '../entities/player';
import type { Activity, Errand, Villager } from '../entities/villager';
import { OBJECT_REGISTRY } from '../world/objects';
import { villageHouses } from '../world/village';
import { getDoorFrontTile, type World, type WorldObject } from '../world/world';
import type { Spot } from './bodies';
import { headingTo } from './compass';
import { tellTheWay } from './dialogText';
import { marketSpots } from './market';
import { spotsAround } from './routine';

type PostSettings = IslandConfig['post'];

/** Somewhere letters go: the mailbox, or a door, and where to post them from (best first). */
export interface PostStop {
  readonly object: WorldObject;
  readonly spots: readonly Errand[];
}

export interface PostState {
  readonly stops: readonly PostStop[];
  /** Back at the post office, by its letterbox (once every letter is out)... */
  readonly back: Errand;
  /** ...and in at its door, once that is emptied. */
  readonly inside: Errand;
  /** What he was on (the round, or the afternoon's post) when he last emptied the letterbox. */
  emptiedOn: Activity | null;
  /** Which stop is next (past the last one: the round is done). */
  next: number;
  /** Which place at that stop he makes for. */
  heading: Errand | null;
  /** Seconds he has been posting there (0: not there yet), kept waiting, and on the way. */
  posting: number;
  waited: number;
  onTheWay: number;
  /** The day this round belongs to (a new round every day). */
  day: number;
  /** A letter for you waits in the cottage mailbox (its flag is up). */
  letterWaiting: boolean;
  /** How many letters you have read (they come in turn). */
  lettersRead: number;
}

const errand = (goal: TilePoint, facing: Direction): Errand => ({
  goal,
  facing,
  bench: null,
  goInside: false,
});

/** Steps to every tile he can walk to from `start` (tile index -> steps). */
function walkDistances(
  world: World,
  roam: ReadonlySet<number>,
  start: number,
): Map<number, number> {
  const steps = new Map<number, number>([[start, 0]]);
  const queue = [start];
  for (let at = queue.shift(); at !== undefined; at = queue.shift()) {
    const { x, y } = toPoint(world, at);
    for (const direction of CARDINAL_DIRECTIONS) {
      const nx = x + direction.x;
      const ny = y + direction.y;
      if (nx < 0 || ny < 0 || nx >= world.width || ny >= world.height) continue;
      const i = toIndex(world, nx, ny);
      if (steps.has(i) || !roam.has(i)) continue;
      steps.set(i, (steps.get(at) ?? 0) + 1);
      queue.push(i);
    }
  }
  return steps;
}

/** In front of a door; a step or two back when someone stands there; else beside it. */
function doorSpots(building: WorldObject): Errand[] {
  const { x, y } = getDoorFrontTile(building);
  return [
    errand({ x, y }, 'up'),
    errand({ x, y: y + 1 }, 'up'),
    errand({ x, y: y + 2 }, 'up'),
    errand({ x: x - 1, y }, 'right'),
    errand({ x: x + 1, y }, 'left'),
  ];
}

/** In front of the mailbox, else beside it, else behind it. */
function mailboxSpots(mailbox: WorldObject, world: World, roam: ReadonlySet<number>): Errand[] {
  const order: readonly Direction[] = ['up', 'right', 'left', 'down'];
  return spotsAround(mailbox, world, roam)
    .sort((a, b) => order.indexOf(a.facing) - order.indexOf(b.facing))
    .map((spot) => errand(spot.tile, spot.facing));
}

/** Before the stall, but not at the counter, where they queue (the baker's post, while the baker minds it). */
function stallSpots(stall: WorldObject, world: World, roam: ReadonlySet<number>): Errand[] {
  const market = marketSpots(world, roam);
  const queue = market ? [market.counter, ...market.line].map((e) => e.goal) : [];
  return spotsAround(stall, world, roam)
    .filter(
      ({ tile, facing }) =>
        facing !== 'down' && !queue.some((q) => q.x === tile.x && q.y === tile.y),
    )
    .map((spot) => errand(spot.tile, spot.facing));
}

/** The doors in the order that makes the shortest walk from `from` round them all to `to`. */
function shortestRound(
  doors: readonly PostStop[],
  from: Errand,
  to: Errand,
  world: World,
  roam: ReadonlySet<number>,
): PostStop[] {
  const at = (e: Errand): number => toIndex(world, e.goal.x, e.goal.y);
  const steps = new Map<PostStop | null, Map<number, number>>([
    [null, walkDistances(world, roam, at(from))],
    ...doors.map((door) => [door, walkDistances(world, roam, at(door.spots[0] ?? to))] as const),
  ]);
  let best: { order: PostStop[]; length: number } = { order: [...doors], length: Infinity };
  const extend = (order: PostStop[], left: readonly PostStop[], length: number): void => {
    if (length >= best.length) return;
    const fromHere = steps.get(order.at(-1) ?? null);
    const stepsTo = (e: Errand): number => fromHere?.get(at(e)) ?? Infinity;
    if (left.length === 0) {
      const total = length + stepsTo(to);
      if (total < best.length) best = { order, length: total };
      return;
    }
    for (const door of left) {
      const rest = left.filter((d) => d !== door);
      extend([...order, door], rest, length + stepsTo(door.spots[0] ?? to));
    }
  };
  extend([], doors, 0);
  return best.order;
}

/** The whole round (null on an island without a post office). */
export function createPost(
  world: World,
  roam: ReadonlySet<number>,
  back: Errand | null,
  /** His front door. */
  door: TilePoint | null = null,
): PostState | null {
  if (!back) return null;
  const at = (e: Errand): number => toIndex(world, e.goal.x, e.goal.y);
  const start = at(back);
  const reachable = walkDistances(world, roam, start);
  const stopAt = (object: WorldObject, spots: readonly Errand[]): PostStop => ({
    object,
    spots: spots.filter((spot) => reachable.has(at(spot))),
  });
  const mailboxes: PostStop[] = [];
  const doors: PostStop[] = villageHouses(world).map((house) => stopAt(house, doorSpots(house)));
  for (const object of world.objects) {
    if (object.kind === 'mailbox') {
      mailboxes.push(stopAt(object, mailboxSpots(object, world, roam)));
    } else if (
      (object.kind === 'farmhouse' || object.kind === 'studio') &&
      OBJECT_REGISTRY[object.kind].door
    ) {
      doors.push(stopAt(object, doorSpots(object)));
    } else if (object.kind === 'market_stall') {
      doors.push(stopAt(object, stallSpots(object, world, roam)));
    }
  }
  const stops = mailboxes.filter((stop) => stop.spots.length > 0);
  const left = doors.filter((stop) => stop.spots.length > 0);
  stops.push(...shortestRound(left, stops.at(-1)?.spots[0] ?? back, back, world, roam));
  const heading = stops[0]?.spots[0] ?? null;
  return {
    stops,
    back,
    inside: door ? { ...errand(door, 'up'), goInside: true } : back,
    emptiedOn: null,
    next: 0,
    heading,
    posting: 0,
    waited: 0,
    onTheWay: 0,
    day: 0,
    letterWaiting: false,
    lettersRead: 0,
  };
}

function goTo(post: PostState, next: number): void {
  post.next = next;
  post.heading = post.stops[next]?.spots[0] ?? null;
  post.posting = 0;
  post.waited = 0;
  post.onTheWay = 0;
}

const sameTile = (errand: Errand, body: Spot, tileSizePx: number): boolean =>
  Math.floor(body.x / tileSizePx) === errand.goal.x &&
  Math.floor(body.y / tileSizePx) === errand.goal.y;

/** Out with the letters (the round, or finishing it in the afternoon). */
export function onHisRound(postman: Villager): boolean {
  return !postman.hidden && (postman.activity === 'deliver' || postman.activity === 'mail');
}

/** No dawdling on the round, nor on the way to his sandwich, nor home (it can be a long way). */
export function walksBriskly(postman: Villager): boolean {
  // (And to the gathering: from the post office it is a long way to the plaza.)
  return (
    onHisRound(postman) ||
    postman.activity === 'lunch' ||
    postman.activity === 'home' ||
    postman.activity === 'gather'
  );
}

/** The round is done: what people have left in the letterbox, before he goes in with it. */
function emptyLetterbox(
  post: PostState,
  postman: Villager,
  stepSeconds: number,
  { postSeconds }: PostSettings,
): void {
  const there = onHisRound(postman) && postman.atErrand && postman.errand === post.back;
  if (!there || postman.talking || postman.chat) return;
  if (post.posting === 0) postman.bubble = { kind: 'letter', seconds: postSeconds };
  post.posting += stepSeconds;
  if (post.posting < postSeconds) return;
  post.emptiedOn = postman.activity;
  post.posting = 0;
}

/**
 * One step of the round, before the routine moves him. Nothing goes on while he talks.
 */
export function updatePost(
  post: PostState,
  postman: Villager,
  day: number,
  others: readonly Spot[],
  /** Where the other villagers are bound for. */
  coming: readonly TilePoint[],
  stepSeconds: number,
  settings: PostSettings,
  tileSizePx: number,
): void {
  if (day !== post.day) {
    post.day = day;
    post.emptiedOn = null;
    goTo(post, 0);
  }
  const stop = post.stops[post.next];
  const heading = post.heading;
  if (!heading) emptyLetterbox(post, postman, stepSeconds, settings);
  if (!stop || !heading || !onHisRound(postman) || postman.talking || postman.chat) return;
  if (postman.atErrand && postman.errand === heading) {
    if (post.posting === 0) {
      postman.bubble = { kind: 'letter', seconds: settings.postSeconds };
    }
    post.posting += stepSeconds;
    if (post.posting < settings.postSeconds) return;
    if (stop.object.kind === 'mailbox') post.letterWaiting = true;
    goTo(post, post.next + 1);
    return;
  }
  // Called away (a shower, lunch) halfway: he starts this stop again later.
  post.posting = 0;
  post.onTheWay += stepSeconds;
  post.waited = postman.moving ? 0 : post.waited + stepSeconds;
  if (post.waited > settings.waitSeconds || post.onTheWay > settings.giveUpSeconds) {
    goTo(post, post.next + 1);
    return;
  }
  const taken = (spot: Errand): boolean =>
    others.some((o) => sameTile(spot, o, tileSizePx)) ||
    // (or someone is coming to it: the keeper to sweep her doorstep, say)
    coming.some((goal) => goal.x === spot.goal.x && goal.y === spot.goal.y);
  if (taken(heading)) {
    post.heading = stop.spots.find((spot) => !taken(spot)) ?? heading;
  }
}

/** The letter in the mailbox, as its pages (null: none). One not read yet waits: none is ever missed. */
export function waitingLetter(
  post: PostState,
  mailbox: TilePoint,
  studio: TilePoint | null,
): readonly string[] | null {
  const letter = LETTERS[post.lettersRead % LETTERS.length];
  if (!post.letterWaiting || !letter) return null;
  const direction = studio ? headingTo(mailbox, studio) : 'nearby';
  return [LETTER_FOR_YOU, ...letter.map((page) => tellTheWay(page, direction))];
}

/** You took the letter out: the flag goes down until the next one. */
export function takeLetter(post: PostState): void {
  if (!post.letterWaiting) return;
  post.letterWaiting = false;
  post.lettersRead += 1;
}

/** Where the round takes him now: the next stop, or back to the post office (and in, with the letterbox empty). */
export function postErrand(post: PostState, postman: Villager): Errand {
  return post.heading ?? (post.emptiedOn === postman.activity ? post.inside : post.back);
}
