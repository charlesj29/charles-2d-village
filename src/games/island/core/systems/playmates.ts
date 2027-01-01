// A village kid, their friend and a puppy. By day they play in a field just outside the village: fetch (the kid
// throws the ball, the puppy dashes after it and brings it back, the kid
// cheers), chase (the kid runs about, the puppy at their heels) and a rest
// (the puppy sits wagging). When the player comes near, the puppy trots over,
// sniffs and wags with a heart, then goes back to play. At dusk they go home:
// the kid indoors, the puppy curled up asleep by the door. In winter the kid builds a snowman
// between games (see snowman.ts); on dry afternoons they fly a kite now and then (kite.ts), the
// kid strolling about the field with it, the puppy alongside. In the rain the kid
// goes indoors too and the puppy waits by the door, out of the rain. The friend joins in with all of
// it (`playFriend.ts`), and with two there are tag and hide-and-seek (`playGames.ts`); on boat
// mornings they all run down to the dock (`playShore.ts`). Pure: the fixed step moves them; randomness comes from the rng passed in.
import type { Rng } from '@/shared/engine/random';
import type { TilePoint } from '@/shared/engine/grid';
import type { IslandConfig } from '../config';
import type { BubbleKind } from '../entities/villager';
import type { Player } from '../entities/player';
import { villagerSpawns } from '../world/village';
import type { World } from '../world/world';
import {
  besideTile,
  centreOf,
  facingTowards,
  routeTo,
  stepAlong,
  stepHome,
  tileDistance,
  tileOf,
  type Ground,
  type Mate,
} from './playmateMotion';
import { tileUnder, type Spot } from './bodies';
import { playField } from './playField';
import { pickPuddles } from './puddles';
import { buildSnowman, meltSnowman, snowmanSpot, type Snowman } from './snowman';
import { createKite, riseKite, type Kite } from './kite';
import type { BoatPlaces } from './boat';
import { updateFriend } from './playFriend';
import {
  hidingPlaces,
  startHide,
  startTag,
  updateHide,
  updateTag,
  type HideGame,
  type TagGame,
} from './playGames';
import {
  shoreSpots,
  startBoatRun,
  updateBoatRun,
  type BoatInSight,
  type ShoreSpots,
} from './playShore';
import {
  dogChases,
  dogTo,
  goIndoors,
  backToField,
  pickField,
  routePast,
  say,
  type Child,
  type ChildMate,
  type Friend,
} from './playTeam';

type PlaySettings = IslandConfig['playmates'];

export type KidPose = 'stand' | 'throw' | 'cheer';
export type DogPose = 'sit' | 'wag' | 'sniff' | 'sleep';
export type PlayMode =
  | 'rest'
  | 'fetch'
  | 'chase'
  | 'greet'
  | 'home'
  | 'splash'
  | 'snowman'
  | 'kite'
  | 'tag'
  | 'hide'
  | 'boat';
type FetchPhase = 'aim' | 'run' | 'bring' | 'cheer';

export interface Ball {
  /** Map pixels, while it flies or lies on the ground (otherwise it's in a hand or a mouth). */
  x: number;
  y: number;
  holder: 'kid' | 'dog' | 'none';
  flight: {
    readonly fromX: number;
    readonly fromY: number;
    readonly toX: number;
    readonly toY: number;
    readonly seconds: number;
    t: number;
  } | null;
}

export interface Playmates {
  readonly kid: ChildMate;
  /** The kid's friend (null: nobody else's house to come from). */
  readonly friend: Friend | null;
  readonly dog: Mate & { pose: DogPose };
  readonly ball: Ball;
  mode: PlayMode;
  phase: FetchPhase;
  /** Seconds left of the current rest, chase, pose or greeting step. */
  timer: number;
  throwsLeft: number;
  greetCooldown: number;
  /** Who the puppy is greeting (in 'greet'): the player, or the postman on his round. */
  greeting: 'player' | 'postman';
  /** Not off to the postman again until this runs out (seconds). */
  postmanCooldown: number;
  /** The puppy has just reached the postman, wagging: the game lets him smile back (then clears it). */
  greetedPostman: boolean;
  bubble: { readonly who: Child | 'dog'; readonly kind: BubbleKind; seconds: number } | null;
  /** The kid's front door (tile), and where the puppy sleeps beside it. */
  readonly door: number;
  readonly bed: number;
  /** Where they play: open ground round the well. */
  readonly playground: readonly number[];
  /** Where puddles form in the field after rain; the one the kid is splashing in; how wet it is. */
  readonly puddles: readonly number[];
  splashAt: number | null;
  wet: number;
  /** It is winter (the snowman is built, not melting). */
  winter: boolean;
  /** Someone (the player, a villager, an animal) stands on the snowman's spot just now. */
  snowmanSpotTaken: boolean;
  /**
   * The kid's snowman (built in winter, melting after it), if the field has room for one. (Placed
   * once the village's errand spots are known: see `placeSnowman`.)
   */
  snowman: Snowman | null;
  /** The kite (up only while they fly it), and whether it's kite weather just now. */
  readonly kite: Kite;
  kiteWeather: boolean;
  /** The games for two: who is "it"; who hides where (null: not playing it). */
  tag: TagGame;
  hide: HideGame | null;
  nextSeeker: Child;
  /** Trees near the field to hide behind, and where they watch the boat come in (`settlePlay`). */
  hideouts: readonly number[];
  shore: ShoreSpots | null;
  /** They have been down to this morning's boat. */
  metBoat: boolean;
  readonly ground: Ground & { readonly occupied: Set<number> };
}

