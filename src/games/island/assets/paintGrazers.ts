// The pasture's animals, soft, chubby and big-headed like the chickens and the
// rabbits: a cream cow with caramel patches, a wide pink muzzle and a bell
// (24×22), a round cloud of a sheep with a peachy face (20×18), and a fluffy
// llama with a caramel fringe and a striped blanket (20×24). All have stubby
// legs, big eyes and rosy cheeks. Side views face left (mirrored for right);
// front views come towards you, back views go away. Every strip has six frames:
// stand, graze (head down), two walk steps, lying down, asleep. All views of an
// animal share one canvas size (the renderer swaps views on one plane).
import type { SpriteSource } from '@/shared/render/atlasLayout';
import { hexToRgba, type PixelCanvas, type Rgba } from '@/shared/render/pixelCanvas';
import { ANIMAL_FRAME_COUNT, ANIMAL_VIEWS, animalKey, type AnimalView } from './animalFrames';
import { paintCreature } from './paintCreature';
import { capsule, ellipse, outline, put, softGrid, type SoftGrid } from './softShapes';

type Pose = 'stand' | 'graze' | 'walkA' | 'walkB' | 'lie' | 'sleep';
const POSES: readonly Pose[] = ['stand', 'graze', 'walkA', 'walkB', 'lie', 'sleep'];

const step = (pose: Pose): number => (pose === 'walkA' ? 1 : pose === 'walkB' ? -1 : 0);
const down = (pose: Pose): boolean => pose === 'lie' || pose === 'sleep';

/** Recolours the part of what is already painted that lies in an ellipse (a patch, a soft shadow). */
function tint(
  g: SoftGrid,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  letter: string,
  only?: string,
): void {
  for (let y = 0; y < g.height; y++) {
    for (let x = 0; x < g.width; x++) {
      const nx = (x - cx) / rx;
      const ny = (y - cy) / ry;
      const here = g.cells[y]?.[x];
      if (nx * nx + ny * ny > 1 || here === '.' || (only && here !== only)) continue;
      put(g, x, y, letter);
    }
  }
}

/** An eye: two pixels tall, or a closed lid (two wide) asleep. `dir` is which way the lid runs. */
function eye(g: SoftGrid, x: number, y: number, asleep: boolean, dir: number): void {
  put(g, x, y + 1, asleep ? 'z' : 'j');
  put(g, asleep ? x + dir : x, asleep ? y + 1 : y, asleep ? 'z' : 'e');
}

/** Four stubby legs seen from the side (stepping when walking), with feet of another colour. */
function sideLegs(
  g: SoftGrid,
  xs: readonly [number, number, number, number],
  top: number,
  foot: number,
  r: number,
  s: number,
  leg: string,
  hoof: string,
): void {
  xs.forEach((x, i) => {
    const to = x + (i === 0 || i === 3 ? s : -s) * 0.9;
    capsule(g, x, top, to, foot - r * 0.4, r, leg);
    tint(g, to, foot, r + 0.6, 0.6, hoof, leg);
  });
}

/** Two stubby legs seen from the front or back; walking, they lift in turn. */
function frontLegs(
  g: SoftGrid,
  mid: number,
  apart: number,
  top: number,
  foot: number,
  r: number,
  s: number,
  leg: string,
  hoof: string,
): void {
  for (const side of [-1, 1]) {
    const to = s === side ? foot - 1 : foot;
    capsule(g, mid + side * apart, top, mid + side * apart, to - r * 0.4, r, leg);
    tint(g, mid + side * apart, to, r + 0.6, 0.6, hoof, leg);
  }
}

// ── The cow ──────────────────────────────────────────────────────────────────

const COW: Readonly<Record<string, Rgba>> = {
  w: hexToRgba('#fdf6e9'),
  s: hexToRgba('#e6d6bd'),
  b: hexToRgba('#b57c50'),
  n: hexToRgba('#f6b7ad'),
  m: hexToRgba('#cf7f78'),
  c: hexToRgba('#f7c3b4'),
  h: hexToRgba('#ecdcb4'),
  k: hexToRgba('#6b4c3a'),
  e: hexToRgba('#2a2026'),
  j: hexToRgba('#6a4028'),
  r: hexToRgba('#d94f42'),
  y: hexToRgba('#f6cc52'),
};

