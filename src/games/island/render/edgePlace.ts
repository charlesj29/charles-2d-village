// Where the marker for somebody out of view goes: at the edge of the screen, the way they are, clear of
// the clock and the buttons. CSS pixels, y down. Pure.
interface Size {
  readonly width: number;
  readonly height: number;
}
interface Point {
  readonly x: number;
  readonly y: number;
}

/** What to keep clear of: a margin all round, and what stands in the corners. */
export interface Clearance {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
  readonly topRight: Size;
  readonly bottomRight: Size;
}

const clamp = (value: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, value));

/** Inside the screen, `margin` from its edges. */
export const isInView = ({ x, y }: Point, { width, height }: Size, margin: number): boolean =>
  x >= margin && y >= margin && x <= width - margin && y <= height - margin;

/** Behind the clock and its notes. */
export const isCovered = ({ x, y }: Point, { width }: Size, { topRight }: Clearance): boolean =>
  x > width - topRight.width && y < topRight.height;

/**
 * On the way from the middle of the screen to `target`, as far out as there is room; `angle`: which way
 * it points from there (degrees clockwise from pointing right).
 */
export function edgePlace(
  target: Point,
  screen: Size,
  clear: Clearance,
): { readonly x: number; readonly y: number; readonly angle: number } {
  const middle = { x: screen.width / 2, y: screen.height / 2 };
  const [dx, dy] = [target.x - middle.x, target.y - middle.y];
  const roomX = (dx < 0 ? middle.x - clear.left : middle.x - clear.right) / (Math.abs(dx) || 1);
  const roomY = (dy < 0 ? middle.y - clear.top : middle.y - clear.bottom) / (Math.abs(dy) || 1);
  const reach = Math.max(0, Math.min(roomX, roomY, 1));
  let x = middle.x + dx * reach;
  let y = middle.y + dy * reach;
  // (Out of a corner that is taken, along whichever edge is the shorter way.)
  const { topRight, bottomRight } = clear;
  const inX = x - (screen.width - topRight.width);
  const inY = topRight.height - y;
  if (inX > 0 && inY > 0) {
    if (inX < inY) x -= inX;
    else y += inY;
  }
  const lowX = x - (screen.width - bottomRight.width);
  const lowY = y - (screen.height - bottomRight.height);
  if (lowX > 0 && lowY > 0) {
    if (lowX < lowY) x -= lowX;
    else y -= lowY;
  }
  x = clamp(x, 0, screen.width);
  y = clamp(y, 0, screen.height);
  return { x, y, angle: (Math.atan2(target.y - y, target.x - x) * 180) / Math.PI };
}
