// The Developer's Studio's portfolio pieces. Standing pieces rise above their
// footprint like the cottage furniture; wall pieces (phones, timeline,
// certificates) are drawn on the back wall with clear pixels at the bottom so
// the wainscot shows below them. (Its two tall cases are in paintBookcases.ts.)
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  hexToRgba,
  setPixel,
  type PixelCanvas,
  type Rgba,
} from '@/shared/render/pixelCanvas';
import { stamp } from './paint';
import { PALETTE } from './palette';
import { lit, ROOM, rngFor, vessel } from './roomTones';
import { board, rimAround, upright } from './timber';

const O = PALETTE.wall.outline;

/** An oak desk (32 wide), its top `top` px from the sprite's top: two drawers and square legs. */
function deskBase(c: PixelCanvas, top: number, name: string): void {
  const rng = rngFor(name);
  const oak = ROOM.oak;
  const foot = c.height - 1;
  for (const x of [2, 27]) upright(c, x, top + 9, 3, foot - top - 9, oak, rng);
  board(c, 1, top + 1, 30, 4, oak, rng);
  fillRect(c, 1, top + 5, 30, 1, oak.highlight);
  fillRect(c, 1, top + 6, 30, 1, oak.outline);
  // The drawers under the top, each with a brass knob.
  fillRect(c, 2, top + 7, 28, 4, oak.base);
  fillRect(c, 2, top + 10, 28, 1, oak.dark);
  for (const x of [15, 16]) fillRect(c, x, top + 7, 1, 4, x === 15 ? oak.outline : oak.light);
  for (const x of [8, 23]) {
    setPixel(c, x, top + 8, PALETTE.gold.light);
    setPixel(c, x, top + 9, PALETTE.gold.dark);
  }
}

/** 32×28 over 2×1: a desk with an open laptop (code and an app on screen), a mug and a notebook. */
function deskLaptop(): PixelCanvas {
  const c = createPixelCanvas(32, 28);
  deskBase(c, 12, 'desk');
  const s = PALETTE.screen;
  fillRect(c, 8, 1, 15, 11, ROOM.iron.light); // the lid
  fillRect(c, 9, 2, 13, 9, s.dark);
  const [mint, pink, sand] = ['#7fd8b0', '#f08a9c', '#f2cf7a'].map((hex) => hexToRgba(hex));
  // Lines of code on the left, the app they make on the right.
  [
    [10, 3, 4, s.glow],
    [11, 5, 3, mint],
    [11, 6, 4, pink],
    [12, 7, 2, sand],
    [10, 9, 3, s.glow],
  ].forEach(([x, y, width, colour]) => {
    fillRect(c, x as number, y as number, width as number, 1, colour as Rgba);
  });
  fillRect(c, 16, 3, 5, 7, PALETTE.paper.base);
  fillRect(c, 16, 3, 5, 2, PALETTE.teal.light);
  for (const y of [6, 8]) fillRect(c, 17, y, 3, 1, PALETTE.paper.line);
  fillRect(c, 7, 12, 17, 2, ROOM.iron.highlight); // the keyboard
  for (let x = 8; x < 23; x += 2) setPixel(c, x, 12, ROOM.iron.base);
  fillRect(c, 7, 14, 17, 1, ROOM.iron.base);
  // A mug of coffee, and a notebook with a pencil on it.
  vessel(c, 26, 9, 4, 4, ROOM.clay);
  fillRect(c, 27, 9, 2, 1, ROOM.walnut.outline);
  setPixel(c, 30, 11, ROOM.clay.dark);
  fillRect(c, 2, 12, 4, 4, hexToRgba('#3f6f8f'));
  fillRect(c, 2, 12, 4, 1, hexToRgba('#6fa0bd'));
  fillRect(c, 3, 14, 3, 1, PALETTE.gold.light);
  rimAround(c);
  return c;
}

const PHONE = { width: 7, height: 10 } as const;
/** The screen inside a phone, relative to its top-left. */
const SCREEN = { x: 1, y: 2, width: 5, height: 6 } as const;
/** Where the shelf's top is, and how far apart the phones stand (one per tile). */
const SHELF_TOP = 25;
const PHONE_SLOT = 16;

/** An app on a phone screen: a coloured header, two cards and a tab bar. */
function appScreen(c: PixelCanvas, x: number, y: number, brand: Rgba): void {
  const { width, height } = SCREEN;
  fillRect(c, x, y, width, height, PALETTE.paper.base);
  fillRect(c, x, y, width, 2, brand); // header
  fillRect(c, x + 1, y, 2, 1, PALETTE.paper.base); // a title in the header
  for (const top of [y + 2, y + 3]) {
    fillRect(c, x + 1, top, width - 2, 1, PALETTE.paper.line); // cards
    setPixel(c, x + 1, top, brand);
  }
  fillRect(c, x, y + height - 1, width, 1, PALETTE.paper.line); // tab bar
  setPixel(c, x + 2, y + height - 1, brand);
}