function cowSide(pose: Pose): SoftGrid {
  const g = softGrid(24, 22);
  const lying = down(pose);
  const grazing = pose === 'graze';
  const bodyY = lying ? 14.6 : 12.6;
  capsule(g, 20.6, bodyY - 2.4, 22, bodyY + 1.4, 0.6, 'w'); // a short tail with a tuft
  ellipse(g, 22, bodyY + 2.2, 0.9, 1.3, 'b');
  if (!lying) sideLegs(g, [8.5, 11.5, 16, 18.6], 16, 20, 1.3, step(pose), 'w', 'k');
  ellipse(g, 13.8, bodyY, 8.2, 6.4, 'w', 's');
  tint(g, 17, bodyY - 2.6, 3.4, 2.6, 'b'); // patches
  tint(g, 12.6, bodyY + 2.4, 2, 1.6, 'b');
  const hx = grazing ? 5.6 : 6.4;
  const hy = grazing ? 14.6 : pose === 'sleep' ? 14.8 : lying ? 11.8 : 9;
  tint(g, hx + 0.8, hy + 1, 5.4, 4.8, 's'); // the head's soft shadow on the body
  capsule(g, hx - 0.6, hy - 4, hx - 1, hy - 5.2, 0.6, 'h'); // little horns
  capsule(g, hx + 2, hy - 4, hx + 2.4, hy - 5.2, 0.6, 'h');
  ellipse(g, hx, hy, 5, 4.6, 'w');
  tint(g, hx + 2.6, hy - 2.4, 2.4, 2.4, 'b', 'w'); // a patch by the ear
  capsule(g, hx + 4, hy - 1.6, hx + 5.6, hy - 0.4, 1, 'b'); // a floppy ear
  ellipse(g, hx - 2.4, hy + 2, 2.7, 2.1, 'n'); // a wide pink muzzle
  put(g, hx - 3.8, hy + 1.6, 'm');
  put(g, hx - 2, hy + 1.6, 'm');
  eye(g, hx - 0.6, hy - 2, pose === 'sleep', 1);
  put(g, hx + 1.4, hy + 1.2, 'c'); // rosy cheeks
  put(g, hx + 2.2, hy + 1.2, 'c');
  if (!grazing && !lying) {
    put(g, hx + 2.4, hy + 4.4, 'r'); // collar and bell
    put(g, hx + 3.4, hy + 3.6, 'r');
    ellipse(g, hx + 1.6, hy + 5.6, 1, 1, 'y');
  }
  outline(g);
  return g;
}

function cowFront(pose: Pose, back: boolean): SoftGrid {
  const g = softGrid(24, 22);
  const mid = 11.5;
  const lying = down(pose);
  const bodyY = lying ? 15 : 13;
  const ears = (hy: number, spread: number): void => {
    for (const side of [-1, 1]) {
      capsule(g, mid + side * spread, hy - 1.6, mid + side * (spread + 2.2), hy - 0.6, 1.1, 'b');
      capsule(g, mid + side * 2.5, hy - 4, mid + side * 3, hy - 5.2, 0.6, 'h');
    }
  };
  if (!lying) frontLegs(g, mid, 3.4, 16.5, 20, 1.5, step(pose), 'w', 'k');
  if (back) {
    // Going away: the head peeps over a round back, the tail swings down the middle.
    const hy = lying ? 9.4 : 7;
    ears(hy, 4.4);
    ellipse(g, mid, hy, 4.4, 3.8, 'w');
    tint(g, mid + 2.4, hy - 1.4, 2.2, 2.2, 'b', 'w');
    ellipse(g, mid, bodyY, 8.9, lying ? 5.4 : 6.3, 's');
    ellipse(g, mid, bodyY + 0.6, 8.7, lying ? 4.8 : 5.7, 'w', 's');
    tint(g, mid - 3.6, bodyY - 1.6, 2.8, 2.4, 'b');
    tint(g, mid + 4.4, bodyY + 1.6, 2, 2, 'b');
    capsule(g, mid + 0.5, bodyY - 2, mid + 0.5, bodyY + 1.4, 0.6, 's');
    ellipse(g, mid + 0.5, bodyY + 2.4, 1.1, 1.4, 'b');
    outline(g);
    return g;
  }
  ellipse(g, mid, bodyY, 8.9, lying ? 5.4 : 6.3, 'w', 's');
  tint(g, mid - 6.4, bodyY + 1.4, 2.2, 2.4, 'b');
  const hy = pose === 'graze' ? 13.6 : pose === 'sleep' ? 12.8 : lying ? 11.4 : 9;
  tint(g, mid, hy + 1.2, 6.2, 5, 's');
  ears(hy, 5);
  ellipse(g, mid, hy, 5.6, 4.6, 'w');
  tint(g, mid + 3.6, hy - 2, 2.6, 2.8, 'b', 'w'); // a patch over one eye
  ellipse(g, mid, hy + 2.6, 3.9, 2.2, 'n');
  put(g, mid - 1.5, hy + 2, 'm');
  put(g, mid + 1.5, hy + 2, 'm');
  eye(g, mid - 3.5, hy - 1.4, pose === 'sleep', 1);
  eye(g, mid + 3.5, hy - 1.4, pose === 'sleep', -1);
  put(g, mid - 4.5, hy + 1.2, 'c');
  put(g, mid + 4.5, hy + 1.2, 'c');
  if (pose !== 'graze' && pose !== 'sleep') {
    ellipse(g, mid, hy + 5.6, 1.1, 1.1, 'y'); // the bell under its chin
    put(g, mid - 1.5, hy + 5, 'r');
    put(g, mid + 1.5, hy + 5, 'r');
  }
  outline(g);
  return g;
}

