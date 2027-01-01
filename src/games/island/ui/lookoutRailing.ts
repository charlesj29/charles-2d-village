// The lookout's railing, along the bottom of its view: a wooden handrail on posts with rope between them,
// a lantern that glows after dark, and the telescope. Painted once for the light of the hour.
import { css, disc, sheet, type Context, type Rgb } from './pixelPaint';
import { mixRgb } from './pixelTones';
import {
  LAMP,
  RAILING_HEIGHT,
  snowOn,
  toneFor,
  type RailingLight,
  type Tone,
} from './railingTones';

const WOOD: Rgb = [186, 124, 76];
const WOOD_LIT: Rgb = [228, 170, 110];
const WOOD_DARK: Rgb = [128, 78, 52];
const WOOD_EDGE: Rgb = [70, 42, 38];
const ROPE: Rgb = [222, 190, 132];
const ROPE_DARK: Rgb = [164, 126, 84];
const BRASS: Rgb = [214, 158, 70];
const POST_EVERY = 64;
const POST_WIDE = 11;
const RAIL_Y = RAILING_HEIGHT - 32;
/** On a phone held upright the telescope stands further in, clear of the button to climb down. */
const NARROW = 260;

export function lookoutRailing(width: number, hour: RailingLight): HTMLCanvasElement {
  const { canvas, g } = sheet(width, RAILING_HEIGHT);
  if (!g) return canvas;
  const first = Math.round((width % POST_EVERY) / 2) - POST_WIDE / 2;
  const posts: number[] = [];
  for (let x = Math.round(first - POST_EVERY); x < width + POST_EVERY; x += POST_EVERY)
    posts.push(x);
  const lampX = (posts.find((x) => x > width * 0.14) ?? 0) + (POST_WIDE >> 1);
  const tone = toneFor(hour, (x) => Math.max(0, 1 - Math.abs(x - lampX) / 90));
  telescope(g, tone, Math.round(width * (width < NARROW ? 0.56 : 0.8)));
  // Rope between the posts, hanging a little.
  for (const x of posts) {
    for (const [y, sag] of [
      [RAIL_Y + 14, 4],
      [RAIL_Y + 23, 3],
    ] as const) {
      for (let i = POST_WIDE; i < POST_EVERY; i++) {
        const u = (i - POST_WIDE) / (POST_EVERY - POST_WIDE);
        const at = y + Math.round(sag * 4 * u * (1 - u));
        const paint = tone(x + i);
        g.fillStyle = paint(WOOD_EDGE, 0.9);
        g.fillRect(x + i, at - 1, 1, 5);
        g.fillStyle = paint((i + 1) % 4 < 2 ? ROPE : ROPE_DARK);
        g.fillRect(x + i, at, 1, 2);
        g.fillStyle = paint(i % 4 < 2 ? ROPE_DARK : ROPE, 0.86);
        g.fillRect(x + i, at + 2, 1, 1);
      }
    }
  }
  // The posts, rounded, with the rope wound round them.
  const column = [
    WOOD_EDGE,
    WOOD_LIT,
    WOOD_LIT,
    WOOD,
    WOOD,
    WOOD,
    WOOD,
    WOOD,
    WOOD_DARK,
    WOOD_DARK,
    WOOD_EDGE,
  ];
  for (const x of posts) {
    column.forEach((colour, i) => {
      g.fillStyle = tone(x + i)(colour);
      g.fillRect(x + i, RAIL_Y + 6, 1, RAILING_HEIGHT);
    });
    for (const y of [RAIL_Y + 13, RAIL_Y + 22]) {
      for (let i = 0; i < POST_WIDE; i++) {
        g.fillStyle = tone(x + i)(
          i === 0 || i === POST_WIDE - 1 ? WOOD_EDGE : ROPE,
          i < 7 ? 1 : 0.8,
        );
        g.fillRect(x + i, y, 1, 4);
        g.fillStyle = tone(x + i)(ROPE_DARK);
        if (i > 0 && i < POST_WIDE - 1) g.fillRect(x + i, y + 2, 1, 1);
      }
    }
  }
  // The handrail: one long board over them, with its grain.
  for (let x = 0; x < width; x++) {
    const paint = tone(x);
    const rows = [WOOD_EDGE, WOOD_LIT, WOOD_LIT, WOOD, WOOD, WOOD, WOOD_DARK, WOOD_EDGE];
    rows.forEach((colour, row) => {
      const grain = row > 1 && row < 6 && (x * 3 + row * 29 + ((x / 23) | 0) * 7) % 37 < 9;
      g.fillStyle = paint(grain ? mixRgb(colour, WOOD_DARK, 0.45) : colour);
      g.fillRect(x, RAIL_Y + row, 1, 1);
    });
    // Its shadow on the posts.
    if (posts.some((post) => x >= post && x < post + POST_WIDE)) {
      g.fillStyle = paint(WOOD_EDGE);
      g.fillRect(x, RAIL_Y + 8, 1, 1);
    }
  }
  for (const x of posts) {
    g.fillStyle = tone(x)(WOOD_EDGE);
    g.fillRect(x + 5, RAIL_Y + 3, 2, 2);
  }
  snowOn(g, tone, 0, width, RAIL_Y + 1, hour.snow);
  lantern(g, tone, lampX, RAIL_Y - 15, hour.light);
  return canvas;
}