/** This island on a phone: sea, a sandy shore and a green island with a red roof. */
function islandScreen(c: PixelCanvas, x: number, y: number): void {
  const { width, height } = SCREEN;
  fillRect(c, x, y, width, height, PALETTE.shallowSea.base);
  fillRect(c, x + 1, y + 1, width - 2, height - 2, PALETTE.sand.base);
  fillRect(c, x + 1, y + 2, width - 2, height - 4, PALETTE.grass.base);
  setPixel(c, x + 2, y + 2, PALETTE.roof.base);
  setPixel(c, x + 3, y + 3, PALETTE.oak.dark);
  setPixel(c, x, y, PALETTE.foam.bright);
}

/** A smartphone standing on the shelf: rounded body, camera dot, screen, home bar. */
function phone(
  c: PixelCanvas,
  x: number,
  y: number,
  paint: (sx: number, sy: number) => void,
): void {
  const { width, height } = PHONE;
  fillRect(c, x + 1, y, width - 2, height, O);
  fillRect(c, x, y + 1, width, height - 2, O);
  fillRect(c, x + 1, y + 1, width - 2, height - 2, PALETTE.screen.body);
  paint(x + SCREEN.x, y + SCREEN.y);
  setPixel(c, x + Math.floor(width / 2), y + 1, PALETTE.screen.dark); // camera dot
  fillRect(c, x + Math.floor(width / 2) - 1, y + height - 2, 2, 1, PALETTE.screen.base); // home bar
}

/** 96×32 over 6×1 (wall): six phones on a display shelf, one per project (each opens it). */
function phoneWall(): PixelCanvas {
  const c = createPixelCanvas(96, 32);
  // In the order of the projects panel: Tokoplas, Poly, Seller, Driver, klikUMKM, this island.
  const brands = [
    PALETTE.terracotta.light,
    PALETTE.slate.dark,
    PALETTE.teal.light,
    PALETTE.fire.mid,
    PALETTE.moss.light,
  ];
  // Each phone stands in the middle of its tile (the tile that opens its project).
  const left = (i: number): number => i * PHONE_SLOT + (PHONE_SLOT - PHONE.width) / 2;
  const top = SHELF_TOP - PHONE.height;
  brands.forEach((brand, i) => phone(c, left(i), top, (sx, sy) => appScreen(c, sx, sy, brand)));
  phone(c, left(brands.length), top, (sx, sy) => islandScreen(c, sx, sy));
  // The oak shelf they stand on, with a bracket under each end.
  board(c, 0, SHELF_TOP, 96, 3, ROOM.oak, rngFor('phones'));
  fillRect(c, 0, SHELF_TOP + 3, 96, 1, ROOM.oak.outline);
  for (const x of [6, 88]) {
    fillRect(c, x, SHELF_TOP + 3, 2, 3, ROOM.oak.dark);
    setPixel(c, x, SHELF_TOP + 6, ROOM.oak.outline);
  }
  return c;
}

/** 48×32 over 3×1 (wall): a cork board in an oak frame, cards pinned along a red string. */
function timelineBoard(): PixelCanvas {
  const c = createPixelCanvas(48, 32);
  const rng = rngFor('timeline');
  const cork = PALETTE.cork;
  fillRect(c, 4, 6, 40, 16, cork.base);
  for (let i = 0; i < 70; i++) {
    setPixel(c, rng.int(4, 43), rng.int(6, 21), rng.chance(0.5) ? cork.dark : cork.light);
  }
  fillRect(c, 4, 6, 40, 1, cork.dark); // the frame's shade
  fillRect(c, 4, 6, 1, 16, cork.dark);
  board(c, 2, 4, 44, 2, ROOM.oak, rng);
  board(c, 2, 22, 44, 2, ROOM.oak, rng);
  upright(c, 2, 5, 2, 18, ROOM.oak, rng);
  upright(c, 44, 5, 2, 18, ROOM.oak, rng);
  const marks = ['#4f7fa8', '#5f9a5a', '#d8a03c', '#c8564e'].map((hex) => hexToRgba(hex));
  [5, 15, 25, 35].forEach((x, i) => {
    const y = i % 2 === 0 ? 7 : 14;
    fillRect(c, x + 1, y + 1, 8, 7, cork.dark); // its shade on the cork
    fillRect(c, x, y, 8, 7, PALETTE.paper.base);
    fillRect(c, x, y + 6, 8, 1, PALETTE.paper.line);
    fillRect(c, x + 1, y + 2, 3, 3, marks[i] ?? PALETTE.paper.seal); // a little picture
    fillRect(c, x + 5, y + 2, 2, 1, PALETTE.paper.line);
    fillRect(c, x + 5, y + 4, 2, 1, PALETTE.paper.line);
  });
  // The string, sagging from pin to pin.
  const pins = [[9, 7], [19, 14], [29, 7], [39, 14]] as const; // prettier-ignore
  pins.slice(1).forEach(([x2, y2], i) => {
    const [x1, y1] = pins[i] ?? [x2, y2];
    for (let x = x1; x <= x2; x++) {
      const t = (x - x1) / (x2 - x1);
      setPixel(c, x, Math.round(y1 + (y2 - y1) * t + Math.sin(t * Math.PI)), PALETTE.paper.seal);
    }
  });
  for (const [x, y] of pins) {
    fillRect(c, x - 1, y - 1, 2, 2, PALETTE.paper.seal);
    setPixel(c, x - 1, y - 1, hexToRgba('#f08a80'));
  }
  rimAround(c);
  return c;
}