// ── The sheep ────────────────────────────────────────────────────────────────

const SHEEP: Readonly<Record<string, Rgba>> = {
  w: hexToRgba('#fbf7f0'),
  s: hexToRgba('#d2c8d2'),
  f: hexToRgba('#f3d3b8'),
  d: hexToRgba('#d9a98a'),
  k: hexToRgba('#8a6a5e'),
  e: hexToRgba('#2a2026'),
  j: hexToRgba('#6a4028'),
  c: hexToRgba('#f5a9a0'),
  p: hexToRgba('#cf7f78'),
};

/** A round cloud of wool: puffs all round a plump middle, laid with rows of little curls. */
function wool(g: SoftGrid, cx: number, cy: number, rx: number, ry: number): void {
  const puffs = 10;
  for (const low of [true, false]) {
    for (let i = 0; i < puffs; i++) {
      const a = ((i + 0.5) / puffs) * Math.PI * 2;
      if (Math.sin(a) > 0.5 !== low) continue;
      const x = cx + Math.cos(a) * (rx - 2);
      const y = cy + Math.sin(a) * (ry - 2);
      ellipse(g, x, y, 2.3, 2.3, low ? 's' : 'w');
    }
  }
  ellipse(g, cx, cy - 0.4, rx - 1.4, ry - 1.4, 'w', 's');
  // Curls: little hooks of shade, laid like bricks (kept off the edge, where the puffs are).
  for (let row = -1; row <= 1; row++) {
    for (let col = -2; col <= 2; col++) {
      const x = Math.round(cx + col * 4 + (row === 0 ? 0 : 2) - 1);
      const y = Math.round(cy - 0.6 + row * 3);
      if (Math.hypot((x + 1 - cx) / (rx - 2), (y - cy) / (ry - 1.6)) > 1) continue;
      put(g, x, y, 's');
      put(g, x + 1, y + 1, 's');
      put(g, x + 2, y, 's');
    }
  }
}

function sheepSide(pose: Pose): SoftGrid {
  const g = softGrid(20, 18);
  const lying = down(pose);
  const grazing = pose === 'graze';
  const bodyY = lying ? 10.4 : 8.4;
  if (!lying) sideLegs(g, [7.6, 9.8, 13.4, 15.4], 12.4, 16, 0.9, step(pose), 'f', 'k');
  wool(g, 11, bodyY, 7.4, 6.7);
  const hx = grazing ? 4.4 : 5;
  const hy = grazing ? 12.2 : pose === 'sleep' ? 12.4 : lying ? 10.4 : 8.4;
  tint(g, hx + 0.8, hy + 0.6, 4.6, 4.2, 's');
  ellipse(g, hx, hy, 4, 3.7, 'f');
  ellipse(g, hx + 1.4, hy - 3, 2.5, 1.6, 'w'); // a woolly cap
  ellipse(g, hx - 1, hy - 2.8, 1.6, 1.5, 'w');
  capsule(g, hx + 3.2, hy - 0.8, hx + 4.2, hy + 0.8, 1, 'd'); // a floppy ear
  eye(g, hx - 0.8, hy - 0.6, pose === 'sleep', 1);
  put(g, hx - 3.4, hy + 0.8, 'p'); // nose
  put(g, hx + 0.6, hy + 1.6, 'c'); // rosy cheek
  put(g, hx + 1.4, hy + 1.6, 'c');
  outline(g);
  return g;
}

