// Paints the views from up high on a small canvas (one canvas pixel per art pixel; CSS scales it up with
// hard edges). From the lookout: the sky, with a strip of sea under it and the lookout's railing. From the
// lighthouse (`view` 'sea'): half sky and half sea, a boat far out, and the gallery's iron railing. The
// parts are painted by skyBackdrop, nightSkyPainter, auroraPainter, cloudPainter, seaPainter, seaViewParts
// and the two railings (lookoutRailing, galleryRailing); this puts them one over another.
import { ISLAND_CONFIG } from '../core/config';
import type { TopView } from '../core/entities/player';
import { cloudsAt, skyLook, type SkyLook, type Star } from '../core/systems/sky';
import { moonAt, sunAt, type SkyBody } from '../core/systems/skyBodies';
import { mulberry32 } from '@/shared/engine/random';
import { paintAurora } from './auroraPainter';
import { bankForm, ceilingForm, cloudForm, PaintedCloud } from './cloudPainter';
import {
  paintConstellation,
  paintMoon,
  paintShootingStar,
  paintStars,
  paintSun,
} from './nightSkyPainter';
import { css, type Context, type Rgb } from './pixelPaint';
import { mixRgb } from './pixelTones';
import { galleryRailing } from './galleryRailing';
import { lookoutRailing } from './lookoutRailing';
import { milkyWaySprite, paintSkyBackdrop } from './skyBackdrop';
import { SeaPainter, type SeaLight } from './seaPainter';
import { paintFarIslands, paintGulls, paintShip } from './seaViewParts';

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
  /** Snow on the railing (0..1). */
  readonly snow: number;
}

/** The constellations wait for proper darkness. */
export const STARRY = 0.8;
/** How much of the view the sea takes: from the lookout, from the lighthouse. */
const SEA_SHARE = { sky: 0.27, sea: 0.5 } as const;
/** The backdrop is repainted when the time of day or the rain has moved this much. */
const REPAINT_STEP = 0.003;
/** The light on the railing is kept in this many steps. */
const LIGHT_STEPS = 24;
/** The nearest cloud's width and height (art px); the furthest is this much smaller. */
const CLOUD_SIZE = [150, 52] as const;
const FAR_CLOUD = 0.3;
/** The clouds heaped on the horizon, and the rain clouds' ceiling: how tall (art px). */
const BANK_TALL = 24;
const CEILING_TALL = 54;
const MOON_COLOUR: Rgb = [250, 240, 206];
const SUN_COLOURS = { high: [255, 255, 240], low: [255, 222, 140] } as const;

/** The clouds, each painted when it is first needed: the drifting ones by number, and these two. */
type CloudKey = number | 'bank' | 'ceiling';

function createCloud(key: CloudKey, width: number): PaintedCloud {
  if (key === 'bank') return new PaintedCloud(bankForm(5, width, BANK_TALL));
  if (key === 'ceiling') return new PaintedCloud(ceilingForm(9, width, CEILING_TALL));
  const last = Math.max(1, ISLAND_CONFIG.stargazing.clouds - 1);
  const size = 1 - (1 - FAR_CLOUD) * (key / last) ** 0.8;
  const wide = CLOUD_SIZE[0] * size * (0.75 + mulberry32(key * 17 + 3)() * 0.5);
  return new PaintedCloud(
    cloudForm(key * 7 + 2, Math.round(wide), Math.round(CLOUD_SIZE[1] * size)),
  );
}

