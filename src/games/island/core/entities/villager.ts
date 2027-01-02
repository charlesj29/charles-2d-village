import type { TilePoint } from '@/shared/engine/grid';
import type { WorldObject } from '../world/world';
import {
  createPlayer,
  hitboxAt,
  type Box,
  type Direction,
  type HitboxSize,
  type Player,
} from './player';

/** What a villager is up to (their day follows the clock: see `systems/routine.ts`). */
export type Activity =
  | 'wander'
  | 'bake'
  /** The baker in the bakery, at the oven (see `systems/bakery.ts` for what you see in there). */
  | 'oven'
  | 'water'
  | 'sweep'
  | 'fish'
  | 'read'
  | 'gather'
  /** A soak in the hot spring before the evening. */
  | 'soak'
  /** Taking the washing in, or hanging it out (the keeper). */
  | 'laundry'
  /** Old Tom's farm chores: opening the hen house, feeding, refilling the water, the eggs,
   * watching the birds, taking eggs to the stall, closing the hen house. */
  | 'coopOpen'
  | 'feed'
  | 'refill'
  | 'eggs'
  | 'eggRun'
  /** Round the well of a morning, with the day's news. */
  | 'mingle'
  | 'coopClose'
  /** And in the pasture: hay in the rack, milking, brushing, a look in the evening. */
  | 'hay'
  | 'milk'
  | 'brush'
  | 'pastureCheck'
  /** The postman's: sorting letters at the post office, his round, a sandwich on the plaza bench,
   * the rest of the round and emptying the letterbox. */
  /** The lumberjack's: splitting logs at his block, a fallen log at the forest's edge, firewood
   * to the bakery, stacking the woodpile (and lunch, like the postman). */
  | 'chop'
  | 'forest'
  | 'firewood'
  | 'stack'
  /** Shopping at the market stall in the morning (queueing, served, home with the bread). */
  | 'shop'
  /** Afternoon tea at a neighbour's doorstep (or indoors there, in the rain). */
  | 'tea'
  /** Skating on the frozen lake (a winter afternoon). */
  | 'skate'
  /** Days out (`game/daysOut.ts`): at the easel by the lookout, picking in the woods, on the beach, with the sheep. */
  | 'paint'
  | 'forage'
  | 'beach'
  | 'herd'
  /** On the way back to the village, with nothing to do there. */
  | 'stroll'
  /** Off the ice: a cup of cocoa at the stand on the bank. */
  | 'cocoa'
  /** On the blanket under the trees (a dry spring afternoon). */
  | 'picnic'
  /** At the long harvest table (an autumn afternoon): putting it up, then sitting down to it. */
  | 'harvest'
  /** Down by the dock to meet the boat (the keeper, on a boat morning). */
  | 'boat'
  | 'sort'
  | 'deliver'
  | 'lunch'
  | 'mail'
  | 'owl'
  | 'home'
  /** Out of the rain under the market stall's awning. */
  | 'shelter'
  /** The visitor's: going round the island's sights; back on the shore waiting for the boat. */
  | 'visit'
  | 'leave'
  /** The travelling merchant's: setting up the stall on the plaza, and selling from it. */
  | 'trade'
  /** Having a look at what the merchant brought. */
  | 'browse'
  /** The neighbours' (see `systems/neighbourPlaces.ts`): the gardener's round of the hedges and beds, the
   * carpenter's of what wants mending, picking wild flowers, watching the children play, knitting on a
   * bench, a look at the ducks, and the tea house's tables. */
  | 'tend'
  | 'mend'
  | 'posy'
  | 'mind'
  | 'knit'
  | 'ducks'
  | 'serve'
  /** At the kettle inside her tea house (see `game/teaHouseRoom.ts`). */
  | 'brew'
  /** Old Tom's, at the range in his farmhouse, and his neighbours' at his table (see `game/farmhouseRoom.ts`). */
  | 'cook'
  | 'dinner'
  /** In at the inn, out of the rain or late in the evening (see `systems/innEvening.ts`). */
  | 'inn'
  /** Dropping in on a friend at work (see `systems/friends.ts`). */
  | 'call';

