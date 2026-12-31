// The journal's Moments: what you've been there to see. Every so often the game hands in what is
// going on just now (`MomentFacts`: where you are, and where things are happening); whatever you
// can see goes in the journal. Seeing it again after a while away counts as another time; a new
// one is noted on screen. Pure.
import { MOMENT_IDS, type MomentId } from '../content/moments';

export interface Point {
  readonly x: number;
  readonly y: number;
}

/** What is going on just now, as far as the journal cares. */
export interface MomentFacts {
  /** Game seconds since the visit's first day began (for "seen again after a while"). */
  readonly gameSeconds: number;
  /** Out on the island (map px), or null indoors. */
  readonly player: Point | null;
  /** Up the lookout or the lighthouse, looking out at the sky. */
  readonly skyView: boolean;
  readonly storm: boolean;
  readonly snowing: boolean;
  /** Fireflies out tonight (the season, dark and dry), and the lake they hang about near. */
  readonly fireflies: boolean;
  readonly lakeNear: boolean;
  /** The sea glowing tonight, and near enough to see. */
  readonly glowingSea: boolean;
  readonly seaNear: boolean;
  /** Where each of these is happening (empty: nowhere just now). */
  readonly geese: readonly Point[];
  readonly fox: readonly Point[];
  readonly picnic: readonly Point[];
  readonly kite: readonly Point[];
  readonly harvest: readonly Point[];
  readonly skaters: readonly Point[];
  readonly visitor: readonly Point[];
  readonly merchant: readonly Point[];
  /** Sitting in the inn with company (indoors, so not somewhere near). */
  readonly atInn: boolean;
  readonly campfire: readonly Point[];
  readonly festival: readonly Point[];
  readonly lanterns: readonly Point[];
  readonly newYear: readonly Point[];
  readonly meteorShower: boolean;
  readonly northernLights: boolean;
}

export interface Moments {
  /** How many times you've seen each. */
  readonly seen: Map<MomentId, number>;
  /** When each was last in sight (game seconds). */
  readonly lastSeen: Map<MomentId, number>;
  /** Seconds until the next look. */
  untilCheck: number;
  /** The newest one, to note on screen (`notes` counts up with each). */
  latest: MomentId | null;
  notes: number;
}

export interface MomentSettings {
  readonly checkEverySeconds: number;
  readonly seeTiles: number;
  readonly apartSeconds: number;
}

export function createMoments(): Moments {
  return { seen: new Map(), lastSeen: new Map(), untilCheck: 0, latest: null, notes: 0 };
}

/** What you can see happening just now. */
export function momentsInSight(facts: MomentFacts, seePx: number): MomentId[] {
  const { player } = facts;
  const near = (points: readonly Point[]): boolean =>
    player !== null && points.some((p) => Math.hypot(p.x - player.x, p.y - player.y) <= seePx);
  const outdoors = player !== null;
  const inSight: Readonly<Record<MomentId, boolean>> = {
    storm: outdoors && facts.storm,
    snowfall: outdoors && facts.snowing,
    geese: near(facts.geese),
    fireflies: outdoors && facts.fireflies && facts.lakeNear,
    fox: near(facts.fox),
    picnic: near(facts.picnic),
    kite: near(facts.kite),
    harvest: near(facts.harvest),
    skating: near(facts.skaters),
    visitor: near(facts.visitor),
    merchant: near(facts.merchant),
    inn: facts.atInn,
    campfire: near(facts.campfire),
    festival: near(facts.festival),
    lanterns: near(facts.lanterns),
    newYear: near(facts.newYear),
    glowingSea: outdoors && facts.glowingSea && facts.seaNear,
    meteorShower: facts.skyView && facts.meteorShower,
    northernLights: facts.skyView && facts.northernLights,
  };
  return MOMENT_IDS.filter((id) => inSight[id]);
}

/** Looks around now and then: what's in sight goes in the journal (again, after a while away). */
export function watchMoments(
  moments: Moments,
  facts: () => MomentFacts,
  stepSeconds: number,
  settings: MomentSettings,
  tileSizePx: number,
): void {
  moments.untilCheck -= stepSeconds;
  if (moments.untilCheck > 0) return;
  moments.untilCheck = settings.checkEverySeconds;
  const now = facts();
  for (const id of momentsInSight(now, settings.seeTiles * tileSizePx)) {
    const last = moments.lastSeen.get(id);
    moments.lastSeen.set(id, now.gameSeconds);
    // (Still the same time: it was in sight at the last look, or not long before.)
    if (last !== undefined && now.gameSeconds - last < settings.apartSeconds) continue;
    const times = moments.seen.get(id) ?? 0;
    moments.seen.set(id, times + 1);
    if (times === 0) {
      moments.latest = id;
      moments.notes += 1;
    }
  }
}
