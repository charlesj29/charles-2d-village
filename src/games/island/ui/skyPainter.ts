// Paints the sky seen from the lookout on a small canvas (one canvas
// pixel per art pixel; CSS scales it up with hard edges): dithered bands of
// colour, stars, the moon, constellations, shooting stars, the northern lights, clouds, rain coming
// down towards you, the sea along the horizon, and the lookout's railing. From the lighthouse
// (`view` 'sea') the same sky takes the top half: below it the sea, the moon's path on the water,
// a ship far out, and the gallery's iron railing (seaViewParts.ts).
import { ISLAND_CONFIG } from '../core/config';
import {
  cloudsAt,
  constellationAt,
  shootingStarAt,
  skyLook,
  twinkle,
  type SkyLook,
  type Star,
} from '../core/systems/sky';
import { shootingStarEvery } from '../core/systems/meteorShower';
import { mulberry32 } from '@/shared/engine/random';
import type { TopView } from '../core/entities/player';
import { css, disc, sheet, type Context, type Rgb } from './pixelPaint';
import { gallerySprite, paintMoonPath, paintShip } from './seaViewParts';
import { paintAurora } from './auroraPainter';

const STAR_HUES: readonly Rgb[] = [
  [255, 255, 255],
  [196, 214, 255],
  [255, 232, 176],
];
const LINE: Rgb = [168, 196, 255];
const MOON: Rgb = [250, 240, 206];
const MOON_SHADE: Rgb = [218, 204, 164];
/** Classic 4×4 ordered dither, 0..15. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** The sky's gradient is quantised to this many bands (dithered into each other). */
const BANDS = 14;
/** The backdrop is repainted when the time of day or the rain has moved this much. */
const REPAINT_STEP = 0.003;

/** A cloud: round puffs in a row over a flat base (offsets from its middle, art px). */
const CLOUD_SHAPES: readonly (readonly (readonly [x: number, y: number, r: number])[])[] = [
  [
    [-26, 3, 8],
    [-14, -3, 12],
    [2, -7, 15],
    [17, -1, 11],
    [28, 4, 7],
  ],
  [
    [-18, 3, 7],
    [-7, -3, 10],
    [7, -5, 11],
    [19, 2, 8],
  ],
  [
    [-34, 4, 7],
    [-22, -1, 11],
    [-6, -6, 13],
    [9, -9, 14],
    [24, -2, 12],
    [36, 4, 7],
  ],
  [
    [-11, 2, 7],
    [0, -3, 9],
    [11, 2, 7],
  ],
];
const CLOUD_BASE = 9;

export interface SkyScene {
  readonly time: number;
  readonly rain: number;
  /** Seconds (for everything that moves), and up there. */
  readonly seconds: number;
  readonly topSeconds: number;
  /** Nights come and go with a different moon. */
  readonly day: number;
  /** The northern lights (0..1, on their winter nights). */
  readonly aurora: number;
}

/** The constellations wait for proper darkness. */
export const STARRY = 0.8;
/** The railing along the bottom: how tall, and how far apart its posts. */
const RAILING_HEIGHT = 30;
const POST_EVERY = 52;
/** The light on the railing and clouds is kept in this many steps (repainted when it moves one). */
const LIGHT_STEPS = 24;