/** Somewhere to be for an activity, and how to be there. */
export interface Errand {
  readonly goal: TilePoint;
  readonly facing: Direction;
  /** Sit on this bench on arrival. */
  readonly bench: WorldObject | null;
  /** Go indoors on arrival (home for the night). */
  readonly goInside: boolean;
  /** Sit down right there on arrival, facing this way (on a stool of their own: tea). */
  readonly sitFacing?: Direction;
  /** ...on the ground itself (the picnic blanket). */
  readonly onGround?: boolean;
}

/** Somewhere the game takes villagers on an afternoon out, and what they do there. */
export interface Outing {
  readonly activity: Activity;
  readonly errand: Errand;
}

/**
 * A villager walks and animates exactly like the player (same body, same
 * movement code), plus a little state for wandering inside the village.
 */
export interface Villager extends Player {
  readonly id: number;
  /** Which outfit (sprite strip) this villager wears. */
  readonly look: number;
  /** The only tiles this villager ever walks on (inside the village fence). */
  readonly home: ReadonlySet<number>;
  /** The same tiles as a list, for picking somewhere to go. */
  readonly homeTiles: readonly number[];
  /** Tiles still to walk through (centres), nearest first. */
  route: TilePoint[];
  /** Seconds left to stand around before picking somewhere new. */
  restTime: number;
  /** Seconds spent unable to move along the route (someone in the way). */
  stuckTime: number;
  /** How long animals (or the kid) have been in the way, and how much longer they squeeze past. */
  jammed: number;
  /** How often they went round somebody on this walk (two in a tight spot can go round each other for ever). */
  detours: number;
  squeezing: number;
  /** Seconds to wait before trying a blocked way again. */
  pauseTime: number;
  /** Tapped, and the player is nearly there: stops on the next tile and waits for them. */
  awaited?: boolean;
  /** Talking with the player: stands still, facing them. */
  talking: boolean;
  /** How many times the player has talked to them (their conversations take turns). */
  timesTalked: number;
  /** Who they are in the village's day (which schedule they follow). */
  readonly role: VillagerRole;
  /** Where they can walk on errands (any open path on the island, not just the village). */
  readonly roam: ReadonlySet<number>;
  /** Their front door (the tile in front of it): home at night. */
  readonly door: TilePoint;
  activity: Activity;
  /** Where the current activity happens (null: wandering the village). */
  errand: Errand | null;
  /** Arrived and doing it (sweeping, fishing, sitting...). */
  atErrand: boolean;
  /** Indoors for the night: not drawn, not solid, not talking. */
  hidden: boolean;
  /** Chatting with another villager (their id), for this many more seconds. */
  chat: {
    readonly partner: number;
    seconds: number;
    /** You can hear it: their words instead of the little bubbles (`systems/overhearing.ts`). */
    aloud?: boolean;
  } | null;
  /** A little speech bubble over their head (chatting, humming, waving), for this long. */
  bubble: { readonly kind: BubbleKind; seconds: number } | null;
  /** Seconds before the next chat, the next wave at the player, the next hum at a chore. */
  chatCooldown: number;
  waveCooldown: number;
  /** ...and the next hello in passing to a neighbour. */
  greetCooldown: number;
  humIn: number;
  /** Walking pace against a stroll (1; more when hurrying out of the rain). */
  speedFactor: number;
  /** Carrying the basket of washing just taken in (home, or on to the next errand). */
  carrying: boolean;
  /** Carrying a basket of bread home from the market. */
  groceries: boolean;
  /** The door they went in by, if indoors somewhere else than home (tea at a neighbour's). */
  indoorsAt: TilePoint | null;
  /** Where they are on a festival evening (a place to dance, or a seat to watch from). */
  festivalSpot: Errand | null;
  /** Their own seat on a campfire evening. */
  campfireSeat: Errand | null;
  /** Gone home to get out of the rain (rather than for the night). */
  rainedIn: boolean;
}

