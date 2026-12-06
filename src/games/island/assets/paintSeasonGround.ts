// What lies on the ground in each season: cracks in the frozen lake edge in winter (a thin dark
// line with a light edge below it, branching once), fallen blossom under the pink trees in spring
// and fallen leaves under the trees in autumn, in each tree's own colour. Petals and leaves come in
// three amounts (each holds the one before it, a few more besides), shown as the season deepens.
import { createRng, hashString, type Rng } from '@/shared/engine/random';
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  hexToRgba,
  setPixel,
  type PixelCanvas,
  type Rgba,
} from '@/shared/render/pixelCanvas';
import type { AutumnTone } from './seasonColours';

export const ICE_CRACK_KEYS = ['ice_crack_0', 'ice_crack_1', 'ice_crack_2', 'ice_crack_3'] as const;
/** How many amounts of petals and of leaves (1 = a few, up to a carpet). */
export const FALLEN_LEVELS = 3;
export const petalsKey = (level: number): string => `petals_${String(level)}`;
export const leavesKey = (tone: AutumnTone, level: number): string =>
  `leaves_${tone}_${String(level)}`;

/** Petals and leaves lie in an oval round the trunk's foot. */
const FALLEN_WIDTH = 32;
const FALLEN_HEIGHT = 12;
/** How many bits of petal or leaf each amount adds. */
const PER_LEVEL = 12;

const CRACK = hexToRgba('#6a8aa4');
const CRACK_EDGE = hexToRgba('#eef6fb');
const PETALS: readonly Rgba[] = ['#f6b4c8', '#e48aa8', '#fde2ec'].map((hex) => hexToRgba(hex));
const LEAVES: Readonly<Record<AutumnTone, readonly [Rgba, Rgba]>> = {
  orange: [hexToRgba('#ec8a30'), hexToRgba('#b45a1c')],
  red: [hexToRgba('#d8463a'), hexToRgba('#9a2c24')],
  gold: [hexToRgba('#f6c428'), hexToRgba('#a8641a')],
};

const rngFor = (key: string): Rng => createRng(hashString(key));

/** A crack is short and low (it has to fit between the shore's edge and the open water). */
export const CRACK_WIDTH = 12;
export const CRACK_HEIGHT = 5;

/** One crack: a wandering line (mostly across, a little up or down), a short branch off it. */
function iceCrack(rng: Rng): PixelCanvas {
  const c = createPixelCanvas(CRACK_WIDTH, CRACK_HEIGHT);
  const line: [number, number][] = [];
  let y = rng.int(1, 2);
  for (let x = rng.int(0, 1); x < CRACK_WIDTH - rng.int(0, 1); x++) {
    line.push([x, y]);
    if (rng.chance(0.4))
      y = Math.max(0, Math.min(CRACK_HEIGHT - 2, y + (rng.chance(0.5) ? 1 : -1)));
  }
  const fork = line[Math.floor(line.length / 2)];
  if (fork) {
    const up = fork[1] >= 2 ? -1 : 1;
    for (let i = 1; i <= 2; i++) line.push([fork[0] + i, fork[1] + up * i]);
  }
  for (const [px, py] of line) setPixel(c, px, py + 1, CRACK_EDGE);
  for (const [px, py] of line) setPixel(c, px, py, CRACK);
  return c;
}

/** Spots in the oval, more of them near the middle (the same spots for every amount). */
function spots(rng: Rng, count: number): [number, number][] {
  return Array.from({ length: count }, () => {
    const angle = rng.range(0, Math.PI * 2);
    // (Squared: crowded towards the trunk, thinning out at the edge.)
    const reach = Math.sqrt(rng.next()) * (rng.chance(0.6) ? 0.7 : 1);
    return [
      Math.round(FALLEN_WIDTH / 2 + Math.cos(angle) * reach * (FALLEN_WIDTH / 2 - 1)),
      Math.round(FALLEN_HEIGHT / 2 + Math.sin(angle) * reach * (FALLEN_HEIGHT / 2 - 1)),
    ];
  });
}

function fallen(
  key: string,
  paint: (c: PixelCanvas, x: number, y: number, rng: Rng) => void,
): SpriteSource[] {
  const rng = rngFor(key);
  const all = spots(rng, PER_LEVEL * FALLEN_LEVELS);
  const looks = all.map(() => rng.next());
  return Array.from({ length: FALLEN_LEVELS }, (_, i) => {
    const c = createPixelCanvas(FALLEN_WIDTH, FALLEN_HEIGHT);
    // (Each bit looks the same in every amount: its own rng from the same draw.)
    all.slice(0, PER_LEVEL * (i + 1)).forEach(([x, y], n) => {
      paint(c, x, y, createRng(Math.floor((looks[n] ?? 0) * 0xffffffff)));
    });
    return { key: `${key}_${String(i + 1)}`, frames: [c] };
  });
}

/** A petal: one or two pixels of pink. */
function petal(c: PixelCanvas, x: number, y: number, rng: Rng): void {
  const colour = PETALS[rng.int(0, PETALS.length - 1)] ?? PETALS[0];
  if (!colour) return;
  setPixel(c, x, y, colour);
  if (rng.chance(0.4)) setPixel(c, x + 1, y, colour);
}

/** A leaf: two pixels side by side, lit and shaded (some the other way round). */
function leaf(tone: AutumnTone): (c: PixelCanvas, x: number, y: number, rng: Rng) => void {
  const [light, dark] = LEAVES[tone];
  return (c, x, y, rng) => {
    const flip = rng.chance(0.5);
    setPixel(c, x, y, flip ? dark : light);
    setPixel(c, x + 1, y, flip ? light : dark);
  };
}

export function paintSeasonGroundSprites(): SpriteSource[] {
  return [
    ...ICE_CRACK_KEYS.map((key) => ({ key, frames: [iceCrack(rngFor(key))] })),
    ...fallen('petals', petal),
    ...(['orange', 'red', 'gold'] as const).flatMap((tone) => fallen(`leaves_${tone}`, leaf(tone))),
  ];
}
