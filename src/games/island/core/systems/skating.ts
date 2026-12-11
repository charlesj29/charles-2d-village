// Gliding on the frozen lake. Out on the ice nobody walks: they push off and glide. Holding a way
// you get up to speed (and turn) gradually; let go and you coast on, slowing, until you stop. A
// bank or the dock stops you on that axis. Pushes and glides take turns (`stepRhythm`), which is
// what the skating frames and the scrape of the blades follow. Pure.
import type { IslandConfig } from '../config';
import type { Player, Skate } from '../entities/player';
import type { World } from '../world/world';
import type { MovementIntent } from './controls';
import { moveAxis, type MovementSettings } from './movement';

export type SkatingSettings = IslandConfig['skating'];

const MIN_MOVEMENT = 1e-4;
/** Below this share of the top speed they keep pushing (getting going) instead of gliding. */
const GETTING_GOING = 0.85;

/** Fresh on the ice: carrying on the way they came, at the pace they walked. */
export function stepOntoIce(intent: MovementIntent, walkingPxPerSecond: number): Skate {
  const length = Math.hypot(intent.dx, intent.dy);
  const k = length > 0 ? walkingPxPerSecond / length : 0;
  return { vx: intent.dx * k, vy: intent.dy * k, pushing: false, rhythmPx: 0, strokes: 0 };
}

/**
 * Pushes and glides take turns: a push lasts `pushStrokes` strokes, then a glide of `glidePx`;
 * while still getting going they push on. Returns how many pushes (one foot each) began.
 */
export function stepRhythm(
  skate: Skate,
  movedPx: number,
  gettingGoing: boolean,
  settings: SkatingSettings,
): number {
  const pushPx = settings.pushStrokes * settings.strokeCyclePx;
  const half = settings.strokeCyclePx / 2;
  const before = skate.rhythmPx;
  let after = before + movedPx;
  let pushes = 0;
  if (after >= (gettingGoing ? pushPx : pushPx + settings.glidePx)) {
    // The next push, from the first foot.
    after = 0;
    pushes = 1;
  } else if (after < pushPx) {
    pushes = Math.floor(after / half) - Math.floor(before / half);
  }
  skate.rhythmPx = after;
  skate.pushing = after < pushPx;
  skate.strokes = after / settings.strokeCyclePx;
  return pushes;
}

/**
 * One fixed step on the ice: speed up and turn towards where they're heading, or coast on, slowing;
 * then move, stopping on an axis that runs into something. `arriveInPx`: on a walk to a tap, how
 * far it still goes (it keeps closely to its way, and slows to stop there); null on the keys.
 */
export function glide(
  player: Player,
  skate: Skate,
  intent: MovementIntent,
  world: World,
  stepSeconds: number,
  settings: SkatingSettings,
  movement: MovementSettings,
  tileSizePx: number,
  arriveInPx: number | null = null,
): void {
  const startX = player.x;
  const startY = player.y;
  const length = Math.hypot(intent.dx, intent.dy);
  const cruise =
    (intent.run ? settings.runSpeedTilesPerSecond : settings.speedTilesPerSecond) * tileSizePx;
  const top =
    arriveInPx === null
      ? cruise
      : Math.min(
          cruise,
          Math.max(settings.arrivePerSecond * arriveInPx, settings.stopTilesPerSecond * tileSizePx),
        );
  if (length > 0) {
    const rate = arriveInPx === null ? settings.pushPerSecond : settings.steerPerSecond;
    const k = 1 - Math.exp(-rate * stepSeconds);
    skate.vx += ((intent.dx / length) * top - skate.vx) * k;
    skate.vy += ((intent.dy / length) * top - skate.vy) * k;
  } else {
    const keep = Math.exp(-settings.coastPerSecond * stepSeconds);
    skate.vx *= keep;
    skate.vy *= keep;
    if (Math.hypot(skate.vx, skate.vy) < settings.stopTilesPerSecond * tileSizePx) {
      skate.vx = 0;
      skate.vy = 0;
    }
  }
  if (!moveAxis(player, 'x', skate.vx * stepSeconds, world, movement, tileSizePx)) skate.vx = 0;
  if (!moveAxis(player, 'y', skate.vy * stepSeconds, world, movement, tileSizePx)) skate.vy = 0;
  const moved = Math.hypot(player.x - startX, player.y - startY);
  player.moving = moved > MIN_MOVEMENT;
  player.running = intent.run && length > 0;
  if (length > 0) {
    const gettingGoing = Math.hypot(skate.vx, skate.vy) < top * GETTING_GOING;
    player.footfalls += stepRhythm(skate, moved, gettingGoing, settings);
  } else {
    // Let go: gliding on (the next push starts afresh).
    skate.pushing = false;
    skate.rhythmPx = settings.pushStrokes * settings.strokeCyclePx;
  }
}

/** Bumped into someone: stopped dead. */
export function stopGliding(skate: Skate | null): void {
  if (!skate) return;
  skate.vx = 0;
  skate.vy = 0;
}
