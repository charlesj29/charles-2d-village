// What is going on just now, for the journal's Moments (systems/moments.ts): read off the game's
// state. The game hands in what it already works out (the season, the clock it shows, whether the
// player is out on the island), so this needs nothing from gameState but its shape.
import { toIndex } from '@/shared/engine/grid';
import type { IslandConfig } from '../config';
import type { Villager } from '../entities/villager';
import { auroraAmount } from '../systems/aurora';
import { campfireEvening, campfireLit } from '../systems/campfire';
import { dayPhase, duringTimes } from '../systems/dayNight';
import { festivalEvening } from '../systems/festival';
import { visitInView } from '../systems/shyVisitor';
import { geesePlaces } from '../systems/geese';
import { glowingSeaAmount } from '../systems/glowingSea';
import { lanternPose } from '../systems/lakeLanterns';
import { meteorShowerNow } from '../systems/meteorShower';
import type { MomentFacts, Point } from '../systems/moments';
import { newYearFireworks } from '../systems/newYear';
import { isAtHarvest } from '../systems/harvest';
import { isPicnicking } from '../systems/picnic';
import { seasonLife, type SeasonNow } from '../systems/seasons';
import { isLakeTile, isSeaTile } from '../world/tiles';
import type { World } from '../world/world';
import type { GameState } from './gameState';
import { eveningAtInn } from './innRoom';

/** What the game already knows just now. */
export interface MomentContext {
  /** Out on the island (not indoors). */
  readonly outdoors: boolean;
  readonly season: SeasonNow;
  /** The time the scene shows (held day or night included). */
  readonly time: number;
  /** Snow falling (winter), not rain. */
  readonly snowing: boolean;
  /** The New Year is seen in by the lake tonight. */
  readonly newYearTonight: boolean;
}

/** How clear the night must be for the sky's moments (rain dims the stars). */
const CLEAR_SKY_BELOW = 0.3;
/** How hard it must snow to count as a snowfall. */
const SNOWFALL_FROM = 0.3;
/** How much of the view the sky must fill, up the lookout or the lighthouse. */
const LOOKING_UP_FROM = 0.5;
/** Northern lights this bright, at least. */
const AURORA_FROM = 0.25;
/** The sea glowing this brightly, at least. */
const GLOW_FROM = 0.5;
/** The kite this far up, at least. */
const KITE_UP_FROM = 0.5;
/** Lanterns on the lake: this many alight, at least. */
const LANTERNS_ENOUGH = 3;
/** A storm's flash this recent (seconds). */
const FLASH_SECONDS = 1;

export function momentFacts(
  state: GameState,
  context: MomentContext,
  config: IslandConfig,
): MomentFacts {
  const { outdoors, time } = context;
  const { weather, sky } = state;
  const tileSizePx = config.map.tileSizePx;
  const player = outdoors ? { x: state.player.x, y: state.player.y } : null;
  const raining = state.rainSense.raining;
  const clear = weather.intensity < CLEAR_SKY_BELOW;
  const lookingUp = outdoors && sky.amount >= LOOKING_UP_FROM;
  const gathered = gatheredAt(state.villagers);
  const evening = eveningNow(state, context, raining, config);
  const { flight } = state.geese;
  const fox = state.fox.visit;
  const kite = state.playmates;
  return {
    gameSeconds: (state.day + state.timeOfDay) * config.dayNight.dayLengthSeconds,
    player,
    skyView: lookingUp,
    storm: state.thunder.flashAge < FLASH_SECONDS,
    snowing: context.snowing && weather.intensity >= SNOWFALL_FROM,
    geese: flight ? geesePlaces(flight, flight.elapsed, config.geese) : [],
    fireflies: seasonLife(context.season).fireflies && dayPhase(time) === 'night' && !raining,
    lakeNear:
      player !== null &&
      tileWithin(state.world, player, config.moments.seeTiles, tileSizePx, isLakeTile),
    glowingSea: glowingSeaAmount(state.day, time, state.seasonStart, config) >= GLOW_FROM,
    seaNear:
      player !== null &&
      tileWithin(state.world, player, config.moments.seeTiles, tileSizePx, isSeaTile),
    fox: fox && visitInView(fox, tileSizePx) ? [{ x: fox.x, y: fox.y }] : [],
    kite:
      kite && !kite.kid.hidden && kite.kite.height >= KITE_UP_FROM
        ? [{ x: kite.kid.x, y: kite.kid.y }]
        : [],
    picnic: together(state.villagers.filter(isPicnicking)),
    harvest: together(state.villagers.filter(isAtHarvest)),
    skaters: state.villagers
      .filter((v) => !v.hidden && state.lakeIce.skaters.has(v.id))
      .map(pointOf),
    visitor: state.villagers.filter((v) => v.role === 'visitor' && !v.hidden).map(pointOf),
    // (Once the stall is up.)
    merchant: (state.merchant.setUp >= 1 ? (state.merchant.plan?.stall.tiles ?? []) : []).map(
      tileMiddle(tileSizePx),
    ),
    atInn: eveningAtInn(state, config.inn.company, tileSizePx),
    campfire: evening === 'campfire' ? gathered : [],
    festival: evening === 'festival' ? gathered : [],
    // (Once a few are out on the water.)
    lanterns: lanternsOut(state, config),
    newYear:
      evening === 'newYear' ? (state.newYearPlaces?.sky ?? []).map(tileMiddle(tileSizePx)) : [],
    meteorShower: lookingUp && clear && meteorShowerNow(state.day, time, config.meteorShower),
    northernLights:
      lookingUp && clear && auroraAmount(state.day, time, state.seasonStart, config) >= AURORA_FROM,
  };
}