export class SkyPainter {
  private readonly backdrop: HTMLCanvasElement;
  private backdropKey = '';
  private clouds: HTMLCanvasElement[] = [];
  private cloudKey = '';
  private railing: HTMLCanvasElement | null = null;
  private railingKey = '';
  private readonly drops: readonly RainDrop[];

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly stars: readonly Star[],
    private readonly view: TopView = 'sky',
  ) {
    this.backdrop = document.createElement('canvas');
    this.drops = createDrops(ISLAND_CONFIG.stargazing.rainDrops);
  }

  paint(scene: SkyScene): void {
    const g = this.canvas.getContext('2d');
    if (!g) return;
    const { width, height } = this.canvas;
    const look = skyLook(scene.time, scene.rain);
    const sea = this.view === 'sea';
    const share = sea ? SEA_VIEW_SHARE : SEA_SHARE;
    // Over the sea, the sky has only the top part of the view.
    const skyHeight = sea ? Math.round(height * (1 - share)) : height;
    const moon = moonAt(scene, width, skyHeight, sea ? SEA_VIEW_MOON_Y : MOON_Y);
    this.paintBackdrop(look, scene, width, height, share);
    g.globalAlpha = 1;
    g.drawImage(this.backdrop, 0, 0);
    if (look.stars > 0.02) {
      paintStars(g, this.stars, look.stars, scene.seconds, width, skyHeight);
      // The northern lights behind the moon (hidden as the clouds close in with the rain).
      const clear = Math.max(0, 1 - scene.rain * 2);
      paintAurora(g, scene.aurora * look.stars * clear, scene.seconds, width, skyHeight);
      paintMoon(g, look.stars, scene, moon);
      if (!sea && look.stars > STARRY) paintConstellation(g, look.stars, scene, width, height);
      paintShootingStar(g, look.stars, scene, width, skyHeight);
    }
    if (look.clouds > 0.02) this.paintClouds(g, look, scene, width, skyHeight);
    if (scene.rain > 0.05) paintRain(g, this.drops, scene, width, height);
    const glints = sea ? ISLAND_CONFIG.lighthouse.seaGlints : SEA_GLINTS;
    paintSea(g, look, scene.seconds, width, height, share, glints);
    if (sea) {
      const horizon = Math.round(height * (1 - share));
      paintShip(g, look, scene.seconds, horizon, width, ISLAND_CONFIG.lighthouse.shipCrossSeconds);
      paintMoonPath(g, look, moon.x, horizon, width, height, scene.seconds);
    }
    this.paintRailing(g, look, width, height);
  }

  /** The clouds drift; each shape is painted once for the light of the moment. */
  private paintClouds(
    g: Context,
    look: SkyLook,
    scene: SkyScene,
    width: number,
    height: number,
  ): void {
    const tone = (c: Rgb): string => c.map((v) => Math.round((v / 255) * LIGHT_STEPS * 2)).join();
    const key = tone(look.cloud) + tone(look.cloudShade);
    if (key !== this.cloudKey) {
      this.cloudKey = key;
      this.clouds = CLOUD_SHAPES.map((puffs) => cloudSprite(puffs, look));
    }
    const settings = ISLAND_CONFIG.stargazing;
    const place = (x: number, y: number, shape: number, alpha: number): void => {
      const sprite = this.clouds[shape % this.clouds.length];
      if (!sprite) return;
      g.globalAlpha = alpha;
      g.drawImage(
        sprite,
        Math.round(x * width - sprite.width / 2),
        Math.round(y * height - sprite.height / 2),
      );
    };
    for (const c of cloudsAt(scene.seconds, settings)) place(c.x, c.y, c.shape, look.clouds);
    // In the rain the clouds close up: more of them, in between.
    if (scene.rain > 0.1) {
      for (const c of cloudsAt(scene.seconds + settings.cloudCrossSeconds / 2, settings)) {
        place(c.x, 1 - c.y, c.shape + 1, Math.min(1, scene.rain));
      }
    }
    g.globalAlpha = 1;
  }

  /** The lookout's railing along the bottom edge, in the light of the hour. */
  private paintRailing(g: Context, look: SkyLook, width: number, height: number): void {
    const light = Math.min(1, (look.top[0] + look.top[1] + look.top[2]) / 420);
    const step = Math.round(light * LIGHT_STEPS);
    const key = `${String(width)}:${String(step)}`;
    if (key !== this.railingKey || !this.railing) {
      this.railingKey = key;
      const paint = this.view === 'sea' ? gallerySprite : railingSprite;
      this.railing = paint(width, step / LIGHT_STEPS);
    }
    g.drawImage(this.railing, 0, height - this.railing.height);
  }

  /** The dithered gradient, kept until the light or the size changes. */
  private paintBackdrop(
    look: SkyLook,
    scene: SkyScene,
    width: number,
    height: number,
    seaShare: number,
  ): void {
    const q = (v: number): string => String(Math.round(v / REPAINT_STEP));
    const key = `${String(width)}x${String(height)}:${q(scene.time)}:${String(Math.round(scene.rain * 40))}`;
    if (key === this.backdropKey) return;
    this.backdropKey = key;
    this.backdrop.width = width;
    this.backdrop.height = height;
    const g = this.backdrop.getContext('2d');
    if (!g) return;
    const image = g.createImageData(width, height);
    const bands = Array.from({ length: BANDS }, (_, i) => {
      const t = i / (BANDS - 1);
      return [0, 1, 2].map((c) =>
        Math.round((look.top[c] ?? 0) + ((look.bottom[c] ?? 0) - (look.top[c] ?? 0)) * t),
      );
    });
    for (let y = 0; y < height; y++) {
      const at = Math.min(1, y / (height * (1 - seaShare))) * (BANDS - 1);
      const low = Math.floor(at);
      for (let x = 0; x < width; x++) {
        const threshold = ((BAYER[(y % 4) * 4 + (x % 4)] ?? 0) + 0.5) / 16;
        const band = bands[Math.min(BANDS - 1, at - low > threshold ? low + 1 : low)];
        const i = (y * width + x) * 4;
        image.data[i] = band?.[0] ?? 0;
        image.data[i + 1] = band?.[1] ?? 0;
        image.data[i + 2] = band?.[2] ?? 0;
        image.data[i + 3] = 255;
      }
    }
    g.putImageData(image, 0, 0);
  }
}

