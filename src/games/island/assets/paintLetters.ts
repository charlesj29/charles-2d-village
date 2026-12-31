// Paints a character from rows of letters: known letters in their colours, then the outline (`o`)
// softly, each bit from the parts beside it (`characterColours.ts`).
import {
  createPixelCanvas,
  getPixel,
  isOpaqueAt,
  setPixel,
  type PixelCanvas,
  type Rgba,
} from '@/shared/render/pixelCanvas';
import { softOutline } from './characterColours';

export function paintLetters(
  rows: readonly string[],
  width: number,
  colourOf: (letter: string) => Rgba | null,
): PixelCanvas {
  const canvas = createPixelCanvas(width, rows.length);
  const outline: (readonly [number, number])[] = [];
  rows.forEach((row, y) => {
    [...row].forEach((letter, x) => {
      if (letter === '.') return;
      if (letter === 'o') {
        outline.push([x, y]);
        return;
      }
      const colour = colourOf(letter);
      if (!colour) throw new Error(`Unknown pixel "${letter}" at (${String(x)}, ${String(y)})`);
      setPixel(canvas, x, y, colour);
    });
  });
  const partAt = (x: number, y: number): Rgba | null =>
    x >= 0 && y >= 0 && x < canvas.width && y < canvas.height && isOpaqueAt(canvas, x, y)
      ? getPixel(canvas, x, y)
      : null;
  const soft = outline.map(([x, y]) => [x, y, softOutline(partAt, x, y)] as const);
  for (const [x, y, colour] of soft) setPixel(canvas, x, y, colour);
  return canvas;
}
