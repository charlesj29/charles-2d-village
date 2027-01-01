// The rooms' fireplaces: rounded river stones, a dark arched mouth with a crackling fire, and a thick
// oak beam for a mantel. The flames glow at night (paintLights finds them by the fire's colours).
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  hexToRgba,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';
import { fillEllipse, fillShape, insideEllipse } from './paint';
import { PALETTE } from './palette';
import { dab, INSIDE, ROOM, rngFor, vessel } from './roomTones';
import { board, rimAround } from './timber';

/** Frames in the fireplace's flame loop. */
export const FIRE_FRAME_COUNT = 4;

/** Per frame: how tall each tongue of flame reaches, and a spark above it (or none). */
const FLAME_FRAMES: readonly {
  readonly heights: readonly [left: number, middle: number, right: number];
  readonly spark: readonly [x: number, y: number] | null;
}[] = [
  { heights: [4, 7, 5], spark: [14, 26] },
  { heights: [5, 6, 4], spark: null },
  { heights: [3, 8, 5], spark: [18, 25] },
  { heights: [5, 7, 3], spark: [15, 24] },
];

const STONE = ROOM.hearth;
const WARM_STONE = hexToRgba('#a89a8c');

/** A river stone with rounded corners, lit from the top-left. */
function stone(c: PixelCanvas, x: number, y: number, w: number, h: number, warm: boolean): void {
  fillRect(c, x, y, w, h, warm ? WARM_STONE : STONE.base);
  fillRect(c, x, y, w - 1, 1, STONE.light);
  fillRect(c, x, y, 1, h - 1, STONE.light);
  fillRect(c, x + 1, y + h - 1, w - 1, 1, STONE.dark);
  fillRect(c, x + w - 1, y + 1, 1, h - 1, STONE.dark);
  setPixel(c, x + 1, y, STONE.highlight);
  const corners = [x, x + w - 1].flatMap((cx) => [y, y + h - 1].map((cy) => [cx, cy] as const));
  dab(c, corners, STONE.outline);
}

/** Rows of stones filling a block. */
export function stonework(
  c: PixelCanvas,
  left: number,
  top: number,
  right: number,
  bottom: number,
): void {
  const rng = rngFor(`hearth${String(right)}`);
  for (let y = top; y <= bottom; y += 5) {
    let x = left;
    while (x <= right) {
      const wanted = rng.int(4, 7);
      const room = right - x + 1;
      const width = room - wanted < 3 ? room : wanted;
      stone(c, x, y, width, Math.min(5, bottom - y + 1), rng.chance(0.3));
      x += width;
    }
  }
}

interface Mouth {
  readonly cx: number;
  readonly half: number;
  readonly springsAt: number;
  readonly floor: number;
}

/** The arched mouth, ringed by a course of pale stones. */
function mouth(c: PixelCanvas, { cx, half, springsAt, floor }: Mouth): void {
  const inside = (x: number, y: number, grow: number): boolean =>
    y <= floor &&
    (insideEllipse(x, y, cx, springsAt, half + grow, half + grow) ||
      (y >= springsAt && Math.abs(x + 0.5 - cx) <= half + grow));
  fillShape(c, (x, y) => inside(x, y, 2), STONE.light);
  for (let y = springsAt - half; y <= floor; y += 4) {
    for (let x = 0; x < c.width; x++) {
      if (inside(x, y, 2) && !inside(x, y, 0.4)) setPixel(c, x, y, STONE.dark);
    }
  }
  fillShape(c, (x, y) => inside(x, y, 0.4), hexToRgba('#3a2622'));
  fillShape(c, (x, y) => inside(x, y, -0.8) && y > springsAt - half + 1, INSIDE.soot);
}

/** The oak beam, on two brackets, with its shade on the stones below. */
export function mantel(c: PixelCanvas, y: number, height: number): void {
  const wide = c.width - 2;
  board(c, 1, y, wide, height, ROOM.oak, rngFor(`mantel${String(wide)}`));
  fillRect(c, 1, y + height, wide, 1, ROOM.oak.outline);
  for (const x of [3, c.width - 5]) {
    fillRect(c, x, y + height, 2, 3, ROOM.oak.dark);
    setPixel(c, x, y + height, ROOM.oak.base);
  }
}

