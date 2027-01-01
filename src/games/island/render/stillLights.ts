// The lamps and lit windows that belong to the map: where their light falls, and whether each is lit now.
// (Light that moves about, such as a villager's lantern, belongs to whoever draws it: see `useLightSources`.)
import type { IslandConfig } from '../core/config';
import { bakeryOpen } from '../core/game/bakeryRoom';
import { innOpen } from '../core/systems/innEvening';
import { OBJECT_REGISTRY, type ObjectKind } from '../core/world/objects';
import { VILLAGE_HOUSE_KINDS } from '../core/world/village';
import type { World } from '../core/world/world';
import { lampLightingOrigin, lanternThresholds } from './dawnAndDusk';
import { isHouseAsleep } from './villageNight';
import { worldYFromMapPx } from './worldSpace';

export interface StillLight {
  /** Where its light falls from, and how far to the sides (map px). */
  readonly x: number;
  readonly y: number;
  readonly reach: number;
  /** As bright as a lamp post (1), or less. */
  readonly brightness: number;
  /** It comes on when the evening light passes this (0..1). */
  readonly from: number;
  /** Who decides when its windows go dark, if anyone. */
  readonly keeps: 'bakery' | 'inn' | { readonly order: number } | null;
}

/** How high above its foot each lamp's light falls from (map px): between the flame and the ground. */
const LAMP_ABOVE_FOOT: Partial<Record<ObjectKind, number>> = {
  lamp_post: 10,
  arch_top: 2,
  stone_lantern: 6,
};
/** Window light falls on the ground just in front of the wall, and is softer than a lamp's. */
const WINDOWS_BELOW = 5;
const WINDOW_BRIGHTNESS = 0.72;
/** Windows light up when it is this dark (as their glass does). */
const WINDOWS_FROM = 0.5;

/** Every lamp and every building with lit windows on the map. */
export function stillLights(
  world: World,
  tile: number,
  settings: Pick<IslandConfig, 'lamplight' | 'lanterns'>,
): StillLight[] {
  const { lampPx, pathLanternPx, windowsPx } = settings.lamplight;
  const lit = world.objects.filter((o) => OBJECT_REGISTRY[o.kind].litAtNight === true);
  const lamps = lit
    .filter((o) => LAMP_ABOVE_FOOT[o.kind] !== undefined)
    .map((o) => ({
      x: (o.x + 0.5) * tile,
      y: (o.y + 1) * tile - (LAMP_ABOVE_FOOT[o.kind] ?? 0),
      reach: o.kind === 'stone_lantern' ? pathLanternPx : lampPx,
    }));
  // The lamps come on one by one, from the well outwards.
  const from = lanternThresholds(
    lamps.map(({ x, y }) => ({ x, y: worldYFromMapPx(y) })),
    lampLightingOrigin(world, tile),
    settings.lanterns,
  );
  const buildings = lit.filter((o) => LAMP_ABOVE_FOOT[o.kind] === undefined);
  // The village houses go to bed in turn, left to right (as their windows do).
  const houses = buildings
    .filter((o) => VILLAGE_HOUSE_KINDS.includes(o.kind))
    .sort((a, b) => a.x - b.x);
  const keeps = (o: (typeof buildings)[number]): StillLight['keeps'] => {
    if (o.kind === 'inn') return 'inn';
    if (o.kind === 'house_bakery') return 'bakery';
    const order = houses.indexOf(o);
    return order >= 0 ? { order } : null;
  };
  return [
    ...lamps.map((lamp, i) => ({
      ...lamp,
      brightness: 1,
      from: from[i] ?? settings.lanterns.first,
      keeps: null,
    })),
    ...buildings.map((o) => {
      const { width, height } = OBJECT_REGISTRY[o.kind].footprint;
      return {
        x: (o.x + width / 2) * tile,
        y: (o.y + height) * tile + WINDOWS_BELOW,
        reach: (width * tile) / 2 + windowsPx,
        brightness: WINDOW_BRIGHTNESS,
        from: WINDOWS_FROM,
        keeps: keeps(o),
      };
    }),
  ];
}

/** How many of the map's buildings take a turn in going to bed. */
export const housesIn = (world: World): number =>
  world.objects.filter((o) => VILLAGE_HOUSE_KINDS.includes(o.kind)).length;

/**
 * How brightly a light shines now: none until the evening reaches it, or once those inside have gone
 * to bed or shut the door. `evening`: how far the lights are on (0..1). `time`: the time of day.
 */
export function stillLightNow(
  light: StillLight,
  evening: number,
  time: number,
  houses: number,
  settings: Pick<IslandConfig, 'lamplight' | 'villageNight' | 'bakery' | 'inn'>,
): number {
  if (evening <= 0 || evening < light.from) return 0;
  const { keeps } = light;
  if (keeps === 'bakery' && !bakeryOpen(time, settings.bakery)) return 0;
  if (keeps === 'inn' && !innOpen(time, settings.inn)) return 0;
  if (keeps !== null && typeof keeps === 'object') {
    if (isHouseAsleep(time, keeps.order, houses, settings.villageNight)) return 0;
  }
  return settings.lamplight.strength * light.brightness * evening;
}
