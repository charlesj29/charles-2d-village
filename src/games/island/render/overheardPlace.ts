// Where the bubble with a villager's words goes on the screen (CSS pixels).
interface Size {
  readonly width: number;
  readonly height: number;
}

/** Kept this far from the edges of the screen; the tail this far from the bubble's corners. */
const EDGE_PX = 8;
const CORNER_PX = 16;

const clamp = (value: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, value));

/**
 * Over the speaker's head, moved in from the edge of the screen with the tail still pointing at
 * them. Null when the speaker is out of sight.
 */
export function placeWords(
  head: { readonly x: number; readonly y: number },
  bubble: Size,
  screen: Size,
): { left: number; top: number; tail: number } | null {
  if (head.x < 0 || head.x > screen.width || head.y < 0 || head.y > screen.height) return null;
  const left = Math.round(
    clamp(
      head.x - bubble.width / 2,
      EDGE_PX,
      Math.max(EDGE_PX, screen.width - bubble.width - EDGE_PX),
    ),
  );
  const top = Math.round(Math.max(EDGE_PX, head.y - bubble.height - EDGE_PX));
  const tail = Math.round(clamp(head.x - left, CORNER_PX, bubble.width - CORNER_PX));
  return { left, top, tail };
}
