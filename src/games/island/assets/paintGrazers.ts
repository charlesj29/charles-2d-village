// The pasture's animals, soft and round like the chickens and the rabbits:
// a cream cow with brown patches, little horns and a bell on a red collar
// (24×20), a fluffy white sheep with a dark face (16×16), and a tall llama
// with banana ears and a striped blanket (16×24). Side views face left
// (mirrored for right); front views come towards you, back views go away.
// Every strip has six frames: stand, graze (head down), two walk steps, lying
// down, asleep. All views of an animal share one canvas size (the renderer
// swaps views on one plane).
import type { SpriteSource } from '@/shared/render/atlasLayout';
import { hexToRgba, type Rgba } from '@/shared/render/pixelCanvas';
import { ANIMAL_FRAME_COUNT, ANIMAL_VIEWS, animalKey, type AnimalView } from './animalFrames';
import { capsule, ellipse, outline, put, softCanvas, softGrid, type SoftGrid } from './softShapes';

type Pose = 'stand' | 'graze' | 'walkA' | 'walkB' | 'lie' | 'sleep';
const POSES: readonly Pose[] = ['stand', 'graze', 'walkA', 'walkB', 'lie', 'sleep'];

const step = (pose: Pose): number => (pose === 'walkA' ? 1 : pose === 'walkB' ? -1 : 0);
const down = (pose: Pose): boolean => pose === 'lie' || pose === 'sleep';

// ── The cow ──────────────────────────────────────────────────────────────────

const COW: Readonly<Record<string, Rgba>> = {
  o: hexToRgba('#4a3428'),
  w: hexToRgba('#fbf3e4'),
  s: hexToRgba('#e2d4bc'),
  b: hexToRgba('#9a6a44'),
  n: hexToRgba('#f2aaa0'),
  h: hexToRgba('#e8d8b0'),
  k: hexToRgba('#5a4434'),
  e: hexToRgba('#2a2026'),
  r: hexToRgba('#d0483c'),
  y: hexToRgba('#f2c64a'),
};

function cowSide(pose: Pose): SoftGrid {
  const g = softGrid(24, 20);
  const s = step(pose);
  const lying = down(pose);
  const bodyY = lying ? 14.5 : 11;
  if (!lying) {
    for (const [x, d] of [
      [7, s],
      [9.5, -s],
      [15.5, -s],
      [18, s],
    ] as const) {
      capsule(g, x, 13, x + d * 0.7, 17.6, 0.9, 'w');
      put(g, x + d * 0.7, 18.2, 'k');
    }
  }
  capsule(g, 20, bodyY - 1.6, 21.6, bodyY + 3, 0.5, 'b'); // the tail
  put(g, 21.6, bodyY + 3.6, 'b');
  ellipse(g, 13, bodyY, 7.6, lying ? 3.6 : 4.2, 'w', 's');
  ellipse(g, 15.5, bodyY - 1, 2.6, 2, 'b'); // patches
  ellipse(g, 9.5, bodyY + 1, 1.8, 1.4, 'b');
  const grazing = pose === 'graze';
  const hx = grazing ? 4 : 4.6;
  const hy = grazing ? 14.4 : lying ? bodyY - 3.6 : 8.6;
  capsule(g, 6.5, hy - 2.2, 8.2, hy - 2.8, 0.6, 'b'); // an ear
  capsule(g, 5.4, hy - 2.4, 6.2, hy - 3.8, 0.45, 'h'); // a little horn
  ellipse(g, hx, hy, 3, 2.6, 'w');
  ellipse(g, hx - 1.8, hy + 1.4, 1.8, 1.4, 'n'); // pink muzzle
  put(g, hx - 2.6, hy + 1.2, 'k');
  if (pose === 'sleep') put(g, hx, hy - 0.4, 'k');
  else put(g, hx - 0.2, hy - 0.6, 'e');
  if (!grazing) {
    put(g, hx + 1.2, hy + 2.8, 'r'); // collar and bell
    put(g, hx + 0.6, hy + 3.4, 'y');
  }
  outline(g);
  return g;
}

