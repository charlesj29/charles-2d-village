// Old Tom's windmill (core/world/windmill.ts has its measures): a whitewashed tower, tapering, on
// a stone footing, an arched door with flour sacks beside it, two small windows (their glass lights
// up at night, see paintLights.ts) and a thatched cap (it gathers snow in winter, see
// paintRoofSnow.ts). Lit from the top left. The sails are painted apart, one frame per step of a
// quarter turn, so render/WindmillSails can turn them.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  hexToRgba,
  setPixel,
  type PixelCanvas,
  type Rgba,
} from '@/shared/render/pixelCanvas';
import {
  WINDMILL_HUB_AT,
  WINDMILL_SAIL_FRAMES,
  WINDMILL_SAIL_REACH,
  WINDMILL_SAILS_SIZE,
  WINDMILL_SPRITE,
} from '../core/world/windmill';
import { stamp } from './paint';
import { PALETTE } from './palette';

const c = hexToRgba;
/** Whitewash over the stones (a warm white, like the cottage's plaster). */
const PLASTER = {
  outline: c('#6a5844'),
  dark: c('#d6c29a'),
  base: PALETTE.cottage.plaster,
  light: PALETTE.cottage.plasterLight,
  highlight: c('#fffaf0'),
};
/** The cap is roofing: only it is thatch-coloured, so only it gathers snow. */
const THATCH = PALETTE.thatch;
const STONE = PALETTE.cottage;
const WOOD = PALETTE.dock;
const SACK = PALETTE.fence;
const GLASS = PALETTE.cabin.glass;
const SHINE = PALETTE.cabin.shine;
const GOLD = PALETTE.gold;

/** Atlas keys of the sail frames (a quarter turn, in order). */
export const WINDMILL_SAIL_KEYS: readonly string[] = Array.from(
  { length: WINDMILL_SAIL_FRAMES },
  (_, i) => `windmill_sails_${String(i)}`,
);

interface Ramp {
  readonly outline: Rgba;
  readonly dark: Rgba;
  readonly base: Rgba;
  readonly light: Rgba;
  readonly highlight: Rgba;
}

/** A shaded row of a round, lit-from-the-left body from x left to right (outlined ends). */
function roundRow(k: PixelCanvas, y: number, left: number, right: number, ramp: Ramp): void {
  const w = Math.max(1, right - left);
  for (let x = left; x <= right; x++) {
    const f = (x - left) / w;
    const colour =
      x === left || x === right
        ? ramp.outline
        : f < 0.14
          ? ramp.highlight
          : f < 0.32
            ? ramp.light
            : f > 0.76
              ? ramp.dark
              : ramp.base;
    setPixel(k, x, y, colour);
  }
}

/** A small arched window: glass behind a cross of glazing bars, a glint in its top-left pane. */
function window(k: PixelCanvas, x: number, y: number): void {
  stamp(k, x, y, ['.oooo.', 'oggggo', 'oggggo', 'oooooo', 'oggggo', 'oggggo', 'oooooo', 'ssssss'], {
    o: PLASTER.outline,
    g: GLASS,
    s: STONE.stoneDark,
  });
  fillRect(k, x + 3, y + 1, 1, 5, PLASTER.outline);
  setPixel(k, x + 1, y + 1, SHINE);
}

