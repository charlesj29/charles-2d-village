// Overhearing a chat: stand near two villagers who have stopped for a word, and you can follow what they
// say, line by line, over their heads. They talk it through before they go their ways; walk off and the
// words are gone. Each conversation comes round again only once all the others that fit have been heard. Pure.
import { hashCoords } from '@/shared/engine/random';
import type { IslandConfig } from '../config';
import { CONVERSATIONS, type Conversation } from '../content/chatter';
import type { Villager } from '../entities/villager';
import type { Season } from './seasons';

type Settings = IslandConfig['overhearing'];
interface Spot {
  readonly x: number;
  readonly y: number;
}

export interface Overheard {
  /** Who says the first line, and who answers (villager ids). */
  readonly speakers: readonly [number, number];
  readonly lines: readonly string[];
  /** The line being said, and how long it stays. */
  line: number;
  seconds: number;
}

export interface Overhearing {
  now: Overheard | null;
  /** How often each conversation has been heard (by its place in the list). */
  readonly heard: Map<number, number>;
  /** Seconds before another is picked up. */
  quiet: number;
}

export interface OverhearingScene {
  readonly villagers: readonly Villager[];
  /** Where you are (null: indoors, reading, talking yourself...). */
  readonly player: Spot | null;
  readonly time: number;
  readonly season: Season;
  readonly seed: number;
}

export const createOverhearing = (): Overhearing => ({ now: null, heard: new Map(), quiet: 0 });

/** Who is speaking just now, and what (null: nobody near enough). */
export function wordsNow(overhearing: Overhearing): { speaker: number; words: string } | null {
  const { now } = overhearing;
  const words = now?.lines[now.line];
  if (!now || words === undefined) return null;
  return { speaker: now.speakers[now.line % 2 === 0 ? 0 : 1], words };
}

const readingTime = (words: string, settings: Settings): number =>
  Math.max(settings.minSeconds, settings.baseSeconds + words.length * settings.perLetterSeconds);

const away = (from: Spot, a: Spot, b: Spot): number =>
  Math.min(Math.hypot(a.x - from.x, a.y - from.y), Math.hypot(b.x - from.x, b.y - from.y));

const fits = ({ season, notIn, hours }: Conversation, scene: OverhearingScene): boolean =>
  (!season || season === scene.season) &&
  notIn !== scene.season &&
  (!hours || (scene.time >= hours[0] && scene.time < hours[1]));

/** What these two talk about: something of their own first, and what has been heard least. */
function pick(
  a: Villager,
  b: Villager,
  overhearing: Overhearing,
  scene: OverhearingScene,
): { index: number; first: Villager; second: Villager } | null {
  const fitting = CONVERSATIONS.flatMap((talk, index) => {
    if (!fits(talk, scene)) return [];
    const { who } = talk;
    const times = overhearing.heard.get(index) ?? 0;
    if (!who) return [{ index, first: a, second: b, rank: times * 2 + 1 }];
    if (who[0] === a.role && who[1] === b.role)
      return [{ index, first: a, second: b, rank: times * 2 }];
    if (who[0] === b.role && who[1] === a.role)
      return [{ index, first: b, second: a, rank: times * 2 }];
    return [];
  });
  const least = Math.min(...fitting.map((talk) => talk.rank));
  const best = fitting.filter((talk) => talk.rank === least);
  const said = [...overhearing.heard.values()].reduce((sum, times) => sum + times, 0);
  return best[hashCoords(a.id * 31 + b.id, said, scene.seed) % Math.max(1, best.length)] ?? null;
}

/** The two nearest you who have stopped for a chat. */
function nearestPair(
  { villagers, player }: OverhearingScene,
  withinPx: number,
): [Villager, Villager] | null {
  if (!player) return null;
  let best: [Villager, Villager] | null = null;
  let least = withinPx;
  for (const a of villagers) {
    const b = a.chat && villagers.find((v) => v.id === a.chat?.partner && v.chat?.partner === a.id);
    if (!b || b.id < a.id || a.hidden || b.hidden) continue;
    const distance = away(player, a, b);
    if (distance > least) continue;
    best = [a, b];
    least = distance;
  }
  return best;
}

/** One fixed step, after the villagers' own chats (`updateSocial`). */
export function updateOverhearing(
  overhearing: Overhearing,
  scene: OverhearingScene,
  stepSeconds: number,
  settings: Settings,
  tileSizePx: number,
): void {
  overhearing.quiet = Math.max(0, overhearing.quiet - stepSeconds);
  const { now } = overhearing;
  if (!now) {
    if (overhearing.quiet > 0) return;
    const pair = nearestPair(scene, settings.hearTiles * tileSizePx);
    const talk = pair && pick(...pair, overhearing, scene);
    const lines = talk && CONVERSATIONS[talk.index]?.lines;
    const [opening] = lines ?? [];
    if (!talk || !lines || opening === undefined) return;
    overhearing.heard.set(talk.index, (overhearing.heard.get(talk.index) ?? 0) + 1);
    overhearing.now = {
      speakers: [talk.first.id, talk.second.id],
      lines,
      line: 0,
      seconds: readingTime(opening, settings),
    };
    keepTalking(talk.first, talk.second, overhearing.now, settings);
    return;
  }
  const [a, b] = now.speakers.map((id) => scene.villagers.find((v) => v.id === id));
  const together = a?.chat?.partner === b?.id && b?.chat?.partner === a?.id;
  const near =
    a && b && scene.player && away(scene.player, a, b) <= settings.leaveTiles * tileSizePx;
  if (!a || !b || !together || !near) {
    // (They chat on, with their little bubbles.)
    for (const v of [a, b]) if (v?.chat) v.chat.aloud = false;
    overhearing.now = null;
    return;
  }
  now.seconds -= stepSeconds;
  if (now.seconds <= 0) {
    now.line += 1;
    const words = now.lines[now.line];
    if (words === undefined) {
      // That was all: off they go.
      for (const v of [a, b]) if (v.chat) v.chat.seconds = 0;
      overhearing.now = null;
      overhearing.quiet = settings.quietSeconds;
      return;
    }
    now.seconds = readingTime(words, settings);
  }
  keepTalking(a, b, now, settings);
}

/** They stay till it has all been said, and their words take the place of the little bubbles. */
function keepTalking(a: Villager, b: Villager, now: Overheard, settings: Settings): void {
  for (const v of [a, b]) {
    v.bubble = null;
    if (!v.chat) continue;
    v.chat.aloud = true;
    v.chat.seconds = Math.max(v.chat.seconds, now.seconds + settings.minSeconds);
  }
}