export class SkyPainter {
  private readonly backdrop = document.createElement('canvas');
  private backdropKey = '';
  private milkyWay: HTMLCanvasElement | null = null;
  private readonly clouds = new Map<CloudKey, PaintedCloud>();
  private cloudsFor = 0;
  private warmed = 0;
  private railing: HTMLCanvasElement | null = null;
  private railingKey = '';
  private readonly sea = new SeaPainter();

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly stars: readonly Star[],
    private readonly view: TopView = 'sky',
  ) {}

  paint(scene: SkyScene): void {
    const g = this.canvas.getContext('2d');
    if (!g) return;
    const { width, height } = this.canvas;
    const look = skyLook(scene.time, scene.rain);
    const horizon = Math.round(height * (1 - SEA_SHARE[this.view]));
    const sun = sunAt(scene.time);
    const moon = moonAt(scene.time);
    const clear = Math.max(0, 1 - scene.rain * 2);
    g.globalAlpha = 1;
    this.paintBackdrop(g, look, sun, scene, width, horizon);
    if (look.stars > 0.02) this.paintNight(g, look, moon, scene, clear, width, height, horizon);
    if (sun) paintSun(g, sun, clear, width, horizon);
    const lightX = ((sun ?? moon)?.x ?? 0.5) * 2 - 1;
    this.paintClouds(g, look, scene, lightX, width, horizon);
    paintGulls(g, look, scene.seconds, scene.rain, width, horizon, ISLAND_CONFIG.stargazing.gulls);
    paintFarIslands(g, look, horizon, width);
    const light = seaLight(sun, moon, look, clear);
    this.sea.paint(g, look, light, scene.seconds, scene.rain, width, horizon, height);
    const { shipCrossSeconds } = ISLAND_CONFIG.lighthouse;
    if (this.view === 'sea') paintShip(g, look, scene.seconds, horizon, width, shipCrossSeconds);
    if (scene.rain > 0.05) paintRain(g, scene, width, height);
    this.paintRailing(g, look, scene, width, height);
  }

  /**
   * Does one piece of the work the first picture needs. Called a few times on the way up, so the view
   * doesn't stumble as it opens.
   */
  warmUp(scene: SkyScene): void {
    const g = this.canvas.getContext('2d');
    const { width, height } = this.canvas;
    const { clouds } = ISLAND_CONFIG.stargazing;
    const look = skyLook(scene.time, scene.rain);
    const horizon = Math.round(height * (1 - SEA_SHARE[this.view]));
    const step = this.warmed++;
    if (!g || step > clouds + 3) return;
    if (step === 0) this.paintBackdrop(g, look, sunAt(scene.time), scene, width, horizon);
    else if (step === 1) this.milkyWayFor(width, horizon);
    else if (step === 2) this.paintRailing(g, look, scene, width, height);
    else if (step === 3) this.cloud('bank', width).light(look, 0, 0);
    else this.cloud(step - 4, width).light(look, 0, 0);
  }

  private cloud(key: CloudKey, width: number): PaintedCloud {
    if (this.cloudsFor !== width) this.clouds.clear();
    this.cloudsFor = width;
    const cloud = this.clouds.get(key) ?? createCloud(key, width);
    this.clouds.set(key, cloud);
    return cloud;
  }

  private milkyWayFor(width: number, horizon: number): HTMLCanvasElement {
    if (this.milkyWay?.width !== width || this.milkyWay.height !== horizon) {
      this.milkyWay = milkyWaySprite(width, horizon);
    }
    return this.milkyWay;
  }

  private paintBackdrop(
    g: Context,
    look: SkyLook,
    sun: SkyBody | null,
    scene: SkyScene,
    width: number,
    horizon: number,
  ): void {
    const time = Math.round(scene.time / REPAINT_STEP);
    const key = [width, horizon, time, Math.round(scene.rain * 40)].join(':');
    if (key !== this.backdropKey) {
      this.backdropKey = key;
      paintSkyBackdrop(this.backdrop, look, sun, scene.rain, width, horizon);
    }
    g.drawImage(this.backdrop, 0, 0);
  }

  private paintNight(
    g: Context,
    look: SkyLook,
    moon: SkyBody | null,
    scene: SkyScene,
    clear: number,
    width: number,
    height: number,
    horizon: number,
  ): void {
    g.globalAlpha = look.stars ** 2 * clear;
    g.drawImage(this.milkyWayFor(width, horizon), 0, 0);
    g.globalAlpha = 1;
    paintStars(g, this.stars, look.stars, scene.seconds, width, horizon);
    // The northern lights behind the moon (hidden as the clouds close in with the rain).
    paintAurora(g, scene.aurora * look.stars * clear, scene.seconds, width, horizon);
    if (moon) {
      const at = { x: Math.round(moon.x * width), y: Math.round(moon.y * horizon) };
      paintMoon(g, look, scene.day, look.stars * clear, at);
    }
    if (this.view === 'sky' && look.stars > STARRY) {
      paintConstellation(g, look.stars, scene.topSeconds, width, height);
    }
    paintShootingStar(g, look.stars, scene, width, horizon);
  }

  /** The bank on the horizon, then the drifting clouds from the furthest to the nearest. */
  private paintClouds(
    g: Context,
    look: SkyLook,
    scene: SkyScene,
    lightX: number,
    width: number,
    horizon: number,
  ): void {
    const settings = ISLAND_CONFIG.stargazing;
    const across = (sprite: HTMLCanvasElement, y: number, perSecond: number): void => {
      const x = Math.floor((scene.seconds * perSecond) % width);
      g.drawImage(sprite, x, y);
      g.drawImage(sprite, x - width, y);
    };
    const bank = this.cloud('bank', width);
    across(bank.light(look, lightX, 0.5), horizon - bank.canvas.height, 0.25);
    if (look.clouds > 0.02) {
      const places = cloudsAt(scene.seconds, settings);
      for (let i = places.length - 1; i >= 0; i--) {
        const place = places[i];
        if (!place) continue;
        const haze = (i / places.length) * 0.5;
        const sprite = this.cloud(i, width).light(look, lightX, haze);
        g.globalAlpha = look.clouds;
        g.drawImage(
          sprite,
          Math.round(place.x * width - sprite.width / 2),
          Math.round(place.y * horizon - sprite.height / 2),
        );
      }
      g.globalAlpha = 1;
    }
    // In the rain a grey ceiling comes down.
    if (scene.rain > 0.05) {
      const ceiling = this.cloud('ceiling', width);
      const y = Math.round((Math.min(1, scene.rain * 1.4) - 1) * ceiling.canvas.height);
      across(ceiling.light(look, lightX, 0.1), y, 2);
    }
  }

  private paintRailing(
    g: Context,
    look: SkyLook,
    scene: SkyScene,
    width: number,
    height: number,
  ): void {
    const { top, bottom } = look;
    const light = Math.min(1, (top[0] + top[1] + top[2] + bottom[0] + bottom[1]) / 760);
    const step = Math.round(light * LIGHT_STEPS);
    const snow = Math.round(scene.snow * 2) / 2;
    const key = [width, step, snow].join(':');
    if (key !== this.railingKey || !this.railing) {
      this.railingKey = key;
      const paint = this.view === 'sea' ? galleryRailing : lookoutRailing;
      const tint = mixRgb(look.bottom, [255, 255, 255], 0.35);
      this.railing = paint(width, { light: step / LIGHT_STEPS, tint, snow });
    }
    g.drawImage(this.railing, 0, height - this.railing.height);
  }
}

