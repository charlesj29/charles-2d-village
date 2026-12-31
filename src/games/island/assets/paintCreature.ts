// Turns a creature drawn in soft shapes (`softShapes.ts`) into a picture: every part is lit along its
// top-left edge and shaded along its bottom-right, so it looks round, and the outline takes a deeper
// shade of the fur, wool or feathers it goes round, like the villagers' (`characterColours.ts`).
import {
  createPixelCanvas,
  getPixel,
  hexToRgba,
  isOpaqueAt,
  setPixel,
  type PixelCanvas,
  type Rgba,
} from '@/shared/render/pixelCanvas';
import { mix, softOutline } from './characterColours';
import type { SoftGrid } from './softShapes';

const SUN = hexToRgba('#fff8e4');
const SHADE = hexToRgba('#4a3460');
/** A closed eye (`z`), whoever's it is. */
const LID = hexToRgba('#5a3c3c');
/** How much light an edge catches (from above, from the left) or loses (below, to the right). */
const EDGE = { above: 0.34, left: 0.14, below: 0.26, right: 0.13 } as const;

/** `details`: the letters painted as they are (eyes, noses, beaks). */
export function paintCreature(
  g: SoftGrid,
  colours: Readonly<Record<string, Rgba>>,
  details = 'ein',
): PixelCanvas {
  const canvas = createPixelCanvas(g.width, g.height);
  const bare = (x: number, y: number): boolean => '.o'.includes(g.cells[y]?.[x] ?? '.');
  const rim: (readonly [number, number])[] = [];
  g.cells.forEach((row, y) => {
    row.forEach((letter, x) => {
      if (letter === 'o') rim.push([x, y]);
      const colour = letter === 'z' ? LID : colours[letter];
      if (letter === '.' || letter === 'o' || !colour) return;
      const light =
        letter === 'z' || details.includes(letter)
          ? 0
          : (bare(x, y - 1) ? EDGE.above : 0) +
            (bare(x - 1, y) ? EDGE.left : 0) -
            (bare(x, y + 1) ? EDGE.below : 0) -
            (bare(x + 1, y) ? EDGE.right : 0);
      setPixel(canvas, x, y, mix(colour, light > 0 ? SUN : SHADE, Math.abs(light)));
    });
  });
  const partAt = (x: number, y: number): Rgba | null =>
    x >= 0 && y >= 0 && x < g.width && y < g.height && isOpaqueAt(canvas, x, y)
      ? getPixel(canvas, x, y)
      : null;
  const soft = rim.map(([x, y]) => [x, y, softOutline(partAt, x, y)] as const);
  for (const [x, y, colour] of soft) setPixel(canvas, x, y, colour);
  return canvas;
}

/** An eye as the villagers have them: dark (`e`) over a lighter iris (`i`). Shut, a little dash. */
export function eye(
  put: (x: number, y: number, letter: string) => void,
  x: number,
  y: number,
  shut = false,
  lidTowards = 1,
): void {
  if (shut) {
    put(x, y + 1, 'z');
    put(x + lidTowards, y + 1, 'z');
    return;
  }
  put(x, y, 'e');
  put(x, y + 1, 'i');
}
