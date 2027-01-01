import { useEffect, useMemo } from 'react';
import type { LightingUniforms } from './lighting';
import { unlitSource, type LightSource } from './nightLight';

/** `count` lights of your own, out until you `shine` them (each frame, or whenever they change). */
export function useLightSources(lighting: LightingUniforms, count: number): readonly LightSource[] {
  const lights = useMemo(() => Array.from({ length: count }, unlitSource), [count]);
  useEffect(() => {
    lights.forEach((light) => lighting.sources.add(light));
    return () => lights.forEach((light) => lighting.sources.delete(light));
  }, [lighting, lights]);
  return lights;
}