/** What a villager's speech bubble shows. */
export type BubbleKind =
  /** They could use a hand; you have something for them. */
  | 'ask'
  | 'parcel'
  | 'dots'
  | 'smile'
  | 'note'
  | 'wave'
  | 'fish'
  | 'heart'
  | 'letter'
  | 'bread'
  | 'tea'
  /** Something on the line! (over the player, fishing) */
  | 'bite';

export type VillagerRole =
  | 'baker'
  | 'keeper'
  | 'owl'
  | 'rancher'
  | 'postman'
  | 'lumberjack'
  /** A traveller off the boat, for the day (see `systems/visitor.ts`). */
  | 'visitor'
  /** The travelling merchant, once a season (see `systems/merchant.ts`). */
  | 'merchant'
  /** Only ever seen inside the inn (see `systems/innkeeper.ts`). */
  | 'innkeeper'
  | NeighbourRole;

/** The neighbours: the kid's parents, the grandmother, the gardener, the tea house's host. */
export type NeighbourRole = 'mother' | 'father' | 'grandmother' | 'gardener' | 'teaHost';

/** Old Tom's outfit (the fourth look; the village houses take turns among the first three). */
export const RANCHER_LOOK = 3;
/** The postman's (the fifth). */
export const POSTMAN_LOOK = 4;
/** The lumberjack's (the sixth). */
export const LUMBERJACK_LOOK = 5;
/** The visitor's (the seventh). */
export const VISITOR_LOOK = 6;
/** The travelling merchant's (the eighth). */
export const MERCHANT_LOOK = 7;
/** The innkeeper's (the ninth). */
export const INNKEEPER_LOOK = 8;
/** The neighbours' (from the tenth on). */
export const NEIGHBOUR_LOOKS: Readonly<Record<NeighbourRole, number>> = {
  mother: 9,
  father: 10,
  grandmother: 11,
  gardener: 12,
  teaHost: 13,
};
export const isNeighbour = (role: VillagerRole): role is NeighbourRole => role in NEIGHBOUR_LOOKS;

export function createVillager(
  id: number,
  look: number,
  spawn: TilePoint,
  homeTiles: readonly number[],
  tileSizePx: number,
  role: VillagerRole = 'keeper',
  roam: ReadonlySet<number> = new Set(homeTiles),
): Villager {
  return {
    ...createPlayer(spawn, tileSizePx),
    id,
    look,
    home: new Set(homeTiles),
    homeTiles,
    route: [],
    restTime: 1 + id,
    stuckTime: 0,
    jammed: 0,
    detours: 0,
    squeezing: 0,
    pauseTime: 0,
    talking: false,
    timesTalked: 0,
    role,
    roam,
    door: spawn,
    activity: 'wander',
    errand: null,
    atErrand: false,
    hidden: false,
    chat: null,
    bubble: null,
    chatCooldown: 0,
    waveCooldown: 0,
    greetCooldown: 0,
    humIn: 5 + id * 3,
    speedFactor: 1,
    carrying: false,
    groceries: false,
    indoorsAt: null,
    festivalSpot: null,
    campfireSeat: null,
    rainedIn: false,
  };
}

/** True if two feet hitboxes overlap. */
export function overlaps(a: Box, b: Box): boolean {
  return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
}

/** True if `body` at its current position overlaps any of `others` (bodies are feet hitboxes). */
export function bumpsInto(body: Player, others: readonly Player[], size: HitboxSize): boolean {
  const box = hitboxAt(body.x, body.y, size);
  return others.some((other) => other !== body && overlaps(box, hitboxAt(other.x, other.y, size)));
}

/**
 * True if `body`'s step takes it into any of `others`: overlapping, and more so than before the step.
 * So two who do overlap (you come in by a door just where somebody stands) can always walk apart.
 */
export function stepsInto(body: Player, others: readonly Player[], size: HitboxSize): boolean {
  const gap = (x: number, y: number, other: Player): number =>
    Math.max(
      Math.abs(other.x - x) / size.hitboxWidthPx,
      Math.abs(other.y - y) / size.hitboxHeightPx,
    );
  return others.some(
    (other) =>
      bumpsInto(body, [other], size) &&
      gap(body.x, body.y, other) < gap(body.previousX, body.previousY, other),
  );
}