/** How high a thrown ball arcs (map pixels) and how fast it flies (map pixels per second). */
export const BALL_ARC_PX = 14;
const BALL_SPEED_PX = 90;
const AIM_SECONDS = 0.7;
const CHEER_SECONDS = 1.3;
const SNIFF_SECONDS = 1.2;
const WAG_SECONDS = 1.8;
/** While chasing, the puppy looks again for the kid this often (seconds). */
const FOLLOW_EVERY_SECONDS = 0.5;
/** Waiting this long for a playmate, they step aside; this long, and it's squeezing past them. */
const MAKE_WAY_SECONDS = 0.3;
const SQUEEZE_SECONDS = 1;
/** The kid runs a little in a chase. */
const CHASE_PACE = 1.4;
/** A greeting is given up if the player walks this far off (tiles; the postman, a little further). */
const GREET_GIVE_UP_TILES = 7;
const POSTMAN_GIVE_UP_EXTRA_TILES = 3;
/** Got there, but the postman has walked on more than this (tiles): after him again. */
const FOLLOW_ON_TILES = 2.2;
const THROW_TRIES = 16;
/** Building the snowman, the kid pats it this often (seconds). */
const SNOWMAN_PAT_SECONDS = 0.4;
const HELPED_FACTOR = 1.5;
/** Puddles this full tempt the kid out to splash; a jump lasts this long. */
const SPLASH_WET = 0.3;
const SPLASH_JUMP_SECONDS = 0.35;
const PUDDLE_SALT = 0x5b1a;

const dayFraction = (time: number): number => time - Math.floor(time);
const within = (time: number, [from, to]: readonly [number, number]): boolean => {
  const t = dayFraction(time);
  return from <= to ? t >= from && t < to : t >= from || t < to;
};

function mateAt(x: number, y: number, speedPx: number): Mate {
  return {
    x,
    y,
    previousX: x,
    previousY: y,
    facing: 'down',
    route: [],
    speedPx,
    moving: false,
    avoid: [],
    waitTime: 0,
    squeezing: 0,
  };
}

