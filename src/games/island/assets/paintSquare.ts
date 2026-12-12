// The village square's cobbles: rings of stones round the well, honey-coloured, with rings of brick red.
// Painted in one piece and cut into tiles, each for its place round the well (`squareTileKey`).
// Where a sandy path comes in, a kerb of flat stones finishes the edge. In winter snow lies between
// the stones (`SQUARE_WINTER`, by exact colours).
import { createRng, hashCoords } from '@/shared/engine/random';
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  blit,
  createPixelCanvas,
  fillRect,
  hexToRgba,
  rotateTimes,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';
import { TILE_PX } from './paint';

/** The tiles the rings are painted for, from the well's left tile. */
const LEFT = -4;
const RIGHT = 5;
const UP = -2;
const DOWN = 2;
const COLUMNS = RIGHT - LEFT + 1;
const ROWS = DOWN - UP + 1;

const TAU = Math.PI * 2;
/** One ring of stones, its mortar included, and about how long a stone is (px). */
const RING_PX = 6;
const STONE_PX = 8;
const MORTAR_PX = 1;
const LEAST_STONES = 5;
/** The rings laid in brick red, counted from the well. */
const RED_RINGS: ReadonlySet<number> = new Set([2, 3, 8]);

interface Stone {
  readonly dark: string;
  readonly base: string;
  readonly light: string;
}
const MORTAR = '#8c7348';
const HONEY: readonly Stone[] = [
  { dark: '#bea478', base: '#d6c096', light: '#eadab6' },
  { dark: '#b59c70', base: '#ccb58a', light: '#e0cea8' },
  { dark: '#c4ac82', base: '#dccaa4', light: '#f0e4c8' },
];
const RED: readonly Stone[] = [
  { dark: '#a0623e', base: '#ba7c56', light: '#d29a74' },
  { dark: '#955a3a', base: '#af714c', light: '#c88e68' },
];
const WINTER = {
  mortar: '#e6eef6',
  honey: [
    { dark: '#a4b0be', base: '#bcc8d4', light: '#f4f8fc' },
    { dark: '#9aa6b4', base: '#b0bcca', light: '#eaf0f8' },
    { dark: '#aebac8', base: '#c6d2de', light: '#ffffff' },
  ],
  red: [
    { dark: '#8c848c', base: '#a69ca2', light: '#ece8ee' },
    { dark: '#847c84', base: '#9c9298', light: '#e4e0e8' },
  ],
} as const;

const rgb = (hex: string): number => Number.parseInt(hex.slice(1), 16);
const stonePairs = (from: readonly Stone[], to: readonly Stone[]): [number, number][] =>
  from.flatMap((stone, i) =>
    (['dark', 'base', 'light'] as const).map((tone): [number, number] => [
      rgb(stone[tone]),
      rgb(to[i]?.[tone] ?? stone[tone]),
    ]),
  );
/** The cobbles' colours in winter, by the painted ones. */
export const SQUARE_WINTER: ReadonlyMap<number, number> = new Map([
  [rgb(MORTAR), rgb(WINTER.mortar)],
  ...stonePairs(HONEY, WINTER.honey),
  ...stonePairs(RED, WINTER.red),
]);

/** The cobbles of a tile `dx`, `dy` from the well's left tile (null: further than they were painted). */
export function squareTileKey(dx: number, dy: number): string | null {
  if (dx < LEFT || dx > RIGHT || dy < UP || dy > DOWN) return null;
  return `square_${String(dx - LEFT)}_${String(dy - UP)}`;
}

export const KERB_SIDES = ['n', 'e', 's', 'w'] as const;
export type KerbSide = (typeof KERB_SIDES)[number];
export const squareKerbKey = (side: KerbSide): string => `square_kerb_${side}`;

/** Which stone a pixel belongs to: its ring and its number in the ring (null: mortar). */
function stoneAt(x: number, y: number): { ring: number; stone: number } | null {
  // (Round the well's middle: it is two tiles wide.)
  const dx = x + 0.5 - (1 - LEFT) * TILE_PX;
  const dy = y + 0.5 - (0.5 - UP) * TILE_PX;
  const far = Math.hypot(dx, dy);
  const ring = Math.floor(far / RING_PX);
  const stones = Math.max(LEAST_STONES, Math.round((TAU * (ring + 0.5) * RING_PX) / STONE_PX));
  // Each ring starts somewhere else, so the joints never line up.
  const start = (hashCoords(ring, 0) % 100) / 100;
  const along = ((Math.atan2(dy, dx) / TAU + 1) * stones + start) % stones;
  const stone = Math.floor(along);
  const fromJoint = ((along - stone) * TAU * far) / stones;
  if (far - ring * RING_PX < MORTAR_PX || fromJoint < MORTAR_PX) return null;
  return { ring, stone };
}

function cobbles(): PixelCanvas {
  const canvas = createPixelCanvas(COLUMNS * TILE_PX, ROWS * TILE_PX);
  const idAt = (x: number, y: number): number => {
    const at = stoneAt(x, y);
    return at ? at.ring * 1000 + at.stone : -1;
  };
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      const at = stoneAt(x, y);
      if (!at) {
        setPixel(canvas, x, y, hexToRgba(MORTAR));
        continue;
      }
      const tones = RED_RINGS.has(at.ring) ? RED : HONEY;
      const tone = tones[hashCoords(at.ring, at.stone, 1) % tones.length] ?? HONEY[0];
      if (!tone) continue;
      // Lit from above: each stone's top edge catches the light, its bottom edge is in shade.
      const own = idAt(x, y);
      const edge =
        idAt(x, y - 1) !== own ? tone.light : idAt(x, y + 1) !== own ? tone.dark : tone.base;
      setPixel(canvas, x, y, hexToRgba(edge));
    }
  }
  return canvas;
}

const KERB_PX = 5;
/** A row of flat stones along the tile's top edge (turned for the other sides). */
function kerb(): PixelCanvas {
  const canvas = createPixelCanvas(TILE_PX, TILE_PX);
  const rng = createRng(hashCoords(KERB_PX, TILE_PX));
  fillRect(canvas, 0, 0, TILE_PX, KERB_PX, hexToRgba(MORTAR));
  for (let x = 0; x < TILE_PX; x += STONE_PX) {
    const tone = HONEY[rng.int(0, HONEY.length - 1)];
    if (!tone) continue;
    fillRect(canvas, x, 1, STONE_PX - 1, KERB_PX - 2, hexToRgba(tone.base));
    fillRect(canvas, x, 1, STONE_PX - 1, 1, hexToRgba(tone.light));
    fillRect(canvas, x, KERB_PX - 2, STONE_PX - 1, 1, hexToRgba(tone.dark));
  }
  return canvas;
}

export function paintSquareSprites(): SpriteSource[] {
  const whole = cobbles();
  const tiles: SpriteSource[] = [];
  for (let dy = UP; dy <= DOWN; dy++) {
    for (let dx = LEFT; dx <= RIGHT; dx++) {
      const key = squareTileKey(dx, dy);
      if (!key) continue;
      const tile = createPixelCanvas(TILE_PX, TILE_PX);
      blit(whole, tile, -(dx - LEFT) * TILE_PX, -(dy - UP) * TILE_PX);
      tiles.push({ key, frames: [tile] });
    }
  }
  const edge = kerb();
  return [
    ...tiles,
    ...KERB_SIDES.map((side, turns) => ({
      key: squareKerbKey(side),
      frames: [rotateTimes(edge, turns)],
    })),
  ];
}