function paintTower(): PixelCanvas {
  const { width, height } = WINDMILL_SPRITE;
  const k = createPixelCanvas(width, height);
  const cx = WINDMILL_HUB_AT.x;
  const footingBottom = height - 4;
  const footingTop = footingBottom - 8;
  const towerTop = 27;
  const capTop = 6;
  const eaves = towerTop + 1;

  // The tower: tapering, whitewashed, lit from the left.
  for (let y = towerTop; y < footingTop; y++) {
    const t = (y - towerTop) / (footingTop - towerTop);
    const half = Math.round(11 + 6 * t);
    roundRow(k, y, cx - half, cx + half - 1, PLASTER);
  }
  // A few stones showing through the whitewash.
  for (const [x, y] of [
    [cx - 9, 46],
    [cx + 8, 38],
    [cx - 6, 34],
    [cx + 11, 55],
  ] as const) {
    fillRect(k, x, y, 3, 1, PLASTER.dark);
  }
  // The stone footing, a little wider than the tower.
  for (let y = footingTop; y <= footingBottom; y++) {
    const left = cx - 19;
    const right = cx + 18;
    const row = y - footingTop;
    for (let x = left; x <= right; x++) {
      const mortar = row % 3 === 0 || (x + (Math.floor(row / 3) % 2) * 3) % 6 === 0;
      const edge = x === left || x === right || y === footingBottom;
      const lit = x < cx - 8;
      setPixel(
        k,
        x,
        y,
        edge ? STONE.stoneDark : mortar ? STONE.stone : lit ? STONE.stoneLight : STONE.stone,
      );
    }
  }
  fillRect(k, cx - 19, footingTop, 38, 1, STONE.stoneDark);
  // The door: arched, planked, an iron latch; a worn step before it.
  stamp(
    k,
    cx - 5,
    footingBottom - 15,
    [
      '...oooo...',
      '.oodddddo.',
      'oddbbbbddo',
      'odbbobbbdo',
      'odbbobbbdo',
      'odbbobbbdo',
      'odbbobbbdo',
      'odbbobbido',
      'odbbobbbdo',
      'odbbobbbdo',
      'odbbobbbdo',
      'odbbobbbdo',
      'odbbobbbdo',
      'odbbobbbdo',
      'odbbobbbdo',
      'oooooooooo',
    ],
    {
      o: PALETTE.cabin.doorDark,
      d: PALETTE.cabin.door,
      b: PALETTE.wall.dark,
      i: PALETTE.charcoal.light,
    },
  );
  fillRect(k, cx - 6, footingBottom + 1, 12, 3, STONE.stoneDark);
  fillRect(k, cx - 5, footingBottom + 1, 10, 1, STONE.stoneLight);
  fillRect(k, cx - 5, footingBottom + 2, 10, 1, STONE.stone);
  // Windows: one high up, one lower down to the right.
  window(k, cx - 3, 33);
  window(k, cx + 4, 47);
  // Flour sacks by the door, slumped against the footing.
  const sack = ['.oo.', 'ohlo', 'ollbo', 'olbbo', 'olbdo', '.ooo.'];
  const sackColours = {
    o: SACK.outline,
    h: SACK.highlight,
    l: SACK.light,
    b: SACK.base,
    d: SACK.dark,
  };
  stamp(k, cx + 8, footingBottom - 3, sack, sackColours);
  stamp(k, cx + 12, footingBottom - 2, sack.slice(1), sackColours);
  // The thatched cap: a rounded hood wider than the tower, courses of straw, a finial on top.
  for (let y = capTop; y <= eaves; y++) {
    const t = (y - capTop) / (eaves - capTop);
    const half = Math.max(2, Math.round(14 * Math.sqrt(1 - (1 - t) ** 2)));
    roundRow(k, y, cx - half, cx + half - 1, THATCH);
    if (y === capTop) fillRect(k, cx - half, y, half * 2, 1, THATCH.outline);
    // Straw: streaks down the courses, a lighter edge along each.
    for (let x = cx - half + 1; x < cx + half - 1; x++) {
      if ((y - capTop) % 5 === 4) setPixel(k, x, y, THATCH.dark);
      else if ((x * 3 + y) % 7 === 0) setPixel(k, x, y, THATCH.dark);
      else if ((y - capTop) % 5 === 0 && x < cx + half - 4) setPixel(k, x, y, THATCH.light);
    }
  }
  fillRect(k, cx - 14, eaves, 28, 1, THATCH.outline);
  fillRect(k, cx - 1, capTop - 4, 2, 4, WOOD.outline);
  stamp(k, cx - 2, capTop - 6, ['.oo.', 'ohgo', '.oo.'], {
    o: GOLD.outline,
    h: GOLD.highlight,
    g: GOLD.base,
  });
  // Where the sails' shaft comes out of the cap.
  stamp(
    k,
    cx - 3,
    WINDMILL_HUB_AT.y - 3,
    ['.ooooo.', 'oddddbo', 'odbbbbo', 'odbbbbo', 'oddbbbo', '.ooooo.'],
    {
      o: WOOD.outline,
      d: WOOD.dark,
      b: WOOD.base,
    },
  );
  return k;
}

/** Where a pixel lies on a sail: along its stock (from the hub) and across it. */
interface OnSail {
  readonly along: number;
  readonly across: number;
}

/** The sail (if any) under a point `dx`, `dy` from the hub, with the sails turned by `angle`. */
function onSail(dx: number, dy: number, angle: number): OnSail | null {
  for (let blade = 0; blade < 4; blade++) {
    const a = angle + (blade * Math.PI) / 2;
    const along = dx * Math.cos(a) + dy * Math.sin(a);
    const across = -dx * Math.sin(a) + dy * Math.cos(a);
    if (along < 0 || along > WINDMILL_SAIL_REACH) continue;
    // The stock runs from the hub to the tip; the lattice hangs off one side of it.
    if (Math.abs(across) <= 1.1) return { along, across };
    if (along >= 7 && across > 0 && across <= 7.5) return { along, across };
  }
  return null;
}

/** Colour of a sail pixel: the stock, the lattice's frame and bars, or the cloth between. */
function sailColour({ along, across }: OnSail): Rgba {
  if (Math.abs(across) <= 1.1) return across < 0 ? WOOD.light : WOOD.base;
  const bar = along % 5.5 < 1 || across > 6.5 || along > WINDMILL_SAIL_REACH - 1;
  if (bar) return WOOD.dark;
  return across < 3.5 ? SACK.highlight : SACK.light;
}

/** One frame of the four sails, turned `angle` from upright-and-across (hub in the middle). */
function paintSails(angle: number): PixelCanvas {
  const size = WINDMILL_SAILS_SIZE;
  const k = createPixelCanvas(size, size);
  const middle = size / 2;
  const sail = (x: number, y: number): OnSail | null =>
    onSail(x + 0.5 - middle, y + 0.5 - middle, angle);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const here = sail(x, y);
      if (!here) continue;
      const rim = !sail(x - 1, y) || !sail(x + 1, y) || !sail(x, y - 1) || !sail(x, y + 1);
      setPixel(k, x, y, rim ? WOOD.outline : sailColour(here));
    }
  }
  // The hub: a round wooden boss where the four stocks cross.
  stamp(k, middle - 3, middle - 3, ['.oooo.', 'ohlbbo', 'olbbdo', 'olbbdo', 'obdddo', '.oooo.'], {
    o: WOOD.outline,
    h: WOOD.highlight,
    l: WOOD.light,
    b: WOOD.base,
    d: WOOD.dark,
  });
  return k;
}

export function paintWindmillSprites(): SpriteSource[] {
  // (Turning anticlockwise, as most mills do: each frame a step further round.)
  const step = Math.PI / 2 / WINDMILL_SAIL_FRAMES;
  return [
    { key: 'windmill', frames: [paintTower()] },
    ...WINDMILL_SAIL_KEYS.map((key, i) => ({ key, frames: [paintSails(-step * i - 0.35)] })),
  ];
}
