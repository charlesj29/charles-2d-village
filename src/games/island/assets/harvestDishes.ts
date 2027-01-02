// What each villager brings to the harvest table (the same picture in their arms and on the table): a
// lattice pie, a fish on a platter, a basket of rolls, a jug of cider, cheese and grapes on a board, Old
// Tom's big pumpkin; from the neighbours flowers, corn, a honey cake, a salad and a pot of tea. And the plates waiting at every place. Each has a soft rim of its own colour.
import { createPixelCanvas, hexToRgba, type PixelCanvas } from '@/shared/render/pixelCanvas';
import type { VillagerRole } from '../core/entities/villager';
import { stamp } from './paint';

export const DISH_COLOURS = {
  w: hexToRgba('#fffaf0'), // plates, lit
  W: hexToRgba('#e6dccb'), // ...shaded
  q: hexToRgba('#a89c98'), // ...their rim
  u: hexToRgba('#9dbcd8'), // ...the blue line round them
  U: hexToRgba('#7394b8'), // ...its shaded side
  o: hexToRgba('#7a431d'), // crust's rim
  d: hexToRgba('#a9632b'), // crust, shaded
  b: hexToRgba('#d4924a'), // crust
  l: hexToRgba('#f0bf70'), // crust, lit
  h: hexToRgba('#fde6b0'), // crust's shine
  r: hexToRgba('#cf3f48'), // berries
  R: hexToRgba('#8e2740'), // ...shaded
  a: hexToRgba('#f4983c'), // pumpkin
  A: hexToRgba('#d06f26'), // ...shaded
  O: hexToRgba('#9a4418'), // ...its grooves and rim
  i: hexToRgba('#ffbf66'), // ...lit
  I: hexToRgba('#ffe0a0'), // ...its shine
  g: hexToRgba('#7fb84e'), // leaves
  G: hexToRgba('#4f7f36'), // ...shaded
  y: hexToRgba('#ffdc6a'), // cheese, lemon
  Y: hexToRgba('#eebb40'), // ...shaded
  z: hexToRgba('#b98224'), // ...its rim
  s: hexToRgba('#b8ccd8'), // fish
  S: hexToRgba('#7e98ac'), // ...its back
  t: hexToRgba('#e8f2f6'), // ...its belly
  x: hexToRgba('#4d6274'), // ...its rim
  p: hexToRgba('#9a5aa4'), // grapes
  P: hexToRgba('#643a74'), // ...shaded
  m: hexToRgba('#d0a0d8'), // ...lit
  c: hexToRgba('#c67a44'), // the jug
  C: hexToRgba('#96522c'), // ...shaded
  e: hexToRgba('#eaaa74'), // ...lit
  E: hexToRgba('#5e3220'), // ...its rim
  n: hexToRgba('#c99255'), // wood, wicker
  N: hexToRgba('#8d5a30'), // ...shaded
  k: hexToRgba('#2b2028'),
} as const;

export const PLATE = ['.uuuuuu.', 'uwwwwWWu', '.UUUUUU.'];

// prettier-ignore
const PIE = [
  '...ooooooo...',
  '.oolhrlhrloo.',
  'ohlrhlrlblrbo',
  'olrlblrlbrbdo',
  'qdldbdbdbdddq',
  '.qwwwwwwwWWq.',
  '..qqqqqqqqq..',
];
// prettier-ignore
const FISH = [
  '...xxxxxxx...xx.',
  '.xxSSSSSSSxxxSx.',
  'xSkssSsSsSsssSx.',
  'xttstststssxxSSx',
  'qgxtttttxxgyyxxq',
  '.qwGwwwwwwyyYWq.',
  '..qqqqqqqqqqqq..',
];
// prettier-ignore
const BREAD = [
  '...ooo..ooo....',
  '..ohlboohlbooo.',
  '.ohlbdolhbdohlo',
  '.olbddolbddolbo',
  'NrwwrwwrwwrwwrN',
  'NnwNnrNnwNnrNnN',
  'NNnNnNnNnNnNnNN',
  '.NnNnNnNnNnNnN.',
  '..NNNNNNNNNNN..',
];
// prettier-ignore
const CIDER = [
  '..EEEE...',
  '..EnnE...',
  '..EecEEE.',
  '.EeccCE.E',
  'EeeagcCEE',
  'EeearcCE.',
  'EeccccCE.',
  '.EccCCE..',
  '..EEEE...',
];
// prettier-ignore
const CHEESE = [
  '.......G.....',
  '..zzzz..gmp..',
  '.zyyyyzzmpPp.',
  'zyhyyyYyYpPmp',
  'zyyyYyyyYPpPP',
  'zYYYYYyYYzPP.',
  'NnnnnnnnnnnnN',
  '.NNNNNNNNNNN.',
];
// prettier-ignore
const PUMPKIN = [
  '......GG.......',
  '.......Gg.gg...',
  '...OOOOGgOgOO..',
  '.OOiiOiaaOaaOO.',
  'OiIiOiIiaaOaaAO',
  'OiIaOiIaaaOaaAO',
  'OiaaOiaaaaOaaAO',
  'OaaaOiaaaaOaAAO',
  'OaaaOaaaaAOaAAO',
  '.OaAOaaaaAOAAO.',
  '..OOAOaaAOAOO..',
  '....OOOOOOO....',
];