export function createPlaymates(
  world: World,
  walkable: ReadonlySet<number>,
  settings: PlaySettings,
  tileSizePx: number,
  fieldPuddles = 0,
): Playmates | null {
  if (!settings.enabled || !world.village) return null;
  // The village doors: passed through, never sat on (whoever lives there comes and goes).
  const doorTiles = villagerSpawns(world).map((p) => p.y * world.width + p.x);
  const ground = {
    world,
    walkable,
    tileSizePx,
    occupied: new Set<number>(),
    keepClear: new Set(doorTiles),
  };
  const well = world.objects.find((object) => object.kind === 'well');
  const centre = well ? { x: well.x + 1, y: well.y + 1 } : null;
  const near = (tile: number, point: { x: number; y: number }): number =>
    Math.hypot((tile % world.width) - point.x, Math.floor(tile / world.width) - point.y);
  // The kid lives in the house nearest the well, and plays in a field just outside the village.
  const doors = doorTiles.filter((tile) => walkable.has(tile));
  const door = centre ? doors.sort((a, b) => near(a, centre) - near(b, centre))[0] : doors[0];
  if (door === undefined) return null;
  // (Their friend in the next nearest.)
  const friendDoor = settings.friend ? doors.find((tile) => tile !== door) : undefined;
  const playground = playField(world, walkable, door, settings);
  if (playground.length === 0) return null;
  const doorCentre = centreOf(door, ground);
  const bed = besideTile(door, { x: doorCentre.x - tileSizePx, y: doorCentre.y }, ground) ?? door;
  const bedCentre = centreOf(bed, ground);
  // They start out in their field (the island opens mid-morning), the puppy beside the kid.
  const start = playground.reduce((best, tile) =>
    tileDistance(tile, door, ground) < tileDistance(best, door, ground) ? tile : best,
  );
  const startCentre = centreOf(start, ground);
  const pup = besideTile(start, startCentre, ground);
  const pupCentre = pup === null ? bedCentre : centreOf(pup, ground);
  // The friend a step off, on another side from the puppy.
  const besides = playground.filter(
    (t) => t !== pup && Math.abs(tileDistance(t, start, ground) - Math.SQRT2) < 0.1,
  );
  const friendCentre = centreOf(
    besides[0] ?? playground.find((t) => t !== start && t !== pup) ?? start,
    ground,
  );
  const puddles = pickPuddles(world, playground, fieldPuddles, PUDDLE_SALT);
  return {
    kid: {
      ...mateAt(startCentre.x, startCentre.y, settings.kidSpeedTilesPerSecond * tileSizePx),
      pose: 'stand',
      hidden: false,
    },
    dog: {
      ...mateAt(pupCentre.x, pupCentre.y, settings.dogSpeedTilesPerSecond * tileSizePx),
      pose: 'sit',
    },
    friend:
      friendDoor === undefined
        ? null
        : {
            ...mateAt(friendCentre.x, friendCentre.y, settings.kidSpeedTilesPerSecond * tileSizePx),
            pose: 'stand',
            hidden: false,
            door: friendDoor,
            doing: null,
          },
    ball: { x: startCentre.x, y: startCentre.y, holder: 'kid', flight: null },
    mode: 'rest',
    phase: 'aim',
    timer: settings.restSeconds,
    throwsLeft: 0,
    greetCooldown: 0,
    greeting: 'player',
    postmanCooldown: 0,
    greetedPostman: false,
    bubble: null,
    door,
    bed,
    playground,
    puddles,
    splashAt: null,
    wet: 0,
    winter: false,
    snowmanSpotTaken: false,
    snowman: null,
    kite: createKite(),
    kiteWeather: false,
    tag: { it: 'kid', pause: 0, aim: 0 },
    hide: null,
    nextSeeker: 'kid',
    hideouts: [],
    shore: null,
    metBoat: false,
    ground,
  };
}

/** Where the kid will build the snowman: in the field, clear of the villagers' errand spots. */
export function placeSnowman(
  p: Playmates,
  keepClear: readonly { readonly x: number; readonly y: number }[],
): void {
  p.snowman = snowmanSpot(p.playground, p.puddles, p.door, p.ground, keepClear);
}

/**
 * Once everybody's places are known: the trees to hide behind, and where to watch the boat from,
 * clear of them.
 */
export function settlePlay(
  p: Playmates,
  boat: BoatPlaces | null,
  errands: readonly TilePoint[],
  settings: PlaySettings,
): void {
  const { world } = p.ground;
  p.shore = shoreSpots(p.ground, boat, errands);
  const keepOff = new Set(errands.map((t) => t.y * world.width + t.x));
  p.hideouts = hidingPlaces(p.ground, p.playground, keepOff, settings);
}

const dogToKid = (p: Playmates, stepSeconds: number): boolean => dogTo(p, p.kid, stepSeconds);

function startMode(p: Playmates, mode: PlayMode, rng: Rng, settings: PlaySettings): void {
  p.mode = mode;
  p.kid.pose = 'stand';
  p.dog.speedPx = settings.dogSpeedTilesPerSecond * p.ground.tileSizePx;
  p.kid.speedPx = settings.kidSpeedTilesPerSecond * p.ground.tileSizePx;
  if (mode === 'rest') p.timer = settings.restSeconds;
  if (mode === 'chase') {
    p.timer = settings.chaseSeconds;
    p.kid.speedPx *= CHASE_PACE;
  }
  if (mode === 'fetch') {
    p.phase = 'aim';
    p.timer = AIM_SECONDS;
    p.throwsLeft = rng.int(settings.throwsPerGame.min, settings.throwsPerGame.max);
  }
  if (mode === 'greet') p.timer = 0;
  if (mode === 'tag') startTag(p, rng, settings);
  if (mode === 'boat' && p.friend) startBoatRun(p, p.friend, settings);
  if (mode === 'snowman' && p.snowman) {
    p.timer = settings.snowmanSessionSeconds;
    routeTo(p.kid, p.snowman.stand, p.ground);
  }
  if (mode === 'kite') {
    p.timer = settings.kite.flySeconds;
    p.kite.side = rng.chance(0.5) ? 'left' : 'right';
    p.kite.hold = rng.range(settings.kite.holdSeconds.min, settings.kite.holdSeconds.max);
    p.kid.route = [];
  }
  if (mode === 'splash') {
    p.timer = settings.splashSeconds;
    const here = tileOf(p.kid, p.ground);
    p.splashAt = p.puddles.reduce<number | null>(
      (best, t) =>
        best === null || tileDistance(t, here, p.ground) < tileDistance(best, here, p.ground)
          ? t
          : best,
      null,
    );
    if (p.splashAt !== null) routeTo(p.kid, p.splashAt, p.ground);
  }
}

