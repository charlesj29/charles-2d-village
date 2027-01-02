// What the windmill and the lighthouse share: round walls lit from the left, arched windows in wooden
// frames (their glass lights up at night, see paintLights.ts) and a boarded door in a ring of stones.
import { fillRect, setPixel, type PixelCanvas, type Rgba } from '@/shared/render/pixelCanvas';
import type { Tones } from './paintHouseTouches';
import { stamp } from './paint';
import type { HouseDoor } from './paintHouses';
import { PALETTE } from './palette';

const O = PALETTE.wall.outline;
const WOOD = PALETTE.dock;
const ROCK = PALETTE.rock;
const IRON = PALETTE.charcoal;

/**
 * One row of a round wall, `half` wide either side of `cx`: `tones` run from its lit edge round to its
 * shaded one, the steps between them broken up like brushed lime.
 */
export function roundRow(
  c: PixelCanvas,
  cx: number,
  y: number,
  half: number,
  tonesAt: (across: number) => readonly Rgba[],
  outline: Rgba = O,
): void {
  for (let x = cx - half; x < cx + half; x++) {
    const across = (x + 0.5 - (cx - half)) / (2 * half);
    const tones = tonesAt(across);
    const brushed = (((x * 5 + y * 3) % 4) - 1.5) * 0.018;
    const band = Math.floor((across + brushed) * (tones.length + 0.2));
    const tone = tones[Math.min(tones.length - 1, Math.max(0, band))] ?? outline;
    setPixel(c, x, y, x === cx - half || x === cx + half - 1 ? outline : tone);
  }
}

/** A small arched window in a wooden frame, on a stone sill: glass behind glazing bars, a glint in it. */
export function towerWindow(c: PixelCanvas, x: number, y: number): void {
  // prettier-ignore
  const rows = ['..oooo..', '.owwwwo.', 'owgbggdo', 'owgbggdo', 'owbbbbdo', 'owgbggdo', 'owgbggdo', 'llllllls', '.oooooo.'];
  stamp(c, x - 1, y - 1, rows, {
    o: O,
    w: WOOD.light,
    b: WOOD.base,
    d: WOOD.dark,
    g: PALETTE.cabin.glass,
    l: ROCK.highlight,
    s: ROCK.base,
  });
  setPixel(c, x + 1, y + 1, PALETTE.cabin.shine);
}

/** The boards of a `stoneDoor`, inside its ring of stones (for the door standing open). */
export const stoneDoorway = (cx: number, bottom: number): HouseDoor => ({
  x: cx,
  top: bottom - 16,
  bottom: bottom + 1,
  arch: { radius: 4.9, spring: bottom - 11 },
});

/** A door standing on `bottom`, 20 tall: arched boards on iron hinges, in a ring of stones, a step before it. */
export function stoneDoor(c: PixelCanvas, cx: number, bottom: number, boards: Tones): void {
  const top = bottom - 17;
  const spring = top + 6; // where the arch begins
  for (let y = top - 3; y <= bottom; y++) {
    for (let x = cx - 9; x < cx + 9; x++) {
      const dx = x + 0.5 - cx;
      const up = Math.min(0, y + 0.5 - spring);
      const out = Math.hypot(dx, up);
      if (out > 8.6) continue;
      // The ring's stones: wedges round the arch, blocks down the sides.
      const stone =
        up < 0
          ? Math.floor((Math.atan2(up, dx) / Math.PI) * -7)
          : Math.floor(y / 4) + (dx < 0 ? 0 : 1);
      const lit = dx < 0;
      if (out > 7.7) setPixel(c, x, y, ROCK.outline);
      else if (out > 5.6)
        setPixel(c, x, y, stone % 2 === 0 ? (lit ? ROCK.highlight : ROCK.light) : lit ? ROCK.light : ROCK.base); // prettier-ignore
      else if (out > 4.9) setPixel(c, x, y, O);
      else
        setPixel(c, x, y, (x - cx + 9) % 3 === 0 ? boards.dark : lit ? boards.light : boards.base);
    }
  }
  for (const y of [top + 7, bottom - 4]) {
    fillRect(c, cx - 4, y, 5, 1, IRON.dark);
    setPixel(c, cx - 3, y, IRON.highlight);
  }
  setPixel(c, cx + 3, top + 11, PALETTE.gold.light);
  fillRect(c, cx - 8, bottom + 1, 16, 3, ROCK.outline);
  fillRect(c, cx - 7, bottom + 1, 14, 1, ROCK.highlight);
  fillRect(c, cx - 7, bottom + 2, 14, 1, ROCK.base);
}
