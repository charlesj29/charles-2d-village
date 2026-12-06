// What the seasons bring to the houses' doors (the player's cottage's too): a fir wreath with red berries and a bow on every
// front door in winter, and in autumn a pumpkin on the step with a little gourd beside it. Each is
// an overlay the size of its house's sprite (drawn over the house while the season lasts:
// `render/DoorstepSeasons`), placed at the house's door.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  hexToRgba,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';
import { CABIN_DOOR } from './paintCabin';
import { HOUSE_DOORS, type HouseDoor } from './paintHouses';
import { PALETTE } from './palette';

export const wreathKey = (spriteKey: string): string => `${spriteKey}_wreath`;
export const harvestKey = (spriteKey: string): string => `${spriteKey}_harvest`;

const O = PALETTE.wall.outline;
const FIR = { light: hexToRgba('#4c9a5a'), dark: hexToRgba('#2c6a3c') };
const BERRY = hexToRgba('#e03a3a');
const BOW = { light: hexToRgba('#e84a4a'), dark: hexToRgba('#a42a2a') };
const PUMPKIN = {
  light: hexToRgba('#ffb860'),
  base: hexToRgba('#f08a2c'),
  dark: hexToRgba('#c0601a'),
  stem: hexToRgba('#5a7a2a'),
};
const GOURD = { base: hexToRgba('#f2cc4a'), dark: hexToRgba('#c09a2a') };

/** The wreath hangs this far down the door (its middle, from the door's top). */
const WREATH_DROP = 5;
/** Its ring of fir (inner and outer radius) and outline. */
const RING = { inner: 1.6, outer: 3.2, edge: 4.1 } as const;
/** The pumpkin sits on the step left of the door, the gourd right of the mat. */
const PUMPKIN_LEFT_OF_DOOR = 12;
const GOURD_RIGHT_OF_DOOR = 7;

function wreath(c: PixelCanvas, cx: number, cy: number): void {
  const reach = Math.ceil(RING.edge);
  for (let dy = -reach; dy <= reach; dy++) {
    for (let dx = -reach; dx <= reach; dx++) {
      const d = Math.hypot(dx, dy);
      if (d > RING.edge || d < RING.inner) continue;
      if (d > RING.outer) setPixel(c, cx + dx, cy + dy, O);
      else setPixel(c, cx + dx, cy + dy, (dx + dy) % 2 === 0 ? FIR.light : FIR.dark);
    }
  }
  // Berries round the ring, a bow at the bottom with its ribbons.
  for (const [dx, dy] of [
    [-2, -2],
    [2, -1],
    [-3, 1],
  ] as const) {
    setPixel(c, cx + dx, cy + dy, BERRY);
  }
  fillRect(c, cx - 2, cy + 3, 5, 1, BOW.light);
  setPixel(c, cx, cy + 3, BOW.dark);
  setPixel(c, cx - 1, cy + 4, BOW.dark);
  setPixel(c, cx + 1, cy + 4, BOW.dark);
  setPixel(c, cx - 1, cy + 5, BOW.light);
  setPixel(c, cx + 1, cy + 5, BOW.light);
}

function pumpkin(c: PixelCanvas, left: number, bottom: number): void {
  // prettier-ignore
  const rows = [
    '...s...',
    '.oosoo.',
    'olbbbdo',
    'olbbbdo',
    'obbbbdo',
    '.ooooo.',
  ];
  const colour: Readonly<Record<string, typeof O>> = {
    o: O,
    s: PUMPKIN.stem,
    l: PUMPKIN.light,
    b: PUMPKIN.base,
    d: PUMPKIN.dark,
  };
  rows.forEach((row, i) => {
    [...row].forEach((letter, x) => {
      const hex = colour[letter];
      if (hex) setPixel(c, left + x, bottom - rows.length + 1 + i, hex);
    });
  });
}

function gourd(c: PixelCanvas, left: number, bottom: number): void {
  fillRect(c, left, bottom - 3, 4, 4, O);
  fillRect(c, left + 1, bottom - 2, 2, 2, GOURD.base);
  setPixel(c, left + 2, bottom - 1, GOURD.dark);
  setPixel(c, left + 1, bottom - 4, PUMPKIN.stem);
}

function overlay(
  width: number,
  height: number,
  paint: (c: PixelCanvas, door: HouseDoor) => void,
  door: HouseDoor,
): PixelCanvas {
  const c = createPixelCanvas(width, height);
  paint(c, door);
  return c;
}

/** A wreath and a harvest overlay for every house with a front door (sized like its sprite). */
export function paintDoorstepSeasons(sources: readonly SpriteSource[]): SpriteSource[] {
  // (The player's cottage too.)
  const doors: Readonly<Record<string, HouseDoor>> = { ...HOUSE_DOORS, cabin: CABIN_DOOR };
  return Object.entries(doors).flatMap(([key, door]) => {
    const frame = sources.find((s) => s.key === key)?.frames[0];
    if (!frame) return [];
    const { width, height } = frame;
    return [
      {
        key: wreathKey(key),
        frames: [overlay(width, height, (c, d) => wreath(c, d.x, d.top + WREATH_DROP), door)],
      },
      {
        key: harvestKey(key),
        frames: [
          overlay(
            width,
            height,
            (c, d) => {
              pumpkin(c, d.x - PUMPKIN_LEFT_OF_DOOR, d.bottom + 1);
              gourd(c, d.x + GOURD_RIGHT_OF_DOOR, d.bottom + 1);
            },
            door,
          ),
        ],
      },
    ];
  });
}