/** Somewhere to throw the ball: playground a few tiles off that the puppy can reach. */
function throwTarget(p: Playmates, rng: Rng, settings: PlaySettings): number | null {
  const from = tileOf(p.kid, p.ground);
  for (let i = 0; i < THROW_TRIES; i++) {
    const tile = pickField(p, rng);
    if (p.dog.avoid.includes(tile)) continue;
    const d = tileDistance(from, tile, p.ground);
    if (d >= settings.throwTiles.min && d <= settings.throwTiles.max) return tile;
  }
  return null;
}

function updateFetch(p: Playmates, rng: Rng, stepSeconds: number, settings: PlaySettings): void {
  const { kid, dog, ball } = p;
  switch (p.phase) {
    case 'aim': {
      if (!dogToKid(p, stepSeconds)) return;
      p.timer -= stepSeconds;
      kid.pose = p.timer < AIM_SECONDS / 2 ? 'throw' : 'stand';
      if (p.timer > 0) return;
      const target = throwTarget(p, rng, settings);
      if (target === null || !routeTo(dog, target, p.ground)) {
        startMode(p, 'rest', rng, settings);
        return;
      }
      const to = centreOf(target, p.ground);
      kid.facing = facingTowards(kid, to);
      ball.holder = 'none';
      ball.flight = {
        fromX: kid.x,
        fromY: kid.y,
        toX: to.x,
        toY: to.y,
        seconds: Math.max(0.4, Math.hypot(to.x - kid.x, to.y - kid.y) / BALL_SPEED_PX),
        t: 0,
      };
      dog.speedPx = settings.dogRunSpeedTilesPerSecond * p.ground.tileSizePx;
      p.phase = 'run';
      return;
    }
    case 'run': {
      if (ball.flight) {
        const f = ball.flight;
        f.t = Math.min(1, f.t + stepSeconds / f.seconds);
        ball.x = f.fromX + (f.toX - f.fromX) * f.t;
        ball.y = f.fromY + (f.toY - f.fromY) * f.t;
        if (f.t >= 1) ball.flight = null;
      }
      kid.pose = 'stand';
      const arrived = stepAlong(dog, stepSeconds, p.ground);
      if (!arrived || ball.flight) return;
      ball.holder = 'dog';
      dog.speedPx = settings.dogSpeedTilesPerSecond * p.ground.tileSizePx;
      p.phase = 'bring';
      return;
    }
    case 'bring': {
      if (!dogToKid(p, stepSeconds)) return;
      ball.holder = 'kid';
      kid.pose = 'cheer';
      kid.facing = facingTowards(kid, dog);
      dog.pose = 'wag';
      say(p, 'kid', 'heart');
      p.phase = 'cheer';
      p.timer = CHEER_SECONDS;
      return;
    }
    case 'cheer': {
      p.timer -= stepSeconds;
      if (p.timer > 0) return;
      kid.pose = 'stand';
      p.throwsLeft -= 1;
      if (p.throwsLeft > 0) {
        p.phase = 'aim';
        p.timer = AIM_SECONDS;
      } else startMode(p, rng.chance(0.5) ? 'chase' : 'rest', rng, settings);
    }
  }
}

