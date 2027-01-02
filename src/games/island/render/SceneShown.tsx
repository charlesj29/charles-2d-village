import { useFrame } from '@react-three/fiber';
import { useRef, type RefObject } from 'react';
import type { World } from '../core/world/world';

/** By the second frame the first has been drawn: everything is built and its shaders are ready. */
const FRAMES_TO_SHOW = 2;

interface SceneShownProps {
  readonly world: World;
  /** Where to say so: the place that is really on the screen (see `GameLoop`), null before the first. */
  readonly shownRef: RefObject<World | null>;
}

/**
 * Says when a place has really been drawn. Building the island takes a moment, and the black veil (of a
 * door, or of a journey to another island) must wait for it: lifted before, it showed the place you had
 * just left. It goes by the world itself, not by its name: every island is called 'island'.
 */
export function SceneShown({ world, shownRef }: SceneShownProps): null {
  const counted = useRef<{ world: World | null; frames: number }>({ world: null, frames: 0 });
  useFrame(() => {
    if (counted.current.world !== world) counted.current = { world, frames: 0 };
    if (counted.current.frames >= FRAMES_TO_SHOW) return;
    counted.current.frames += 1;
    if (counted.current.frames === FRAMES_TO_SHOW) shownRef.current = world;
  });
  return null;
}
