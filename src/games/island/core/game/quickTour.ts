// The quick tour for visitors with a minute to spare. On a first visit the keeper stands by you and
// offers to show the way (`asking`). Yes: you follow them to the studio on your own (`walking`), the
// projects open at the phones (`projects`), then the contact page at the post desk (`contact`).
// Walking off by yourself ends it at any time. The keeper's own day waits meanwhile.
import type { TilePoint } from '@/shared/engine/grid';
import type { IslandConfig } from '../config';
import { EXPLORE_LINE, TOUR_DONE } from '../content/quickTour';
import type { PanelId } from '../content/portfolio';
import type { Direction } from '../entities/player';
import type { Villager } from '../entities/villager';
import { readMovementIntent } from '../systems/controls';
import { headingTo } from '../systems/compass';
import { tellTheWay } from '../systems/dialogText';
import { startTransition } from '../systems/doors';
import { walkTo, type AutoWalk } from '../systems/tapToWalk';
import { OBJECT_REGISTRY, type ObjectKind } from '../world/objects';
import { getDoorFrontTile, type WorldObject } from '../world/world';
import { consumePress } from '@/shared/engine/input';
import type { GameState } from './gameState';
import { ISLAND_MAP, STUDIO_MAP } from './mapTravel';
import { bringGuide, guideWay } from './tourGuide';

export type QuickTourPhase = 'asking' | 'walking' | 'projects' | 'contact';

export interface QuickTour {
  phase: QuickTourPhase;
  /** Who shows the way (null: nobody lives here; you find it on your own feet). */
  readonly guide: Villager | null;
  guideWalk: AutoWalk | null;
  /** Seconds in this phase, and until another way is tried (somebody stood in this one). */
  seconds: number;
  retryIn: number;
  /** How many times a way has been tried. */
  tries: number;
  /** In the studio: on the way to this phase's piece, or its page has been opened. */
  step: 'start' | 'going' | 'open';
}

/** The studio piece each phase stops at, and the page it opens. */
const STOPS: Readonly<Record<'projects' | 'contact', { kind: ObjectKind; panel: PanelId }>> = {
  projects: { kind: 'phone_wall', panel: 'projects' },
  contact: { kind: 'post_desk', panel: 'contact' },
};

const tileOf = (at: { readonly x: number; readonly y: number }, tile: number): TilePoint => ({
  x: Math.floor(at.x / tile),
  y: Math.floor(at.y / tile),
});
const tileAhead = ({ x, y }: TilePoint, facing: Direction): TilePoint => ({
  x: x + (facing === 'right' ? 1 : facing === 'left' ? -1 : 0),
  y: y + (facing === 'down' ? 1 : facing === 'up' ? -1 : 0),
});
const same = (a: TilePoint, b: TilePoint): boolean => a.x === b.x && a.y === b.y;

const studioOf = (state: GameState): WorldObject | undefined =>
  state.maps
    .get(ISLAND_MAP)
    ?.objects.find((object) => OBJECT_REGISTRY[object.kind].interior === STUDIO_MAP);

/** The way to the studio's door from where you are, strolling; keeping off `avoid`. */
function wayToStudio(
  state: GameState,
  config: IslandConfig,
  avoid: readonly TilePoint[] = [],
): AutoWalk | null {
  const studio = studioOf(state);
  const front = studio && getDoorFrontTile(studio);
  if (!front || state.mapId !== ISLAND_MAP) return null;
  const goal = { tile: front, facing: 'up' as const };
  return walkTo(state.world, state.player, goal, 'enter', config.map.tileSizePx, avoid);
}

function begin(state: GameState, phase: QuickTourPhase, config: IslandConfig): void {
  const way = wayToStudio(state, config);
  if (!way) return;
  state.dialog = null;
  state.quickTour = {
    phase,
    guide: bringGuide(state, way, config),
    guideWalk: null,
    seconds: 0,
    retryIn: 0,
    tries: 0,
    step: 'start',
  };
}

/** A first visit: the keeper asks. (No way to the studio from here: nobody asks.) */
export function offerQuickTour(state: GameState, config: IslandConfig): void {
  if (config.quickTour.enabled) begin(state, 'asking', config);
}

/** Yes please (or a link straight to the tour): off you go, the keeper first. */
export function startQuickTour(state: GameState, config: IslandConfig): void {
  if (!state.quickTour) begin(state, 'walking', config);
  const tour = state.quickTour;
  if (!tour) return;
  tour.phase = 'walking';
  tour.seconds = 0;
  const way = wayToStudio(state, config);
  if (!way || way.route.length > config.quickTour.maxWalkTiles) {
    skipAhead(state);
    return;
  }
  if (tour.guide) tour.guideWalk = guideWay(state, tour.guide, way, config);
}

/** I'd rather look round by myself: where to find the work, for later. */
export function declineQuickTour(state: GameState, config: IslandConfig): void {
  const guide = state.quickTour?.guide;
  endQuickTour(state);
  const { studio } = state.landmarks;
  if (!studio) return;
  const way = headingTo(tileOf(state.player, config.map.tileSizePx), studio);
  state.dialog = {
    pages: [tellTheWay(EXPLORE_LINE, way)],
    page: 0,
    ...(guide ? { from: { kind: 'villager', villager: guide } } : {}),
  };
}