function updateRest(p: Playmates, rng: Rng, stepSeconds: number, settings: PlaySettings): void {
  const kidTile = tileOf(p.kid, p.ground);
  // Out of the house in the morning: off to play first.
  if (!p.playground.includes(kidTile) && p.kid.route.length === 0) {
    // (If a playmate is the only thing in the way, squeezing past rather than waiting for ever.)
    routePast(p.kid, pickField(p, rng), p.ground);
  }
  stepAlong(p.kid, stepSeconds, p.ground);
  // While the kid walks, the puppy waits (trotting alongside it kept stepping into the kid's way);
  // once the kid is there, it comes to sit beside them.
  if (p.kid.route.length > 0) {
    // (Back from the dock or the trees they all go together, so nobody sits in the way out.)
    if (!p.playground.includes(kidTile)) backToField(p, p.dog, rng);
    stepAlong(p.dog, stepSeconds, p.ground);
    return;
  }
  if (dogToKid(p, stepSeconds)) p.dog.pose = Math.floor(p.timer * 2) % 3 === 0 ? 'wag' : 'sit';
  p.timer -= stepSeconds;
  if (p.timer > 0) return;
  // After a shower, off to splash in a puddle; in winter, on with the snowman; otherwise fetch or
  // chase.
  const splashy = p.wet > SPLASH_WET && p.puddles.length > 0 && rng.chance(0.7);
  const snowy =
    p.winter && p.snowman !== null && p.snowman.size < 1 && rng.chance(settings.snowmanChance);
  // (The kite's chance only drawn in kite weather, so other days play out as they always have.)
  const kitey = !splashy && !snowy && p.kiteWeather && rng.chance(settings.kite.chance);
  if (splashy || snowy || kitey) {
    startMode(p, splashy ? 'splash' : snowy ? 'snowman' : 'kite', rng, settings);
    return;
  }
  const { friend } = p;
  if (friend && rng.chance(settings.hideChance) && startHide(p, friend, rng, settings)) {
    p.mode = 'hide';
    return;
  }
  const two = friend !== null && rng.chance(settings.tagChance);
  startMode(p, two ? 'tag' : rng.chance(0.65) ? 'fetch' : 'chase', rng, settings);
}

/**
 * Flying the kite: the kid stands holding the string up, facing it, then strolls a few steps
 * across the field and stands again; the puppy follows. When the time is up (or the weather turns)
 * the kid stops and reels it in, then they rest.
 */
function updateKite(p: Playmates, rng: Rng, stepSeconds: number, settings: PlaySettings): void {
  const { kid, kite } = p;
  p.timer -= stepSeconds;
  const flying = p.timer > 0 && p.kiteWeather;
  riseKite(kite, flying, stepSeconds, settings.kite.riseSeconds);
  if (!flying) {
    kid.route = [];
    stepAlong(kid, stepSeconds, p.ground);
    kid.pose = 'throw';
    kid.facing = kite.side;
    if (kite.height <= 0) {
      kid.pose = 'stand';
      startMode(p, 'rest', rng, settings);
    }
    return;
  }
  if (stepAlong(kid, stepSeconds, p.ground)) {
    kid.pose = 'throw';
    kid.facing = kite.side;
    kite.hold -= stepSeconds;
    if (kite.hold <= 0) {
      kite.hold = rng.range(settings.kite.holdSeconds.min, settings.kite.holdSeconds.max);
      routeTo(kid, pickField(p, rng), p.ground);
    }
  }
  // (As in a rest: the puppy waits while the kid walks, then comes to sit by them.)
  if (kid.route.length > 0) stepAlong(p.dog, stepSeconds, p.ground);
  else if (dogToKid(p, stepSeconds)) p.dog.pose = 'wag';
}

/** In winter: to the snowman's side, then building (patting it into shape), the puppy wagging by. */
function updateSnowman(p: Playmates, rng: Rng, stepSeconds: number, settings: PlaySettings): void {
  const snowman = p.snowman;
  const done = (): void => {
    p.kid.pose = 'stand';
    startMode(p, 'rest', rng, settings);
  };
  if (!snowman || !p.winter) {
    done();
    return;
  }
  if (!stepAlong(p.kid, stepSeconds, p.ground)) {
    // (The puppy may have to step out of the way.)
    stepAlong(p.dog, stepSeconds, p.ground);
    return;
  }
  if (tileOf(p.kid, p.ground) !== snowman.stand) {
    // Couldn't get there (someone in the way): build another time.
    done();
    return;
  }
  p.kid.facing = 'right';
  // The puppy off the snowman's spot first (it may have been sitting there).
  if (tileOf(p.dog, p.ground) === snowman.spot) {
    if (p.dog.route.length === 0) {
      const aside = besideTile(snowman.stand, p.dog, p.ground);
      if (aside !== null) routeTo(p.dog, aside, p.ground);
    }
    stepAlong(p.dog, stepSeconds, p.ground);
    return;
  }
  if (dogToKid(p, stepSeconds)) p.dog.pose = 'wag';
  p.timer -= stepSeconds;
  // Not started while someone stands where it goes (they would be stuck inside it).
  if (snowman.size <= 0 && p.snowmanSpotTaken) {
    p.kid.pose = 'stand';
    if (p.timer <= 0) done();
    return;
  }
  p.kid.pose = Math.floor(p.timer / SNOWMAN_PAT_SECONDS) % 2 === 0 ? 'throw' : 'stand';
  // (Two of them get on faster.)
  const helped = friendOn(p, snowman.spot + 1);
  if (buildSnowman(snowman, stepSeconds * (helped ? HELPED_FACTOR : 1), settings)) {
    say(p, 'kid', 'smile');
    done();
  } else if (p.timer <= 0) done();
}

