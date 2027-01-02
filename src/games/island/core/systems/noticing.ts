// Villagers notice what you've been up to: your latest fish, shore find or new journal moment, the
// warm bun or the apple in your hand, a favour you did somebody, that you slept in, that you haven't been by for days. Whatever is freshest
// comes up right after hello, once a villager, and only from the first few you talk to (each with
// their own words); after a day it's old news. Pure: the deeds in, a line out.
import {
  APPLE_LINES,
  APPLE_RANCHER,
  AWAY_LINES,
  BUN_BAKER,
  BUN_LINES,
  fishLines,
  momentLines,
  shoreLines,
  SLEPT_IN_LINES,
} from '../content/noticing';
import { favourLines } from '../content/favours';
import type { FishId } from '../content/fish';
import type { MomentId } from '../content/moments';
import type { ShoreFindId } from '../content/shore';
import type { VillagerRole } from '../entities/villager';

export type DeedKind = 'bun' | 'apple' | 'away' | 'sleptIn' | 'favour' | 'fish' | 'find' | 'moment';

/** Something you did that a villager may mention. */
export interface Deed {
  readonly kind: DeedKind;
  /** When (game days since the visit's first day began). */
  readonly at: number;
  /** What there is to say about it, one line for each villager who brings it up. */
  readonly lines: readonly string[];
  /** Who has mentioned it already (their ids). */
  readonly mentionedBy: number[];
  /** Whom it was for, or about: no news to them. */
  readonly involved?: readonly number[];
}

/** The latest of each kind (a newer fish pushes out the last one). */
export type Deeds = Map<DeedKind, Deed>;

export const createDeeds = (): Deeds => new Map();

function did(deeds: Deeds, kind: DeedKind, lines: readonly string[], at: number): void {
  deeds.set(kind, { kind, at, lines, mentionedBy: [] });
}

export const tookBun = (deeds: Deeds, at: number): void => did(deeds, 'bun', BUN_LINES, at);
export const pickedApple = (deeds: Deeds, at: number): void => did(deeds, 'apple', APPLE_LINES, at);
export const sleptIn = (deeds: Deeds, at: number): void =>
  did(deeds, 'sleptIn', SLEPT_IN_LINES, at);
export const cameBack = (deeds: Deeds, at: number): void => did(deeds, 'away', AWAY_LINES, at);
export const caughtFish = (deeds: Deeds, id: FishId, at: number): void =>
  did(deeds, 'fish', fishLines(id), at);
export const foundOnShore = (deeds: Deeds, id: ShoreFindId, at: number): void =>
  did(deeds, 'find', shoreLines(id), at);
export const sawMoment = (deeds: Deeds, id: MomentId, at: number): void =>
  did(deeds, 'moment', momentLines(id), at);

/** You lent `name` a hand: word gets round (but `involved` know already: their ids). */
export const didFavour = (
  deeds: Deeds,
  name: string,
  involved: readonly number[],
  at: number,
): void => {
  deeds.set('favour', { kind: 'favour', at, lines: favourLines(name), mentionedBy: [], involved });
};

/** Who is asking, and how things stand. */
export interface NoticeContext {
  readonly villagerId: number;
  readonly role: VillagerRole;
  /** Game days since the visit's first day began. */
  readonly now: number;
  readonly timeOfDay: number;
  readonly bunInHand: boolean;
  readonly appleInHand: boolean;
  /** The newest moment is still going on (or only just over): too soon to talk about it. */
  readonly momentGoingOn: boolean;
  /** They have just brought up your fishing themselves (the angler's hello). */
  readonly fishSaid: boolean;
}

export interface NoticingSettings {
  readonly newsDays: number;
  readonly sleptInUntil: number;
}

/** Off the boat for the day: they only see what's in your hand. */
const STRANGERS: ReadonlySet<VillagerRole> = new Set(['visitor', 'merchant']);

/** Could they bring this up now? */
function worthSaying(deed: Deed, context: NoticeContext, settings: NoticingSettings): boolean {
  const { mentionedBy, lines, kind, at } = deed;
  if (mentionedBy.includes(context.villagerId)) return false;
  if (deed.involved?.includes(context.villagerId)) return false;
  if (kind === 'bun' || kind === 'apple') {
    const inHand = kind === 'bun' ? context.bunInHand : context.appleInHand;
    return inHand && mentionedBy.length < lines.length;
  }
  if (STRANGERS.has(context.role) || mentionedBy.length >= lines.length) return false;
  if (context.now - at > settings.newsDays) return false;
  if (kind === 'sleptIn') {
    return Math.floor(at) === Math.floor(context.now) && context.timeOfDay < settings.sleptInUntil;
  }
  if (kind === 'moment') return !context.momentGoingOn;
  return kind !== 'fish' || !context.fishSaid;
}

/** What they can see for themselves comes first, then the freshest news. */
const FIRST: readonly DeedKind[] = ['bun', 'apple', 'away', 'sleptIn'];

/** What this villager has noticed about you, or null. */
export function noticedDeed(
  deeds: Deeds,
  context: NoticeContext,
  settings: NoticingSettings,
): Deed | null {
  const open = [...deeds.values()].filter((deed) => worthSaying(deed, context, settings));
  for (const kind of FIRST) {
    const deed = open.find((d) => d.kind === kind);
    if (deed) return deed;
  }
  return open.reduce<Deed | null>((best, d) => (best && best.at >= d.at ? best : d), null);
}

/** Their words for it. */
export function deedLine(deed: Deed, role: VillagerRole): string | null {
  if (deed.kind === 'bun' && role === 'baker') return BUN_BAKER;
  if (deed.kind === 'apple' && role === 'rancher') return APPLE_RANCHER;
  return deed.lines[deed.mentionedBy.length] ?? null;
}