/** What the sea glitters with: the sun (all over when it's high), or the moon. */
function seaLight(
  sun: SkyBody | null,
  moon: SkyBody | null,
  look: SkyLook,
  clear: number,
): SeaLight | null {
  if (sun && look.stars < 0.3) {
    const colour = mixRgb(SUN_COLOURS.high, SUN_COLOURS.low, sun.low);
    return { x: sun.x, colour, bright: (0.5 + 0.5 * sun.low) * clear, spread: 1 - sun.low };
  }
  if (!moon) return null;
  return { x: moon.x, colour: MOON_COLOUR, bright: look.stars * clear * 0.9, spread: 0 };
}

/** Rain, slanting: near drops longer and brighter than those far off. */
function paintRain(g: Context, scene: SkyScene, width: number, height: number): void {
  const count = Math.round(ISLAND_CONFIG.stargazing.rainDrops * scene.rain);
  for (let i = 0; i < count; i++) {
    const random = mulberry32(i * 37 + 3);
    const near = random() ** 1.5;
    const long = 4 + Math.round(near * 9);
    const fall = (random() + scene.seconds * (1 + near * 0.9)) % 1;
    const y = Math.round(fall * (height + long * 2) - long);
    const x = Math.round(((random() * 1.3 + 1 - fall * 0.16) % 1.2) * width);
    g.fillStyle = css([214, 228, 244], 0.22 + near * 0.36);
    for (let k = 0; k < long; k += 2) g.fillRect(x - Math.floor(k / 4), y + k, 1, 2);
  }
}
