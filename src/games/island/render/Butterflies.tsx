import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { BUTTERFLY_COLORS, butterflyKey } from '../assets/paintInsects';
import { ISLAND_CONFIG } from '../core/config';
import type { World } from '../core/world/world';
import { butterflyRoutes, type ButterflyRoute } from './ambientSpots';
import { butterflyFlap, butterflyPose } from './insectMotion';
import { createFlyer, flightOff, stepFlyer } from './comeAndGo';
import type { LightingUniforms } from './lighting';
import { createSpriteGeometry } from './spriteGeometry';
import { createSpriteMaterial, setAnimationFrame } from './spriteMaterial';
import { FLYING_Z, standingSpriteZ, worldYFromMapPx } from './worldSpace';

/** Butterflies are out while the lamps are off (day, early dusk); they rest at night. */
const LIGHTS_ON = 0.5;

interface ButterflyProps {
  readonly route: ButterflyRoute;
  readonly index: number;
  /** Is it out now? (If not, it flies off; see `comeAndGo.ts`.) */
  readonly about: () => boolean;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

function Butterfly({ route, index, about, atlas, lighting }: ButterflyProps): JSX.Element {
  const meshRef = useRef<Mesh>(null);
  const color = BUTTERFLY_COLORS[route.colorIndex] ?? 'orange';
  const frame = atlas.frame(butterflyKey(color));
  const geometry = useMemo(() => createSpriteGeometry(frame), [frame]);
  // Its own material: each butterfly beats its wings in its own time.
  const material = useMemo(() => createSpriteMaterial(atlas.texture, lighting), [atlas, lighting]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);

  const flyer = useMemo(() => createFlyer(), []);

  useFrame(({ clock }, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    stepFlyer(flyer, about(), delta, index);
    const off = flightOff(flyer, index);
    mesh.visible = off.visible;
    if (!off.visible) return;
    const settings = ISLAND_CONFIG.butterflies;
    const pose = butterflyPose(route, clock.elapsedTime, settings);
    setAnimationFrame(
      material,
      off.flying ? butterflyFlap(clock.elapsedTime, settings.flapFrameSeconds) : pose.frame,
    );
    const groundY = Math.round(pose.groundY);
    const top = groundY - Math.round(pose.lift + off.lift) - frame.height;
    mesh.position.set(
      Math.round(pose.x + off.dx),
      worldYFromMapPx(top) - frame.height / 2,
      off.flying ? FLYING_Z : standingSpriteZ(groundY),
    );
  });

  return <mesh ref={meshRef} geometry={geometry} material={material} />;
}

interface ButterfliesProps {
  readonly world: World;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
  /** True while it rains: the butterflies hide. */
  readonly raining: () => boolean;
  /** Out this season? (Spring and summer: see `seasonLife`.) */
  readonly inSeason?: () => boolean;
}

/** A few butterflies flitting between flowers near the start (daytime only, not in the rain). */
export function Butterflies({
  world,
  atlas,
  lighting,
  raining,
  inSeason = () => true,
}: ButterfliesProps): JSX.Element {
  const routes = useMemo(
    () =>
      butterflyRoutes(
        world,
        ISLAND_CONFIG.butterflies,
        BUTTERFLY_COLORS.length,
        ISLAND_CONFIG.map.tileSizePx,
      ),
    [world],
  );

  const about = (): boolean => lighting.uLightsOn.value < LIGHTS_ON && !raining() && inSeason();

  return (
    <group>
      {routes.map((route, i) => (
        <Butterfly
          key={i}
          route={route}
          index={i}
          about={about}
          atlas={atlas}
          lighting={lighting}
        />
      ))}
    </group>
  );
}
