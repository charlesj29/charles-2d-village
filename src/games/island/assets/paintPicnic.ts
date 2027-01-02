// The spring picnic (render/PicnicBlanket): a red gingham blanket with a fringe, lunch set out down the
// middle of it (a jug of lemonade, strawberries, a cream cake, sandwiches), and the wicker basket it all
// came in, a checked cloth peeping out.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  hexToRgba,
  setPixel,
  type PixelCanvas,
  type Rgba,
} from '@/shared/render/pixelCanvas';
import { stamp } from './paint';
import { lit, rngFor } from './roomTones';
import { rimAround } from './timber';

export const PICNIC_KEYS = {
  blanket: 'picnic_blanket',
  /** The neighbours'. */
  second: 'picnic_blanket_blue',
  basket: 'picnic_basket',
} as const;

/** Just inside its three by three tiles. */
const WIDTH = 46;
const HEIGHT = 44;
/** The checks, and the cream edge round them. */
const CHECK_PX = 4;
const EDGE_PX = 2;

const CLOTH = {
  white: hexToRgba('#fff4e2'),
  pink: hexToRgba('#f4b8a8'),
  red: hexToRgba('#e07a68'),
  hem: hexToRgba('#c9584c'),
  fringe: hexToRgba('#f0dcc0'),
  fringeDark: hexToRgba('#c8a98c'),
} as const;
/** The neighbours' is blue. */
const BLUE_CLOTH = {
  ...CLOTH,
  pink: hexToRgba('#b4cfe6'),
  red: hexToRgba('#7aa3cf'),
  hem: hexToRgba('#5a82b4'),
} as const;
type Cloth = Readonly<Record<keyof typeof CLOTH, Rgba>>;
/** Where the colours cross, the weave shows: every other thread this much darker. */
const WEAVE = 0.965;

const FOOD = {
  w: hexToRgba('#ffffff'), // plates, cream
  W: hexToRgba('#d5dcea'), // ...shaded
  q: hexToRgba('#9aa4bc'), // ...their rim
  e: hexToRgba('#b98a6e'), // the cake's rim
  c: hexToRgba('#ffe6ae'), // sponge
  C: hexToRgba('#eec37e'), // ...shaded
  p: hexToRgba('#ffb4c2'), // icing
  P: hexToRgba('#ee8ea4'), // ...shaded
  s: hexToRgba('#ec4458'), // strawberries
  S: hexToRgba('#b82a42'), // ...shaded
  t: hexToRgba('#ff9a9c'), // ...lit
  g: hexToRgba('#7fc058'), // leaves, lettuce
  G: hexToRgba('#4c8a3e'), // ...shaded
  b: hexToRgba('#f0c684'), // bread
  B: hexToRgba('#c98f4c'), // crust
  o: hexToRgba('#8a5a30'), // crust's rim
  j: hexToRgba('#d8f0f4'), // glass
  J: hexToRgba('#8fb8c8'), // ...its rim
  y: hexToRgba('#ffe066'), // lemonade
  Y: hexToRgba('#f2bc3c'), // ...shaded
  k: hexToRgba('#8a5a34'), // the punnet
  K: hexToRgba('#c08a52'),
} as const;

// prettier-ignore
const CAKE = [
  '....g..g....',
  '...ts.ts.s..',
  '..wSswSswSw.',
  '.ewwwwwwwwWe',
  '.epwppwpppPe',
  '.eccccccccCe',
  '.eppppppppPe',
  '.eccccccccCe',
  'qwwwwwwwwwWq',
  '.qWWWWWWWWq.',
];
// prettier-ignore
const SANDWICHES = [
  '....oo......',
  '...obbo.oo..',
  '..obbbbobbo.',
  '..gGgsgGggG.',
  '.obbbbbBbbBo',
  '.oBBBBBoBBBo',
  'qwwwwwwwwwWq',
  '.qWWWWWWWWq.',
];
// prettier-ignore
const LEMONADE = [
  '.JJJ...',
  'JjwjJJ.',
  'JyyyJ.J',
  'JwygJ.J',
  'JyyYJJ.',
  'JywYJ..',
  'JyyYJ..',
  '.JJJ...',
];
// prettier-ignore
const STRAWBERRIES = [
  '..g.g...',
  '.tstsg..',
  'tsSsStsS',
  'kKkKkKkk',
  'kKKKKKKk',
  '.kkkkkk.',
];
/** Where each stands on the blanket (px from its top left): down the middle, between the villagers. */
const SET_OUT: readonly (readonly [rows: readonly string[], x: number, y: number])[] = [
  [LEMONADE, 16, 9],
  [STRAWBERRIES, 23, 11],
  [CAKE, 17, 17],
  [SANDWICHES, 17, 27],
];