function updateChase(p: Playmates, rng: Rng, stepSeconds: number, settings: PlaySettings): void {
  if (stepAlong(p.kid, stepSeconds, p.ground)) routeTo(p.kid, pickField(p, rng), p.ground);
  // The puppy keeps re-aiming for the kid's heels.
  const before = p.timer;
  p.timer -= stepSeconds;
  const again =
    Math.floor(before / FOLLOW_EVERY_SECONDS) !== Math.floor(p.timer / FOLLOW_EVERY_SECONDS);
  dogChases(p, p.kid, again, stepSeconds);
  if (p.timer <= 0) {
    p.kid.route = [];
    startMode(p, rng.chance(0.5) ? 'fetch' : 'rest', rng, settings);
  }
}

function updateGreet(
  p: Playmates,
  player: Spot | null,
  postman: Spot | null,
  rng: Rng,
  stepSeconds: number,
  settings: PlaySettings,
): void {
  const { dog } = p;
  const tile = p.ground.tileSizePx;
  const who = p.greeting === 'postman' ? postman : player;
  const giveUp =
    p.greeting === 'postman'
      ? settings.postmanRangeTiles + POSTMAN_GIVE_UP_EXTRA_TILES
      : GREET_GIVE_UP_TILES;
  p.kid.pose = 'stand';
  stepAlong(p.kid, stepSeconds, p.ground);
  if (!who || Math.hypot(who.x - dog.x, who.y - dog.y) > giveUp * tile) {
    startMode(p, 'rest', rng, settings);
    return;
  }
  if (p.timer <= 0) {
    // On the way over.
    if (dog.route.length === 0) {
      const spot = besideTile(tileOf(who, p.ground), dog, p.ground);
      if (spot === null || !routeTo(dog, spot, p.ground)) {
        startMode(p, 'rest', rng, settings);
        return;
      }
    }
    if (!stepAlong(dog, stepSeconds, p.ground)) return;
    // (The postman doesn't stand about: if he has walked on, after him.)
    if (Math.hypot(who.x - dog.x, who.y - dog.y) > FOLLOW_ON_TILES * tile) return;
    dog.facing = facingTowards(dog, who);
    dog.pose = 'sniff';
    p.timer = SNIFF_SECONDS + WAG_SECONDS;
    return;
  }
  const before = p.timer;
  p.timer -= stepSeconds;
  if (before > WAG_SECONDS && p.timer <= WAG_SECONDS) {
    dog.pose = 'wag';
    say(p, 'dog', 'heart');
    if (p.greeting === 'postman') p.greetedPostman = true;
  }
  if (p.timer <= 0) startMode(p, 'rest', rng, settings);
}

/**
 * You stroke the puppy: between games it stays by you, wagging, for a moment (the children wait);
 * in the middle of something, or on its bed, it just goes on.
 */
export function patPuppy(p: Playmates, player: Spot): void {
  if (!isCalm(p) && p.mode !== 'greet') return;
  p.kid.route = [];
  p.dog.route = [];
  p.kid.pose = 'stand';
  p.mode = 'greet';
  p.greeting = 'player';
  p.timer = WAG_SECONDS;
  p.dog.pose = 'wag';
  p.dog.facing = facingTowards(p.dog, player);
}

/** After a shower: to the puddle, then jumping about in it (the puppy wagging nearby). */
function updateSplash(p: Playmates, rng: Rng, stepSeconds: number, settings: PlaySettings): void {
  const done = (): void => {
    p.kid.pose = 'stand';
    p.splashAt = null;
    startMode(p, 'rest', rng, settings);
  };
  if (p.splashAt === null || p.wet <= 0) {
    done();
    return;
  }
  if (!stepAlong(p.kid, stepSeconds, p.ground)) {
    stepAlong(p.dog, stepSeconds, p.ground);
    return;
  }
  if (tileOf(p.kid, p.ground) !== p.splashAt && p.kid.route.length === 0) {
    // Couldn't get into the puddle (someone's there): splash another time.
    done();
    return;
  }
  if (dogToKid(p, stepSeconds)) p.dog.pose = 'wag';
  p.timer -= stepSeconds;
  p.kid.pose = Math.floor(p.timer / SPLASH_JUMP_SECONDS) % 2 === 0 ? 'cheer' : 'stand';
  if (p.timer <= 0) done();
}

