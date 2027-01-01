import { useFrame } from '@react-three/fiber';
import { useMemo } from 'react';
import { ISLAND_CONFIG } from '../core/config';
import type { World } from '../core/world/world';
import type { LightingUniforms } from './lighting';
import { shine } from './nightLight';
import { useLightSources } from './useLightSources';
import { housesIn, stillLightNow, stillLights } from './stillLights';

interface VillageLightsProps {
  readonly world: World;
  readonly lighting: LightingUniforms;
  /** The time of day the scene shows (the village houses go dark one by one at night). */
  readonly sceneTime: () => number;
}

/**
 * Lamplight from the map's own lights: every lamp post (one by one from the well outwards at dusk), and every
 * building with lit windows (the village houses' going out when they go to bed). Renders nothing itself.
 */
export function VillageLights({ world, lighting, sceneTime }: VillageLightsProps): null {
  const still = useMemo(
    () => stillLights(world, ISLAND_CONFIG.map.tileSizePx, ISLAND_CONFIG),
    [world],
  );
  const houses = useMemo(() => housesIn(world), [world]);
  const lights = useLightSources(lighting, still.length);

  useFrame(() => {
    const evening = lighting.uLightsOn.value;
    const time = sceneTime();
    still.forEach((light, i) => {
      const strength = stillLightNow(light, evening, time, houses, ISLAND_CONFIG);
      shine(lights[i], light, light.reach, strength);
    });
  });
  return null;
}
