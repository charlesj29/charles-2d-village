// What turns with the seasons by exact colours: the flower arch, the blossom lane's trees, the beds and
// pots round the village square and the gardens' borders (leaves and flowers, each painted colour to the season's own), and in
// winter the square's cobbles. Kept as tables, so each season looks just as it was drawn. Pure.
import type { Season } from '../core/systems/seasons';
import { BLOSSOM_CHERRY } from './paintBlossomTree';
import { ARCH_FLOWERS } from './paintFlowerArch';
import { TREE_APPLES } from './paintOrchard';
import { BED_FLOWERS } from './paintFlowerBeds';
import { SQUARE_WINTER } from './paintSquare';
import { PALETTE, type Ramp } from './palette';

const ARCH = /^arch_(left|top|right)$/;
const BLOSSOM = /^tree_blossom/;
const APPLE = /^tree_apple/;
const BED = /^(flower_bed|big_pot|garden_border|flower_barrow$|watering_can$)/;
const SQUARE = /^square_/;

type RampHex = Readonly<Record<keyof Ramp, string>>;
export const rgbOf = (c: readonly number[]): number =>
  ((c[0] ?? 0) << 16) | ((c[1] ?? 0) << 8) | (c[2] ?? 0);

/** Each painted colour of a ramp, mapped to its counterpart (exact colours, nothing else). */
export function rampMap(from: Ramp, to: RampHex): ReadonlyMap<number, number> {
  const keys = ['outline', 'dark', 'base', 'light', 'highlight'] as const;
  return new Map(keys.map((k) => [rgbOf(from[k]), Number.parseInt(to[k].slice(1), 16)]));
}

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
/** The apple trees: white blossom among the first leaves, red apples in autumn, snowed over. */
const appleMap = (
  leaves: RampHex,
  apples: Readonly<Record<keyof typeof TREE_APPLES, string>>,
): ReadonlyMap<number, number> =>
  new Map([
    ...rampMap(PALETTE.leafy, leaves),
    ...(Object.keys(TREE_APPLES) as (keyof typeof TREE_APPLES)[]).map((k): [number, number] => [
      Number.parseInt(TREE_APPLES[k].slice(1), 16),
      Number.parseInt(apples[k].slice(1), 16),
    ]),
  ]);
const APPLE_TURNS: Readonly<Record<Turn, ReadonlyMap<number, number>>> = {
  spring: appleMap(
    {
      outline: '#5c7a44',
      dark: '#a4c274',
      base: '#f6dce2',
      light: '#fff0f3',
      highlight: '#ffffff',
    },
    { skin: '#f2a8bc', light: '#ffffff', shade: '#dc88a2' },
  ),
  autumn: appleMap(
    {
      outline: '#38481c',
      dark: '#66782c',
      base: '#8e9c38',
      light: '#b2b44a',
      highlight: '#dccf72',
    },
    { skin: '#dc3428', light: '#ff9c80', shade: '#8c1a20' },
  ),
  winter: appleMap(
    {
      outline: '#4c6478',
      dark: '#8ca8bc',
      base: '#c0d4e2',
      light: '#e6f0f8',
      highlight: '#ffffff',
    },
    { skin: '#c0d4e2', light: '#ffffff', shade: '#8ca8bc' },
  ),
};
const bedMap = (
  leaves: RampHex,
  flowers: Readonly<Record<keyof typeof BED_FLOWERS, string>>,
): ReadonlyMap<number, number> =>
  new Map([
    ...rampMap(PALETTE.leafy, leaves),
    ...(Object.keys(BED_FLOWERS) as (keyof typeof BED_FLOWERS)[]).map((k): [number, number] => [
      Number.parseInt(BED_FLOWERS[k].slice(1), 16),
      Number.parseInt(flowers[k].slice(1), 16),
    ]),
  ]);
/** The beds and pots: tulips, then (summer's as painted) chrysanthemums, then berries in the snow. */
const BED_TURNS: Readonly<Record<Turn, ReadonlyMap<number, number>>> = {
  spring: bedMap(
    {
      outline: '#24562a',
      dark: '#3c8a3a',
      base: '#5cae4a',
      light: '#80cc5e',
      highlight: '#b4e88c',
    },
    {
      first: '#f07aa8',
      firstLight: '#ffd0e0',
      second: '#fade62',
      secondLight: '#fffad0',
      third: '#f4f0fa',
      thirdLight: '#ffffff',
      rimTop: BED_FLOWERS.rimTop,
    },
  ),
  autumn: bedMap(
    {
      outline: '#33421c',
      dark: '#566a2a',
      base: '#788a38',
      light: '#98a64a',
      highlight: '#c0c870',
    },
    {
      first: '#d8602a',
      firstLight: '#f8a868',
      second: '#eeb02c',
      secondLight: '#fde08c',
      third: '#a83444',
      thirdLight: '#dc7078',
      rimTop: BED_FLOWERS.rimTop,
    },
  ),
  winter: bedMap(
    {
      outline: '#1e3e38',
      dark: '#2e5e4c',
      base: '#4c806c',
      light: '#d6e4ee',
      highlight: '#ffffff',
    },
    {
      first: '#d4303c',
      firstLight: '#ff8c8c',
      second: '#e8f0f8',
      secondLight: '#ffffff',
      third: '#3c6e5a',
      thirdLight: '#e8f0f8',
      rimTop: '#ffffff',
    },
  ),
};

/** The cobbles are only snowed over; the rest of the year they are as painted. */
const AS_PAINTED: ReadonlyMap<number, number> = new Map();

/** Does this sprite turn by exact colours? */
export function turnsByExactColour(key: string): boolean {
  return [ARCH, BLOSSOM, APPLE, BED, SQUARE].some((sprites) => sprites.test(key));
}

/** Its colours in a season, by the painted ones (null: it turns by rule, or not at all). */
export function exactTurn(key: string, season: Turn): ReadonlyMap<number, number> | null {
  if (ARCH.test(key)) return ARCH_TURNS[season];
  if (BLOSSOM.test(key)) return BLOSSOM_TURNS[season];
  if (APPLE.test(key)) return APPLE_TURNS[season];
  if (BED.test(key)) return BED_TURNS[season];
  if (SQUARE.test(key)) return season === 'winter' ? SQUARE_WINTER : AS_PAINTED;
  return null;
}