function updateHome(p: Playmates, stepSeconds: number, night: boolean): void {
  const { kid, dog } = p;
  goIndoors(kid, p.door, p.ground, stepSeconds);
  if (dog.pose === 'sleep') return;
  if (dog.route.length === 0 && tileOf(dog, p.ground) !== p.bed) {
    routeTo(dog, p.bed, p.ground, true);
  }
  if (stepHome(dog, stepSeconds, p.ground) && tileOf(dog, p.ground) === p.bed) {
    // Asleep for the night, or sitting by the door waiting for the rain to stop.
    dog.pose = night ? 'sleep' : 'sit';
    dog.facing = night ? 'left' : 'down';
  }
}

const friendOn = (p: Playmates, tile: number): boolean =>
  p.friend !== null && !p.friend.hidden && tileOf(p.friend, p.ground) === tile;

/** Each keeps off the tiles the others stand on, and are stepping onto. */
function keepApart(p: Playmates): void {
  const out: Mate[] = [
    ...(p.kid.hidden ? [] : [p.kid]),
    ...(p.friend && !p.friend.hidden ? [p.friend] : []),
    p.dog,
  ];
  if (p.kid.hidden) p.kid.avoid = [];
  if (p.friend?.hidden) p.friend.avoid = [];
  for (const mate of out) {
    mate.avoid = out.flatMap((other, i) => {
      if (other === mate) return [];
      const next = other.route[0];
      // (Two after the same tile: whoever comes first in the list goes first.)
      const first = i < out.indexOf(mate) && next !== undefined;
      return first ? [tileOf(other, p.ground), next] : [tileOf(other, p.ground)];
    });
  }
  for (const mate of out) makeWay(p, mate, out);
}

/**
 * Someone waiting for a playmate who just stands there: the friend or the puppy steps aside, out of
 * their way; with nowhere to step to, they squeeze past (nobody is boxed in for long).
 */
function makeWay(p: Playmates, waiting: Mate, out: readonly Mate[]): void {
  const next = waiting.route[0];
  if (next === undefined || waiting.waitTime < MAKE_WAY_SECONDS) return;
  const inTheWay = out.find(
    (m) => m !== waiting && m.route.length === 0 && tileOf(m, p.ground) === next,
  );
  if (!inTheWay) return;
  const aside =
    inTheWay === p.kid
      ? null
      : besideTile(next, inTheWay, p.ground, [...inTheWay.avoid, ...waiting.route]);
  if (aside !== null) routeTo(inTheWay, aside, p.ground);
  else if (waiting.waitTime >= SQUEEZE_SECONDS) {
    waiting.avoid = waiting.avoid.filter((tile) => tile !== next);
  }
}

/** Nothing going on that can't wait a moment. */
const isCalm = (p: Playmates): boolean =>
  p.mode === 'rest' ||
  p.mode === 'chase' ||
  p.mode === 'tag' ||
  (p.mode === 'fetch' && p.ball.holder === 'kid' && p.phase === 'aim');

