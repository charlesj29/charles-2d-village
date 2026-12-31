// What lies along the brook: stones in uneven groups on its banks and in the water with foam curling behind
// them, its steps of flat stones, and the ferns and grass leaning over it (see `paintBrook.ts`). Pure.
import { hashCoords } from '@/shared/engine/random';
import { createPixelCanvas, getPixel, isOpaqueAt } from '@/shared/render/pixelCanvas';
import { brookNoise, MOUTH } from './brookCourse';
import type { BrookPainter } from './brookPainter';
import { PALETTE } from './palette';
import { fern, FERN_SIZE } from './paintStreamParts';
import { paintStone } from './stonework';

const GRASS = PALETTE.grass;
const unit = (x: number, y: number, salt: number): number => (hashCoords(x, y, salt) % 1000) / 1000;

/** A stone from a picture of its own, set down with its middle at (x, y); the water parts round it. */
function setStone(
  p: BrookPainter,
  x: number,
  y: number,
  rx: number,
  ry: number,
  mossy: number,
  tones = PALETTE.rock,
): void {
  const size = Math.ceil(rx) * 2 + 4;
  const own = createPixelCanvas(size, size);
  const mid = size / 2;
  paintStone(own, [{ x: mid, y: mid, rx, ry }], tones, p.rng, mossy);
  const [left, top] = [Math.round(x - mid), Math.round(y - mid)];
  for (let v = 0; v < size; v++) {
    for (let u = 0; u < size; u++) {
      if (isOpaqueAt(own, u, v)) p.solid(left + u, top + v, getPixel(own, u, v));
      else if (v > 0 && isOpaqueAt(own, u, v - 1)) p.foamAt(left + u, top + v, 0.75);
    }
  }
}

/** Foam curling away downstream behind a stone. */
function wake(p: BrookPainter, along: number, across: number, r: number, length: number): void {
  for (let s = 0; s < length; s++) {
    for (let w = -r - 1; w <= r + 1; w += 0.5) {
      const [x, y] = p.spot(along + r + s, across + w);
      const flank = Math.abs(w) > r * 0.45 ? 0.8 : 0.35;
      p.foamAt(Math.floor(x), Math.floor(y), flank * (1 - s / length));
    }
  }
}

const clearOf = (p: BrookPainter, along: number, room: number): boolean => {
  const { line, bridgeAt } = p.course;
  if (along < 16 || along > line.length - MOUTH.length) return false;
  return bridgeAt === null || Math.abs(along - bridgeAt) > room;
};

/** Stones along the banks: ones, twos and threes, now this side, now that, with long gaps between. */
export function paintBankStones(p: BrookPainter): void {
  const { rng, course } = p;
  for (let along = 20; along < course.line.length - 14; along += rng.int(17, 46)) {
    const side = rng.chance(0.5) ? 1 : -1;
    const count = rng.pick([1, 2, 2, 3, 3]);
    let at = along;
    const group: { x: number; y: number; r: number }[] = [];
    for (let n = 0; n < count; n++) {
      const r = n === 0 ? rng.range(2.6, 3.9) : rng.range(1.5, 2.7);
      if (clearOf(p, at, 15)) {
        const [x, y] = p.spot(at, side * (p.half(at) + rng.range(-0.6, 1.6)));
        group.push({ x, y, r });
      }
      at += r + rng.range(1.5, 3.5);
    }
    // (The ones further down the picture stand in front.)
    for (const stone of group.sort((a, b) => a.y - b.y)) {
      setStone(
        p,
        stone.x,
        stone.y,
        stone.r,
        stone.r * 0.78,
        rng.chance(0.6) ? rng.range(0.5, 1) : 0,
      );
    }
  }
}

/** A stone standing in the water now and then, the stream curling round it. */
export function paintMidstream(p: BrookPainter): void {
  const { rng, course } = p;
  for (let along = 46; along < course.line.length - 26; along += rng.int(52, 90)) {
    if (!clearOf(p, along, 16)) continue;
    if (course.rapids.some((s) => Math.abs(s - along) < 18)) continue;
    const across = rng.range(-1.8, 1.8);
    const r = rng.range(1.5, 2.2);
    wake(p, along, across, r, 11);
    const [x, y] = p.spot(along, across);
    setStone(p, x, y, r, r * 0.85, rng.chance(0.4) ? 0.7 : 0);
  }
}

/** A step of flat stones across the stream, white water tumbling over and off it. */
export function paintRapid(p: BrookPainter, at: number): void {
  const { rng } = p;
  const half = p.half(at);
  for (let s = -1; s < 17; s++) {
    for (let w = -half; w <= half; w += 0.5) {
      const edge = Math.sin(w * 1.3 + at) * 1.4;
      const [x, y] = p.spot(at + s + edge, w);
      const strength = s < 0 ? 0.5 : s < 4 ? 1 : 0.8 * (1 - (s - 4) / 13);
      p.foamAt(Math.floor(x), Math.floor(y), strength);
    }
  }
  const stones: { x: number; y: number; r: number }[] = [];
  for (const w of [-half * 0.95, -half * 0.12, half * 0.9]) {
    const [x, y] = p.spot(at - 1 + rng.range(-1, 1), w + rng.range(-0.5, 0.5));
    stones.push({ x, y, r: rng.range(1.9, 2.8) });
  }
  const [x, y] = p.spot(at + 7, half * rng.pick([-0.45, 0.45]));
  stones.push({ x, y, r: 1.6 });
  for (const stone of stones.sort((a, b) => a.y - b.y)) {
    setStone(p, stone.x, stone.y, stone.r, stone.r * 0.72, rng.chance(0.3) ? 0.6 : 0);
  }
}

/** Blades leaning over the edge from the grass, in tufts with bare stretches between. */
export function paintTufts(p: BrookPainter): void {
  const { width, height } = p.field;
  for (let y = 3; y < height - 2; y++) {
    for (let x = 2; x < width - 2; x++) {
      if (p.wet(x, y) || p.sand(x, y)) continue;
      const near = p.wet(x, y - 1) || p.wet(x - 1, y) || p.wet(x + 1, y);
      if (!near || brookNoise(x / 9, y / 9, 81) < 0.52 || unit(x, y, 83) > 0.42) continue;
      const tall = unit(x, y, 87) < 0.5 ? 3 : 2;
      for (let k = 0; k < tall; k++) {
        const lean = k === tall - 1 ? (p.wet(x - 1, y) ? -1 : p.wet(x + 1, y) ? 1 : 0) : 0;
        p.solid(
          x + lean,
          y - k,
          k === tall - 1 ? GRASS.highlight : k === 0 ? GRASS.dark : GRASS.light,
        );
      }
    }
  }
}

export function paintFerns(p: BrookPainter): void {
  const { rng, course } = p;
  for (let along = 34; along < course.line.length - 24; along += rng.int(38, 84)) {
    if (!clearOf(p, along, 20)) continue;
    const side = rng.chance(0.5) ? 1 : -1;
    const [x, y] = p.spot(along, side * (p.half(along) + 5));
    const [left, top] = [Math.round(x - 5), Math.round(y - 4)];
    if (p.sand(left + 4, top + 4)) continue;
    const own = createPixelCanvas(FERN_SIZE.width, FERN_SIZE.height);
    fern(own, 0, 0);
    for (let v = 0; v < FERN_SIZE.height; v++) {
      for (let u = 0; u < FERN_SIZE.width; u++) {
        if (isOpaqueAt(own, u, v)) p.solid(left + u, top + v, getPixel(own, u, v));
      }
    }
  }
}
