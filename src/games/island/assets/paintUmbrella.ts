// Umbrellas for the villagers in the rain (render/VillagerUmbrellas): a round canopy with ribs and
// a scalloped hem, lit from the top left, its shaft running down beside the head to the hand. One
// sprite per view: from the front (the hand on the right), from behind (the hand on the left) and
// from the side (facing right; mirrored for left). Each villager has their own colour.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import { createPixelCanvas, hexToRgba, type PixelCanvas } from '@/shared/render/pixelCanvas';
import { stamp } from './paint';

export type UmbrellaView = 'front' | 'back' | 'side';
export const UMBRELLA_VIEWS: readonly UmbrellaView[] = ['front', 'back', 'side'];
/** Canopy colours: light, base, shade. */
const COLOURS = {
  red: ['#f07a6a', '#d0483e', '#982e28'],
  blue: ['#86b4ea', '#5284c8', '#345c96'],
  yellow: ['#fbe07a', '#e8b838', '#ae8020'],
  plum: ['#c09ae0', '#9064c0', '#62408e'],
  coral: ['#ffb49a', '#ee8062', '#b4543e'],
  brown: ['#c8a078', '#966a44', '#684628'],
  lilac: ['#e4cdf0', '#bd9ad4', '#886aa4'],
  green: ['#9cd084', '#62a050', '#3f7234'],
  cream: ['#fffaea', '#ecdcb8', '#b8a47c'],
} as const satisfies Record<string, readonly [string, string, string]>;
export type UmbrellaColour = keyof typeof COLOURS;
export const UMBRELLA_COLOURS = Object.keys(COLOURS) as UmbrellaColour[];

export const umbrellaKey = (colour: UmbrellaColour, view: UmbrellaView): string =>
  `umbrella_${colour}_${view}`;

export const UMBRELLA_WIDTH = 17;
/** The canopy's rows (the tip to the hem's points), then the shaft down to the hand and its hook. */
const CANOPY_ROWS = 8;
export const UMBRELLA_HEIGHT = 18;
/** The column the shaft runs down, in each view (the hand's side). */
export const SHAFT_COLUMN: Readonly<Record<UmbrellaView, number>> = {
  front: 13,
  back: 3,
  side: 12,
};
/** Half the canopy's width on each row from the tip down (the hem is the last). */
const HALF_WIDTHS = [1, 3, 5, 6, 7, 8, 8] as const;
const MIDDLE = (UMBRELLA_WIDTH - 1) / 2;

function canopy(): string[][] {
  const grid = Array.from({ length: UMBRELLA_HEIGHT }, () =>
    Array<string>(UMBRELLA_WIDTH).fill('.'),
  );
  HALF_WIDTHS.forEach((half, y) => {
    const row = grid[y];
    if (!row) return;
    for (let x = MIDDLE - half; x <= MIDDLE + half; x++) {
      const across = (x - MIDDLE) / half;
      const edge = x === MIDDLE - half || x === MIDDLE + half || y === 0;
      // The ribs fan out from the tip; the last row is the hem.
      const rib = half > 2 && Math.abs(Math.abs(x - MIDDLE) - Math.round(half * 0.5)) < 0.5;
      const hem = y === HALF_WIDTHS.length - 1;
      row[x] = edge ? 'o' : hem ? 'c' : rib ? 'r' : across < -0.4 ? 'L' : across < 0.45 ? 'C' : 'c';
    }
  });
  // The scallops: the ribs' tips poke below the hem.
  const tips = grid[CANOPY_ROWS - 1];
  if (tips) for (const x of [0, 4, 8, 12, 16]) tips[x] = 'o';
  const lastHem = grid[CANOPY_ROWS - 2];
  if (lastHem) lastHem[0] = lastHem[UMBRELLA_WIDTH - 1] = 'o';
  return grid;
}

function umbrella(
  view: UmbrellaView,
  [light, base, shade]: readonly [string, string, string],
): PixelCanvas {
  const grid = canopy();
  const shaft = SHAFT_COLUMN[view];
  for (let y = CANOPY_ROWS - 1; y < UMBRELLA_HEIGHT - 1; y++) {
    const row = grid[y];
    if (row && row[shaft] === '.') row[shaft] = 'k';
  }
  // The crook of the handle, curling away from the body.
  const hook = view === 'back' ? -1 : 1;
  const bottom = grid[UMBRELLA_HEIGHT - 1];
  if (bottom) bottom[shaft + hook] = 'k';
  const above = grid[UMBRELLA_HEIGHT - 2];
  if (above) above[shaft + 2 * hook] = 'k';
  const canvas = createPixelCanvas(UMBRELLA_WIDTH, UMBRELLA_HEIGHT);
  stamp(
    canvas,
    0,
    0,
    grid.map((row) => row.join('')),
    {
      o: hexToRgba('#3a2416'),
      L: hexToRgba(light),
      C: hexToRgba(base),
      c: hexToRgba(shade),
      r: hexToRgba(shade),
      k: hexToRgba('#5a3e2a'),
    },
  );
  return canvas;
}

export function paintUmbrellaSprites(): SpriteSource[] {
  return UMBRELLA_COLOURS.flatMap((colour) =>
    UMBRELLA_VIEWS.map((view) => ({
      key: umbrellaKey(colour, view),
      frames: [umbrella(view, COLOURS[colour])],
    })),
  );
}
