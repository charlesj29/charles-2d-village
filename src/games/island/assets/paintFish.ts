// What comes up on the line, held up over the player's head while the catch's message shows (and in the
// fish journal): plump, glossy fish side on, head to the left, each with a soft outline of its own
// colours like the animals'. A striped perch, a silver roach, a bronze carp, a speckled trout, a long
// pike, an eel, a whiskered catfish, a rosy-bellied arctic char and a mottled burbot (from under the
// ice), the golden carp with its sparkle, and an old boot. The pictures are in `catchPictures`.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  hexToRgba,
  setPixel,
  type PixelCanvas,
  type Rgba,
} from '@/shared/render/pixelCanvas';
import { FISH_IDS, type FishId } from '../core/content/fish';
import { CATCH_PICTURES } from './catchPictures';
import { stamp } from './paint';
import { rimAround, rimOf } from './timber';

export const catchKey = (id: FishId): string => `catch_${id}`;

/** Every catch fills a picture this size, a pixel clear all round for its outline. */
export const CATCH_SPRITE = { width: 20, height: 11 } as const;

interface Look {
  /** The body from its back to where the light falls. */
  readonly body: readonly [back: string, base: string, lit: string, sheen: string];
  readonly belly: readonly [pale: string, shaded: string];
  readonly fins: readonly [light: string, shaded: string];
  readonly marks?: string;
  readonly cheek: string;
}

const LOOKS: Readonly<Record<FishId, Look>> = {
  perch: {
    body: ['#5d8f45', '#86b454', '#a9cf68', '#d6ea96'],
    belly: ['#fbf1c4', '#e2cf92'],
    fins: ['#ff9450', '#e0662f'],
    marks: '#3f6e3c',
    cheek: '#f0a070',
  },
  roach: {
    body: ['#7f9bb0', '#b3c8d6', '#d3e2ea', '#f6fcff'],
    belly: ['#ffffff', '#d5dfe6'],
    fins: ['#f4705c', '#cf4438'],
    cheek: '#f2b0b0',
  },
  carp: {
    body: ['#a8692c', '#cf9140', '#e8b45c', '#fbdc92'],
    belly: ['#fff0c0', '#e6c580'],
    fins: ['#dc8440', '#b05f2a'],
    marks: '#b97a34',
    cheek: '#f0986a',
  },
  trout: {
    body: ['#6f8a62', '#9ab384', '#bccfa0', '#e6f0cc'],
    belly: ['#fff4e6', '#e8d2bc'],
    fins: ['#c4a468', '#98783f'],
    marks: '#4c5a44',
    cheek: '#f29a92',
  },
  pike: {
    body: ['#4f7c40', '#78a252', '#9cc068', '#cfe394'],
    belly: ['#f8f2c8', '#d9d094'],
    fins: ['#dc9c48', '#ac6f2e'],
    marks: '#dbe69c',
    cheek: '#d8b070',
  },
  eel: {
    body: ['#4f6450', '#748a62', '#97ab78', '#c8d6a0'],
    belly: ['#f2e8b8', '#cfc088'],
    fins: ['#4f6450', '#3c4e40'],
    cheek: '#d8a884',
  },
  catfish: {
    body: ['#62586c', '#877a8c', '#a79aa8', '#d0c6cc'],
    belly: ['#f6e8d8', '#d8c4b4'],
    fins: ['#8a6c7c', '#67505f'],
    cheek: '#e8a0a0',
  },
  char: {
    body: ['#3f7c84', '#5fa3a4', '#86c2bc', '#c4e8dc'],
    belly: ['#ff9f6c', '#e87850'],
    fins: ['#f8805c', '#d05a44'],
    marks: '#fff2d4',
    cheek: '#ffc09c',
  },
  burbot: {
    body: ['#7d6038', '#a8854e', '#c6a568', '#e8d198'],
    belly: ['#faeecb', '#dcc794'],
    fins: ['#b08a50', '#846236'],
    marks: '#7f5f38',
    cheek: '#eaa880',
  },
  goldenCarp: {
    body: ['#eb9a1e', '#ffc636', '#ffdf66', '#fffbd0'],
    belly: ['#fffbe0', '#ffe394'],
    fins: ['#ffab3a', '#ee7f22'],
    marks: '#f5a826',
    cheek: '#ff9a6a',
  },
  boot: {
    body: ['#70452c', '#94603c', '#b57e50', '#dcae7c'],
    belly: ['#94603c', '#70452c'],
    fins: ['#6fb45c', '#45843e'],
    marks: '#4b3026',
    cheek: '#94603c',
  },
};

const EYE = hexToRgba('#2b2028');
const RED_EYE = hexToRgba('#c8323c');
const GLINT = hexToRgba('#ffffff');
const GLOW = hexToRgba('#fff2a0');

function colours({ body, belly, fins, marks, cheek }: Look): Record<string, Rgba> {
  return {
    D: hexToRgba(body[0]),
    b: hexToRgba(body[1]),
    l: hexToRgba(body[2]),
    h: hexToRgba(body[3]),
    y: hexToRgba(belly[0]),
    Y: hexToRgba(belly[1]),
    f: hexToRgba(fins[0]),
    F: hexToRgba(fins[1]),
    m: hexToRgba(marks ?? body[0]),
    p: hexToRgba(cheek),
    k: EYE,
    e: RED_EYE,
    w: GLINT,
  };
}

function paintCatch(id: FishId): PixelCanvas {
  const canvas = createPixelCanvas(CATCH_SPRITE.width, CATCH_SPRITE.height);
  const { rows, whiskers = [], sparkles = [] } = CATCH_PICTURES[id];
  const look = LOOKS[id];
  stamp(canvas, 1, 1, rows, colours(look));
  rimAround(canvas);
  const whisker = rimOf(hexToRgba(look.body[0]), false);
  for (const [x, y] of whiskers) setPixel(canvas, x, y, whisker);
  sparkles.forEach(([x, y], i) => setPixel(canvas, x, y, i === 0 ? GLINT : GLOW));
  return canvas;
}

export function paintFishSprites(): SpriteSource[] {
  return FISH_IDS.map((id) => ({ key: catchKey(id), frames: [paintCatch(id)] }));
}