// prettier-ignore
const FLOWERS = [
  '.rr.aa.',
  'rRraOia',
  '.rryyA.',
  '.gyYyg.',
  '..gGg..',
  '..ete..',
  '.ecccC.',
  '.EcCCE.',
  '..EEE..',
];
// prettier-ignore
const CORN = [
  '..zz...zz...',
  '.zyyz.zyyzg.',
  'zyhyYzyhyYgG',
  'zyyhyYyhyyGg',
  'gzyyYgzyyYgG',
  'qgGggwgGggwq',
  '.qwwwwwwwWq.',
  '..qqqqqqqq..',
];
// prettier-ignore
const HONEY_CAKE = [
  '...iyi...',
  '.ohyyyho.',
  'ohyhyyhlo',
  'obyblybbo',
  'odbbbbbdo',
  'qwwwwwwWq',
  '.qqqqqqq.',
];
// prettier-ignore
const SALAD = [
  '...gg.rr.gg.',
  '.gGhgrRrgGg.',
  'ngrrgGggarGn',
  'NngrRgaagGnN',
  'NnnnnnnnnnnN',
  '.NnnnnnnnnN.',
  '..NNNNNNNN..',
];
// prettier-ignore
const TEAPOT = [
  '....U....',
  '..UuuuU..',
  '.UwwwuuUU',
  'UUuwuuuxU',
  '.UUuuuUxU',
  '..UuuuUU.',
  '..UUUUU..',
];

/** What each brings, and where it stands on the table (px: its middle, and its foot from the top). */
interface Dish {
  readonly rows: readonly string[];
  readonly x: number;
  readonly footY: number;
}
const DISHES: Readonly<Partial<Record<VillagerRole, Dish>>> = {
  lumberjack: { rows: CIDER, x: 28, footY: 8 },
  postman: { rows: CHEESE, x: 10, footY: 9 },
  keeper: { rows: PIE, x: 21, footY: 14 },
  rancher: { rows: PUMPKIN, x: 38, footY: 14 },
  baker: { rows: BREAD, x: 56, footY: 14 },
  owl: { rows: FISH, x: 61, footY: 7 },
  // (The neighbours' go in the gaps.)
  mother: { rows: FLOWERS, x: 20, footY: 7 },
  grandmother: { rows: HONEY_CAKE, x: 38, footY: 6 },
  teaHost: { rows: TEAPOT, x: 48, footY: 8 },
  father: { rows: CORN, x: 7, footY: 15 },
  gardener: { rows: SALAD, x: 70, footY: 15 },
};
export const HARVEST_DISHES = Object.keys(DISHES) as readonly VillagerRole[];
export const harvestDishKey = (role: VillagerRole): string => `harvest_dish_${role}`;
export const harvestDishAt = (role: VillagerRole): { x: number; footY: number } =>
  DISHES[role] ?? { x: 0, footY: 0 };

export function paintDish(role: VillagerRole): PixelCanvas {
  const rows = DISHES[role]?.rows ?? [];
  const canvas = createPixelCanvas(Math.max(...rows.map((row) => row.length)), rows.length);
  stamp(canvas, 0, 0, rows, DISH_COLOURS);
  return canvas;
}
