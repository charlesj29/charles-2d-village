// The village's evening and night, as pure functions of the time of day:
// which house windows have gone dark (one by one, late), whether the market
// stall is open, and how much the chimneys smoke (most at mealtimes).
import { lightsKey } from '../assets/paintLights';
import type { IslandConfig } from '../core/config';
import { bakeryOpen } from '../core/game/bakeryRoom';
import { innOpen } from '../core/systems/innEvening';
import { OBJECT_REGISTRY } from '../core/world/objects';
import { VILLAGE_HOUSE_KINDS } from '../core/world/village';

/** The village houses' window-light overlays (each house goes to bed in turn), and the inn's. */
export const HOUSE_LIGHT_KEYS: ReadonlySet<string> = new Set(
  [...VILLAGE_HOUSE_KINDS, 'inn' as const].map((kind) =>
    lightsKey(OBJECT_REGISTRY[kind].spriteKey),
  ),
);
/** The inn's: lit until its last guest has gone, whoever has gone to bed. */
export const INN_LIGHTS_KEY = lightsKey(OBJECT_REGISTRY.inn.spriteKey);
export const MARKET_STALL_KEY = OBJECT_REGISTRY.market_stall.spriteKey;

type NightSettings = IslandConfig['villageNight'];

const dayFraction = (time: number): number => time - Math.floor(time);
const within = (t: number, [from, to]: readonly [number, number]): boolean => t >= from && t < to;

/**
 * True once house `order` (of `count`) has gone to bed: houses turn in one
 * after another between `lightsOutFrom` and `lightsOutTo`, and stay dark until dawn.
 */
export function isHouseAsleep(
  time: number,
  order: number,
  count: number,
  settings: NightSettings,
): boolean {
  const t = dayFraction(time);
  const step = count > 1 ? (settings.lightsOutTo - settings.lightsOutFrom) / (count - 1) : 0;
  const bedtime = settings.lightsOutFrom + step * order;
  return t >= bedtime || t < settings.wakeAt;
}

export function isStallOpen(time: number, settings: NightSettings): boolean {
  return within(dayFraction(time), [settings.stallOpens, settings.stallCloses]);
}

/**
 * Is the lamp still on in there? (`order`: its turn in going to bed, of `count`; null outside the village.)
 * The inn's for as long as it is open; the bakery's while it is open, long before the sun is up, and in the
 * evening for those who live above it.
 */
export function homeLit(
  spriteKey: string,
  time: number,
  order: number | null,
  count: number,
  settings: Pick<IslandConfig, 'villageNight' | 'bakery' | 'inn'>,
): boolean {
  if (spriteKey === OBJECT_REGISTRY.inn.spriteKey) return innOpen(time, settings.inn);
  const up = !isHouseAsleep(time, order ?? count - 1, count, settings.villageNight);
  const baking =
    spriteKey === OBJECT_REGISTRY.house_bakery.spriteKey && bakeryOpen(time, settings.bakery);
  return up || baking;
}

/**
 * How many smoke puffs each chimney sends up now (of three): most at meals and while somebody is at home by
 * day, a wisp at night and over an empty house. `home`: how many are in (null: somewhere a fire always burns).
 */
export function smokePuffs(
  time: number,
  settings: NightSettings,
  home: number | null = null,
): number {
  const t = dayFraction(time);
  if (within(t, settings.breakfast) || within(t, settings.dinner)) return 3;
  if (t >= settings.lightsOutTo || t < settings.wakeAt) return 1;
  if (home === null) return 2;
  return home > 0 ? 3 : 1;
}
