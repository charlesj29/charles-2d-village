// The baker at work inside the bakery: kneading, dough into the oven, bread onto the shelves, a while
// behind the counter, and round again. On the island the baker is simply indoors meanwhile; in here
// they have a body of their own that walks like every villager. Pure.
import type { TilePoint } from '@/shared/engine/grid';
import type { Rng } from '@/shared/engine/random';
import type { IslandConfig } from '../config';
import type { Player } from '../entities/player';
import type { BubbleKind, Villager } from '../entities/villager';
import { BAKER_STATIONS, BAKERY_DOOR, type BakerJob } from '../world/bakery';
import type { World } from '../world/world';
import { updatePlayerAnimation } from './animation';
import { planErrandRoute, updateVillager } from './wander';

export interface BakerShift {
  /** The baker in here (`hidden`: not in just now). */
  readonly baker: Villager;
  /** Which of `BAKER_STATIONS` they are at, or on the way to. */
  station: number;
  /** How much longer that job takes, once there (seconds). */
  secondsLeft: number;
}

/** Nearer the doormat than this (tiles), the player is in the doorway: the baker waits outside. */
const DOORWAY_TILES = 2;
/** No way through just now: try again after this long. */
const RETRY_SECONDS = 0.5;

const stationOf = (shift: BakerShift): (typeof BAKER_STATIONS)[number] => {
  const station = BAKER_STATIONS[shift.station % BAKER_STATIONS.length];
  if (!station) throw new Error('The baker has nowhere to work');
  return station;
};

/** What the baker is doing, or on the way to do. */
export const bakerJob = (shift: BakerShift): BakerJob => stationOf(shift).job;

/** In, and busy with a job right now (not walking to it, nor talking to you). */
export const bakerWorkingAt = (shift: BakerShift, job: BakerJob): boolean =>
  !shift.baker.hidden &&
  shift.baker.atErrand &&
  !shift.baker.talking &&
  stationOf(shift).job === job;

/** What they carry on the way: dough to the oven, bread to the shelves (null: nothing). */
export function bakerCarries(shift: BakerShift): 'dough' | 'bread' | null {
  if (shift.baker.hidden || shift.baker.atErrand) return null;
  const { job } = stationOf(shift);
  return job === 'oven' ? 'dough' : job === 'shelf' ? 'bread' : null;
}

function stand(baker: Villager, tile: TilePoint, tileSizePx: number): void {
  baker.x = (tile.x + 0.5) * tileSizePx;
  baker.y = (tile.y + 0.5) * tileSizePx;
  baker.previousX = baker.x;
  baker.previousY = baker.y;
  baker.route = [];
  baker.moving = false;
}

const say = (baker: Villager, kind: BubbleKind, seconds: number): void => {
  baker.bubble = { kind, seconds };
};

function nextStation(shift: BakerShift, settings: IslandConfig['bakery']): void {
  shift.station = (shift.station + 1) % BAKER_STATIONS.length;
  shift.secondsLeft = settings.workSeconds[stationOf(shift).job];
  shift.baker.atErrand = false;
}

/** Nobody there to see it: the work goes on, without the walking. */
export function stepBakerUnseen(
  shift: BakerShift,
  onDuty: boolean,
  stepSeconds: number,
  settings: IslandConfig['bakery'],
  tileSizePx: number,
): void {
  const { baker } = shift;
  baker.hidden = !onDuty;
  baker.bubble = null;
  baker.talking = false;
  if (!onDuty) return;
  shift.secondsLeft -= stepSeconds;
  if (shift.secondsLeft <= 0) nextStation(shift, settings);
  const { tile, facing } = stationOf(shift);
  stand(baker, tile, tileSizePx);
  baker.facing = facing;
  baker.atErrand = true;
}

/** One fixed step while the player is in the bakery too (they walk in and out by the door). */
export function stepBaker(
  shift: BakerShift,
  onDuty: boolean,
  room: World,
  player: Player,
  rng: Rng,
  stepSeconds: number,
  config: IslandConfig,
): void {
  const { baker } = shift;
  const { bakery: settings, map, social } = config;
  const tile = map.tileSizePx;
  if (baker.bubble) {
    baker.bubble.seconds -= stepSeconds;
    if (baker.bubble.seconds <= 0) baker.bubble = null;
  }
  if (baker.hidden) {
    const away = Math.hypot(
      player.x - (BAKERY_DOOR.x + 0.5) * tile,
      player.y - (BAKERY_DOOR.y + 0.5) * tile,
    );
    if (!onDuty || away < DOORWAY_TILES * tile) return;
    stand(baker, BAKERY_DOOR, tile);
    baker.hidden = false;
    baker.atErrand = false;
    baker.facing = 'up';
    say(baker, 'wave', social.waveSeconds);
  }
  const { job, tile: workTile, facing } = stationOf(shift);
  const goal = onDuty ? workTile : BAKERY_DOOR;
  baker.errand = { goal, facing: onDuty ? facing : 'down', bench: null, goInside: !onDuty };
  if (!onDuty) baker.atErrand = false;
  const there = Math.floor(baker.x / tile) === goal.x && Math.floor(baker.y / tile) === goal.y;
  if (!baker.talking && baker.route.length === 0 && baker.pauseTime <= 0) {
    if (!there) {
      baker.atErrand = false;
      const crowd = { player, villagers: [] };
      baker.route = planErrandRoute(baker, room, crowd, rng, tile);
      if (baker.route.length === 0) baker.pauseTime = RETRY_SECONDS;
    } else if (!onDuty) {
      baker.hidden = true;
      baker.bubble = null;
      return;
    } else {
      if (!baker.atErrand && job === 'shelf') say(baker, 'bread', social.waveSeconds);
      baker.atErrand = true;
      baker.facing = facing;
      hum(shift, job, rng, stepSeconds, config);
      shift.secondsLeft -= stepSeconds;
      if (shift.secondsLeft <= 0) nextStation(shift, settings);
    }
  }
  updateVillager(
    baker,
    room,
    { player, villagers: [] },
    rng,
    stepSeconds,
    config.villagers,
    config.player,
    tile,
  );
  updatePlayerAnimation(baker, stepSeconds, config.player, tile);
  // Leaning into the dough: the breath's little dip, in quick time.
  if (bakerWorkingAt(shift, 'knead')) baker.idleTime += stepSeconds * (settings.kneadPace - 1);
}

/** A tune over the dough, every now and then. */
function hum(
  shift: BakerShift,
  job: BakerJob,
  rng: Rng,
  stepSeconds: number,
  { social }: IslandConfig,
): void {
  const { baker } = shift;
  if (job !== 'knead') return;
  baker.humIn -= stepSeconds;
  if (baker.humIn > 0) return;
  if (!baker.bubble) say(baker, 'note', social.humSeconds);
  baker.humIn = rng.range(social.humMinSeconds, social.humMaxSeconds);
}