/** Over (finished, or left): the keeper goes back to their day. */
export function endQuickTour(state: GameState): void {
  const guide = state.quickTour?.guide;
  // (An activity the keeper never has: their routine then picks the right one for the hour, and the way there.)
  if (guide) Object.assign(guide, { activity: 'leave', errand: null, route: [], moving: false });
  if (state.quickTour) state.autoWalk = null;
  state.quickTour = null;
}

/** On to what comes next at once: straight into the studio, or no walk between two pieces. */
export function skipAhead(state: GameState): void {
  const tour = state.quickTour;
  if (!tour || state.transition) return;
  if (tour.phase === 'walking') {
    const studio = studioOf(state);
    const room = state.maps.get(STUDIO_MAP);
    const spot = room && standingAt(room.objects, STOPS.projects.kind);
    if (!studio || !spot) {
      endQuickTour(state);
      return;
    }
    state.autoWalk = null;
    state.returnPoint = getDoorFrontTile(studio);
    state.transition = startTransition({
      mapId: STUDIO_MAP,
      tile: spot,
      facing: 'up',
    });
  } else if (tour.step === 'going') state.autoWalk = null;
}

/** In front of a studio piece (its left end: the first phone), facing it. */
function standingAt(objects: readonly WorldObject[], kind: ObjectKind): TilePoint | null {
  const piece = objects.find((object) => object.kind === kind);
  return piece ? { x: piece.x, y: piece.y + OBJECT_REGISTRY[kind].footprint.height } : null;
}

/** One step of the tour, before the player moves. */
export function stepQuickTour(state: GameState, stepSeconds: number, config: IslandConfig): void {
  const tour = state.quickTour;
  if (!tour || tour.phase === 'asking' || state.transition || state.overlayOpen) return;
  tour.seconds += stepSeconds;
  // Off on your own: that's the tour over.
  if (!state.panel && (state.stick?.facing ?? readMovementIntent(state.input).facing)) {
    endQuickTour(state);
    return;
  }
  if (!state.panel && consumePress(state.input, 'interact')) skipAhead(state);
  if (tour.phase === 'walking') stepTheWalk(state, tour, stepSeconds, config);
  else stepInStudio(state, tour, tour.phase, config);
}

function stepTheWalk(
  state: GameState,
  tour: QuickTour,
  stepSeconds: number,
  config: IslandConfig,
): void {
  if (state.transition) return;
  if (state.mapId === STUDIO_MAP) {
    endWalk(state, tour);
    return;
  }
  const { quickTour } = config;
  if (tour.seconds > quickTour.giveUpSeconds) {
    skipAhead(state);
    return;
  }
  const tile = config.map.tileSizePx;
  const { player } = state;
  // Let the keeper get a little way ahead first.
  const ahead = tour.guideWalk && tour.guide;
  const near = ahead ? Math.hypot(ahead.x - player.x, ahead.y - player.y) / tile : Infinity;
  tour.retryIn -= stepSeconds;
  if (state.autoWalk || near < quickTour.followTiles || tour.retryIn > 0) return;
  tour.retryIn = quickTour.retrySeconds;
  tour.tries += 1;
  if (tour.tries === 1) {
    state.autoWalk = wayToStudio(state, config);
    return;
  }
  // (Round whoever stands in the way; if that leaves no way at all, straight on and wait for them.)
  const bodies = [
    ...state.villagers.filter((v) => !v.hidden),
    ...state.animals,
    ...state.flock,
    ...state.rabbits,
  ];
  const others = bodies.map((body) => tileOf(body, tile));
  // (Toe to toe on the same tile: not straight on through them, but off to a side first.)
  const here = tileOf(player, tile);
  if (others.some((spot) => same(spot, here))) others.push(tileAhead(here, player.facing));
  state.autoWalk = wayToStudio(state, config, others) ?? wayToStudio(state, config);
}

/** Inside: the keeper's part is done, and the projects are next. */
function endWalk(state: GameState, tour: QuickTour): void {
  endQuickTour(state);
  state.quickTour = { ...tour, phase: 'projects', guide: null, seconds: 0, step: 'start' };
}

/** Over to the piece, its page open until it is closed, and on to the next. */
function stepInStudio(
  state: GameState,
  tour: QuickTour,
  phase: 'projects' | 'contact',
  config: IslandConfig,
): void {
  const { kind, panel } = STOPS[phase];
  if (tour.step === 'start') {
    const tile = standingAt(state.world.objects, kind);
    const goal = tile && { tile, facing: 'up' as const };
    state.autoWalk = goal && walkTo(state.world, state.player, goal, 'stop', config.map.tileSizePx);
    tour.step = 'going';
  } else if (tour.step === 'going' && !state.autoWalk) {
    state.player.facing = 'up';
    state.player.moving = false;
    state.panel = { id: panel, page: 0 };
    tour.step = 'open';
  } else if (tour.step === 'open' && !state.panel) {
    if (phase === 'projects') {
      tour.phase = 'contact';
      tour.step = 'start';
      return;
    }
    endQuickTour(state);
    state.dialog = { pages: [TOUR_DONE], page: 0 };
  }
}
