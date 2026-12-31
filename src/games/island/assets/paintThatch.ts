// A thatched roof: a big rounded dome of straw laid in thick coats, each with a ragged foot and the shade of
// the coat above on it, a stitched ridge cut in scallops along the crown, and a deep eave arching up over
// the door. (The straw's tones are the roof's own, so the winter snow finds it.)
import { hashString } from '@/shared/engine/random';
import { setPixel, type PixelCanvas } from '@/shared/render/pixelCanvas';
import { PALETTE } from './palette';
import { roofTones } from './roofing';

const DOME = { x: 39.5, base: 55, rx: 40, ry: 46 } as const;
const COAT_PX = 8;
/** The ridge's coat: how deep it is at the crown, and its scallops. */
const RIDGE = { deep: 9, scallop: 9 } as const;
const EAVE_PX = 3;

const chance = (a: number, b: number): number => (hashString(`straw ${a}:${b}`) % 97) / 97;

export interface ThatchOver {
  readonly doorX: number;
  readonly archHalf: number;
  readonly archTop: number;
}

export function paintThatch(c: PixelCanvas, over: ThatchOver): void {
  const { x: cx, base, rx, ry } = DOME;
  const t = PALETTE.thatch;
  const tones = roofTones(t);
  const at = (level: number): (typeof tones)[number] =>
    tones[Math.min(6, Math.max(0, Math.round(level)))] ?? t.base;
  /** The eave arches up over the door, the straw curving round it. */
  const foot = (x: number): number => {
    const dx = (x - over.doorX) / over.archHalf;
    if (Math.abs(dx) > 1) return base + 1;
    return Math.round(base + 1 - (base + 2 - over.archTop) * Math.sqrt(1 - dx * dx));
  };
  const crown = base - ry;
  for (let x = 0; x < c.width; x++) {
    const out = (x - cx) / rx;
    if (Math.abs(out) >= 1) continue;
    const top = Math.round(base - ry * Math.sqrt(1 - out * out));
    const under = foot(x);
    const droop = out * out * 7; // the coats hang lower at the sides
    for (let y = top; y <= under; y++) {
      if (y === top || y === under || x === 0) {
        setPixel(c, x, y, t.outline);
        continue;
      }
      const down = (y - crown) / ry;
      // Straws: each column its own tone, changing from coat to coat.
      const ragged = Math.floor(chance(x, 7) * 2.4);
      const along = y - crown - droop + ragged;
      const coat = Math.floor(along / COAT_PX);
      const v = along - coat * COAT_PX;
      let level = 3.1 - out * 1.5 - down * 1.3 + (chance(x, coat) - 0.5) * 1.9;
      if (v < 1.2)
        level = 0.6; // in the shade of the coat above
      else if (v < 2.6) level -= 1;
      else if (v > COAT_PX - 1.8) level += 0.9; // the ends of the straws catch the light
      if (y - top < 2) level += 1.2;
      // The ridge: a coat of its own over the crown, stitched down with crossing rods.
      const u = (x + 4) % RIDGE.scallop;
      const hang = Math.round(Math.sin((u / (RIDGE.scallop - 1)) * Math.PI) * 3);
      const depth = y - top;
      const reach = RIDGE.deep - Math.round(out * out * 12) + hang;
      if (Math.abs(out) < 0.62 && depth <= reach) {
        level = 4.3 - out * 1.7 + (chance(x, 40) - 0.5) * 1.2;
        const cross = (depth + x) % 6 === 0 || (depth - x + 600) % 6 === 0;
        if (depth === reach) level = 0;
        else if (depth === reach - 1) level += 0.8;
        else if (depth > 2 && depth < 8 && cross) level = 1;
      }
      setPixel(c, x, y, y >= under - EAVE_PX ? at(y === under - EAVE_PX ? 2 : 0) : at(level));
    }
  }
  // The dome's edges, where it runs too steeply for the columns to close it.
  for (let y = crown; y <= base; y++) {
    const half = rx * Math.sqrt(Math.max(0, 1 - ((base - y) / ry) ** 2));
    for (const x of [
      Math.max(0, Math.round(cx - half)),
      Math.min(c.width - 1, Math.round(cx + half)),
    ]) {
      setPixel(c, x, y, t.outline);
    }
  }
}
