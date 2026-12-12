// Recolours the sprite atlas for the season, in place: every seasonal sprite's pixels (see
// `seasonColours`) are set to the season's colours, blended towards the next season's as it comes
// in. The painted (summer) colours are kept, so any season can be shown again, summer exactly as
// painted. Only a few times per change of season does it repaint (the blend goes in steps), never
// per frame. Trees that blossom turn leaf by leaf instead (pink and green would mix to grey).
// A sprite can stand still in a season (the frozen lake edge): all its frames then show
// the first frame's colours.
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { hashCoords } from '@/shared/engine/random';
import { isBlossomTree, isSeasonal, seasonColour, stillInSeason } from '../assets/seasonColours';
import { SEASONS, type Season, type SeasonNow } from '../core/systems/seasons';

/** The blend goes in this many steps (each a repaint of the seasonal pixels). */
const BLEND_STEPS = 8;
const UNCHANGED = -1;
/** This pixel doesn't turn at one moment, it blends. */
const BLENDS = -1;
/** A blossoming tree turns in clumps this wide and high (px). */
const CLUMP_PX = 2;
const HASH_RANGE = 2 ** 32;

export interface SeasonPainter {
  /** Shows a season (and how far the next has blended in); `indoors`: shadows stay as painted. */
  show: (now: SeasonNow, indoors?: boolean) => void;
}

interface Pixels {
  /** Where each seasonal pixel is in the atlas data (its red byte). */
  readonly at: Int32Array;
  /** Its painted colour (0xRRGGBB). */
  readonly painted: Int32Array;
  /** Whether it belongs to a shadow (left as painted indoors). */
  readonly shadow: Uint8Array;
  /** How far into the blend it turns, all at once (BLENDS: it goes over gradually). */
  readonly turnsAt: Float32Array;
  /** Its colour in each season (UNCHANGED: as painted). */
  readonly bySeason: Readonly<Record<Season, Int32Array>>;
}

function collectPixels(atlas: SpriteAtlas): Pixels {
  const image = atlas.texture.image as { data: Uint8Array; width: number };
  const at: number[] = [];
  const painted: number[] = [];
  const shadow: number[] = [];
  const turnsAt: number[] = [];
  const colours: Record<Season, number[]> = { spring: [], summer: [], autumn: [], winter: [] };
  for (const key of atlas.keys()) {
    if (!isSeasonal(key)) continue;
    const frame = atlas.frame(key);
    const width = frame.width * frame.frameCount;
    // (Each sprite has only a few colours: worked out once each.)
    const known = new Map<number, readonly number[]>();
    const isShadow = key.startsWith('shadow_') ? 1 : 0;
    const leafByLeaf = isBlossomTree(key);
    const still = SEASONS.map((season) => frame.frameCount > 1 && stillInSeason(season, key));
    const rgbAt = (x: number, y: number): number => {
      const i = (y * image.width + x) * 4;
      return (
        ((image.data[i] ?? 0) << 16) | ((image.data[i + 1] ?? 0) << 8) | (image.data[i + 2] ?? 0)
      );
    };
    for (let y = frame.y; y < frame.y + frame.height; y++) {
      for (let x = frame.x; x < frame.x + width; x++) {
        const i = (y * image.width + x) * 4;
        if ((image.data[i + 3] ?? 0) === 0) continue;
        const rgb = rgbAt(x, y);
        let seasonal = known.get(rgb);
        if (!seasonal) {
          seasonal = SEASONS.map((season) => seasonColour(season, key, rgb) ?? UNCHANGED);
          known.set(rgb, seasonal);
        }
        // Standing still: the same pixel of the first frame, in the season's colours.
        const first = frame.x + ((x - frame.x) % frame.width);
        const firstRgb = rgbAt(first, y);
        at.push(i);
        painted.push(rgb);
        shadow.push(isShadow);
        const clump = [x - frame.x, y - frame.y].map((v) => Math.floor(v / CLUMP_PX));
        turnsAt.push(
          leafByLeaf ? (hashCoords(clump[0] ?? 0, clump[1] ?? 0, 0) >>> 0) / HASH_RANGE : BLENDS,
        );
        SEASONS.forEach((season, s) =>
          colours[season].push(
            still[s] && first !== x
              ? (seasonColour(season, key, firstRgb) ?? firstRgb)
              : (seasonal[s] ?? UNCHANGED),
          ),
        );
      }
    }
  }
  return {
    at: Int32Array.from(at),
    painted: Int32Array.from(painted),
    shadow: Uint8Array.from(shadow),
    turnsAt: Float32Array.from(turnsAt),
    bySeason: {
      spring: Int32Array.from(colours.spring),
      summer: Int32Array.from(colours.summer),
      autumn: Int32Array.from(colours.autumn),
      winter: Int32Array.from(colours.winter),
    },
  };
}

export function createSeasonPainter(atlas: SpriteAtlas): SeasonPainter {
  const pixels = collectPixels(atlas);
  const data = (atlas.texture.image as { data: Uint8Array }).data;
  // Painted as summer to begin with.
  let shown = 'summer|autumn|0|outdoors';
  return {
    show: (now, indoors = false) => {
      const step = Math.round(Math.min(1, Math.max(0, now.blend)) * BLEND_STEPS) / BLEND_STEPS;
      const key = `${now.season}|${now.next}|${String(step)}|${indoors ? 'indoors' : 'outdoors'}`;
      if (key === shown) return;
      shown = key;
      const from = pixels.bySeason[now.season];
      const to = pixels.bySeason[now.next];
      for (let p = 0; p < pixels.at.length; p++) {
        const painted = pixels.painted[p] ?? 0;
        const keep = indoors && pixels.shadow[p] === 1;
        const a = keep || from[p] === UNCHANGED ? painted : (from[p] ?? painted);
        const b = keep || to[p] === UNCHANGED ? painted : (to[p] ?? painted);
        const i = pixels.at[p] ?? 0;
        const turnsAt = pixels.turnsAt[p] ?? BLENDS;
        const far = turnsAt === BLENDS ? step : step > turnsAt ? 1 : 0;
        for (let c = 0; c < 3; c++) {
          const shift = 16 - c * 8;
          const ca = (a >> shift) & 255;
          const cb = (b >> shift) & 255;
          data[i + c] = Math.round(ca + (cb - ca) * far);
        }
      }
      atlas.texture.needsUpdate = true;
    },
  };
}