/** One fixed step of the children's and the puppy's day. */
export function updatePlaymates(
  p: Playmates,
  player: Player | null,
  time: number,
  rng: Rng,
  stepSeconds: number,
  settings: PlaySettings,
  raining = false,
  others: readonly Spot[] = [],
  wet = 0,
  /** Winter: the snowman gets built (and once winter is over, it melts). */
  winter = false,
  /** A dry afternoon: they may fly the kite. */
  kiteWeather = false,
  /** The postman, while he stops on his round (the puppy runs over to say hello). */
  postman: Spot | null = null,
  /** The boat, on its morning run (they run down to meet it). */
  boat: BoatInSight | null = null,
): void {
  p.wet = wet;
  p.winter = winter;
  p.kiteWeather = kiteWeather;
  // Not flying it (any more): the kite comes down.
  if (p.mode !== 'kite') riseKite(p.kite, false, stepSeconds, settings.kite.riseSeconds);
  if (p.snowman) meltSnowman(p.snowman, winter, stepSeconds, settings);
  if (!boat) p.metBoat = false;
  for (const mate of [p.kid, p.dog, ...(p.friend ? [p.friend] : [])]) {
    mate.previousX = mate.x;
    mate.previousY = mate.y;
  }
  // Who stands where now: never walk through them (nor through each other).
  p.ground.occupied.clear();
  for (const spot of player ? [player, ...others] : others) {
    p.ground.occupied.add(tileUnder(spot, p.ground.world, p.ground.tileSizePx));
  }
  // (Someone else on the snowman's spot? Then the kid waits to start it.)
  p.snowmanSpotTaken =
    p.snowman !== null && (p.ground.occupied.has(p.snowman.spot) || friendOn(p, p.snowman.spot));
  // (The snowman stands in their way too, once there is one; in winter its spot is kept clear.)
  if (p.snowman && (winter || p.snowman.size > 0)) p.ground.occupied.add(p.snowman.spot);
  keepApart(p);
  if (p.bubble) {
    p.bubble.seconds -= stepSeconds;
    if (p.bubble.seconds <= 0) p.bubble = null;
  }
  p.greetCooldown = Math.max(0, p.greetCooldown - stepSeconds);
  p.postmanCooldown = Math.max(0, p.postmanCooldown - stepSeconds);
  const night = !within(time, settings.awake);
  const awake = !night && !raining;
  if (!awake && p.mode !== 'home') {
    p.mode = 'home';
    p.kid.pose = 'stand';
    p.ball.holder = 'kid';
    p.ball.flight = null;
    p.hide = null;
    p.kid.route = [];
    p.dog.route = [];
    p.kid.speedPx = settings.kidSpeedTilesPerSecond * p.ground.tileSizePx;
    p.dog.speedPx = settings.dogSpeedTilesPerSecond * p.ground.tileSizePx;
  }
  if (awake && p.mode === 'home') {
    // Morning: out of the door to play.
    p.kid.hidden = false;
    p.dog.pose = 'sit';
    startMode(p, 'rest', rng, settings);
  }
  const calm = isCalm(p);
  // (Setting off while the boat is still a good while there; not in the middle of a throw.)
  const offToBoat =
    calm &&
    boat !== null &&
    p.friend !== null &&
    p.shore !== null &&
    !p.metBoat &&
    dayFraction(time) < settings.meetBoatUntil;
  if (offToBoat) {
    p.kid.route = [];
    p.dog.route = [];
    startMode(p, 'boat', rng, settings);
  } else if (
    calm &&
    player &&
    p.greetCooldown <= 0 &&
    Math.hypot(player.x - p.dog.x, player.y - p.dog.y) <=
      settings.greetRangeTiles * p.ground.tileSizePx
  ) {
    p.kid.route = [];
    p.dog.route = [];
    p.greetCooldown = settings.greetCooldownSeconds;
    p.greeting = 'player';
    startMode(p, 'greet', rng, settings);
  } else if (
    calm &&
    postman &&
    p.postmanCooldown <= 0 &&
    Math.hypot(postman.x - p.dog.x, postman.y - p.dog.y) <=
      settings.postmanRangeTiles * p.ground.tileSizePx
  ) {
    p.kid.route = [];
    p.dog.route = [];
    p.postmanCooldown = settings.postmanCooldownSeconds;
    p.greeting = 'postman';
    startMode(p, 'greet', rng, settings);
    // (He walks briskly between stops: the puppy dashes to catch him.)
    p.dog.speedPx = settings.dogRunSpeedTilesPerSecond * p.ground.tileSizePx;
  }
  if (p.dog.route.length > 0 && p.dog.pose !== 'sleep') p.dog.pose = 'sit';
  switch (p.mode) {
    case 'rest':
      updateRest(p, rng, stepSeconds, settings);
      break;
    case 'fetch':
      updateFetch(p, rng, stepSeconds, settings);
      break;
    case 'chase':
      updateChase(p, rng, stepSeconds, settings);
      break;
    case 'greet':
      updateGreet(p, player, postman, rng, stepSeconds, settings);
      break;
    case 'home':
      updateHome(p, stepSeconds, night);
      break;
    case 'splash':
      updateSplash(p, rng, stepSeconds, settings);
      break;
    case 'snowman':
      updateSnowman(p, rng, stepSeconds, settings);
      break;
    case 'kite':
      updateKite(p, rng, stepSeconds, settings);
      break;
    case 'tag':
      if (!p.friend || updateTag(p, p.friend, rng, stepSeconds, settings)) {
        p.kid.route = [];
        startMode(p, 'rest', rng, settings);
      }
      break;
    case 'hide':
      if (!p.friend || updateHide(p, p.friend, stepSeconds)) startMode(p, 'rest', rng, settings);
      break;
    case 'boat':
      if (!p.friend || updateBoatRun(p, p.friend, boat, stepSeconds)) {
        startMode(p, 'rest', rng, settings);
      }
      break;
  }
  updateFriend(p, rng, stepSeconds, settings);
}
