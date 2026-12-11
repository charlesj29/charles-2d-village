import { useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import { useIslandUiStore } from '../state';

/**
 * Takes the picture for a postcard when the UI asks (`photoRequest`): draws the scene once more and
 * reads the canvas straight away (it isn't kept between frames), with nothing of the HUD on it
 * (that's not in the canvas). The UI frames it.
 */
export function PhotoCapture(): null {
  const gl = useThree((three) => three.gl);
  const scene = useThree((three) => three.scene);
  const camera = useThree((three) => three.camera);

  useEffect(
    () =>
      useIslandUiStore.subscribe((state, previous) => {
        if (state.photoRequest === previous.photoRequest) return;
        gl.render(scene, camera);
        state.setPostcardShot(gl.domElement.toDataURL('image/png'));
      }),
    [gl, scene, camera],
  );
  return null;
}
