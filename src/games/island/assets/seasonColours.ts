// How the island's colours turn with the seasons. Summer is the island as painted; the other
// seasons recolour only the ground (grass tiles, their edges and details), the trees, bushes, grass
// tufts and flowers, the market's crates (each season's produce), and in winter the soft shadows,
// the beach sand, the paths (trodden slush), the lake frozen over (still ice, deeper in the middle;
// you can skate on it once winter is far enough in), a colder sea and snow on the dock's planks. Everything else (people,
// animals, buildings, water, paths, props) is never touched. Each rule takes a painted colour and
// gives the season's, or null to leave it. Pure.
import type { Season } from '../core/systems/seasons';
import { FESTIVAL_PAIRS } from './paintFestival';
import { BLOSSOM_CHERRY } from './paintBlossomTree';
import { ARCH_FLOWERS } from './paintFlowerArch';
import { PALETTE, type Ramp } from './palette';

type Hsl = readonly [h: number, s: number, l: number];
type Rule = (colour: Hsl) => Hsl | null;

/** The ground's greens (the brook's grassy banks and the moss and ferns round its spring too). */
const GROUND = /^(tile_grass|edge_grass_|corner_grass_|tile_cliff_|grass_tuft|brook_)/;
/** The brook (and its spring and inlet): in winter, ice along its sides, the middle running on. */
const BROOK = /^brook_/;
const LEAFY = /^(tree_oak|tree_giant|tree_small|bush)/;
/** The flower arch and the blossom lane's trees turn by exact colours. */
const ARCH = /^arch_(left|top|right)$/;
const BLOSSOM = /^tree_blossom/;
const SAND = /^(tile_sand|edge_sand_|corner_sand_)/;
/** The lake's shallow edge (and where it laps over its neighbours): frozen in winter. */
const LAKE_EDGE = /^(tile_lake_shallow|edge_lake_shallow_|corner_lake_shallow_)/;
/** The middle of the lake: in winter, thick ice (clearer and deeper blue than the edge's). */
const LAKE_MIDDLE = /^tile_lake_water/;
/** The open water (sea, its shallows, the middle of the lake): a little darker and colder in winter. */
const OPEN_WATER =
  /^(tile_deep_sea|tile_shallow_sea|edge_shallow_sea_|corner_shallow_sea_|tile_lake_water)/;
const PATH = /^tile_path/;
/** The trodden line along the paths (`groundDetails`): the earth shows through the slush there. */
const PATH_WEAR = /^path_wear_/;
/** Reeds on the banks (`paintShore`): fresh in spring, gold in autumn, pale dry straw in winter. */
const REEDS = /^reeds_/;
/** Lily pads: their flowers are summer's only; the pads yellow in autumn and wither in winter. */
const LILY = /^lily_pad/;
/** The pad's own green, which the flower's pixels take outside summer. */
const LILY_PAD_GREEN: Hsl = [124, 0.35, 0.45];
/** The grass's edges, whose soft shadow line falls on the path. */
const GRASS_EDGE = /^(edge_grass_|corner_grass_)/;

type RampHex = Readonly<Record<keyof Ramp, string>>;
const rgbOf = (c: readonly number[]): number =>
  ((c[0] ?? 0) << 16) | ((c[1] ?? 0) << 8) | (c[2] ?? 0);
/** Each painted colour of a ramp, mapped to its counterpart (exact colours, nothing else). */
function rampMap(from: Ramp, to: RampHex): ReadonlyMap<number, number> {
  const keys = ['outline', 'dark', 'base', 'light', 'highlight'] as const;
  return new Map(keys.map((k) => [rgbOf(from[k]), Number.parseInt(to[k].slice(1), 16)]));
}
/** Slush on the paths: a trodden grey, darker than the snow beside it so the way still shows. */
const SLUSH = rampMap(PALETTE.path, {
  outline: '#7c6c54',
  dark: '#a8a49c',
  base: '#c6ccd4',
  light: '#d4d9e0',
  highlight: '#e2e6ec',
});
/** Down the middle, where feet have worn through: muddy, the tan of the path showing. */
const SLUSH_WEAR = rampMap(PALETTE.path, {
  outline: '#6c5c46',
  dark: '#a8987c',
  base: '#b8b0a0',
  light: '#bcbab4',
  highlight: '#d4d9e0',
});
/** The grass edge's shadow line, on slush: a soft grey. */
const SNOW_EDGE_SHADOW: ReadonlyMap<number, number> = new Map([
  [rgbOf(PALETTE.path.dark), 0xaab2bc],
]);
/**
 * Still ice on the lake's edge: the ripples (held still, see `stillInSeason`) become a shine along
 * the top and a thin crack below it, the glints white.
 */
