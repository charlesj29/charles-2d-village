// The journal's Moments pictures: a storm cloud, a snowflake, the geese's V, a picnic basket, fireflies, a fox, a kite, the
// harvest table's pumpkin, a skate, the visitor's sun hat, the campfire, a festival lantern, a paper lantern on the water, a shooting star, the northern
// lights and a New Year firework. Each on the fish pictures' frame (20 by 11), in the middle, so the
// page shows them all at the same pixel size. Only for the page (not in the atlas).
import {
  createPixelCanvas,
  hexToRgba,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';
import { MOMENT_IDS, type MomentId } from '../core/content/moments';
import { stamp } from './paint';

const FRAME_WIDTH = 20;
const FRAME_HEIGHT = 11;

const c = hexToRgba;
type Colours = Readonly<Record<string, ReturnType<typeof hexToRgba>>>;

interface Art {
  readonly rows: readonly string[];
  readonly colours: Colours;
}

// prettier-ignore
const ART: Readonly<Record<Exclude<MomentId, 'northernLights' | 'newYear'>, Art>> = {
  storm: {
    rows: [
      '....oooo.....',
      '..ooggggoo...',
      '.ogglllgggo..',
      'oglllllggggo.',
      'oggggggggggo.',
      '.oooooyyooo..',
      '.....oyyo....',
      '....oyyo.....',
      '...oyyyyo....',
      '....oyyo.....',
      '....oyo......',
    ],
    colours: { o: c('#4a5260'), g: c('#9aa4b4'), l: c('#c8d0dc'), y: c('#ffd84a') },
  },
  snowfall: {
    rows: [
      '.....b.....',
      '..b..b..b..',
      '...b.b.b...',
      '....bwb....',
      '.b..bwb..b.',
      'bbbbwdwbbbb',
      '.b..bwb..b.',
      '....bwb....',
      '...b.b.b...',
      '..b..b..b..',
      '.....b.....',
    ],
    colours: { b: c('#5a96d2'), w: c('#cfe8ff'), d: c('#2e5e9a') },
  },
  geese: {
    rows: [
      '........d.d',
      '.........d.',
      '....d.d....',
      '.....d.....',
      'd.d........',
      '.d.........',
      '....d.d....',
      '.....d.....',
      '........d.d',
      '.........d.',
    ],
    colours: { d: c('#4a4038') },
  },
  fireflies: {
    rows: [
      '..g...........',
      '.gyg......g...',
      '..g......gyg..',
      '..........g...',
      '.....g........',
      '....gyg.......',
      '.....g........',
      '..............',
      '.e..e...e..e..',
      '.ee.e..ee.ee..',
      'eeeeeeeeeeeeee',
    ],
    colours: { g: c('#9cb83a'), y: c('#f2f47a'), e: c('#4e8a3c') },
  },
  picnic: {
    rows: [
      '.....ooooo.....',
      '....o.....o....',
      '...o.......o...',
      '.ooooooooooooo.',
      'obBbBbBbBbBbBbo',
      '.oBbBbBbBbBbBo.',
      '.obBbBbBbBbBbo.',
      '.ooooooooooooo.',
      'rrwwrrwwrrwwrrw',
      'wwrrwwrrwwrrwwr',
      'rrwwrrwwrrwwrrw',
    ],
    colours: { o: c('#5a3a1e'), b: c('#d9a55a'), B: c('#b98344'), r: c('#d9564a'), w: c('#fff3e0') },
  },
  fox: {
    rows: [
      '.kk.......kk.',
      '.kwk.....kwk.',
      '.kwwkkkkkwwk.',
      '.kwwwwwwwwwk.',
      'kwwwwwwwwwwwk',
      'kwwewwwwwewwk',
      'kbbwwwwwwwbbk',
      '.kbbbwwwbbbk.',
      '..kbbbnbbbk..',
      '...kkbbbkk...',
      '.....kkk.....',
    ],
    colours: { k: c('#4a2418'), w: c('#ec8440'), b: c('#fff0dc'), e: c('#26140f'), n: c('#26140f') },
  },
  kite: {
    rows: [
      '...o.......',
      '..oro......',
      '.orrro.....',
      'orrrrro....',
      '.oyyyo.....',
      '..oyo......',
      '...o.......',
      '...t.......',
      '....t.b....',
      '...b.t.....',
      '......t....',
    ],
    colours: { o: c('#6a3028'), r: c('#e0503c'), y: c('#f6c442'), t: c('#6a5a4a'), b: c('#4a86d0') },
  },
  harvest: {
    rows: [
      '......oo.....',
      '.....oGo.....',
      '..oooogoooo..',
      '.oaaoalaoaao.',
      'oalaoalaaoaAo',
      'oalaoalaaoaAo',
      'olaaoalaaoaAo',
      'oaaaoaaaaoaAo',
      'oaaAoaaaAoAAo',
      '.oAAoaaAAoAo.',
      '..ooooooooo..',
    ],
    colours: {
      o: c('#5a2c14'),
      a: c('#f0923a'),
      A: c('#c9661f'),
      l: c('#ffbe6a'),
      g: c('#7fae48'),
      G: c('#4f7c30'),
    },
  },
  skating: {
    rows: [
      '..oooo.......',
      '..owlo.......',
      '..owlo.......',
      '..owloo......',
      '..owwwwooo...',
      '..owwwwwwwo..',
      '..oooooooooo.',
      '...s.....s...',
      '.sssssssssss.',
      's............',
    ],
    colours: { o: c('#5a4a3e'), w: c('#f4efe6'), l: c('#d8604a'), s: c('#8a96a4') },
  },
  visitor: {
    rows: [
      '....ooooo....',
      '...oyydyyo...',
      '...oyyyyyo...',
      '...orrrrro...',
      '.ooyyyyyyyoo.',
      'oyydyyyydyyyo',
      '.ooooooooooo.',
    ],
    colours: { o: c('#8a6430'), y: c('#ecc872'), d: c('#c89a4a'), r: c('#d8605a') },
  },
  merchant: {
    rows: [
      '..ooooooooooo..',
      '.owwvvwwwvvwwo.',
      'owwwvvwwwvvwwwo',
      'oWWWVVWWWVVWWWo',
      '.o.o.......o.o.',
      '.o.o..ayr..o.o.',
      '.o.o.gaayrbo.o.',
      '.ottttttttttto.',
      '.otytytytytyto.',
      '.oTTTTTTTTTTTo.',
      '.o...........o.',
    ],
    colours: {
      o: c('#5a3a26'), w: c('#fff2d8'), W: c('#d8c4a0'), v: c('#a4589a'), V: c('#74386e'),
      t: c('#4aa89c'), T: c('#2f7c78'), y: c('#f0c04c'), a: c('#f09a3c'), r: c('#d2543c'),
      g: c('#7ab648'), b: c('#6cb4e4'),
    },
  },
  inn: {
    rows: [
      '...s...s...s...',
      '....s...s...s..',
      '...s...s...s...',
      '...............',
      '..ooooooooooo..',
      '.oyyllyyyyyyyo.',
      'obooyyyyyyyoobo',
      'olbboooooooobdo',
      '.olbbbbbbbbbdo.',
      '..obbbbbbbbdo..',
      '...ooooooooo...',
    ],
    colours: {
      o: c('#4a3226'), b: c('#b4886a'), l: c('#ffc060'), d: c('#7e5a46'),
      y: c('#e8932c'), s: c('#c8d0dc'),
    },
  },
  campfire: {
    rows: [
      '.....o.....',
      '....oro....',
      '...orrro...',
      '..orryrro..',
      '..oryyyro..',
      '.orryhyrro.',
      '.oryhhhyro.',
      'bbooooooobb',
      '.bbbbbbbbb.',
      'bb.......bb',
    ],
    colours: {
      o: c('#9a2a14'), r: c('#e85a2a'), y: c('#f6b83a'), h: c('#fff2a0'), b: c('#7a4a28'),
    },
  },
  festival: {
    rows: [
      '.....s.....',
      '....ooo....',
      '...orrro...',
      '..orryrro..',
      '.orryyyrro.',
      '.oryyhyyro.',
      '.orryyyrro.',
      '..orryrro..',
      '...orrro...',
      '....ooo....',
      '.....t.....',
    ],
    colours: {
      s: c('#5a4a3e'), o: c('#6a2a1a'), r: c('#d8483a'), y: c('#f0a040'), h: c('#ffe6a0'),
      t: c('#e8c040'),
    },
  },
  lanterns: {
    rows: [
      '...kkkkkkk...',
      '...kPLLLPk...',
      '...kLLHLLk...',
      '...kLHHHLk...',
      '...kLLHLLk...',
      '...kPLLLPk...',
      '..bbbbbbbbb..',
      'ww.ddddddd.ww',
      '..wwyyyyyww..',
      '.....yyy.....',
      '...www.www...',
    ],
    colours: {
      k: c('#6a3a22'), P: c('#f08a3c'), L: c('#ffbe5c'), H: c('#fff2b4'), b: c('#8a5a34'),
      d: c('#4a2c1c'), w: c('#4a86d0'), y: c('#ffd27c'),
    },
  },
  glowingSea: {
    rows: [
      '......s........',
      '...........s...',
      '.....bbbb......',
      '...bbhhhhb.....',
      '..bhhggggbb....',
      '.bhggg..gghb...',
      '.bhgg....gg....',
      'bhggdd.......bb',
      'bhgdddddddddbhh',
      'hggddddddddddgg',
      'ddddddddddddddd',
    ],
    colours: {
      s: c('#d8f8ff'), b: c('#4aa8e8'), h: c('#c8fbff'), g: c('#58d8f4'), d: c('#1c4a96'),
    },
  },
  meteorShower: {
    rows: [
      '.............tt',
      '...........ttu.',
      '.........ttuu..',
      '..o....ttuu....',
      '.oyo.ttuu......',
      'oyhyouu........',
      '.oyo...........',
      '..o............',
    ],
    colours: { o: c('#8a6a20'), y: c('#ffe07a'), h: c('#ffffff'), t: c('#c4d2f6'), u: c('#8fa4e0') },
  },
};

const AURORA = [c('#4cc88a'), c('#3fb0c4'), c('#9a72d4')];
const AURORA_TOP = [c('#9af0c0'), c('#8ce0ec'), c('#cfb0f4')];
const AURORA_WIDTH = 15;

/** Curtains of light hanging from a wavy top, green into teal into violet, the tops brightest. */
function paintAurora(canvas: PixelCanvas, left: number): void {
  for (let x = 0; x < AURORA_WIDTH; x++) {
    const top = Math.round(2 + 2 * Math.sin(x * 0.6));
    const length = 5 + (x % 3);
    const band = Math.min(AURORA.length - 1, Math.floor((x * AURORA.length) / AURORA_WIDTH));
    for (let dy = 0; dy < length; dy++) {
      const colour = dy === 0 ? AURORA_TOP[band] : AURORA[band];
      // (Thinning out towards the bottom: every other pixel.)
      if (colour && (dy < length - 2 || (x + dy) % 2 === 0)) {
        setPixel(canvas, left + x, top + dy, colour);
      }
    }
  }
}

const BURST_RADIUS = 5;
const BURST = { centre: c('#ffffff'), inner: c('#ffd060'), outer: c('#f0609a') };

/** A firework burst: eight rays out from a white heart, gold then pink. */
function paintBurst(canvas: PixelCanvas, centreX: number, centreY: number): void {
  setPixel(canvas, centreX, centreY, BURST.centre);
  for (let ray = 0; ray < 8; ray++) {
    const angle = (ray * Math.PI) / 4;
    for (let step = 1; step <= BURST_RADIUS; step++) {
      const x = centreX + Math.round(Math.cos(angle) * step);
      const y = centreY + Math.round(Math.sin(angle) * step);
      // (A gap after the heart: the burst opening out.)
      if (step === 2) continue;
      setPixel(canvas, x, y, step <= 3 ? BURST.inner : BURST.outer);
    }
  }
}

function paintArt({ rows, colours }: Art): PixelCanvas {
  const canvas = createPixelCanvas(FRAME_WIDTH, FRAME_HEIGHT);
  const width = Math.max(...rows.map((row) => row.length));
  const left = Math.floor((FRAME_WIDTH - width) / 2);
  const top = Math.floor((FRAME_HEIGHT - rows.length) / 2);
  stamp(canvas, left, top, rows, colours);
  return canvas;
}

export function paintMomentIcons(): Readonly<Record<MomentId, PixelCanvas>> {
  const aurora = createPixelCanvas(FRAME_WIDTH, FRAME_HEIGHT);
  paintAurora(aurora, Math.floor((FRAME_WIDTH - AURORA_WIDTH) / 2));
  const burst = createPixelCanvas(FRAME_WIDTH, FRAME_HEIGHT);
  paintBurst(burst, Math.floor(FRAME_WIDTH / 2), Math.floor(FRAME_HEIGHT / 2));
  return Object.fromEntries(
    MOMENT_IDS.map((id) => {
      if (id === 'northernLights') return [id, aurora];
      if (id === 'newYear') return [id, burst];
      return [id, paintArt(ART[id])];
    }),
  ) as Record<MomentId, PixelCanvas>;
}