function paintCloth(canvas: PixelCanvas, cloth: Cloth): void {
  const rng = rngFor('picnic');
  for (let y = 1; y < HEIGHT - 1; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const inside = x >= EDGE_PX && y >= EDGE_PX && x < WIDTH - EDGE_PX && y < HEIGHT - EDGE_PX;
      if (!inside) {
        // A hem, and beyond it at either end a fringe of threads.
        if (x === 0 || x === WIDTH - 1) {
          if (y > 1 && y < HEIGHT - 2 && y % 2 === 0) setPixel(canvas, x, y, cloth.fringe);
          else if (y > 1 && y < HEIGHT - 2) setPixel(canvas, x, y, cloth.fringeDark);
        } else setPixel(canvas, x, y, cloth.hem);
        continue;
      }
      const across = Math.floor((x - EDGE_PX) / CHECK_PX) % 2 === 0;
      const along = Math.floor((y - EDGE_PX) / CHECK_PX) % 2 === 0;
      const check = across && along ? cloth.red : across || along ? cloth.pink : cloth.white;
      const weave = across !== along && (x + y) % 2 === 0 ? WEAVE : 1;
      setPixel(canvas, x, y, lit(check, weave));
    }
  }
  // A few daisies have got onto it.
  for (let i = 0; i < 2; i++) {
    const x = rng.int(4, 9);
    const y = 6 + i * 31;
    for (const [dx, dy] of [
      [0, -1],
      [-1, 0],
      [1, 0],
      [0, 1],
    ] as const) {
      setPixel(canvas, x + dx, y + dy, FOOD.w);
    }
    setPixel(canvas, x, y, FOOD.Y);
  }
}

function blanket(cloth: Cloth): PixelCanvas {
  const canvas = createPixelCanvas(WIDTH, HEIGHT);
  paintCloth(canvas, cloth);
  for (const [rows, x, y] of SET_OUT) {
    // Each throws a little shade on the cloth under it.
    const width = rows[0]?.length ?? 0;
    for (let dx = 1; dx < width; dx++) setPixel(canvas, x + dx, y + rows.length, cloth.hem);
    stamp(canvas, x, y, rows, FOOD);
  }
  return canvas;
}

// prettier-ignore
const BASKET = [
  '...lLLLl...',
  '..l.....d..',
  '.l.......d.',
  'hHrhhLlLlLd',
  'rhHrHlLlLld',
  '.hrHhddddd.',
  '.lHhLlLlLd.',
  '.LlLlLlLld.',
  '.lLlLlLlLd.',
  '.LlLlLlLd..',
];
const WICKER = {
  l: hexToRgba('#e8bd78'),
  L: hexToRgba('#cf9a52'),
  d: hexToRgba('#a06c34'),
  h: hexToRgba('#fff4e2'), // a corner of cloth over the edge
  H: hexToRgba('#f4b8a8'),
  r: hexToRgba('#e07a68'),
} as const;

export function paintPicnicSprites(): SpriteSource[] {
  const basket = createPixelCanvas((BASKET[0]?.length ?? 0) + 2, BASKET.length + 1);
  stamp(basket, 1, 0, BASKET, WICKER);
  rimAround(basket);
  return [
    { key: PICNIC_KEYS.blanket, frames: [blanket(CLOTH)] },
    { key: PICNIC_KEYS.second, frames: [blanket(BLUE_CLOTH)] },
    { key: PICNIC_KEYS.basket, frames: [basket] },
  ];
}