const ICE = rampMap(PALETTE.lakeShallow, {
  outline: '#6f94b0',
  dark: '#8fb0c8',
  base: '#c4dcea',
  light: '#dcecf6',
  highlight: '#ffffff',
});
/**
 * The lake's middle frozen over: thick, clear ice, a deeper blue than the edge's; the ripples (held
 * still) become faint streaks with a fainter crack under each, the glints a soft white.
 */
const DEEP_ICE = rampMap(PALETTE.lakeWater, {
  outline: '#7fa2bc',
  dark: '#96b8cf',
  base: '#a8c9de',
  light: '#bad7e9',
  highlight: '#e2f0f8',
});

/**
 * The brook in winter: its shallow sides still ice (as the lake's edge), the running middle a
 * little darker and colder (as the lake's open water), a glint of snow on each
 * stone (the boulders' moss goes under snow with the grass).
 */
const BROOK_WINTER: ReadonlyMap<number, number> = new Map([
  ...ICE,
  ...(['outline', 'dark', 'base', 'light', 'highlight'] as const).map((k): [number, number] => {
    const [h, s, l] = toHsl(rgbOf(PALETTE.lakeWater[k]));
    return [rgbOf(PALETTE.lakeWater[k]), fromHsl([h + 4, s * 0.82, l - 0.05])];
  }),
  [rgbOf(PALETTE.rock.highlight), 0xffffff],
]);

type Turn = Exclude<Season, 'summer'>;
/** The painted roses and hanging sprays of the arch, by season: wisteria, ivy berries, snow and berries. */
const archMap = (
  leaves: RampHex,
  flowers: Readonly<Record<keyof typeof ARCH_FLOWERS, string>>,
): ReadonlyMap<number, number> =>
  new Map([
    ...rampMap(PALETTE.leafy, leaves),
    ...(Object.keys(ARCH_FLOWERS) as (keyof typeof ARCH_FLOWERS)[]).map((k): [number, number] => [
      Number.parseInt(ARCH_FLOWERS[k].slice(1), 16),
      Number.parseInt(flowers[k].slice(1), 16),
    ]),
  ]);
const ARCH_TURNS: Readonly<Record<Turn, ReadonlyMap<number, number>>> = {
  spring: archMap(
    {
      outline: '#2c5a30',
      dark: '#4a9040',
      base: '#68b450',
      light: '#8ed068',
      highlight: '#c0ec94',
    },
    {
      rose: '#b48cf0',
      roseLight: '#e0ccff',
      roseDark: '#7c58c0',
      spray: '#a880ec',
      sprayLight: '#dcc4ff',
      sprayDark: '#7450b8',
    },
  ),
  autumn: archMap(
    {
      outline: '#5a1c14',
      dark: '#98301c',
      base: '#c84a28',
      light: '#e87038',
      highlight: '#f8a850',
    },
    {
      rose: '#f0b038',
      roseLight: '#ffe08a',
      roseDark: '#b8701c',
      spray: '#d85a2c',
      sprayLight: '#f08a3c',
      sprayDark: '#8c2c1a',
    },
  ),
  winter: archMap(
    {
      outline: '#34564a',
      dark: '#6c9486',
      base: '#a8c4c4',
      light: '#dce8f2',
      highlight: '#ffffff',
    },
    {
      rose: '#e8f0fa',
      roseLight: '#ffffff',
      roseDark: '#d8303c',
      spray: '#c4dcee',
      sprayLight: '#ffffff',
      sprayDark: '#8cb0cc',
    },
  ),
};
/** The blossom lane's cherry trees: pink, gold, snowed over (all alike, so the lane is one). */
const blossomMap = (leaves: RampHex, cherry: string): ReadonlyMap<number, number> =>
  new Map([
    ...rampMap(PALETTE.leafy, leaves),
    [Number.parseInt(BLOSSOM_CHERRY.slice(1), 16), Number.parseInt(cherry.slice(1), 16)],
  ]);
