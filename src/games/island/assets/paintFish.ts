// What comes up on the line, held up over the player's head while the catch's message shows:
// each fish drawn side on from soft round shapes with their own outline (like the bubbles' icons),
// head to the left: a striped green perch with orange fins, a silver roach, a bronze carp, a
// speckled trout, a long pike, a thin eel, a whiskered catfish, a rosy-bellied arctic char and a
// mottled, whiskered burbot (from under the ice), the golden carp with its sparkle, and an old
// boot. Light from the top-left.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import { hexToRgba, type Rgba } from '@/shared/render/pixelCanvas';
import { FISH_IDS, type FishId } from '../core/content/fish';
import { capsule, ellipse, outline, put, softCanvas, softGrid, type SoftGrid } from './softShapes';

export const catchKey = (id: FishId): string => `catch_${id}`;

/** Every catch is drawn on a grid this size (the boot and the shorter fish leave some empty). */
export const CATCH_SPRITE = { width: 20, height: 11 } as const;

interface FishLook {
  /** Half the body's length and height. */
  readonly rx: number;
  readonly ry: number;
  readonly base: string;
  readonly shade: string;
  readonly belly: string;
  readonly fins: string;
  /** Stripes or spots, in this colour. */
  readonly marks?: { readonly kind: 'stripes' | 'spots'; readonly colour: string };
  readonly whiskers?: boolean;
  readonly sparkle?: boolean;
}

const LOOKS: Readonly<Record<Exclude<FishId, 'eel' | 'boot'>, FishLook>> = {
  perch: {
    rx: 5,
    ry: 2.6,
    base: '#7aa04a',
    shade: '#55803a',
    belly: '#e8e2aa',
    fins: '#e8703a',
    marks: { kind: 'stripes', colour: '#33522a' },
  },
  roach: { rx: 4.5, ry: 2.2, base: '#bcc8d0', shade: '#8898a6', belly: '#f2f6f8', fins: '#d84a3a' },
  carp: {
    rx: 6,
    ry: 3,
    base: '#c8903a',
    shade: '#9a6626',
    belly: '#eecb7e',
    fins: '#a8642a',
    marks: { kind: 'spots', colour: '#a87430' },
  },
  trout: {
    rx: 5.5,
    ry: 2.4,
    base: '#8e9e7a',
    shade: '#627256',
    belly: '#f2d4c8',
    fins: '#8a8a64',
    marks: { kind: 'spots', colour: '#34342e' },
  },
  pike: {
    rx: 7,
    ry: 2,
    base: '#6e8e4c',
    shade: '#486430',
    belly: '#e6e2b2',
    fins: '#a87e3c',
    marks: { kind: 'spots', colour: '#cad48e' },
  },
  catfish: {
    rx: 5.5,
    ry: 2.6,
    base: '#6e5e4c',
    shade: '#4c4034',
    belly: '#cbbba2',
    fins: '#5a4c3e',
    whiskers: true,
  },
  char: {
    rx: 5.2,
    ry: 2.4,
    base: '#6f8c8a',
    shade: '#4d6866',
    belly: '#ef8f6e',
    fins: '#e2705a',
    marks: { kind: 'spots', colour: '#e8e4d2' },
  },
  burbot: {
    rx: 6.6,
    ry: 2.1,
    base: '#7c6c46',
    shade: '#56492e',
    belly: '#d9cd9f',
    fins: '#66563a',
    marks: { kind: 'spots', colour: '#4a3d24' },
    whiskers: true,
  },
  goldenCarp: {
    rx: 6,
    ry: 3,
    base: '#ffd040',
    shade: '#e49c22',
    belly: '#fff2a6',
    fins: '#f0aa2a',
    marks: { kind: 'spots', colour: '#f2b830' },
    sparkle: true,
  },
};

const OUTLINE = '#2a1e18';
const EYE = '#1e1a18';
const SHINE = '#ffffff';

function colours(
  look: { base: string; shade: string; belly: string; fins: string },
  marks?: string,
): Record<string, Rgba> {
  return {
    o: hexToRgba(OUTLINE),
    k: hexToRgba(EYE),
    w: hexToRgba(SHINE),
    b: hexToRgba(look.base),
    d: hexToRgba(look.shade),
    l: hexToRgba(look.belly),
    f: hexToRgba(look.fins),
    ...(marks ? { m: hexToRgba(marks) } : {}),
  };
}

const isBody = (g: SoftGrid, x: number, y: number): boolean => {
  const letter = g.cells[y]?.[x];
  return letter === 'b' || letter === 'd';
};