function sheepFront(pose: Pose, back: boolean): SoftGrid {
  const g = softGrid(20, 18);
  const mid = 9.5;
  const lying = down(pose);
  const bodyY = lying ? 10.4 : 8.6;
  if (!lying) frontLegs(g, mid, 2.6, 13, 16, 1.1, step(pose), 'f', 'k');
  if (back) {
    for (const side of [-1, 1]) {
      capsule(g, mid + side * 4.6, bodyY - 4.4, mid + side * 6.4, bodyY - 4, 1, 'd');
    }
    wool(g, mid, bodyY, 8.5, 6.8);
    ellipse(g, mid, bodyY + 2.4, 1.8, 1.6, 's'); // a stubby tail
    ellipse(g, mid, bodyY + 2, 1.4, 1.2, 'w');
    outline(g);
    return g;
  }
  wool(g, mid, bodyY, 8.5, 6.8);
  const hy = pose === 'graze' ? 12 : pose === 'sleep' ? 12 : lying ? 11 : 9.4;
  tint(g, mid, hy + 0.6, 4.6, 4, 's');
  for (const side of [-1, 1]) {
    capsule(g, mid + side * 4.8, hy - 0.6, mid + side * 6.2, hy + 0.8, 1, 'd');
  }
  ellipse(g, mid, hy, 4.7, 3.7, 'f');
  for (const dx of [-2, 0, 2]) ellipse(g, mid + dx, hy - 3.2, 1.8, 1.5, 'w'); // the woolly cap
  eye(g, mid - 1.5, hy - 0.6, pose === 'sleep', -1);
  eye(g, mid + 1.5, hy - 0.6, pose === 'sleep', 1);
  put(g, mid - 0.5, hy + 1.6, 'p');
  put(g, mid + 0.5, hy + 1.6, 'p');
  for (const dx of [-3.5, -2.5, 2.5, 3.5]) put(g, mid + dx, hy + 1.4, 'c');
  outline(g);
  return g;
}

// ── The llama ────────────────────────────────────────────────────────────────

const LLAMA: Readonly<Record<string, Rgba>> = {
  w: hexToRgba('#fbf0da'),
  s: hexToRgba('#e6d3b0'),
  m: hexToRgba('#fffaf0'),
  h: hexToRgba('#d8a670'),
  k: hexToRgba('#a3805c'),
  e: hexToRgba('#2a2026'),
  j: hexToRgba('#6a4028'),
  p: hexToRgba('#b5736a'),
  c: hexToRgba('#f5b3a2'),
  i: hexToRgba('#f2b8a8'),
  r: hexToRgba('#d94f42'),
  t: hexToRgba('#3fa3b0'),
  y: hexToRgba('#f6cc52'),
};

/** The striped blanket over the back, with tassels along its lower edge. */
function blanket(g: SoftGrid, left: number, right: number, top: number): void {
  const rows = ['r', 't', 'r', 'y'] as const;
  rows.forEach((letter, dy) => {
    for (let x = left; x <= right; x++) {
      if (g.cells[top + dy]?.[x] === '.') continue;
      if (letter === 'y' && x % 2 === 1) continue;
      put(g, x, top + dy, letter === 't' && x % 2 === 1 ? 'y' : letter);
    }
  });
}

function llamaSide(pose: Pose): SoftGrid {
  const g = softGrid(20, 24);
  const lying = down(pose);
  const grazing = pose === 'graze';
  const bodyY = lying ? 18 : grazing ? 14.8 : 15.6;
  ellipse(g, 17.6, bodyY - 2.2, 1.2, 1.4, 'w'); // a fluffy tail
  if (!lying) sideLegs(g, [8.6, 11.4, 14, 16.6], 18.6, 22, 1, step(pose), 'w', 'k');
  ellipse(g, 11.8, bodyY + (lying ? 0 : 0.2), 6.6, lying ? 4.7 : 5, 'w', 's');
  const hx = grazing ? 4.4 : 6.6;
  const hy = grazing ? 18 : pose === 'sleep' ? 13.4 : lying ? 11 : 7.2;
  // A thick woolly neck, from the chest up to the head (or down to the grass).
  if (grazing) {
    capsule(g, 9, 13.6, hx + 1.4, hy - 0.8, 2.2, 'w');
    tint(g, 9.4, 17.4, 2.4, 2, 's', 'w'); // the shade under it
  } else capsule(g, 8.8, bodyY - 0.6, hx + 1.3, hy + 1, 2.8, 'w');
  blanket(g, 10, 15, Math.round(bodyY) - 4);
  tint(g, hx + 0.7, hy + 0.9, 4.1, 3.7, 's', 'w');
  const ear = grazing ? 1.2 : 0;
  for (const dx of [-0.2, 2.6]) {
    capsule(g, hx + dx, hy - 3, hx + dx + 0.2 + ear, hy - 4.8, 0.8, grazing ? 'h' : 'w'); // ears, pink inside
    put(g, hx + dx + ear * 0.6, hy - 4, 'i');
  }
  ellipse(g, hx, hy, 4, 3.5, 'w');
  ellipse(g, hx + 0.8, hy - 2.6, 2.2, 1.3, 'h'); // a caramel fringe
  ellipse(g, hx - 2.4, hy + 1, 1.9, 1.6, 'm'); // the muzzle
  put(g, hx - 3.8, hy + 0.6, 'p');
  eye(g, hx - 0.6, hy - 1, pose === 'sleep', 1);
  put(g, hx + 0.8, hy + 1.4, 'c');
  put(g, hx + 1.6, hy + 1.4, 'c');
  outline(g);
  return g;
}