const BLOSSOM_TURNS: Readonly<Record<Turn, ReadonlyMap<number, number>>> = {
  spring: blossomMap(
    {
      outline: '#8c4460',
      dark: '#d87c9c',
      base: '#f2a4bc',
      light: '#fcc8d6',
      highlight: '#fff0f4',
    },
    '#ffffff',
  ),
  autumn: blossomMap(
    {
      outline: '#6e3c12',
      dark: '#bc7420',
      base: '#e0a02c',
      light: '#f6c44c',
      highlight: '#ffe898',
    },
    '#e8762c',
  ),
  winter: blossomMap(
    {
      outline: '#4c6478',
      dark: '#8ca8bc',
      base: '#c0d4e2',
      light: '#e6f0f8',
      highlight: '#ffffff',
    },
    '#ffffff',
  ),
};
function exactTurn(key: string, season: Turn): ReadonlyMap<number, number> | null {
  if (ARCH.test(key)) return ARCH_TURNS[season];
  return BLOSSOM.test(key) ? BLOSSOM_TURNS[season] : null;
}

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

/** Which trees blossom in spring (the lane's, most oaks and one small tree; the rest go green). */
export function isBlossomTree(key: string): boolean {
  if (BLOSSOM.test(key)) return true;
  return (key.startsWith('tree_oak') && variantOf(key) !== 1) || key.startsWith('tree_small.0');
}

/** A lily pad's rule from what its green turns to: the flower (anything not green) closes into pad. */
const lilyRule =
  (pad: (c: Hsl) => Hsl): Rule =>
  (c) =>
    pad(isGreen(c) ? c : LILY_PAD_GREEN);

function springRule(key: string): Rule | null {
  if (GROUND.test(key) || REEDS.test(key)) return fresh;
  if (LILY.test(key)) return lilyRule((c) => fresh(c) ?? c);
  if (!LEAFY.test(key)) return null;
  // Some trees in blossom (pink, or paler pink), the others fresh green.
  if (!isBlossomTree(key)) return fresh;
  const pink = key.startsWith('tree_oak.2') ? 0.55 : 0.75;
  return (c) =>
    !isGreen(c) ? null : c[2] > 0.42 ? [338, pink, clamp(0.72 + (c[2] - 0.42) * 0.6)] : fresh(c);
}

/** Each tree turns its own colour: orange, red or gold (bushes rust, the giant tree amber). */
const AUTUMN_HUES = [26, 8, 44] as const;
export type AutumnTone = 'orange' | 'red' | 'gold';
const AUTUMN_TONES: readonly AutumnTone[] = ['orange', 'red', 'gold'];

/** The colour a tree's leaves turn in autumn, as the leaves it drops (null: not a leafy tree). */
export function autumnLeafTone(key: string): AutumnTone | null {
  if (BLOSSOM.test(key)) return 'gold';
  if (key.startsWith('tree_giant')) return 'orange';
  if (!key.startsWith('tree_oak') && !key.startsWith('tree_small')) return null;
  return AUTUMN_TONES[variantOf(key) % AUTUMN_TONES.length] ?? 'orange';
}