/** A lantern standing on the handrail; after dark it glows. */
function lantern(
  g: Context,
  toneAt: (x: number) => Tone,
  x: number,
  y: number,
  light: number,
): void {
  const tone = toneAt(x + 40);
  const glow = Math.max(0, 1 - light * 1.6);
  for (const [r, alpha] of [
    [22, 0.05],
    [16, 0.08],
    [11, 0.12],
  ] as const) {
    if (glow <= 0) break;
    g.fillStyle = css(LAMP, alpha * glow);
    disc(g, x, y + 8, r);
  }
  const iron: Rgb = [62, 60, 76];
  g.fillStyle = tone(iron);
  g.fillRect(x - 2, y - 2, 5, 1);
  g.fillRect(x - 3, y - 1, 1, 3);
  g.fillRect(x + 3, y - 1, 1, 3);
  g.fillRect(x - 2, y + 2, 5, 1);
  g.fillRect(x - 4, y + 3, 9, 2);
  g.fillRect(x - 4, y + 13, 9, 3);
  g.fillStyle = tone(iron, 1.5);
  g.fillRect(x - 4, y + 3, 9, 1);
  g.fillStyle =
    glow > 0 ? css(mixRgb([176, 206, 214], [255, 214, 122], glow)) : tone([190, 218, 226]);
  g.fillRect(x - 3, y + 5, 7, 8);
  g.fillStyle =
    glow > 0 ? css(mixRgb([226, 240, 240], [255, 250, 214], glow)) : tone([236, 246, 248]);
  g.fillRect(x - 1, y + 7, 3, 5);
  g.fillStyle = tone(iron);
  for (const bar of [-4, 4]) g.fillRect(x + bar, y + 5, 1, 8);
}

/** The telescope on its stand, looking out over the sea. */
function telescope(g: Context, toneAt: (x: number) => Tone, x: number): void {
  const pivot = RAIL_Y - 13;
  const tone = toneAt(x);
  // Its stand.
  for (let y = pivot; y < RAIL_Y + 2; y++) {
    g.fillStyle = tone(WOOD_EDGE);
    g.fillRect(x - 3, y, 7, 1);
    g.fillStyle = tone(WOOD);
    g.fillRect(x - 2, y, 4, 1);
    g.fillStyle = tone(WOOD_LIT);
    g.fillRect(x - 2, y, 1, 1);
  }
  // The tube, in lengths that get wider towards the sky (up and to the left).
  const [ux, uy] = [-0.88, -0.475];
  const halfAt = (along: number): number => {
    if (along < -19 || along > 25) return 0;
    if (along < -16) return 3;
    if (along < -6) return 2.4;
    if (along < 9) return 3.6;
    if (along < 21) return 4.7;
    return 5.8;
  };
  for (let py = pivot - 26; py < pivot + 22; py++) {
    for (let px = x - 34; px < x + 30; px++) {
      const [dx, dy] = [px - x, py - (pivot - 3)];
      const along = dx * ux + dy * uy;
      const off = dx * -uy + dy * ux;
      const half = halfAt(along);
      if (half === 0 || Math.abs(off) > half + 0.9) continue;
      // (`off` runs from its underside to its top.)
      const ring = [-6, 9, 21, -16].some((at) => Math.abs(along - at) < 1);
      let colour: Rgb = ring ? [246, 208, 120] : BRASS;
      if (along < -6) colour = ring ? colour : [96, 72, 70];
      const up = -off / half;
      if (up > 0.35 && up < 0.8) colour = mixRgb(colour, [255, 244, 206], 0.5);
      if (up < -0.35) colour = mixRgb(colour, [90, 52, 44], 0.45);
      if (Math.abs(off) > half) colour = WOOD_EDGE;
      g.fillStyle = tone(colour);
      g.fillRect(px, py, 1, 1);
    }
  }
  g.fillStyle = tone([110, 84, 70]);
  disc(g, x, pivot - 2, 2);
}
