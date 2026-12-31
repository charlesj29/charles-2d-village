// The note under the clock, for the game as it is now: what's on or coming up (systems/comingUp.ts),
// and which way it lies from the player.
import type { TilePoint } from '@/shared/engine/grid';
import type { IslandConfig } from '../config';
import { comingUp, type ComingUp, type HappeningId } from '../systems/comingUp';
import { headingTo, type Heading } from '../systems/compass';
import { noticeFacts, onIsland, playerTile, wetGround, type GameState } from './gameState';
import { ISLAND_MAP } from './mapTravel';
import { TOO_WET } from './picnicDay';

export interface ComingUpNote extends ComingUp {
  /** Which way it is from the player (null indoors, or when they're there already). */
  readonly heading: Heading | null;
}

/** Null when there's nothing to say: the day/night button holds the time, so nothing is coming. */
export function comingUpNow(state: GameState, config: IslandConfig): ComingUpNote | null {
  if (state.heldTime !== null) return null;
  const facts = {
    ...noticeFacts(state, config),
    raining: state.rainSense.raining,
    hasPicnic: state.picnic !== null,
    hasRink: state.lakeIce.rink !== null,
    wetGrass: wetGround(state, config) > TOO_WET,
  };
  const up = comingUp(facts, config);
  if (!up) return null;
  const place = onIsland(state) ? placeOf(up.id, state) : null;
  if (!place) return { ...up, heading: null };
  const from = playerTile(state, config.map.tileSizePx);
  const away = Math.hypot(place.x - from.x, place.y - from.y);
  return { ...up, heading: away <= config.comingUp.nearTiles ? null : headingTo(from, place) };
}

/** Where to go for it. */
function placeOf(id: HappeningId, state: GameState): TilePoint | null {
  const places = state.routinePlaces;
  const objects = (state.maps.get(ISLAND_MAP) ?? state.world).objects;
  switch (id) {
    case 'festival':
    case 'well':
      return places.well?.tile ?? null;
    case 'inn':
      return state.inn.visit?.goal ?? null;
    // (The beach where the fire is: a fine place to watch the waves glow from.)
    case 'glowingSea':
    case 'campfire':
      return objects.find((o) => o.kind === 'campfire') ?? null;
    case 'newYear':
    case 'lanterns':
      return state.newYearPlaces?.shore[0]?.tile ?? null;
    case 'boat':
      return places.dockWait?.tile ?? places.dock?.tile ?? null;
    case 'merchant':
      return state.merchant.plan?.stall.tiles[0] ?? null;
    case 'picnic':
      return state.picnic?.blanket ?? null;
    case 'harvest':
      return state.harvest.place?.table[0] ?? null;
    case 'skating':
      return state.lakeIce.rink?.entry ?? null;
    case 'meteors':
    case 'northernLights':
      return (
        objects.find((o) => o.kind.startsWith('lookout_')) ??
        objects.find((o) => o.kind === 'lighthouse') ??
        null
      );
  }
}