function paintStars(
  g: Context,
  stars: readonly Star[],
  bright: number,
  seconds: number,
  width: number,
  height: number,
): void {
  for (const star of stars) {
    const x = Math.floor(star.x * width);
    const y = Math.floor(star.y * height);
    const light = bright * twinkle(star, seconds, ISLAND_CONFIG.stargazing.twinkleSeconds);
    const hue = STAR_HUES[star.hue] ?? MOON;
    g.fillStyle = css(hue, light * (star.size === 0 ? 0.55 : 1));
    g.fillRect(x, y, 1, 1);
    if (star.size < 2) continue;
    g.fillStyle = css(hue, light * 0.45);
    g.fillRect(x - 1, y, 1, 1);
    g.fillRect(x + 1, y, 1, 1);
    g.fillRect(x, y - 1, 1, 1);
    g.fillRect(x, y + 1, 1, 1);
  }
}

/** How high the moon rides (a share of the sky's height): over the lookout, over the sea. */
const MOON_Y = 0.2;
const SEA_VIEW_MOON_Y = 0.42;

/** Where the moon is: it crosses slowly through the night, rising a little towards midnight. */
function moonAt(
  scene: SkyScene,
  width: number,
  skyHeight: number,
  base: number,
): { x: number; y: number } {
  const t = scene.time < 0.5 ? scene.time + 1 : scene.time;
  const along = (t - 0.8) / 0.45;
  return {
    x: Math.round((0.9 - along * 0.8) * width),
    y: Math.round((base - Math.sin(Math.max(0, Math.min(1, along)) * Math.PI) * 0.08) * skyHeight),
  };
}

/** The moon; its shadow waxes and wanes day by day. */
function paintMoon(
  g: Context,
  bright: number,
  scene: SkyScene,
  { x, y }: { x: number; y: number },
): void {
  const r = 11;
  // A soft halo, in rings of dither.
  for (const [ring, alpha] of [
    [r + 10, 0.05],
    [r + 5, 0.09],
  ] as const) {
    g.fillStyle = css(MOON, alpha * bright);
    disc(g, x, y, ring);
  }
  g.fillStyle = css(MOON, bright);
  disc(g, x, y, r);
  g.fillStyle = css(MOON_SHADE, bright);
  disc(g, x - 4, y - 2, 2);
  disc(g, x + 3, y + 4, 3);
  disc(g, x + 2, y - 6, 1);
  disc(g, x - 3, y + 6, 1);
  // The side in shadow, a little more of it each night (never all of it).
  const phase = (scene.day % 5) / 5;
  if (phase === 0) return;
  g.save();
  g.beginPath();
  g.rect(x - r, y - r, r * 2 + 1, r * 2 + 1);
  g.clip();
  g.fillStyle = css([20, 24, 62], 0.82 * bright);
  for (let row = -r; row <= r; row++) {
    const half = Math.floor(Math.sqrt(r * r - row * row));
    const cut = Math.round(half * 2 * phase);
    g.fillRect(x + half + 1 - cut, y + row, cut, 1);
  }
  g.restore();
}

/** Part of a straight line, pixel by pixel, dotted (so it stays light). */
function dottedLine(
  g: Context,
  from: readonly [number, number],
  to: readonly [number, number],
  share: number,
): void {
  const steps = Math.max(1, Math.round(Math.hypot(to[0] - from[0], to[1] - from[1])));
  for (let i = 3; i < Math.min(steps * share, steps - 2); i++) {
    if (i % 3 === 2) continue;
    const t = i / steps;
    g.fillRect(
      Math.round(from[0] + (to[0] - from[0]) * t),
      Math.round(from[1] + (to[1] - from[1]) * t),
      1,
      1,
    );
  }
}