/** 32×40 over 2×1: the cottage's fireplace, a candle, a clock and a blue jug on its mantel. */
function fireplace(frame: number): PixelCanvas {
  const c = createPixelCanvas(32, 40);
  stonework(c, 2, 10, 29, 38);
  mouth(c, { cx: 16, half: 7, springsAt: 25, floor: 38 });
  const fire = PALETTE.fire;
  const flames = FLAME_FRAMES[frame % FLAME_FRAMES.length];
  // A glowing bed, then three tongues of flame that rise and fall frame by frame.
  fillShape(c, (x, y) => insideEllipse(x, y, 16, 36, 6, 3) && y <= 38, fire.deep);
  flames?.heights.forEach((height, i) => {
    const cx = 12 + i * 4;
    fillShape(c, (x, y) => insideEllipse(x, y, cx, 37 - height / 2, 2, height / 2 + 1), fire.deep);
    fillShape(c, (x, y) => insideEllipse(x, y, cx, 37 - height / 3, 1, height / 3 + 1), fire.mid);
  });
  fillEllipse(c, 16, 36, 2, 2, fire.bright);
  if (flames?.spark) setPixel(c, flames.spark[0], flames.spark[1], fire.bright);
  // Two logs laid across.
  fillRect(c, 10, 37, 12, 2, ROOM.walnut.dark);
  fillRect(c, 11, 37, 10, 1, ROOM.walnut.light);
  dab(c, [[10, 37], [21, 38]], PALETTE.heartwood.base); // prettier-ignore
  mantel(c, 5, 4);
  fillRect(c, 5, 1, 2, 4, ROOM.linen.light);
  setPixel(c, 6, 3, ROOM.linen.dark);
  setPixel(c, 5, 0, fire.bright);
  fillShape(c, (x, y) => insideEllipse(x, y, 16, 3.5, 3.2, 3) && y < 5, ROOM.walnut.base);
  fillRect(c, 15, 2, 3, 2, ROOM.linen.light);
  setPixel(c, 16, 2, ROOM.walnut.outline);
  vessel(c, 24, 2, 3, 3, ROOM.glaze);
  setPixel(c, 27, 3, ROOM.glaze.dark);
  rimAround(c);
  return c;
}

/** 16×30 over 1×1: the studio's narrow fireplace, the same stones and a small fire. */
function fireplaceSmall(frame: number): PixelCanvas {
  const c = createPixelCanvas(16, 30);
  stonework(c, 1, 7, 14, 28);
  mouth(c, { cx: 8, half: 4, springsAt: 20, floor: 28 });
  const fire = PALETTE.fire;
  const flames = FLAME_FRAMES[frame % FLAME_FRAMES.length];
  // The same flicker as the cottage's fire, at about half the size: two tongues.
  fillShape(c, (x, y) => insideEllipse(x, y, 8, 27, 3, 2) && y <= 28, fire.deep);
  [flames?.heights[0] ?? 4, flames?.heights[1] ?? 6].forEach((height, i) => {
    const h = Math.max(2, Math.round(height * 0.6));
    const cx = 6 + i * 4;
    fillShape(c, (x, y) => insideEllipse(x, y, cx, 28 - h / 2, 1.5, h / 2 + 0.5), fire.deep);
    fillShape(c, (x, y) => insideEllipse(x, y, cx, 28 - h / 3, 0.6, h / 3 + 0.5), fire.mid);
  });
  setPixel(c, 8, 27, fire.bright);
  if (flames?.spark) setPixel(c, 7 + (flames.spark[0] % 3), 20, fire.bright);
  fillRect(c, 5, 28, 6, 1, ROOM.walnut.base); // a log
  mantel(c, 3, 3);
  vessel(c, 10, 0, 3, 3, ROOM.clay);
  rimAround(c);
  return c;
}

export function paintHearthSprites(): SpriteSource[] {
  const strip = (paint: (frame: number) => PixelCanvas): PixelCanvas[] =>
    Array.from({ length: FIRE_FRAME_COUNT }, (_, frame) => paint(frame));
  return [
    { key: 'fireplace', frames: strip(fireplace) },
    { key: 'fireplace_small', frames: strip(fireplaceSmall) },
  ];
}