/** One framed certificate (13×17), top-left at x, y: a gilt frame, a mount, a ribboned seal. */
function certificate(c: PixelCanvas, x: number, y: number): void {
  const g = PALETTE.gold;
  fillRect(c, x, y, 13, 17, g.base);
  fillRect(c, x, y, 13, 1, g.highlight);
  fillRect(c, x, y, 1, 17, g.light);
  fillRect(c, x + 12, y + 1, 1, 16, g.dark);
  fillRect(c, x, y + 16, 13, 1, g.dark);
  fillRect(c, x + 1, y + 1, 11, 15, g.dark);
  fillRect(c, x + 2, y + 2, 9, 13, PALETTE.paper.base);
  fillRect(c, x + 4, y + 4, 5, 1, ROOM.glaze.dark); // the title
  for (const [dy, width] of [[6, 7], [8, 7], [10, 4]] as const) {
    fillRect(c, x + 3, y + dy, width, 1, PALETTE.paper.line);
  } // prettier-ignore
  fillRect(c, x + 7, y + 10, 3, 3, PALETTE.paper.seal);
  setPixel(c, x + 7, y + 10, hexToRgba('#f08a80'));
  setPixel(c, x + 7, y + 13, hexToRgba('#8f2c30'));
  setPixel(c, x + 9, y + 13, hexToRgba('#8f2c30'));
}

/** 32×32 over 2×1 (wall): two framed certificates. */
function certificates(): PixelCanvas {
  const c = createPixelCanvas(32, 32);
  certificate(c, 2, 5);
  certificate(c, 17, 5);
  rimAround(c);
  return c;
}

/** 32×28 over 2×1: the post desk: a red telephone, a rack of letters and one ready to send. */
function postDesk(): PixelCanvas {
  const c = createPixelCanvas(32, 28);
  deskBase(c, 12, 'post');
  const red = { d: hexToRgba('#8c2f38'), b: hexToRgba('#c04a4a'), l: hexToRgba('#e0786c') };
  stamp(c, 3, 4, ['.lllllllll.', 'llbbbbbbbbd', 'bd..bbb..dd', '...lbbbd...', '..lbwwwbd..', '..lbwkwbd..', '.lbbwwwbbd.', '.bbbbbbbbd.', '.ddddddddd.'], {
    ...red,
    w: PALETTE.paper.base,
    k: ROOM.walnut.outline,
  }); // prettier-ignore
  // The rack, letters of three colours standing in it.
  [ROOM.linen.light, hexToRgba('#a9c4dc'), hexToRgba('#f0d9a8')].forEach((paper, i) => {
    fillRect(c, 18 + i * 2, 4 + i, 9, 7, paper);
    fillRect(c, 18 + i * 2, 4 + i, 9, 1, lit(paper, 0.86));
    setPixel(c, 25 + i * 2, 5 + i, PALETTE.paper.seal); // its stamp
  });
  board(c, 17, 9, 14, 4, ROOM.walnut, rngFor('rack'));
  fillRect(c, 17, 14, 7, 4, ROOM.linen.light);
  fillRect(c, 17, 17, 7, 1, ROOM.linen.dark);
  fillRect(c, 18, 16, 4, 1, ROOM.linen.dark); // the address, and a stamp
  setPixel(c, 22, 15, PALETTE.paper.seal);
  rimAround(c);
  return c;
}

export function paintStudioFurnitureSprites(): SpriteSource[] {
  return [
    { key: 'desk_laptop', frames: [deskLaptop()] },
    { key: 'phone_wall', frames: [phoneWall()] },
    { key: 'timeline_board', frames: [timelineBoard()] },
    { key: 'certificates', frames: [certificates()] },
    { key: 'post_desk', frames: [postDesk()] },
  ];
}
