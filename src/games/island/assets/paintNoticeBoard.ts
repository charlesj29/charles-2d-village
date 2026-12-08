// The village notice board (core/world/noticeBoard.ts has its measures): a cork board in a wooden
// frame on two posts, under a little shingled roof, with notices pinned up: a cream sheet, a
// yellow one with a fish drawn on (what's biting), a pale blue one with a boat, a small one with
// a star (the festival). Lit from the top left; in winter snow settles on its roof
// (paintObjectSnow.ts).
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';
import { NOTICE_BOARD_SPRITE } from '../core/world/noticeBoard';
import { stamp } from './paint';
import { PALETTE } from './palette';

const POST = PALETTE.bark;
const FRAME = PALETTE.dock;
const SHINGLE = PALETTE.bark;
const CORK = PALETTE.cork;
const PAPER = PALETTE.paper;
const YELLOW = PALETTE.gold;
const BLUE = PALETTE.shallowSea;

/** A sheet of paper with lines of writing, pinned at the top. */
function notice(
  k: PixelCanvas,
  x: number,
  y: number,
  width: number,
  height: number,
  sheet: { readonly base: (typeof PAPER)['base']; readonly line: (typeof PAPER)['line'] },
  pin: (typeof PAPER)['seal'],
): void {
  fillRect(k, x, y, width, height, sheet.base);
  fillRect(k, x + 1, y + height, width, 1, CORK.dark);
  fillRect(k, x + width, y + 1, 1, height, CORK.dark);
  for (let row = y + 3; row < y + height - 1; row += 2) {
    fillRect(k, x + 1, row, Math.max(1, width - 2 - ((row * 3) % 3)), 1, sheet.line);
  }
  setPixel(k, x + Math.floor(width / 2), y, pin);
}

function paintBoard(): PixelCanvas {
  const { width, height } = NOTICE_BOARD_SPRITE;
  const k = createPixelCanvas(width, height);
  const boardTop = 9;
  const boardBottom = 23;
  // The posts, down to the ground.
  for (const x of [4, 26]) {
    fillRect(k, x, boardTop, 3, height - boardTop, POST.outline);
    fillRect(k, x + 1, boardTop, 1, height - boardTop - 1, POST.light);
    fillRect(k, x + 2, boardTop, 1, height - boardTop - 1, POST.base);
  }
  // The frame and the cork inside it.
  fillRect(k, 1, boardTop, 30, boardBottom - boardTop + 1, FRAME.outline);
  fillRect(k, 2, boardTop + 1, 28, boardBottom - boardTop - 1, FRAME.base);
  fillRect(k, 2, boardTop + 1, 28, 1, FRAME.light);
  fillRect(k, 3, boardTop + 2, 26, boardBottom - boardTop - 3, CORK.base);
  for (const [x, y] of [
    [5, 14],
    [12, 20],
    [21, 13],
    [26, 19],
    [9, 12],
  ] as const) {
    setPixel(k, x, y, CORK.dark);
  }
  fillRect(k, 3, boardTop + 2, 26, 1, CORK.light);
  // The notices.
  notice(k, 4, 12, 7, 9, PAPER, PAPER.seal);
  notice(k, 13, 12, 7, 6, { base: YELLOW.highlight, line: YELLOW.light }, BLUE.dark);
  stamp(k, 14, 15, ['.oo.o', 'ooooo', '.oo.o'], { o: BLUE.dark });
  notice(k, 21, 11, 7, 7, { base: BLUE.highlight, line: BLUE.light }, PAPER.seal);
  stamp(k, 22, 14, ['..o..', 'ooooo', '.ooo.'], { o: FRAME.dark });
  notice(k, 14, 19, 5, 2, PAPER, YELLOW.base);
  setPixel(k, 23, 20, YELLOW.base);
  stamp(k, 22, 19, ['.o.', 'ooo', '.o.'], { o: YELLOW.base });
  // The little roof: shingles in rows, overhanging the frame, lit along its front edge.
  for (let y = 2; y <= 8; y++) {
    const inset = Math.max(0, 4 - (y - 2));
    const left = inset;
    const right = width - 1 - inset;
    for (let x = left; x <= right; x++) {
      const edge = x === left || x === right || y === 2;
      const course = (y - 2) % 3 === 2;
      const seam = (x + (Math.floor((y - 2) / 3) % 2) * 2) % 4 === 0;
      const colour = edge
        ? SHINGLE.outline
        : course || seam
          ? SHINGLE.dark
          : x < width / 3
            ? SHINGLE.light
            : SHINGLE.base;
      setPixel(k, x, y, colour);
    }
  }
  fillRect(k, 0, 8, width, 1, SHINGLE.outline);
  fillRect(k, 1, 7, width - 2, 1, SHINGLE.highlight);
  return k;
}

export function paintNoticeBoardSprites(): SpriteSource[] {
  return [{ key: 'notice_board', frames: [paintBoard()] }];
}
