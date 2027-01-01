// The dock's tiles, one for each way it can run: worn boards laid across it, no two quite alike, between
// driftwood posts standing in the water, a turn of rope round each. The tiles join end to end.
import { createRng, hashString } from '@/shared/engine/random';
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';
import { TILE_PX } from './paint';
import { PALETTE } from './palette';

const WOOD = PALETTE.dock;
/** Driftwood grey, so the posts stand out from the boards. */
const POST = PALETTE.weathered;
const ROPE = PALETTE.fence;
const BOARD_PX = 4;
/** The boards span these pixels across the dock. */
const ACROSS: { readonly from: number; readonly to: number } = { from: 3, to: 12 };

/** A post's round top, its shaft going down into the water, a rope round it; 3 wide, `tall` high. */
function post(c: PixelCanvas, x: number, y: number, tall: number): void {
  fillRect(c, x, y, 3, tall, POST.outline);
  fillRect(c, x, y, 3, 2, POST.highlight);
  setPixel(c, x + 2, y + 1, POST.base);
  fillRect(c, x, y + 2, 2, tall - 3, POST.base);
  fillRect(c, x, y + 2, 1, tall - 3, POST.light);
  fillRect(c, x, y + 3, 3, 1, ROPE.light);
  setPixel(c, x + 2, y + 3, ROPE.dark);
}

/** `runsAcross`: the dock runs east–west, so its boards stand up and down the screen. */
function dockTile(runsAcross: boolean): PixelCanvas {
  const c = createPixelCanvas(TILE_PX, TILE_PX);
  const rng = createRng(hashString('dock boards'));
  const put = (along: number, across: number, colour: (typeof WOOD)['base']): void =>
    runsAcross ? setPixel(c, along, across, colour) : setPixel(c, across, along, colour);
  const fresh = [WOOD.highlight, WOOD.light, WOOD.light] as const;
  const worn = [WOOD.light, WOOD.light, WOOD.base] as const;
  // The dark under the boards, showing past their ends.
  for (let along = 0; along < TILE_PX; along++) {
    for (const across of [ACROSS.from - 1, ACROSS.to + 1]) put(along, across, WOOD.outline);
  }
  for (let board = 0; board < TILE_PX / BOARD_PX; board++) {
    const faces = board % 3 === 1 ? worn : fresh;
    const { from, to } = ACROSS;
    for (let across = from; across <= to; across++) {
      faces.forEach((face, row) => put(board * BOARD_PX + row, across, face));
      // The gap between this board and the next, and the board's shaded end.
      put(
        board * BOARD_PX + BOARD_PX - 1,
        across,
        across === from || across === to ? WOOD.outline : WOOD.dark,
      );
      if (across === to) for (let row = 1; row < BOARD_PX - 1; row++) put(board * BOARD_PX + row, across, WOOD.dark); // prettier-ignore
    }
    // Grain, and a nail near each end.
    for (let i = 0; i < 2; i++) {
      const at = rng.int(ACROSS.from + 2, ACROSS.to - 4);
      for (let n = 0; n < rng.int(2, 3); n++) put(board * BOARD_PX + 1 + i, at + n, i ? WOOD.base : faces[0]); // prettier-ignore
    }
    for (const across of [ACROSS.from + 1, ACROSS.to - 1])
      put(board * BOARD_PX + 1, across, WOOD.dark);
  }
  if (runsAcross) {
    // The near post, and the top of the far one.
    post(c, 6, ACROSS.to - 2, 6);
    fillRect(c, 6, ACROSS.from - 3, 3, 2, POST.highlight);
    fillRect(c, 6, ACROSS.from - 1, 3, 1, POST.dark);
  } else {
    post(c, 0, 5, 7);
    post(c, TILE_PX - 3, 5, 7);
  }
  return c;
}

export function paintDockSprites(): SpriteSource[] {
  return [
    { key: 'tile_dock_v', frames: [dockTile(false)] },
    { key: 'tile_dock_h', frames: [dockTile(true)] },
  ];
}