function paintConstellation(
  g: Context,
  bright: number,
  scene: SkyScene,
  width: number,
  height: number,
): void {
  const { constellationSeconds } = ISLAND_CONFIG.stargazing;
  const shown = constellationAt(scene.topSeconds, constellationSeconds);
  if (!shown) return;
  const { constellation, drawn, opacity } = shown;
  const size = constellation.size * Math.min(width, height) * 1.25;
  const place = (i: number): readonly [number, number] => {
    const star = constellation.stars[i] ?? [0, 0];
    return [
      Math.round(constellation.at[0] * width + (star[0] - 0.5) * size),
      Math.round(constellation.at[1] * height + (star[1] - 0.5) * size),
    ];
  };
  g.fillStyle = css(LINE, 0.7 * opacity * bright);
  constellation.lines.forEach(([from, to], i) => {
    const share = Math.max(0, Math.min(1, drawn - i));
    if (share > 0) dottedLine(g, place(from), place(to), share);
  });
  constellation.stars.forEach((_, i) => {
    const [x, y] = place(i);
    g.fillStyle = css(STAR_HUES[1] ?? LINE, 0.4 * opacity * bright);
    g.fillRect(x - 1, y, 3, 1);
    g.fillRect(x, y - 1, 1, 3);
    g.fillStyle = css([255, 255, 255], opacity * bright);
    g.fillRect(x, y, 1, 1);
  });
}

/** The trail's length, in steps back along the flight. */
const TRAIL_STEPS = 26;

function paintShootingStar(
  g: Context,
  bright: number,
  scene: SkyScene,
  width: number,
  height: number,
): void {
  // On a meteor shower night they come thick and fast.
  const { stargazing, meteorShower } = ISLAND_CONFIG;
  const every = shootingStarEvery(
    stargazing.shootingStarEverySeconds,
    meteorShower.skyEverySeconds,
    scene.day,
    scene.time,
    meteorShower,
  );
  const star = shootingStarAt(scene.seconds, { ...stargazing, shootingStarEverySeconds: every });
  if (!star) return;
  const fade = Math.min(1, (1 - star.progress) * 3) * bright;
  for (let i = 0; i < TRAIL_STEPS; i++) {
    const t = star.progress - i * 0.011;
    if (t < 0) break;
    g.fillStyle = css([255, 250, 224], fade * (1 - i / TRAIL_STEPS));
    const x = Math.round((star.x + star.dx * t) * width);
    const y = Math.round((star.y + star.dy * t) * height);
    g.fillRect(x, y, i < 3 ? 2 : 1, i < 3 ? 2 : 1);
  }
}

/** How much of the view the sea takes (from the lookout, from the lighthouse), and its glints. */
const SEA_SHARE = 0.2;
const SEA_VIEW_SHARE = 0.5;
const SEA_GLINTS = 70;

/** The sea out to the horizon: the sky's own colours, deeper, in bands that darken towards you. */
function paintSea(
  g: Context,
  look: SkyLook,
  seconds: number,
  width: number,
  height: number,
  share: number,
  glints: number,
): void {
  const top = Math.round(height * (1 - share));
  const deep: Rgb = [look.top[0] * 0.35 + 6, look.top[1] * 0.55 + 18, look.top[2] * 0.62 + 34];
  const far: Rgb = [
    (look.bottom[0] + deep[0]) / 2,
    (look.bottom[1] + deep[1]) / 2,
    (look.bottom[2] + deep[2]) / 2,
  ];
  const bands = 6;
  for (let i = 0; i < bands; i++) {
    const t = i / (bands - 1);
    const y = top + Math.round(((height - top) * i * (i + 1)) / (bands * (bands + 1)));
    g.fillStyle = css([
      far[0] + (deep[0] - far[0]) * t,
      far[1] + (deep[1] - far[1]) * t,
      far[2] + (deep[2] - far[2]) * t,
    ]);
    g.fillRect(0, y, width, height - y);
  }
  // The line of the horizon, and glints: short dashes, longer towards you, coming and going.
  g.fillStyle = css(look.bottom, 0.6);
  g.fillRect(0, top, width, 1);
  for (let i = 0; i < glints; i++) {
    const random = mulberry32(i * 71 + 29);
    const depth = random();
    const y = top + 2 + Math.round(depth * depth * (height - top - 4));
    const x = Math.round(((random() + seconds * 0.004 * (0.5 + depth)) % 1) * width);
    const shine = Math.sin(seconds * (0.8 + random()) + i * 1.7);
    if (shine < 0.1) continue;
    g.fillStyle = css(look.bottom, 0.55 * shine);
    g.fillRect(x, y, 2 + Math.round(depth * 5), 1);
  }
}

