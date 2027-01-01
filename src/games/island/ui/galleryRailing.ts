// The railing of the lighthouse's gallery, along the bottom of its view: iron, with a lifebuoy tied to it,
// warm on top from the lamp behind you. Painted once for the light of the hour.
import { css, disc, sheet, type Context, type Rgb } from './pixelPaint';
import {
  LAMP,
  RAILING_HEIGHT,
  snowOn,
  toneFor,
  type RailingLight,
  type Tone,
} from './railingTones';

const RAIL_Y = RAILING_HEIGHT - 32;
const IRON: Rgb = [122, 126, 148];
const IRON_LIT: Rgb = [176, 182, 204];
const IRON_DARK: Rgb = [74, 76, 98];
const IRON_EDGE: Rgb = [36, 36, 54];
const BAR_EVERY = 10;
const BARS = 6;

export function galleryRailing(width: number, hour: RailingLight): HTMLCanvasElement {
  const { canvas, g } = sheet(width, RAILING_HEIGHT);
  if (!g) return canvas;
  const tone = toneFor(hour, () => 0.45);
  const warm = css(LAMP, 0.15 + 0.6 * (1 - hour.light));
  const gap = BAR_EVERY * BARS;
  const top = RAIL_Y + 2;
  const deck = RAILING_HEIGHT - 6;
  const first = Math.round((width % gap) / 2);
  // The deck's edge.
  for (let x = 0; x < width; x++) {
    const paint = tone(x);
    [IRON_EDGE, IRON_LIT, IRON, IRON, IRON_DARK, IRON_DARK].forEach((colour, row) => {
      g.fillStyle = paint((x - first) % 20 === 0 ? IRON_DARK : colour);
      g.fillRect(x, deck + row, 1, 1);
    });
  }
  g.fillStyle = warm;
  g.fillRect(0, deck + 1, width, 1);
  // Thin bars with a ring at every second one, between two rails.
  for (let x = first - gap; x < width; x += BAR_EVERY) {
    const paint = tone(x);
    g.fillStyle = paint(IRON_EDGE);
    g.fillRect(x, top + 5, 3, deck - top - 5);
    g.fillStyle = paint(IRON);
    g.fillRect(x + 1, top + 5, 1, deck - top - 5);
    if (((x - first) / BAR_EVERY) % 2 === 0) continue;
    g.fillStyle = paint(IRON_EDGE);
    disc(g, x + 1, top + 13, 3);
    g.fillStyle = paint(IRON_LIT);
    disc(g, x + 1, top + 13, 2);
    g.fillStyle = paint(IRON_DARK);
    g.fillRect(x + 1, top + 13, 1, 1);
  }
  for (const [y, rows] of [
    [top, [IRON_EDGE, IRON_LIT, IRON, IRON, IRON_DARK, IRON_EDGE]],
    [top + 19, [IRON_EDGE, IRON, IRON_DARK, IRON_EDGE]],
  ] as const) {
    rows.forEach((colour, row) => {
      g.fillStyle = tone(0)(colour);
      g.fillRect(0, y + row, width, 1);
    });
    g.fillStyle = warm;
    g.fillRect(0, y + 1, width, 1);
  }
  // Posts with a ball on top.
  for (let x = first - gap; x < width + gap; x += gap) {
    const paint = tone(x);
    [IRON_EDGE, IRON_LIT, IRON, IRON, IRON_DARK, IRON_EDGE].forEach((colour, i) => {
      g.fillStyle = paint(colour);
      g.fillRect(x - 1 + i, top - 2, 1, deck - top + 2);
    });
    g.fillStyle = paint(IRON_EDGE);
    disc(g, x + 1.5, top - 5, 4);
    g.fillStyle = paint(IRON);
    disc(g, x + 1.5, top - 5, 3);
    g.fillStyle = paint(IRON_LIT);
    g.fillRect(x, top - 7, 2, 2);
    g.fillStyle = warm;
    g.fillRect(x, top - 8, 3, 1);
  }
  snowOn(g, tone, 0, width, top + 1, hour.snow);
  const bays = Math.floor(width / gap);
  lifebuoy(g, tone(0), first + Math.floor(bays * 0.25) * gap + gap / 2 + 2, top + 13);
  return canvas;
}

/** A lifebuoy tied to the rail, white and red. */
function lifebuoy(g: Context, tone: Tone, x: number, y: number): void {
  const [outer, inner] = [11, 5];
  for (let dy = -outer - 1; dy <= outer + 1; dy++) {
    for (let dx = -outer - 1; dx <= outer + 1; dx++) {
      const d = Math.hypot(dx, dy);
      if (d > outer + 0.5 || d < inner - 0.5) continue;
      const edge = d > outer - 0.6 || d < inner + 0.4;
      const red = Math.abs(Math.abs(dx) - Math.abs(dy)) < 4;
      const shade = dx + dy > 5 ? 0.8 : dx + dy < -7 ? 1.05 : 0.95;
      g.fillStyle = edge ? tone([92, 44, 54]) : tone(red ? [222, 70, 62] : [250, 244, 232], shade);
      g.fillRect(x + dx, y + dy, 1, 1);
    }
  }
}
