// Small helpers for the views painted on their own canvas (the sky from the lookout, the sea
// from the lighthouse): colours as CSS, hard-pixel discs, and spare canvases to keep things on.
export type Context = CanvasRenderingContext2D;
export type Rgb = readonly [r: number, g: number, b: number];

export const css = ([r, g, b]: Rgb, alpha = 1): string =>
  `rgba(${String(Math.round(r))},${String(Math.round(g))},${String(Math.round(b))},${alpha.toFixed(3)})`;

/** A filled circle in hard pixels. */
export function disc(g: Context, cx: number, cy: number, r: number): void {
  for (let y = Math.ceil(-r); y <= r; y++) {
    const half = Math.floor(Math.sqrt(r * r - y * y));
    g.fillRect(Math.round(cx) - half, Math.round(cy) + y, half * 2 + 1, 1);
  }
}

/** A canvas to keep something painted on. */
export function sheet(
  width: number,
  height: number,
): { canvas: HTMLCanvasElement; g: Context | null } {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return { canvas, g: canvas.getContext('2d') };
}
