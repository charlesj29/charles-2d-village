// Inside Old Tom's farmhouse, where everybody eats: the long table under its checked cloth, the
// three-legged stools, the bowls of stew, the rag rug and the hen who thinks she lives indoors.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  setPixel,
  type PixelCanvas,
  type Rgba,
} from '@/shared/render/pixelCanvas';
import { SEASONS, type Season } from '../core/systems/seasons';
import { FARM } from './farmTones';
import { fillShape, insideEllipse, stamp } from './paint';
import { PALETTE } from './palette';
import { dab, INSIDE, lit, ROOM, rngFor, vessel } from './roomTones';
import { board, rimAround, upright } from './timber';

const { oak, walnut, linen, leaf, iron, clay } = ROOM;
const { blue, carrot, onion, tomato, feather, straw } = FARM;
const BRASS = PALETTE.gold;

/** A bowl of the season's stew: full, half gone, empty. */
export const stewKey = (season: Season): string => `farm_stew_${season}`;
export const STEW_FRAMES = { full: 0, half: 1, empty: 2 } as const;

/** 80×24 over 5×1: the long table: a red checked cloth, bread, a jug of flowers; clear where the bowls go. */
function table(): PixelCanvas {
  const c = createPixelCanvas(80, 24);
  const rng = rngFor('farm table');
  for (const x of [4, 73]) upright(c, x, 15, 3, 8, oak, rng);
  fillRect(c, 7, 19, 66, 1, oak.base);
  fillRect(c, 7, 20, 66, 1, oak.dark);
  for (let i = 0; i < 3; i++) board(c, 1, 4 + i * 3, 78, 3, oak, rng);
  // The cloth, over the front edge, in big soft checks.
  for (let y = 4; y < 17; y++) {
    for (let x = 4; x < 76; x++) {
      const across = Math.floor((x - 4) / 3) % 2 === 0;
      const down = Math.floor((y - 4) / 3) % 2 === 0;
      const tone =
        across && down ? tomato.base : across || down ? lit(tomato.highlight, 1.02) : linen.light;
      setPixel(c, x, y, y >= 13 ? lit(tone, 0.84) : tone);
    }
  }
  fillRect(c, 4, 13, 72, 1, lit(tomato.light, 0.9));
  for (let x = 4; x < 76; x += 2) setPixel(c, x, 17, linen.base);
  fillRect(c, 1, 13, 3, 1, oak.outline);
  fillRect(c, 76, 13, 3, 1, oak.outline);
  // Half a loaf on a board, and the butter.
  fillRect(c, 52, 5, 13, 5, walnut.light);
  fillRect(c, 52, 9, 13, 1, walnut.dark);
  // prettier-ignore
  stamp(c, 53, 2, ['..hhhh...', '.hlblbbc.', 'hbbbbbccc', 'bbbbbdccc', '.dddddcc.'], {
    h: oak.highlight, l: linen.light, b: onion.base, d: oak.base, c: linen.light,
  });
  // A jug of flowers from the hedge.
  vessel(c, 21, 4, 5, 6, blue);
  rimAround(c);
  // prettier-ignore
  stamp(c, 18, 0, ['..y..w...', '.ygy.gw.y', '..g.yg.g.', '...ggggg.'], {
    y: PALETTE.flowers.yellow.petal, w: linen.highlight, g: leaf.base,
  });
  return c;
}

/** 16×14: a three-legged milking stool. */
function stool(): PixelCanvas {
  const c = createPixelCanvas(16, 14);
  // prettier-ignore
  for (const [x, lean] of [[4, -1], [7, 0], [10, 1]] as const) {
    for (let y = 6; y < 13; y++) {
      const at = x + (y > 9 ? lean : 0);
      setPixel(c, at, y, oak.light);
      setPixel(c, at + 1, y, oak.dark);
    }
  }
  fillShape(c, (x, y) => insideEllipse(x, y, 8, 5, 5.8, 3.2), oak.dark);
  fillShape(c, (x, y) => insideEllipse(x, y, 8, 4, 5.8, 3), oak.light);
  fillShape(c, (x, y) => insideEllipse(x, y, 8, 4, 3.6, 1.6), oak.base);
  dab(c, [[5, 2], [6, 2], [7, 2], [4, 3]], oak.highlight); // prettier-ignore
  rimAround(c);
  return c;
}

/** 64×32 flat over 4×2: an oval rug plaited from rags. */
function rug(): PixelCanvas {
  const c = createPixelCanvas(64, 32);
  const rings: readonly Rgba[] = [
    blue.dark,
    linen.base,
    tomato.base,
    BRASS.light,
    blue.base,
    linen.light,
    tomato.light,
    blue.light,
  ];
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 64; x++) {
      const d = Math.hypot((x - 31.5) / 31, (y - 15.5) / 15);
      if (d >= 1) continue;
      const ring = rings[Math.floor((1 - d) * rings.length * 1.25) % rings.length] ?? blue.base;
      // (Each plait goes the other way round.)
      setPixel(c, x, y, (x + y * 2) % 4 === 0 ? lit(ring, 0.84) : ring);
    }
  }
  return c;
}

