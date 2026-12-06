// How the island's colours turn with the seasons. Summer is the island as painted; the other
// seasons recolour only the ground (grass tiles, their edges and details), the trees, bushes, grass
// tufts and flowers, in winter the soft shadows and the beach sand, and in autumn the market's
// pumpkins. Everything else (people,
// animals, buildings, water, paths, props) is never touched. Each rule takes a painted colour and
// gives the season's, or null to leave it. Pure.
import type { Season } from '../core/systems/seasons';

type Hsl = readonly [h: number, s: number, l: number];
type Rule = (colour: Hsl) => Hsl | null;

const GROUND = /^(tile_grass|edge_grass_|corner_grass_|tile_cliff_|grass_tuft)/;
const LEAFY = /^(tree_oak|tree_giant|tree_small|bush)/;
const SAND = /^(tile_sand|edge_sand_|corner_sand_)/;

const clamp = (v: number, low = 0, high = 1): number => Math.max(low, Math.min(high, v));
const isGreen = ([h, s]: Hsl): boolean => h >= 60 && h <= 175 && s > 0.12;
const variantOf = (key: string): number => Number(/\.(\d+)$/.exec(key)?.[1] ?? 0);

/** Snow: a cold white, the painted light and dark kept as soft blue shading. */
const SNOW_HUE = 212;
const snow = (l: number, from: number, scale: number): Hsl => [
  SNOW_HUE,
  0.3,
  clamp(from + (l - 0.42) * scale, 0.7, 0.97),
];

/** Fresh spring green: a touch more yellow and brighter. */
const fresh: Rule = (c) => (isGreen(c) ? [c[0] - 6, clamp(c[1] * 1.04), clamp(c[2] + 0.02)] : null);

function springRule(key: string): Rule | null {
  if (GROUND.test(key)) return fresh;
  if (!LEAFY.test(key)) return null;
  // Some trees in blossom (pink, or paler pink), the others fresh green.
  const blossom =
    (key.startsWith('tree_oak') && variantOf(key) !== 1) || key.startsWith('tree_small.0');
  if (!blossom) return fresh;
  const pink = key.startsWith('tree_oak.2') ? 0.55 : 0.75;
  return (c) =>
    !isGreen(c) ? null : c[2] > 0.42 ? [338, pink, clamp(0.72 + (c[2] - 0.42) * 0.6)] : fresh(c);
}

/** Each tree turns its own colour: orange, red or gold (bushes rust, the giant tree amber). */
const AUTUMN_HUES = [26, 8, 44] as const;

function autumnRule(key: string): Rule | null {
  if (GROUND.test(key)) {
    return (c) =>
      isGreen(c) ? [47 + (c[2] - 0.45) * 16, clamp(c[1] * 0.92), clamp(c[2] + 0.04)] : null;
  }
  if (LEAFY.test(key)) {
    const hue = key.startsWith('bush')
      ? 16
      : key.startsWith('tree_giant')
        ? 34
        : (AUTUMN_HUES[variantOf(key) % AUTUMN_HUES.length] ?? 26);
    return (c) => (isGreen(c) ? [hue + (c[2] - 0.4) * 20, clamp(0.55 + c[1] * 0.35), c[2]] : null);
  }
  if (key.startsWith('tree_pine')) {
    return (c) => (isGreen(c) ? [c[0] + 4, clamp(c[1] * 0.85), clamp(c[2] - 0.02)] : null);
  }
  return null;
}

function winterRule(key: string): Rule | null {
  const ground: Rule = (c) => (isGreen(c) ? snow(c[2], 0.868, 0.84) : null);
  // (The wildflowers in the grass are under the snow too.)
  if (key.startsWith('tile_grass_bloom'))
    return (c) => ground(c) ?? (c[1] > 0.1 ? snow(0.9, 0.92, 0) : null);
  if (GROUND.test(key)) return ground;
  if (LEAFY.test(key)) {
    // Frost on the leaves: the lit side white, the shade a grey green.
    return (c) =>
      !isGreen(c) ? null : c[2] > 0.42 ? snow(c[2], 0.82, 0.5) : [c[0], c[1] * 0.35, c[2]];
  }
  if (key.startsWith('tree_pine')) {
    return (c) =>
      !isGreen(c) ? null : c[2] > 0.36 ? snow(c[2] + 0.06, 0.84, 0.4) : [c[0], c[1] * 0.6, c[2]];
  }
  if (key.startsWith('flower_'))
    return (c) => (c[1] > 0.1 ? snow(0.9, 0.8 + c[2] * 0.15, 0) : null);
  // Shadows on snow are blue.
  if (key.startsWith('shadow_')) return () => [222, 0.35, 0.22];
  // The beach goes a frosty pale.
  if (SAND.test(key)) {
    return ([h, s, l]) =>
      h >= 28 && h <= 58 && s > 0.25 && l > 0.5 ? [h, s * 0.45, clamp(l + (1 - l) * 0.35)] : null;
  }
  return null;
}

/**
 * Autumn at the market: the red produce crate holds pumpkins (its two colours only, exactly as
 * painted: the awning's reds are other colours and stay).
 */
const PUMPKINS: Readonly<Record<number, number>> = { 0xf05050: 0xe8762c, 0x8a2a2a: 0xa8481c };
const MARKET_STALL = 'market_stall';

const RULES: Readonly<Record<Exclude<Season, 'summer'>, (key: string) => Rule | null>> = {
  spring: springRule,
  autumn: autumnRule,
  winter: winterRule,
};

/** Does any season recolour this sprite? */
export function isSeasonal(key: string): boolean {
  return (
    GROUND.test(key) ||
    LEAFY.test(key) ||
    SAND.test(key) ||
    key.startsWith('tree_pine') ||
    key.startsWith('flower_') ||
    key.startsWith('shadow_') ||
    key === MARKET_STALL
  );
}

/** A sprite's painted colour (0xRRGGBB) in a season, or null where it stays as painted. */
export function seasonColour(season: Season, key: string, rgb: number): number | null {
  if (season === 'summer') return null;
  if (key === MARKET_STALL) return season === 'autumn' ? (PUMPKINS[rgb] ?? null) : null;
  const rule = RULES[season](key);
  if (!rule) return null;
  const next = rule(toHsl(rgb));
  return next ? fromHsl(next) : null;
}

function toHsl(rgb: number): Hsl {
  const r = ((rgb >> 16) & 255) / 255;
  const g = ((rgb >> 8) & 255) / 255;
  const b = (rgb & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h =
    max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}

function fromHsl([h, s, l]: Hsl): number {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const hp = (((h % 360) + 360) % 360) / 60;
  const x = c * (1 - Math.abs((hp % 2) - 1));
  const [r, g, b] =
    hp < 1
      ? [c, x, 0]
      : hp < 2
        ? [x, c, 0]
        : hp < 3
          ? [0, c, x]
          : hp < 4
            ? [0, x, c]
            : hp < 5
              ? [x, 0, c]
              : [c, 0, x];
  const m = l - c / 2;
  const to = (v: number): number => Math.max(0, Math.min(255, Math.round((v + m) * 255)));
  return (to(r) << 16) | (to(g) << 8) | to(b);
}
