// The little cottage (16×16 pixel art) shared by the tab icon and the loading screen, dressed for
// the season the island opens in: snow on the roof and the ground in winter, blossom in the window
// box and the grass in spring, fallen leaves and a pumpkin in autumn. The icon has its chimney
// smoke drawn in; the loading screen leaves it out (it animates soft puffs instead) and lights
// the window, as if someone inside has just put the kettle on.
import type { CalendarSeason } from '@/shared/engine/calendar';

export type CottageUse = 'icon' | 'loading';

export const COTTAGE_SIZE = 16;

// prettier-ignore
const SUMMER = [
  '...........ss...',
  '..........ss....',
  '...........s....',
  '..........oo....',
  '.....oooooco....',
  '....oRRRRRcRo...',
  '...orrrrrrrrro..',
  '..orrrrrrrrrrro.',
  '.ooooooooooooooo',
  '..oyyyyyyyyyyo..',
  '..oyLLyyyyddyo..',
  '..oyLLyyyyddyo..',
  '..oyyyyyyyddyo..',
  '..oooooooooooo..',
  '.gggggggggggggg.',
  '................',
] as const;

/** Each season's pixels over summer's: [x, y, letter]. */
type Changes = readonly (readonly [number, number, string])[];

const row = (y: number, from: number, letters: string): Changes =>
  [...letters].map((letter, i) => [from + i, y, letter] as const);

const SEASON_CHANGES: Readonly<Record<CalendarSeason, Changes>> = {
  summer: [],
  winter: [
    // Snow along the ridge, drifts lower down.
    ...row(5, 5, 'WWWWW'),
    [11, 5, 'W'],
    ...row(6, 4, 'WWrrWWWrW'),
    // Deep snow on the ground, its shaded edge below.
    ...row(14, 1, 'WWWWWWWWWWWWWW'),
    ...row(15, 2, 'SSSSSSSSSSSS'),
  ],
  spring: [
    // A window box in bloom, and flowers in the grass.
    ...row(12, 4, 'pP'),
    [3, 14, 'p'],
    [6, 14, 'P'],
    [9, 14, 'w'],
    [12, 14, 'p'],
  ],
  autumn: [
    // The grass gone gold under fallen leaves, a pumpkin by the door.
    ...row(14, 1, 'GaGGAGGaGAGGaG'),
    [14, 12, 'k'],
    ...row(13, 14, 'KK'),
  ],
};

const COLOURS: Readonly<Record<string, string>> = {
  o: '#3a2416', // outline
  r: '#c24a36', // roof
  R: '#dc6a4e', // roof, sunlit top
  c: '#8c8c94', // chimney
  y: '#f3e3c0', // walls
  d: '#7a4a28', // door
  g: '#6aa84f', // grass
  s: '#a9a6a0', // smoke
  W: '#f4f8fc', // snow
  S: '#c8d4e0', // snow in shadow
  p: '#f6b4c8', // blossom
  P: '#e48aa8', // blossom, deeper
  w: '#fdf6f0', // a daisy
  G: '#b2a548', // autumn grass
  a: '#ec8a30', // a fallen leaf
  A: '#c2522a', // a red leaf
  K: '#e8801e', // pumpkin
  k: '#4f7a2a', // its stem
};

/** The window: daytime sky in the icon, warm lamplight on the loading screen. */
const WINDOW: Readonly<Record<CottageUse, string>> = { icon: '#8ec6e8', loading: '#ffd27a' };

/** The cottage's rows for a season (letters; '.' is empty). */
export function cottageRows(season: CalendarSeason, use: CottageUse): readonly string[] {
  const grid = SUMMER.map((line) => [...(use === 'icon' ? line : line.replaceAll('s', '.'))]);
  for (const [x, y, letter] of SEASON_CHANGES[season]) {
    const line = grid[y];
    if (line) line[x] = letter;
  }
  return grid.map((line) => line.join(''));
}

/** The colour of a letter, or null where the cottage is empty. */
export function cottageColour(letter: string, use: CottageUse): string | null {
  if (letter === 'L') return WINDOW[use];
  return COLOURS[letter] ?? null;
}

/** One run of same-coloured pixels on a row (one rect each keeps the SVG small). */
export interface CottageRun {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly letter: string;
  readonly colour: string;
}

export function cottageRuns(season: CalendarSeason, use: CottageUse): CottageRun[] {
  const runs: CottageRun[] = [];
  cottageRows(season, use).forEach((line, y) => {
    let x = 0;
    while (x < line.length) {
      const letter = line[x] ?? '.';
      let end = x;
      while (end + 1 < line.length && line[end + 1] === letter) end++;
      const colour = cottageColour(letter, use);
      if (colour) runs.push({ x, y, width: end - x + 1, letter, colour });
      x = end + 1;
    }
  });
  return runs;
}

/** The tab icon as SVG markup. */
export function cottageIconSvg(season: CalendarSeason): string {
  const rects = cottageRuns(season, 'icon')
    .map(
      (r) =>
        `<rect x="${String(r.x)}" y="${String(r.y)}" width="${String(r.width)}" height="1" fill="${r.colour}"/>`,
    )
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">${rects}</svg>`;
}