/** 16×18: a brown hen, fast asleep in a basket of straw. */
function henBasket(): PixelCanvas {
  const c = createPixelCanvas(16, 18);
  fillShape(c, (x, y) => insideEllipse(x, y, 8, 8.5, 5.2, 4.6), feather.base);
  fillShape(c, (x, y) => insideEllipse(x, y, 7, 7, 3.6, 2.6), feather.light);
  // Her wing, and her tail up at the back.
  fillShape(c, (x, y) => insideEllipse(x, y, 9.4, 9.2, 2.8, 2), feather.dark);
  dab(c, [[12, 5], [13, 4], [13, 5], [13, 6], [12, 6]], feather.dark); // prettier-ignore
  // Her head tucked down, eyes shut.
  fillShape(c, (x, y) => insideEllipse(x, y, 4.4, 5.4, 2.6, 2.6), feather.light);
  dab(c, [[3, 4], [4, 4]], feather.highlight); // prettier-ignore
  dab(c, [[3, 2], [4, 2], [5, 2], [4, 1]], tomato.base); // prettier-ignore
  dab(c, [[3, 6], [4, 6]], feather.outline); // prettier-ignore
  dab(c, [[1, 6], [1, 7]], BRASS.light); // prettier-ignore
  // The basket, straw over its edge.
  fillRect(c, 1, 11, 14, 6, PALETTE.heartwood.base);
  for (let y = 12; y < 17; y++) {
    for (let x = 1; x < 15; x++) {
      if ((x + (y % 2) * 2) % 4 < 2) setPixel(c, x, y, PALETTE.heartwood.dark);
    }
  }
  fillRect(c, 1, 11, 14, 1, PALETTE.heartwood.light);
  dab(c, [[2, 10], [5, 11], [6, 10], [9, 11], [11, 10], [13, 10], [3, 12], [12, 12]], straw.light); // prettier-ignore
  dab(c, [[4, 10], [10, 10], [8, 12]], straw.highlight); // prettier-ignore
  rimAround(c);
  return c;
}

/** 16×40: a tall clock, always a little slow. */
function clock(): PixelCanvas {
  const c = createPixelCanvas(16, 42);
  const rng = rngFor('farm clock');
  fillRect(c, 4, 15, 8, 20, walnut.base);
  upright(c, 3, 14, 2, 21, walnut, rng);
  upright(c, 11, 14, 2, 21, walnut, rng);
  fillRect(c, 5, 17, 6, 15, INSIDE.case);
  // The pendulum and its weights.
  fillRect(c, 8, 17, 1, 9, BRASS.base);
  fillShape(c, (x, y) => insideEllipse(x, y, 8.5, 27, 2.2, 2.2), BRASS.base);
  setPixel(c, 7, 26, BRASS.highlight);
  fillRect(c, 6, 18, 1, 4, BRASS.light);
  board(c, 2, 34, 12, 7, walnut, rng);
  board(c, 2, 2, 12, 2, walnut, rng);
  fillRect(c, 2, 4, 12, 11, walnut.light);
  fillRect(c, 13, 4, 1, 11, walnut.dark);
  fillRect(c, 4, 1, 8, 1, walnut.light);
  fillShape(c, (x, y) => insideEllipse(x, y, 8, 9, 4.6, 4.6), BRASS.base);
  fillShape(c, (x, y) => insideEllipse(x, y, 8, 9, 3.8, 3.8), linen.highlight);
  dab(c, [[8, 7], [8, 8], [8, 9], [9, 9], [10, 9]], iron.dark); // prettier-ignore
  rimAround(c);
  return c;
}

/** 32×26 on the wall over 2×1: a rail with a plait of onions, a ham and bunches of herbs. */
function pantry(): PixelCanvas {
  const c = createPixelCanvas(32, 26);
  const rng = rngFor('farm pantry');
  board(c, 1, 2, 30, 3, walnut, rng);
  for (const x of [5, 13, 21, 27]) fillRect(c, x, 5, 1, 2, iron.light);
  // The onions.
  for (let i = 0; i < 4; i++) {
    for (const x of [3, 6]) {
      const y = 8 + i * 4 + (x === 6 ? 2 : 0);
      fillRect(c, x, y, 3, 3, onion.base);
      setPixel(c, x, y, onion.highlight);
      setPixel(c, x + 2, y + 2, onion.dark);
    }
  }
  // The ham.
  // prettier-ignore
  stamp(c, 10, 6, ['...ww...', '...ww...', '..hpp...', '.hpppd..', 'hppppdd.', 'hpppppd.', 'hpppppd.', '.hpppdd.', '..dddd..'], {
    w: linen.light, h: clay.highlight, p: clay.light, d: clay.base,
  });
  // Lavender, and something green.
  // prettier-ignore
  stamp(c, 19, 6, ['.sss.', '.sts.', '.sss.', 'sssss', 'pspsp', 'ppppp', 'p.p.p'], {
    s: leaf.base, t: linen.light, p: PALETTE.plum.light,
  });
  // prettier-ignore
  stamp(c, 25, 6, ['.ss.', '.tt.', 'sssl', 'lssl', 'ssls', 'slss', 'l.sl', '..l.'], {
    s: leaf.base, l: leaf.light, t: linen.light,
  });
  rimAround(c);
  return c;
}