/** One cloud: round puffs, lit from the top left, over a flat shaded base. */
function cloudSprite(
  puffs: readonly (readonly [x: number, y: number, r: number])[],
  look: SkyLook,
): HTMLCanvasElement {
  const reach = Math.max(...puffs.map(([x, , r]) => Math.abs(x) + r)) + 1;
  const tall = Math.max(...puffs.map(([, y, r]) => r - y)) + 1;
  const { canvas, g } = sheet(reach * 2 + 1, tall + CLOUD_BASE);
  if (!g) return canvas;
  // Everything below the base line is cut off flat.
  const first = puffs[0];
  const last = puffs.at(-1);
  const from = reach + (first?.[0] ?? 0);
  const to = reach + (last?.[0] ?? 0);
  g.fillStyle = css(look.cloudShade);
  for (const [x, y, r] of puffs) disc(g, reach + x, tall + y, r);
  g.fillRect(from, tall, to - from, CLOUD_BASE);
  g.fillStyle = css(look.cloud);
  for (const [x, y, r] of puffs) disc(g, reach + x - 1, tall + y - 1, r - 2);
  g.fillRect(from, tall, to - from, CLOUD_BASE - 5);
  // The underside, in shade.
  g.fillStyle = css(look.cloudShade);
  g.globalCompositeOperation = 'source-atop';
  g.fillRect(0, tall + CLOUD_BASE - 5, canvas.width, 5);
  return canvas;
}

interface RainDrop {
  readonly cos: number;
  readonly sin: number;
  readonly phase: number;
  readonly speed: number;
}

function createDrops(count: number): RainDrop[] {
  return Array.from({ length: count }, (_, i) => {
    const random = mulberry32(i * 37 + 3);
    const angle = random() * Math.PI * 2;
    return {
      cos: Math.cos(angle),
      sin: Math.sin(angle),
      phase: random(),
      speed: 0.7 + random() * 0.3,
    };
  });
}

/** Drops falling towards you: from the middle of the view outwards, longer as they near. */
function paintRain(
  g: Context,
  drops: readonly RainDrop[],
  scene: SkyScene,
  width: number,
  height: number,
): void {
  const reach = Math.hypot(width, height) * 0.55;
  const falling = Math.round(drops.length * scene.rain);
  for (const drop of drops.slice(0, falling)) {
    const t = (drop.phase + scene.seconds * drop.speed) % 1;
    const near = t * t;
    const length = 1 + near * 9;
    g.fillStyle = css([206, 222, 240], 0.25 + near * 0.45);
    for (let k = 0; k < length; k += 1) {
      const d = 8 + near * reach + k;
      g.fillRect(Math.round(width / 2 + drop.cos * d), Math.round(height / 2 + drop.sin * d), 1, 1);
    }
  }
}

/** The railing: two level rails between posts, a top edge that catches the light. */
function railingSprite(width: number, light: number): HTMLCanvasElement {
  const { canvas, g } = sheet(width, RAILING_HEIGHT);
  if (!g) return canvas;
  const tone = (level: number): string =>
    css([(52 + 130 * light) * level, (40 + 92 * light) * level, (34 + 54 * light) * level]);
  const outline = css([22 + 30 * light, 16 + 18 * light, 18 + 6 * light]);
  for (const y of [7, 19]) {
    g.fillStyle = outline;
    g.fillRect(0, y - 1, width, 6);
    g.fillStyle = tone(1);
    g.fillRect(0, y, width, 4);
    g.fillStyle = tone(1.25);
    g.fillRect(0, y, width, 1);
    g.fillStyle = tone(0.78);
    g.fillRect(0, y + 3, width, 1);
  }
  const first = Math.round((width % POST_EVERY) / 2);
  for (let x = first; x < width; x += POST_EVERY) {
    g.fillStyle = outline;
    g.fillRect(x - 1, 1, 9, RAILING_HEIGHT - 1);
    g.fillStyle = tone(1);
    g.fillRect(x, 2, 7, RAILING_HEIGHT - 2);
    g.fillStyle = tone(1.25);
    g.fillRect(x, 2, 2, RAILING_HEIGHT - 2);
    g.fillRect(x, 2, 7, 1);
    g.fillStyle = tone(0.72);
    g.fillRect(x + 6, 3, 1, RAILING_HEIGHT - 3);
  }
  return canvas;
}
