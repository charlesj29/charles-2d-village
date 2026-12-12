// The signs a fox was here: its paw prints across the snow, which last into the next day unless
// new snow fills them in, and what the village makes of it in the morning (it was about last
// night; what it stopped to sniff at). So even someone who never sees the fox learns of it. Pure.
import type { IslandConfig } from '../config';
import { takesPrints } from '../world/snowGround';
import type { World } from '../world/world';
import { tileUnder } from './bodies';
import { foxInView, type FoxVisit } from './fox';
import type { FoxPlaces, SniffedKind } from './foxWays';

type TrackSettings = IslandConfig['fox']['tracks'];

export interface PawPrint {
  /** Map pixels: the print's centre. */
  readonly x: number;
  readonly y: number;
  /** What `FoxTracks.filling` stood at when it was made. */
  readonly madeAt: number;
}

/** What the fox did on the night before a morning. */
export interface FoxNews {
  /** The day whose morning follows that night. */
  readonly morning: number;
  readonly sniffedAt: SniffedKind | null;
}

export interface FoxTracks {
  /** Oldest first. */
  prints: PawPrint[];
  /** Runs on with time, faster while it snows: how far the prints have filled in. */
  filling: number;
  /** Prints ever made (left and right in turn, and how the drawing spots a new one). */
  made: number;
  /** The visit being followed, and how far along it (its stride) the last print was. */
  visit: FoxVisit | null;
  lastPrintPx: number;
  news: FoxNews | null;
}

/** The world the fox leaves its prints in, just now. */
export interface TrackGround {
  readonly world: World;
  readonly places: FoxPlaces;
  readonly day: number;
  /** The clock (0..1). */
  readonly time: number;
  /** Deep enough in winter for prints to show. */
  readonly snowLies: boolean;
  /** How hard it is snowing (0..1). */
  readonly snowfall: number;
}

/** Left and right paws fall this far to the side of its way (px): nearly one line, as foxes walk. */
const PAWS_APART_PX = 1;
const NOON = 0.5;

export function createFoxTracks(): FoxTracks {
  return { prints: [], filling: 0, made: 0, visit: null, lastPrintPx: 0, news: null };
}

/** How long ago a print was made, as far as the snow is concerned (seconds, more when it snowed). */
export const printAge = (tracks: FoxTracks, print: PawPrint): number =>
  tracks.filling - print.madeAt;

/** One fixed step: old prints fill in, and the fox (if it's out) leaves new ones. */
export function updateFoxTracks(
  tracks: FoxTracks,
  visit: FoxVisit | null,
  ground: TrackGround,
  stepSeconds: number,
  settings: TrackSettings,
  tileSizePx: number,
): void {
  tracks.filling += stepSeconds * (1 + (settings.snowingFadeFactor - 1) * ground.snowfall);
  // (Once the thaw comes, the snow and its prints go.)
  if (!ground.snowLies) tracks.prints.length = 0;
  for (let oldest = tracks.prints[0]; oldest; oldest = tracks.prints[0]) {
    if (printAge(tracks, oldest) < settings.fadeSeconds) break;
    tracks.prints.shift();
  }
  if (visit !== tracks.visit) {
    tracks.visit = visit;
    tracks.lastPrintPx = 0;
  }
  if (!visit) return;
  leavePrint(tracks, visit, ground, settings, tileSizePx);
  noteNews(tracks, visit, ground, tileSizePx);
}

function leavePrint(
  tracks: FoxTracks,
  visit: FoxVisit,
  { world, snowLies }: TrackGround,
  settings: TrackSettings,
  tileSizePx: number,
): void {
  const apart = visit.bolting ? settings.boltingEveryPx : settings.everyPx;
  if (visit.lift > 0 || visit.stridePx - tracks.lastPrintPx < apart) return;
  tracks.lastPrintPx = visit.stridePx;
  const upOrDown = visit.facing === 'up' || visit.facing === 'down';
  const side = tracks.made % 2 === 0 ? 0 : PAWS_APART_PX;
  const x = Math.round(visit.x) + (upOrDown ? side : 0);
  const y = Math.round(visit.y) + (upOrDown ? 0 : side);
  // (Snow under the paw itself: walking along a path's edge, only the side on the grass prints.)
  if (!snowLies || !takesPrints(world, x, y, tileSizePx)) return;
  tracks.prints.push({ x, y, madeAt: tracks.filling });
  tracks.made += 1;
  if (tracks.prints.length > settings.max) tracks.prints.shift();
}

/** The village notices in the morning that it was about, and what it sniffed at (the first thing). */
function noteNews(
  tracks: FoxTracks,
  visit: FoxVisit,
  { world, places, day, time }: TrackGround,
  tileSizePx: number,
): void {
  if (!foxInView(visit, tileSizePx)) return;
  const morning = time >= NOON ? day + 1 : day;
  if (tracks.news?.morning !== morning) tracks.news = { morning, sniffedAt: null };
  if (tracks.news.sniffedAt === null && visit.pause?.kind === 'sniff') {
    const sniffedAt = places.sniffs.get(tileUnder(visit, world, tileSizePx));
    if (sniffedAt) tracks.news = { morning, sniffedAt };
  }
}