function cowFront(pose: Pose, back: boolean): SoftGrid {
  const g = softGrid(24, 20);
  const mid = 11.5;
  const s = step(pose);
  const lying = down(pose);
  const bodyY = lying ? 14.5 : 11.5;
  if (!lying) {
    capsule(g, mid - 2.4, 13, mid - 2.4, s > 0 ? 17 : 17.6, 1, 'w');
    capsule(g, mid + 2.4, 13, mid + 2.4, s < 0 ? 17 : 17.6, 1, 'w');
    put(g, mid - 2.4, 18.2, 'k');
    put(g, mid + 2.4, 18.2, 'k');
  }
  ellipse(g, mid, bodyY, 5.2, lying ? 3.4 : 4, 'w', 's');
  ellipse(g, mid + 2.4, bodyY - 1, 1.8, 1.6, 'b');
  if (back) {
    capsule(g, mid, bodyY - 1, mid, bodyY + 3.4, 0.5, 'b'); // the tail hangs down the middle
    const hy = lying ? bodyY - 4.6 : 6.6;
    ellipse(g, mid, hy, 2.8, 2.2, 'w');
    capsule(g, mid - 2.6, hy - 0.6, mid - 4.2, hy - 1.2, 0.6, 'b');
    capsule(g, mid + 2.6, hy - 0.6, mid + 4.2, hy - 1.2, 0.6, 'b');
  } else {
    const hy = pose === 'graze' ? 12.4 : lying ? bodyY - 3.2 : 8;
    capsule(g, mid - 2.8, hy - 1.6, mid - 4.6, hy - 2.2, 0.6, 'b'); // ears
    capsule(g, mid + 2.8, hy - 1.6, mid + 4.6, hy - 2.2, 0.6, 'b');
    capsule(g, mid - 1.6, hy - 2.4, mid - 2.4, hy - 3.8, 0.45, 'h'); // horns
    capsule(g, mid + 1.6, hy - 2.4, mid + 2.4, hy - 3.8, 0.45, 'h');
    ellipse(g, mid, hy, 3.2, 2.8, 'w');
    ellipse(g, mid, hy + 1.8, 2.4, 1.3, 'n');
    put(g, mid - 1, hy + 1.8, 'k');
    put(g, mid + 1, hy + 1.8, 'k');
    const eye = pose === 'sleep' ? 'k' : 'e';
    put(g, mid - 1.4, hy - 0.6, eye);
    put(g, mid + 1.4, hy - 0.6, eye);
    if (pose !== 'graze') {
      put(g, mid, hy + 3.4, 'r');
      put(g, mid, hy + 4.2, 'y');
    }
  }
  outline(g);
  return g;
}

// ── The sheep ────────────────────────────────────────────────────────────────

const SHEEP: Readonly<Record<string, Rgba>> = {
  o: hexToRgba('#4a4048'),
  w: hexToRgba('#fbfaf6'),
  s: hexToRgba('#dedad2'),
  d: hexToRgba('#4e4450'),
  e: hexToRgba('#f4f0e8'),
  p: hexToRgba('#e8a8a8'),
};

/** A cloud of wool: a few round puffs. */
function wool(g: SoftGrid, cx: number, cy: number, rx: number, ry: number): void {
  ellipse(g, cx, cy, rx, ry, 'w', 's');
  ellipse(g, cx - rx * 0.5, cy - ry * 0.55, rx * 0.5, ry * 0.6, 'w');
  ellipse(g, cx + rx * 0.4, cy - ry * 0.6, rx * 0.5, ry * 0.6, 'w');
}

