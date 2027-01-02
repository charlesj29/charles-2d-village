// Fishing off the dock (or through the winter ice, see iceFishing.ts), as the game plays it: Space at the water casts, Space on a bite lands the
// catch (a message, and a tally for this visit), Space before one or a step away winds the line
// in. The angler hears about your best catch. The rules of the line are in `systems/fishing`.
import type { TilePoint } from '@/shared/engine/grid';
import type { Rng } from '@/shared/engine/random';
import type { IslandConfig } from '../config';
import { BOAT_COMING, catchPages, type FishId } from '../content/fish';
import type { Villager } from '../entities/villager';
import { bestCatch, castLine, chooseCatch, stepFishing, type Fishing } from '../systems/fishing';
import { caughtFish } from '../systems/noticing';
import type { MovementIntent } from '../systems/controls';
import type { Season } from '../systems/seasons';
import { stopGliding } from '../systems/skating';
import { gotFish } from './favourRound';
import type { GameState } from './gameState';

export interface DockFishing {
  /** The line in the water, if any (the player stands still while it is). */
  line: Fishing | null;
  /** The water tile the float is on (while a line is in). */
  water: TilePoint | null;
  readonly rng: Rng;
  /** What has been caught this visit, and how many of each. */
  readonly caught: Map<FishId, number>;
  /** Just reeled in: held up while the catch's message shows. */
  landed: FishId | null;
  /** The best catch the angler has already had a word about. */
  toldAngler: FishId | null;
}

/** When the line is in: what bites depends on the season and the time, how soon on the rain. */
export interface CatchTime {
  readonly season: Season;
  readonly night: boolean;
  readonly raining: boolean;
  /** The lake is frozen: the line is down a hole in the ice. */
  readonly throughIce: boolean;
}

export function createDockFishing(rng: Rng): DockFishing {
  return { line: null, water: null, rng, caught: new Map(), landed: null, toldAngler: null };
}

/** Space at the water: the line goes in. */
export function castFrom(
  state: GameState,
  config: IslandConfig,
  water: TilePoint,
  raining: boolean,
): void {
  state.player.moving = false;
  // (Out on the ice they've stopped to fish: nothing carries them on afterwards.)
  stopGliding(state.player.skate);
  state.autoWalk = null;
  state.interactTarget = null;
  state.fishing.line = castLine(state.fishing.rng, config.fishing, raining);
  state.fishing.water = water;
}

/**
 * One step with the line in: the player stands still and waits. A step that would take them
 * away winds the line in (a key held towards the water doesn't: they can't walk into it anyway),
 * and so does the boat sailing in over the float (`boatOnFloat`).
 */
export function stepLine(
  state: GameState,
  intent: MovementIntent,
  interact: boolean,
  stepSeconds: number,
  config: IslandConfig,
  when: CatchTime,
  boatOnFloat: boolean,
): void {
  const { fishing, player } = state;
  const line = fishing.line;
  if (!line) return;
  player.moving = false;
  state.interactTarget = null;
  state.autoWalk = null;
  if (boatOnFloat) {
    fishing.line = null;
    state.dialog = { pages: [BOAT_COMING], page: 0 };
    return;
  }
  if (interact) {
    strike(state, when);
    return;
  }
  if (intent.facing && intent.facing !== player.facing) {
    fishing.line = null;
    return;
  }
  stepFishing(line, fishing.rng, stepSeconds, config.fishing, when.raining);
}

/** Space (or a tap) with the line in: on a bite the fish comes up; before one, the line comes in. */
export function strike(state: GameState, when: CatchTime): void {
  const { fishing } = state;
  const line = fishing.line;
  fishing.line = null;
  if (line?.phase !== 'bite') return;
  const id = chooseCatch(fishing.rng, when.season, when.night, when.throughIce);
  const isNew = !fishing.caught.has(id);
  fishing.caught.set(id, (fishing.caught.get(id) ?? 0) + 1);
  fishing.landed = id;
  caughtFish(state.deeds, id, state.day + state.timeOfDay);
  const forThem = gotFish(state, id);
  state.dialog = {
    pages: [...catchPages(id, isNew ? fishing.caught.size : null), ...(forThem ? [forThem] : [])],
    page: 0,
    from: { kind: 'catch', id, isNew },
  };
}

/** What the angler has to say about your fishing, if there is news (a better catch than last time). */
export function anglerNews(state: GameState, villager: Villager): FishId | null {
  if (villager.role !== 'owl') return null;
  const best = bestCatch(state.fishing.caught);
  return best === state.fishing.toldAngler ? null : best;
}

/** Talking to the angler: whatever they had to say about your catch is said. */
export function toldTheAngler(state: GameState, villager: Villager): void {
  const news = anglerNews(state, villager);
  if (news) state.fishing.toldAngler = news;
}
