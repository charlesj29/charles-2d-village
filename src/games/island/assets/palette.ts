// Pixel-art palette for a cozy 16-bit look: warm, saturated naturals with
// coloured (not black) outlines. Original colours. Each material has a small
// ramp: outline → dark → base → light → highlight. Light comes from the top-left.
import { hexToRgba, type Rgba } from '@/shared/render/pixelCanvas';

const c = (hex: string): Rgba => hexToRgba(hex);

export interface Ramp {
  readonly outline: Rgba;
  readonly dark: Rgba;
  readonly base: Rgba;
  readonly light: Rgba;
  readonly highlight: Rgba;
}

const ramp = (
  outline: string,
  dark: string,
  base: string,
  light: string,
  highlight: string,
): Ramp => ({
  outline: c(outline),
  dark: c(dark),
  base: c(base),
  light: c(light),
  highlight: c(highlight),
});

export const PALETTE = {
  grass: ramp('#2f6338', '#489240', '#66b449', '#82c855', '#b0e074'),
  sand: ramp('#ae8656', '#dcb880', '#f0d6a0', '#f8e6bc', '#fff5dc'),
  /** `sand.base` as winter turns it (`seasonColours`), for the lake's bank (`lakeShader`). */
  sandFrosted: hexToRgba('#e7dfd0'),
  path: ramp('#7e5c3a', '#b48c5a', '#d4b07a', '#e6ca98', '#f6e6be'),
  deepSea: ramp('#1d4f8c', '#2a64a8', '#3779c0', '#5294d4', '#9cc8ee'),
  shallowSea: ramp('#2f74b8', '#4a92d4', '#5eaae6', '#7cc2f0', '#cfeaff'),
  /** The sea from the beach out: clear turquoise over the sand, then blue, then deep blue. */
  seaDepths: [
    c('#94e6dc'),
    c('#76d8dc'),
    c('#5cc4de'),
    c('#48aeda'),
    c('#3c98d0'),
    c('#3482c2'),
    c('#2e6fb1'),
    c('#295f9f'),
  ],
  lakeWater: ramp('#1c6080', '#2a7ea0', '#3894b8', '#54b0d0', '#b0e4f0'),
  lakeShallow: ramp('#2c84a4', '#4aa6c4', '#64bed8', '#80d2e6', '#d4f4fa'),
  /** The lake from its beach out: pale shallows, then teal, then a deep quiet blue; and as ice. */
  lakeDepths: [
    c('#a6e4dc'),
    c('#82d2d8'),
    c('#64bcd2'),
    c('#4ca6c6'),
    c('#3c92b8'),
    c('#3282aa'),
    c('#2b749c'),
  ],
  /** The brook, bluer than the lake it runs into (as many tones as `lakeDepths`: they blend at its mouth). */
  brookDepths: [
    c('#a2dcf6'),
    c('#74c4f0'),
    c('#4eabe6'),
    c('#3895da'),
    c('#2b81ca'),
    c('#236fb8'),
    c('#1d5fa4'),
  ],
  lakeIce: [
    c('#e2eff6'),
    c('#d4e6f1'),
    c('#c6ddeb'),
    c('#b8d4e5'),
    c('#abcadf'),
    c('#a0c1d8'),
    c('#96b8d1'),
  ],
  /** What the seasons turn the lake's two flat tile colours into (`seasonColours`): middle, shallows. */
  lakeIcePaint: [c('#a8c9de'), c('#c4dcea')],
  foam: { bright: c('#ffffff'), soft: c('#d4eefc') },
  dock: ramp('#4a2c14', '#7c5028', '#a87038', '#c48c4c', '#dcaa6c'),
  /** Boards and shakes silvered by the weather (the pasture's shelter). */
  weathered: ramp('#4a3c30', '#7c6852', '#a48c6e', '#c2aa88', '#dcc8a6'),
  bark: ramp('#3a2410', '#5c3a1c', '#80542c', '#a06c3c', '#b8844c'),
  /** A birch's pale bark. */
  birch: ramp('#4c463e', '#a39a8c', '#d8d0c0', '#f2ecdf', '#fffaf0'),
  oak: ramp('#17402f', '#256046', '#378646', '#62ae4a', '#a8d85e'),
  pine: ramp('#12352f', '#1b5144', '#286e52', '#429064', '#84c280'),
  leafy: ramp('#1c4632', '#2d7046', '#459548', '#70ba54', '#b2de70'),
  // Warm greys so stones sit with the sunny greens and sand instead of looking blue.
  rock: ramp('#3c3834', '#6a645e', '#918a82', '#b6aea4', '#dbd4c8'),
  /** Warm sandstone for coastal ledges, so they sit between the grass and the beach. */
  cliff: ramp('#4a362a', '#7a6250', '#9c8670', '#bba68a', '#d8c8aa'),
  terracotta: ramp('#5a2818', '#a24a2a', '#c8663a', '#e08a58', '#f2b07e'),
  /** Freshly cut wood: log ends and stump tops. */
  heartwood: ramp('#6a4420', '#b88a52', '#d8b07a', '#ead09e', '#f6e6c4'),
  shadow: c('#4a9040'),
  /** Soft cast shadows: a dark green-blue drawn semi-transparently over the ground. */
  castShadow: { core: hexToRgba('#14301e', 110), edge: hexToRgba('#14301e', 70) },
  stem: c('#2e7a2c'),
  flowers: {
    red: { petal: c('#f05050'), shade: c('#b83030') },
    yellow: { petal: c('#f8d838'), shade: c('#c8a018') },
    blue: { petal: c('#6c94f8'), shade: c('#4060c0') },
    white: { petal: c('#fafafa'), shade: c('#c8ccd8') },
    centerWarm: c('#f8c030'),
    centerDark: c('#a06018'),
  },
  /** Village roofs: blue slate, mossy green shingles, straw thatch. */
  // Old Tom's weathered charcoal shingles (so his roof isn't the stone house's slate blue).
  charcoal: ramp('#1e1e24', '#34343c', '#4a4a54', '#62626c', '#8a8a94'),
  slate: ramp('#232c44', '#3a4b70', '#506894', '#6c86b2', '#9cb2d4'),
  moss: ramp('#1c3420', '#2e5634', '#3e7444', '#58945a', '#84bc7a'),
  thatch: ramp('#5e4218', '#9c7230', '#c49a4c', '#dcb86a', '#f0d690'),
  roof: ramp('#4c1810', '#902c22', '#c44434', '#e06450', '#f4947c'),
  // The tea house's glazed jade tiles.
  jade: ramp('#143a34', '#21584e', '#2f7868', '#4a9a84', '#80c4a6'),
  // The inn's old plum tiles.
  plum: ramp('#2c1a30', '#4a2e4c', '#684468', '#875f86', '#b28fb0'),
  wall: ramp('#4a2c14', '#8c5a2c', '#b87c44', '#d09858', '#e4b474'),
  cabin: {
    door: c('#6c3c1c'),
    doorDark: c('#4a2410'),
    glass: c('#90ccf4'),
    shine: c('#e8f8ff'),
    stone: c('#a0a0a8'),
    stoneDark: c('#6c6c74'),
  },
  cottage: {
    plaster: c('#f0dfbc'),
    plasterLight: c('#fff1d6'),
    beam: c('#7a4a28'),
    beamDark: c('#55301a'),
    frame: c('#5a3a22'),
    shutter: c('#8c4a2e'),
    shutterLight: c('#b0643e'),
    shutterDark: c('#6a3420'),
    box: c('#8a5a30'),
    boxDark: c('#5c3a1c'),
    stone: c('#a8a6ac'),
    stoneLight: c('#cfcdd2'),
    stoneDark: c('#6e6c74'),
  },
  fence: ramp('#5a4024', '#a88458', '#dcc094', '#ecd6b0', '#f8ecd4'),
  mailbox: { body: c('#d84040'), dark: c('#962828'), light: c('#f07070'), flag: c('#f8d038') },
  // Interiors.
  wallpaper: { base: c('#efe0c0'), stripe: c('#e0cca4') },
  wainscot: { base: c('#8c5e38'), light: c('#ac7a4a'), dark: c('#5e3c22') },
  wallTop: { base: c('#2e2018'), light: c('#3c2c22') },
  doormat: { dark: c('#5a2418'), base: c('#9a3a28'), light: c('#c25a3c') },
  quilt: { dark: c('#8a2a2a'), base: c('#c84444'), light: c('#e06a5a') },
  rug: { dark: c('#5c2a3a'), base: c('#a8484a'), light: c('#d88a5a') },
  /** Flames keep their colour at night (they are their own light). */
  fire: { deep: c('#c84a1c'), mid: c('#f08a2c'), bright: c('#ffd65a') },
  /** A lamp shade: cream by day, glowing at night. */
  lampShade: c('#f2e2b4'),
  // The Developer's Studio: a teal shingle roof, gold trophies, cork, paper, screens.
  teal: ramp('#163c40', '#24595e', '#337a7c', '#4c9a96', '#7cc4b8'),
  gold: ramp('#5a3e10', '#a87a1c', '#d8a82c', '#f0cc50', '#fff0a0'),
  cork: { dark: c('#8a5a32'), base: c('#b88250'), light: c('#d4a26a') },
  paper: { base: c('#f4ecd4'), line: c('#c8b890'), seal: c('#c84444') },
  screen: { body: c('#2a2e38'), dark: c('#1c2230'), base: c('#2c3a54'), glow: c('#5ac8e8') },
} as const;