function sheepSide(pose: Pose): SoftGrid {
  const g = softGrid(16, 16);
  const s = step(pose);
  const lying = down(pose);
  const bodyY = lying ? 11.4 : 9;
  if (!lying) {
    for (const [x, d] of [
      [5.6, s],
      [7.4, -s],
      [10.4, -s],
      [12.2, s],
    ] as const) {
      capsule(g, x, 11, x + d * 0.6, 14.4, 0.5, 'd');
    }
  }
  wool(g, 9, bodyY, 4.8, 3.4);
  const grazing = pose === 'graze';
  const hx = grazing ? 3.4 : 3.6;
  const hy = grazing ? 11.6 : lying ? bodyY - 1.4 : 7.6;
  capsule(g, hx + 1.4, hy - 1, hx + 2.6, hy - 0.6, 0.5, 'd'); // the ear
  ellipse(g, hx, hy, 2.1, 1.9, 'd');
  ellipse(g, hx + 1.2, hy - 1.6, 1.2, 0.9, 'w'); // a tuft of wool on top
  if (pose === 'sleep') put(g, hx - 0.4, hy - 0.2, 's');
  else put(g, hx - 0.6, hy - 0.4, 'e');
  outline(g);
  return g;
}

function sheepFront(pose: Pose, back: boolean): SoftGrid {
  const g = softGrid(16, 16);
  const mid = 7.5;
  const s = step(pose);
  const lying = down(pose);
  const bodyY = lying ? 11.4 : 9.4;
  if (!lying) {
    capsule(g, mid - 1.8, 11, mid - 1.8, s > 0 ? 13.8 : 14.4, 0.55, 'd');
    capsule(g, mid + 1.8, 11, mid + 1.8, s < 0 ? 13.8 : 14.4, 0.55, 'd');
  }
  wool(g, mid, bodyY, 4.6, 3.6);
  if (back) {
    put(g, mid, bodyY + 2.6, 's'); // a stubby tail
    ellipse(g, mid, bodyY - 3.4, 1.8, 1.2, 'w');
  } else {
    // The face hangs low in front of the wool (so it reads clearly against it).
    const hy = pose === 'graze' ? 11.8 : lying ? bodyY - 0.4 : 9.6;
    // A dark face in front of the wool: two clear eyes, a pink nose, small ears to the sides
    // and a tuft of wool on top.
    ellipse(g, mid, hy + 0.8, 2.1, 2.5, 'd');
    put(g, mid - 2.6, hy + 0.2, 'd');
    put(g, mid + 2.6, hy + 0.2, 'd');
    ellipse(g, mid, hy - 1.6, 1.3, 0.6, 'w');
    const eye = pose === 'sleep' ? 's' : 'e';
    put(g, mid - 1.2, hy + 0.5, eye);
    put(g, mid + 1.2, hy + 0.5, eye);
    put(g, mid, hy + 2.2, 'p');
  }
  outline(g);
  return g;
}

// ── The llama ────────────────────────────────────────────────────────────────

const LLAMA: Readonly<Record<string, Rgba>> = {
  o: hexToRgba('#5a4434'),
  w: hexToRgba('#f6ead2'),
  s: hexToRgba('#dccaa8'),
  m: hexToRgba('#c8b088'),
  e: hexToRgba('#2a2026'),
  r: hexToRgba('#d0483c'),
  t: hexToRgba('#3a9aa8'),
  y: hexToRgba('#f2c64a'),
};

/** The striped blanket over the back, with tassels along its lower edge. */
function blanket(g: SoftGrid, cx: number, cy: number, half: number): void {
  for (let x = Math.round(cx - half); x <= Math.round(cx + half); x++) {
    put(g, x, cy - 1, 'r');
    put(g, x, cy, x % 2 === 0 ? 't' : 'r');
    put(g, x, cy + 1, 'r');
    if (x % 2 === 0) put(g, x, cy + 2, 'y');
  }
}

