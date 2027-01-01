import { useFrame } from '@react-three/fiber';
import { useRef, type RefObject } from 'react';

/** By the second frame the first has been drawn: everything is built and its shaders are ready. */
const FRAMES_TO_SHOW = 2;

interface SceneShownProps {
  readonly mapId: string;
  /** Where to say so: the map that is really on the screen (see `GameLoop`). */
  readonly shownRef: RefObject<string>;
}

/**
 * Says when a place has really been drawn. Building the island again takes a moment, and the black
 * veil of a door must wait for it: lifted before, it showed the room you had just left. Mount it with
 * the map's key, so each place counts its own frames.
 */
export function SceneShown({ mapId, shownRef }: SceneShownProps): null {
  const frames = useRef(0);
  useFrame(() => {
    if (frames.current >= FRAMES_TO_SHOW) return;
    frames.current += 1;
    if (frames.current === FRAMES_TO_SHOW) shownRef.current = mapId;
  });
  return null;
}