function llamaFront(pose: Pose, back: boolean): SoftGrid {
  const g = softGrid(20, 24);
  const mid = 9.5;
  const lying = down(pose);
  const bodyY = lying ? 18 : 16;
  if (!lying) frontLegs(g, mid, 2.6, 19, 22, 1.3, step(pose), 'w', 'k');
  const grazing = pose === 'graze';
  const hy = grazing ? (back ? 12 : 16.6) : pose === 'sleep' ? 12.6 : lying ? 11 : 7.4;
  const ears = (): void => {
    for (const side of [-1, 1]) {
      capsule(g, mid + side * 2.2, hy - 2.6, mid + side * 2.6, hy - 4.8, 0.9, 'w');
      if (!back) put(g, mid + side * 2.5, hy - 4, 'i');
    }
  };
  if (back) {
    ears();
    ellipse(g, mid, hy, 4.2, 3.4, 'w');
    ellipse(g, mid, hy - 2, 2.4, 1.6, 'h');
    capsule(g, mid, hy + 2, mid, bodyY - 3, 2.8, 'w');
    tint(g, mid, bodyY - 3.4, 5, 1.6, 's', 'w');
    ellipse(g, mid, bodyY + 0.2, 7.4, lying ? 4.7 : 5.4, 'w', 's');
    blanket(g, 2, 17, Math.round(bodyY) - 3);
    ellipse(g, mid, bodyY + 2.4, 1.6, 1.6, 's'); // the fluffy tail
    ellipse(g, mid, bodyY + 2, 1.2, 1.2, 'w');
    outline(g);
    return g;
  }
  ellipse(g, mid, bodyY, 7.4, lying ? 4.7 : 5.5, 'w', 's');
  blanket(g, 2, 17, Math.round(bodyY) - 2);
  if (!grazing) {
    capsule(g, mid, bodyY - 1, mid, hy + 2, 3, 'w'); // the neck, with a woolly bib
    ellipse(g, mid, bodyY, 2.9, 2.2, 'w');
  }
  tint(g, mid, hy + 1, 4.2, 3.6, 's', 'w');
  ears();
  ellipse(g, mid, hy, 4.5, 3.5, 'w');
  for (const dx of [-1.5, 0, 1.5]) ellipse(g, mid + dx, hy - 2.6, 1.3, 1.3, 'h'); // the fringe
  ellipse(g, mid, hy + 1.6, 2.2, 1.5, 'm');
  put(g, mid - 0.5, hy + 1, 'p');
  put(g, mid + 0.5, hy + 1, 'p');
  eye(g, mid - 2.5, hy - 1, pose === 'sleep', 1);
  eye(g, mid + 2.5, hy - 1, pose === 'sleep', -1);
  for (const dx of [-3.5, 3.5]) put(g, mid + dx, hy + 1.4, 'c');
  outline(g);
  return g;
}

// ── Strips ───────────────────────────────────────────────────────────────────

const GRAZERS = [
  { kind: 'cow', side: cowSide, front: cowFront, colors: COW },
  { kind: 'sheep', side: sheepSide, front: sheepFront, colors: SHEEP },
  { kind: 'llama', side: llamaSide, front: llamaFront, colors: LLAMA },
] as const;

function paintView(grazer: (typeof GRAZERS)[number], view: AnimalView, pose: Pose): PixelCanvas {
  const grid = view === 'side' ? grazer.side(pose) : grazer.front(pose, view === 'back');
  return paintCreature(grid, grazer.colors, 'ejmz');
}

export function paintGrazerSprites(): SpriteSource[] {
  if (POSES.length !== ANIMAL_FRAME_COUNT) throw new Error('one frame per pose');
  return GRAZERS.flatMap((grazer) =>
    ANIMAL_VIEWS.map((view) => ({
      key: animalKey(grazer.kind, view),
      frames: POSES.map((pose) => paintView(grazer, view, pose)),
    })),
  );
}