function llamaSide(pose: Pose): SoftGrid {
  const g = softGrid(16, 24);
  const s = step(pose);
  const lying = down(pose);
  const bodyY = lying ? 19.6 : 16;
  if (!lying) {
    for (const [x, d] of [
      [6, s],
      [7.8, -s],
      [11.2, -s],
      [13, s],
    ] as const) {
      capsule(g, x, 18, x + d * 0.6, 22.4, 0.6, 'w');
    }
  }
  capsule(g, 14.4, bodyY - 1.4, 15, bodyY + 0.4, 0.6, 'w'); // the tail
  ellipse(g, 9.6, bodyY, 5, 3, 'w', 's');
  blanket(g, 10, bodyY - 1.6, 3);
  const grazing = pose === 'graze';
  // The long neck up to the head (down to the grass when grazing).
  const hx = grazing ? 3 : 4;
  const hy = grazing ? 19.4 : lying ? bodyY - 9 : 5.8;
  capsule(g, 5.6, bodyY - 0.6, hx + 1, hy + 1, 1.4, 'w');
  capsule(g, hx + 0.8, hy - 1.6, hx + 1, hy - 4, 0.5, 'w'); // banana ears
  capsule(g, hx + 2, hy - 1.4, hx + 2.4, hy - 3.8, 0.5, 'w');
  ellipse(g, hx, hy, 2.4, 1.8, 'w');
  ellipse(g, hx - 1.6, hy + 0.6, 1.2, 1, 'm'); // the muzzle
  if (pose === 'sleep') put(g, hx - 0.2, hy - 0.4, 'o');
  else put(g, hx - 0.2, hy - 0.4, 'e');
  outline(g);
  return g;
}

function llamaFront(pose: Pose, back: boolean): SoftGrid {
  const g = softGrid(16, 24);
  const mid = 7.5;
  const s = step(pose);
  const lying = down(pose);
  const bodyY = lying ? 19.6 : 16.2;
  if (!lying) {
    capsule(g, mid - 2, 18, mid - 2, s > 0 ? 21.8 : 22.4, 0.6, 'w');
    capsule(g, mid + 2, 18, mid + 2, s < 0 ? 21.8 : 22.4, 0.6, 'w');
  }
  ellipse(g, mid, bodyY, 3.8, 3, 'w', 's');
  blanket(g, mid, bodyY - 1.2, 3);
  const grazing = pose === 'graze' && !back;
  const hy = grazing ? 18.6 : lying ? bodyY - 9 : 5.2;
  capsule(g, mid, bodyY - 2, mid, hy + 1, 1.5, 'w'); // the neck
  capsule(g, mid - 1.4, hy - 1.4, mid - 1.8, hy - 4, 0.5, 'w'); // ears
  capsule(g, mid + 1.4, hy - 1.4, mid + 1.8, hy - 4, 0.5, 'w');
  ellipse(g, mid, hy, 2.2, 1.9, 'w');
  if (back) {
    put(g, mid, bodyY + 2.6, 'w'); // the tail
  } else {
    ellipse(g, mid, hy + 1, 1.2, 0.9, 'm');
    const eye = pose === 'sleep' ? 'o' : 'e';
    put(g, mid - 1.1, hy - 0.4, eye);
    put(g, mid + 1.1, hy - 0.4, eye);
  }
  outline(g);
  return g;
}

// ── Strips ───────────────────────────────────────────────────────────────────

const GRAZERS = [
  { kind: 'cow', side: cowSide, front: cowFront, colors: COW },
  { kind: 'sheep', side: sheepSide, front: sheepFront, colors: SHEEP },
  { kind: 'llama', side: llamaSide, front: llamaFront, colors: LLAMA },
] as const;

function paintView(
  grazer: (typeof GRAZERS)[number],
  view: AnimalView,
  pose: Pose,
): ReturnType<typeof softCanvas> {
  const grid = view === 'side' ? grazer.side(pose) : grazer.front(pose, view === 'back');
  return softCanvas(grid, grazer.colors);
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