/** 16×16: a crate of carrots and apples, straight from the garden. */
function crate(): PixelCanvas {
  const c = createPixelCanvas(16, 16);
  const rng = rngFor('farm crate');
  for (const x of [3, 6]) dab(c, [[x, 1], [x + 1, 2], [x, 3], [x + 2, 1]], leaf.light); // prettier-ignore
  for (const x of [2, 5]) {
    fillRect(c, x, 4, 3, 4, carrot.base);
    fillRect(c, x, 4, 1, 4, carrot.highlight);
  }
  for (const [x, y] of [
    [9, 4],
    [12, 5],
  ] as const) {
    // prettier-ignore
    fillRect(c, x, y, 3, 3, tomato.base);
    setPixel(c, x, y, tomato.highlight);
    setPixel(c, x + 1, y - 1, leaf.dark);
  }
  for (let i = 0; i < 2; i++) board(c, 1, 7 + i * 4, 14, 4, PALETTE.heartwood, rng);
  rimAround(c);
  return c;
}

/** 16×14: two pairs of boots by the door, one of them very muddy. */
function boots(): PixelCanvas {
  const c = createPixelCanvas(16, 14);
  const boot = (x: number, tone: (typeof FARM)[keyof typeof FARM], mud: boolean): void => {
    fillRect(c, x, 2, 3, 9, tone.base);
    fillRect(c, x, 2, 1, 9, tone.light);
    fillRect(c, x, 2, 3, 1, tone.highlight);
    fillRect(c, x, 9, 5, 3, tone.base);
    fillRect(c, x, 11, 5, 1, mud ? feather.outline : tone.dark);
    if (mud) dab(c, [[x + 1, 9], [x + 3, 10], [x, 10], [x + 2, 8]], feather.dark); // prettier-ignore
  };
  boot(1, blue, false);
  boot(5, blue, false);
  boot(10, straw, true);
  rimAround(c);
  return c;
}

const STEWS: Readonly<Record<Season, { broth: Rgba; light: Rgba; bits: Rgba }>> = {
  spring: { broth: leaf.light, light: leaf.highlight, bits: linen.light },
  summer: { broth: tomato.base, light: tomato.light, bits: straw.light },
  autumn: { broth: carrot.base, light: carrot.light, bits: leaf.base },
  winter: { broth: onion.dark, light: onion.base, bits: linen.highlight },
};

/** 10×7: a white enamel bowl with a blue rim, by how much is left in it. */
function bowl(season: Season, frame: number): PixelCanvas {
  const c = createPixelCanvas(10, 7);
  const { broth, light, bits } = STEWS[season];
  const inside =
    frame === STEW_FRAMES.full
      ? ['bsSsssbssb', 'rssbssSssr']
      : frame === STEW_FRAMES.half
        ? ['iiiiiiiiii', 'riissssiir']
        : ['iiiiiiiiii', 'riiiiiiiir'];
  stamp(
    c,
    0,
    0,
    ['.rrrrrrrr.', ...inside, 'rwwwwwwwwr', '.wwwwwwdo.', '..wwwwdo..', '...oooo...'],
    {
      r: blue.base,
      i: FARM.enamel.dark,
      w: FARM.enamel.base,
      d: FARM.enamel.dark,
      o: FARM.enamel.outline,
      s: broth,
      S: light,
      b: bits,
    },
  );
  setPixel(c, 2, 4, FARM.enamel.highlight);
  return c;
}

export function paintFarmTableSprites(): SpriteSource[] {
  return [
    { key: 'farm_table', frames: [table()] },
    { key: 'farm_stool', frames: [stool()] },
    { key: 'rag_rug', frames: [rug()] },
    { key: 'hen_basket', frames: [henBasket()] },
    { key: 'farm_clock', frames: [clock()] },
    { key: 'farm_pantry', frames: [pantry()] },
    { key: 'farm_crate', frames: [crate()] },
    { key: 'farm_boots', frames: [boots()] },
    ...SEASONS.map((season) => ({
      key: stewKey(season),
      frames: Object.values(STEW_FRAMES).map((frame) => bowl(season, frame)),
    })),
  ];
}
