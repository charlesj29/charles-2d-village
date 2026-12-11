// Framing a picture of the game as a postcard: a cream card round it, the greeting, the season and
// the time written below, the site's address small under them, and a stamp with the season's mark.
import type { Season } from '../core/systems/seasons';
import { SEASON_ICONS } from './clockFace';

export interface PostcardCaption {
  /** "Greetings from the island". */
  readonly title: string;
  /** "Winter · 3:20 PM". */
  readonly line: string;
  /** The site's address (where to find the island). */
  readonly address: string;
  readonly season: Season;
}

/** Where everything goes on the card, in its pixels (the picture keeps its own size). */
export interface PostcardLayout {
  readonly width: number;
  readonly height: number;
  /** The card's margin round the picture (and the dark edge round it, this thick). */
  readonly margin: number;
  readonly edge: number;
  /** The writing under the picture: top of the strip, and its text sizes. */
  readonly stripTop: number;
  readonly titleSize: number;
  readonly lineSize: number;
  readonly addressSize: number;
  /** The stamp's square, at the strip's right. */
  readonly stamp: { readonly x: number; readonly y: number; readonly size: number };
}

/** The margin is this share of the picture's shorter side; the writing strip this many margins tall. */
const MARGIN_SHARE = 0.045;
const STRIP_MARGINS = 3.2;
/** ...but never shorter than this (px), so the writing stays readable on a small picture. */
const MIN_STRIP = 60;
/** Text sizes, as shares of the strip's height. */
const TEXT = { title: 0.27, line: 0.18, address: 0.14 } as const;
/** The stamp is this share of the strip's height. */
const STAMP_SHARE = 0.78;

export function postcardLayout(pictureWidth: number, pictureHeight: number): PostcardLayout {
  const margin = Math.max(8, Math.round(Math.min(pictureWidth, pictureHeight) * MARGIN_SHARE));
  const strip = Math.max(MIN_STRIP, Math.round(margin * STRIP_MARGINS));
  const edge = Math.max(2, Math.round(margin / 8));
  const stripTop = margin + pictureHeight;
  const width = pictureWidth + margin * 2;
  const size = Math.round(strip * STAMP_SHARE);
  return {
    width,
    height: stripTop + strip,
    margin,
    edge,
    stripTop,
    titleSize: Math.round(strip * TEXT.title),
    lineSize: Math.round(strip * TEXT.line),
    addressSize: Math.round(strip * TEXT.address),
    stamp: { x: width - margin - size, y: stripTop + Math.round((strip - size) / 2), size },
  };
}

const CARD = '#fff6e0';
const INK = '#3a2416';
const FADED_INK = '#7a5a3e';
const STAMP_PAPER = '#fffdf6';
/** Each season's stamp colour, behind its mark. */
const STAMP_TINT: Readonly<Record<Season, string>> = {
  spring: '#fbe3ec',
  summer: '#e3f3dc',
  autumn: '#fbe6d4',
  winter: '#e1ecf8',
};
const FONT = "'M PLUS Rounded 1c', ui-rounded, system-ui, sans-serif";
/** The season marks are drawn on a 10×10 grid. */
const MARK_CELLS = 10;
/** The mark fills this much of the stamp's coloured middle. */
const MARK_FILL = 0.8;
/** The postmark: faded ink, its rings this big against the stamp, three wavy lines out to the left. */
const POSTMARK = { ink: 'rgb(58 36 22 / 45%)', ring: 0.36, waves: 3, waveLength: 1.3 } as const;

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('the picture did not load'));
    image.src = url;
  });
}