/** Which evening is under way just now, if any (the New Year's over a festival's over a campfire's). */
function eveningNow(
  state: GameState,
  context: MomentContext,
  raining: boolean,
  config: IslandConfig,
): 'newYear' | 'festival' | 'campfire' | null {
  const { time } = context;
  if (newYearFireworks(context.newYearTonight, raining, time, config.newYear)) return 'newYear';
  if (context.newYearTonight || raining) return null;
  if (festivalEvening(state.day, config.festival)) {
    return duringTimes(time, config.festival.music) ? 'festival' : null;
  }
  if (campfireEvening(state.day, config.campfire) && campfireLit(time, config.campfire)) {
    return 'campfire';
  }
  return null;
}

/** The lanterns alight on the lake, once there are enough to make a sight. */
function lanternsOut(state: GameState, config: IslandConfig): Point[] {
  const alight = (state.lakeLanterns?.afloat ?? []).filter((l) => l.age < l.burnSeconds);
  if (alight.length < LANTERNS_ENOUGH) return [];
  return alight.map((l) => lanternPose(l, l.age, config.lakeLanterns));
}

/** Where the villagers gathered for the evening are (it counts once a couple have settled in). */
function gatheredAt(villagers: readonly Villager[]): Point[] {
  return together(villagers.filter((v) => v.activity === 'gather' && v.atErrand && !v.hidden));
}

/** Where they are, once there are at least two of them (one is no gathering). */
const together = (villagers: readonly Villager[]): Point[] =>
  villagers.length >= 2 ? villagers.map(pointOf) : [];

const pointOf = (v: Villager): Point => ({ x: v.x, y: v.y });

const tileMiddle =
  (tileSizePx: number) =>
  (tile: { x: number; y: number }): Point => ({
    x: (tile.x + 0.5) * tileSizePx,
    y: (tile.y + 0.5) * tileSizePx,
  });

/** Is there such a tile within this many tiles (some of the lake, where the fireflies are; the sea)? */
function tileWithin(
  world: World,
  player: Point,
  tiles: number,
  tileSizePx: number,
  wanted: (tile: number) => boolean,
): boolean {
  const px = Math.floor(player.x / tileSizePx);
  const py = Math.floor(player.y / tileSizePx);
  for (let y = Math.max(0, py - tiles); y <= Math.min(world.height - 1, py + tiles); y++) {
    for (let x = Math.max(0, px - tiles); x <= Math.min(world.width - 1, px + tiles); x++) {
      if ((x - px) ** 2 + (y - py) ** 2 > tiles * tiles) continue;
      if (wanted(world.terrain[toIndex(world, x, y)] ?? 0)) return true;
    }
  }
  return false;
}
