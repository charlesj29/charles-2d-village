// The lanterns on the lake in the game: whether tonight is their evening, and who stands on the shore
// with one to set on the water.
import type { IslandConfig } from '../config';
import type { Villager } from '../entities/villager';
import { eveningMusician } from '../systems/eveningMusic';
import {
  hasLanternLeft,
  lanternEvening,
  settingLanterns,
  updateLakeLanterns,
  type LanternSetter,
} from '../systems/lakeLanterns';
import type { GameState } from './gameState';
import { ISLAND_MAP } from './mapTravel';

/** Tonight's evening is the lanterns' (New Year by the lake comes first), and the lake has room. */
export function lanternsTonight(state: GameState, config: IslandConfig): boolean {
  return (
    state.lakeLanterns !== null &&
    !state.newYear &&
    lanternEvening(state.day, state.seasonStart, config)
  );
}

/**
 * The villagers at their places on the shore, looking out over the water, their hands free (not
 * whoever plays the guitar, nor anyone stopping to talk).
 */
function settersNow(state: GameState): LanternSetter[] {
  const musician = eveningMusician(state.villagers);
  return state.villagers.flatMap((v) => {
    const errand = v.errand;
    const there = v.activity === 'gather' && v.atErrand && !v.hidden && !v.moving;
    if (!there || !errand || v === musician || v.talking) return [];
    return [{ id: v.id, x: v.x, y: v.y, tile: errand.goal, facing: errand.facing }];
  });
}

/** Who stands there with a lantern in their hands, waiting for their turn. */
export function holdingLanterns(
  state: GameState,
  time: number,
  config: IslandConfig,
): ReadonlySet<Villager['id']> {
  const { lakeLanterns } = state;
  const { hours, setting } = config.lakeLanterns;
  // (From when they come out, before the first is set, till the last has been.)
  const out = time >= hours[0] && time < setting[1];
  if (!lakeLanterns || !out || state.rainSense.raining || !lanternsTonight(state, config)) {
    return new Set();
  }
  return new Set(
    settersNow(state)
      .filter((s) => hasLanternLeft(lakeLanterns, s.id, config.lakeLanterns))
      .map((s) => s.id),
  );
}

export function stepLakeLanterns(
  state: GameState,
  time: number,
  stepSeconds: number,
  config: IslandConfig,
): void {
  const { lakeLanterns } = state;
  if (!lakeLanterns) return;
  const { raining } = state.rainSense;
  const setting = settingLanterns(
    lanternsTonight(state, config),
    raining,
    time,
    config.lakeLanterns,
  );
  if (!setting && lakeLanterns.afloat.length === 0 && lakeLanterns.count === 0) return;
  updateLakeLanterns(
    lakeLanterns,
    { setting, raining, time, setters: setting ? settersNow(state) : [] },
    state.maps.get(ISLAND_MAP) ?? state.world,
    stepSeconds,
    config.lakeLanterns,
    config.map.tileSizePx,
  );
}