/** A stamp with a perforated edge (little bites out of it), the season's mark in the middle. */
function drawStamp(c: CanvasRenderingContext2D, layout: PostcardLayout, season: Season): void {
  const { x, y, size } = layout.stamp;
  const bite = Math.max(2, Math.round(size / 14));
  c.fillStyle = STAMP_PAPER;
  c.fillRect(x, y, size, size);
  c.fillStyle = CARD;
  for (let i = bite; i < size; i += bite * 2.5) {
    for (const [bx, by] of [
      [x + i, y],
      [x + i, y + size],
      [x, y + i],
      [x + size, y + i],
    ] as const) {
      c.beginPath();
      c.arc(bx, by, bite / 1.4, 0, Math.PI * 2);
      c.fill();
    }
  }
  const inset = bite * 2;
  c.fillStyle = STAMP_TINT[season];
  c.fillRect(x + inset, y + inset, size - inset * 2, size - inset * 2);
  const cell = Math.max(1, Math.floor(((size - inset * 2) * MARK_FILL) / MARK_CELLS));
  const left = x + Math.round((size - cell * MARK_CELLS) / 2);
  const top = y + Math.round((size - cell * MARK_CELLS) / 2);
  for (const [px, py, w, h, fill] of SEASON_ICONS[season]) {
    c.fillStyle = fill;
    c.fillRect(left + px * cell, top + py * cell, w * cell, h * cell);
  }
}

/** A round postmark over the stamp's left edge, with wavy lines running off to the left. */
function drawPostmark(c: CanvasRenderingContext2D, layout: PostcardLayout): void {
  const { x, y, size } = layout.stamp;
  const radius = size * POSTMARK.ring;
  const cx = x;
  const cy = y + size / 2;
  c.strokeStyle = POSTMARK.ink;
  c.lineWidth = Math.max(1.5, size / 30);
  for (const r of [radius, radius * 0.72]) {
    c.beginPath();
    c.arc(cx, cy, r, 0, Math.PI * 2);
    c.stroke();
  }
  const length = size * POSTMARK.waveLength;
  const gap = (radius * 1.2) / POSTMARK.waves;
  for (let i = 0; i < POSTMARK.waves; i++) {
    const wy = cy - gap + i * gap;
    c.beginPath();
    for (let dx = 0; dx <= length; dx += 2) {
      const px = cx - radius - dx;
      const py = wy + Math.sin(dx / (size / 10)) * (size / 28);
      if (dx === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.stroke();
  }
}

/** The postcard as a PNG, from a picture of the game. */
export async function paintPostcard(shot: string, caption: PostcardCaption): Promise<Blob> {
  const picture = await loadImage(shot);
  const layout = postcardLayout(picture.width, picture.height);
  try {
    await Promise.all([
      document.fonts.load(`700 ${String(layout.titleSize)}px ${FONT}`),
      document.fonts.load(`400 ${String(layout.lineSize)}px ${FONT}`),
    ]);
  } catch {
    // The fallback font will do.
  }
  const canvas = document.createElement('canvas');
  canvas.width = layout.width;
  canvas.height = layout.height;
  const c = canvas.getContext('2d');
  if (!c) throw new Error('no 2D canvas');
  c.imageSmoothingEnabled = false;
  c.fillStyle = CARD;
  c.fillRect(0, 0, layout.width, layout.height);
  const { margin, edge } = layout;
  c.fillStyle = INK;
  c.fillRect(margin - edge, margin - edge, picture.width + edge * 2, picture.height + edge * 2);
  c.drawImage(picture, margin, margin);
  // The writing, left; the stamp, right.
  c.textBaseline = 'alphabetic';
  let y = layout.stripTop + Math.round(layout.titleSize * 1.35);
  c.fillStyle = INK;
  c.font = `700 ${String(layout.titleSize)}px ${FONT}`;
  c.fillText(caption.title, margin, y);
  y += Math.round(layout.lineSize * 1.5);
  c.fillStyle = FADED_INK;
  c.font = `400 ${String(layout.lineSize)}px ${FONT}`;
  c.fillText(caption.line, margin, y);
  y += Math.round(layout.addressSize * 1.6);
  c.font = `400 ${String(layout.addressSize)}px ${FONT}`;
  c.fillText(caption.address, margin, y);
  drawStamp(c, layout, caption.season);
  drawPostmark(c, layout);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('no PNG'))), 'image/png');
  });
}