function autumnRule(key: string): Rule | null {
  if (REEDS.test(key)) {
    return (c) =>
      isGreen(c) ? [40 + (c[2] - 0.4) * 20, clamp(c[1] * 0.75), clamp(c[2] + 0.04)] : null;
  }
  if (LILY.test(key)) return lilyRule((c) => [62 + (c[2] - 0.4) * 30, clamp(c[1] * 0.8), c[2]]);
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
  if (REEDS.test(key)) return (c) => (isGreen(c) ? [42, 0.3, clamp(c[2] + 0.18)] : null);
  if (LILY.test(key)) return lilyRule((c) => [68, clamp(c[1] * 0.45), clamp(c[2] * 0.95)]);
  // (The wildflowers in the grass are under the snow too.)
  if (key.startsWith('tile_grass_bloom'))
    return (c) => ground(c) ?? (c[1] > 0.1 ? snow(0.9, 0.92, 0) : null);
  if (BROOK.test(key)) return (c) => ground(c) ?? frostySand(c);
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
  // Snow on the dock's planks (the boards' lit tops; the seams between them stay).
  if (DOCK.test(key)) return ([, , l]) => (l > 0.5 ? snow(0.9, 0.9 + (l - 0.5) * 0.1, 0) : null);
  // The lake freezes along its shallow edge: pale blue ice (the open water stays open).
  if (LAKE_EDGE.test(key)) {
    return ([h, s, l]) =>
      h >= 170 && h <= 215 && s > 0.2
        ? [202, clamp(s * 0.35), clamp(0.8 + (l - 0.6) * 0.5, 0.7, 0.96)]
        : null;
  }
  // The open water goes a little darker and colder (the foam stays white).
  if (OPEN_WATER.test(key)) {
    return ([h, s, l]) => (h >= 185 && h <= 230 && s > 0.2 ? [h + 4, s * 0.82, l - 0.05] : null);
  }
  if (SAND.test(key)) return frostySand;
  return null;
}

/** The beach goes a frosty pale. */
const frostySand: Rule = ([h, s, l]) =>
  h >= 28 && h <= 58 && s > 0.25 && l > 0.5 ? [h, s * 0.45, clamp(l + (1 - l) * 0.35)] : null;

/**
 * The market's crates through the year, matching what the stall says it has (`MARKET_STALL_TODAY`).
 * As painted (summer): tomatoes, sweet corn, greens. Spring: strawberries and fresh greens; autumn:
 * pumpkins and gourds; winter: squash, potatoes and cabbages. Only the crates' own colours change,
 * exactly as painted (the awning's reds and the bread are other colours and stay).
 */
const TOMATO = { fruit: 0xf05050, shade: 0x8a2a2a } as const;
const CORN = { fruit: 0xf8d838, shade: 0xc8a018 } as const;
const GREENS = { fruit: 0x58945a, shade: 0x3e7444 } as const;
const MARKET_CRATES: Readonly<Record<Exclude<Season, 'summer'>, Readonly<Record<number, number>>>> =
  {
    spring: {
      [TOMATO.fruit]: 0xe83a4a,
      [TOMATO.shade]: 0xa02030,
      [CORN.fruit]: 0xb4dc6a,
      [CORN.shade]: 0x7aa840,
    },
    autumn: {
      [TOMATO.fruit]: 0xe8762c,
      [TOMATO.shade]: 0xa8481c,
      [CORN.fruit]: 0xf0a040,
      [CORN.shade]: 0xc07020,
    },
    winter: {
      [TOMATO.fruit]: 0xd8903a,
      [TOMATO.shade]: 0xa0602a,
      [CORN.fruit]: 0xc8a070,
      [CORN.shade]: 0x8a6a44,
      [GREENS.fruit]: 0xb0d098,
      [GREENS.shade]: 0x7a9a68,
    },
  };
/** The dock's planks: the lit tops of the boards gather snow in winter. */
const DOCK = /^(tile_dock_|footbridge_)/;
const MARKET_STALL = 'market_stall';

/**
 * The festival's lanterns and flags in each season's colours (light, dark, in the order they hang):
 * blossom pastels in spring, harvest oranges and golds in autumn, red, gold, white and green for
 * the winter lantern night. (Summer: as painted.)
 */
const FESTIVAL_SEASON_PAIRS: Readonly<
  Record<Exclude<Season, 'summer'>, readonly (readonly [string, string])[]>