function fish(look: FishLook): SoftGrid {
  const g = softGrid(CATCH_SPRITE.width, CATCH_SPRITE.height);
  const cy = 5;
  const cx = 9 - Math.max(0, look.rx - 5) * 0.5;
  const tail = cx + look.rx - 0.5;
  // The tail's two lobes, the fin on the back and the one under the belly.
  capsule(g, tail, cy, tail + 2.6, cy - 2.2, 0.7, 'f');
  capsule(g, tail, cy, tail + 2.6, cy + 2.2, 0.7, 'f');
  capsule(g, cx - 1.5, cy - look.ry + 0.4, cx + 1.5, cy - look.ry - 0.8, 0.6, 'f');
  put(g, cx + 1, cy + look.ry + 0.3, 'f');
  ellipse(g, cx, cy, look.rx, look.ry, 'b', 'd');
  // A pale belly along the bottom.
  for (let x = Math.ceil(cx - look.rx + 1); x <= cx + look.rx - 1; x++) {
    let bottom = cy + Math.ceil(look.ry);
    while (bottom > cy && !isBody(g, x, bottom)) bottom--;
    if (bottom > cy) put(g, x, bottom, 'l');
  }
  if (look.marks?.kind === 'stripes') {
    for (let x = Math.round(cx - look.rx + 3); x < cx + look.rx - 1; x += 2) {
      for (let y = cy - Math.ceil(look.ry); y < cy + 1; y++) if (isBody(g, x, y)) put(g, x, y, 'm');
    }
  } else if (look.marks?.kind === 'spots') {
    for (let x = Math.round(cx - look.rx + 3); x < cx + look.rx - 1; x += 2) {
      const y = cy + ((x % 4) - 1.5 > 0 ? -1 : 0);
      if (isBody(g, x, y)) put(g, x, y, 'm');
    }
  }
  // The eye, with a glint.
  const eyeX = Math.round(cx - look.rx + 1.6);
  put(g, eyeX, cy - 1, 'k');
  outline(g);
  if (look.whiskers) {
    const nose = Math.round(cx - look.rx);
    put(g, nose - 1, cy + 1, 'k');
    put(g, nose - 2, cy + 2, 'k');
    put(g, nose, cy + 2, 'k');
    put(g, nose - 1, cy + 3, 'k');
  }
  if (look.sparkle) {
    for (const [x, y] of [
      [1, 1],
      [18, 0],
      [17, 9],
    ] as const) {
      put(g, x, y, 'w');
    }
    put(g, Math.round(cx - 2), cy - 1, 'w');
  }
  return g;
}

function eel(): SoftGrid {
  const g = softGrid(CATCH_SPRITE.width, CATCH_SPRITE.height);
  // Long and thin, a gentle S, the fin running along its back to the pointed tail.
  capsule(g, 2.5, 5, 8, 4, 1.1, 'b');
  capsule(g, 8, 4, 13, 6, 1, 'b');
  capsule(g, 13, 6, 17.5, 5, 0.6, 'd');
  for (let x = 3; x <= 13; x++) {
    let bottom = 8;
    while (bottom > 4 && !isBody(g, x, bottom)) bottom--;
    if (bottom > 4) put(g, x, bottom, 'l');
  }
  put(g, 2, 4, 'k');
  outline(g);
  return g;
}

/** An old boot, the toe to the left, a bit of weed hanging from it. */
// prettier-ignore
const BOOT = [
  '..........oooo......',
  '.........obbbdo.....',
  '.........obbbdo.....',
  '.........oddddo.....',
  '.........obbbdo.....',
  '.....ooooobbbdo.....',
  '...oobbbbbbbbdo.....',
  '..obbwbbbbbbbdo.....',
  '..oddddddddddddo....',
  '...ookokokokooo.....',
  '...............f....',
];

function boot(): SoftGrid {
  const g = softGrid(CATCH_SPRITE.width, CATCH_SPRITE.height);
  BOOT.forEach((row, y) => {
    [...row].forEach((letter, x) => {
      if (letter !== '.') put(g, x, y, letter);
    });
  });
  return g;
}

const BOOT_LOOK = { base: '#7a5236', shade: '#553824', belly: '#7a5236', fins: '#4c8a4a' };
const EEL_LOOK = { base: '#5e5e40', shade: '#3e3e2a', belly: '#aaa26c', fins: '#3e3e2a' };

export function paintFishSprites(): SpriteSource[] {
  return FISH_IDS.map((id) => {
    if (id === 'boot') {
      return { key: catchKey(id), frames: [softCanvas(boot(), colours(BOOT_LOOK))] };
    }
    if (id === 'eel') return { key: catchKey(id), frames: [softCanvas(eel(), colours(EEL_LOOK))] };
    const look = LOOKS[id];
    return {
      key: catchKey(id),
      frames: [softCanvas(fish(look), colours(look, look.marks?.colour))],
    };
  });
}