> = {
  spring: [
    ['#f8a8c8', '#d878a0'],
    ['#fff4f8', '#e0c8d4'],
    ['#c8a8f0', '#9878c8'],
    ['#a8e8c0', '#70b890'],
    ['#a8d4f8', '#78a8d8'],
  ],
  autumn: [
    ['#f08a2c', '#c0601a'],
    ['#f4c440', '#c8962a'],
    ['#c85a30', '#94401e'],
    ['#d83a30', '#a02820'],
    ['#b0a840', '#7c782a'],
  ],
  winter: [
    ['#e83a3a', '#b02424'],
    ['#ffd040', '#d0a020'],
    ['#fbfbff', '#c8d4e8'],
    ['#3a9a5a', '#26703e'],
    ['#ffb050', '#d08030'],
  ],
};
const FESTIVAL_HANGING = /^festival_(lantern|flag)_\d+$/;
const hexToInt = (hex: string): number => Number.parseInt(hex.slice(1), 16);
const FESTIVAL_MAPS: Readonly<Record<Exclude<Season, 'summer'>, ReadonlyMap<number, number>>> = {
  spring: festivalMap('spring'),
  autumn: festivalMap('autumn'),
  winter: festivalMap('winter'),
};

function festivalMap(season: Exclude<Season, 'summer'>): ReadonlyMap<number, number> {
  const map = new Map<number, number>();
  FESTIVAL_PAIRS.forEach(([light, dark], i) => {
    const [toLight, toDark] = FESTIVAL_SEASON_PAIRS[season][i] ?? [light, dark];
    map.set(hexToInt(light), hexToInt(toLight));
    map.set(hexToInt(dark), hexToInt(toDark));
  });
  return map;
}

/**
 * Winter's exact colour maps, tried before the rules: slush on the paths (and where the grass
 * edge's shadow line falls on them), still ice on the lake's edge.
 */
function winterExact(key: string): ReadonlyMap<number, number> | null {
  if (PATH.test(key)) return SLUSH;
  if (PATH_WEAR.test(key)) return SLUSH_WEAR;
  if (GRASS_EDGE.test(key)) return SNOW_EDGE_SHADOW;
  if (LAKE_EDGE.test(key)) return ICE;
  if (LAKE_MIDDLE.test(key)) return DEEP_ICE;
  if (BROOK.test(key)) return BROOK_WINTER;
  return null;
}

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
    ARCH.test(key) ||
    BLOSSOM.test(key) ||
    REEDS.test(key) ||
    LILY.test(key) ||
    SAND.test(key) ||
    LAKE_EDGE.test(key) ||
    OPEN_WATER.test(key) ||
    PATH.test(key) ||
    PATH_WEAR.test(key) ||
    DOCK.test(key) ||
    key.startsWith('tree_pine') ||
    key.startsWith('flower_') ||
    key.startsWith('shadow_') ||
    key === MARKET_STALL ||
    FESTIVAL_HANGING.test(key)
  );
}

/**
 * Whether a sprite's animation stands still in a season (the frozen lake in winter): every frame
 * then takes the season's colours of the first frame.
 */
export function stillInSeason(season: Season, key: string): boolean {
  return season === 'winter' && (key.startsWith('tile_lake_shallow') || LAKE_MIDDLE.test(key));
}

/** A sprite's painted colour (0xRRGGBB) in a season, or null where it stays as painted. */
export function seasonColour(season: Season, key: string, rgb: number): number | null {
  if (season === 'summer') return null;
  if (key === MARKET_STALL) return MARKET_CRATES[season][rgb] ?? null;
  if (FESTIVAL_HANGING.test(key)) return FESTIVAL_MAPS[season].get(rgb) ?? null;
  // (Only their leaves and flowers: the arch's wood and the trunks stay.)
  const turn = exactTurn(key, season);
  if (turn) return turn.get(rgb) ?? null;
  const exact = season === 'winter' ? winterExact(key)?.get(rgb) : undefined;
  if (exact !== undefined) return exact;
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
