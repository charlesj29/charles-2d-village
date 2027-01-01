import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import type { TilePoint } from '@/shared/engine/grid';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { DRAGONFLY_COLORS, dragonflyKey } from '../assets/paintInsects';
import { ISLAND_CONFIG } from '../core/config';
import { dragonflySpots } from '../core/systems/critterSpots';
import type { World } from '../core/world/world';
import { dragonflyPose } from './dragonflyMotion';
import { createFlyer, flightOff, stepFlyer } from './comeAndGo';
import type { LightingUniforms } from './lighting';
import { createSpriteGeometry } from './spriteGeometry';
import { createSpriteMaterial, setAnimationFrame } from './spriteMaterial';
import { FLYING_Z, standingSpriteZ, worldYFromMapPx } from './worldSpace';

/** Out while the lamps are off (as the butterflies are). */
const LIGHTS_ON = 0.5;

interface DragonflyProps {
  readonly spot: TilePoint;
  readonly index: number;
  /** Is it out now? (If not, it flies off; see `comeAndGo.ts`.) */
  readonly about: () => boolean;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

function Dragonfly({ spot, index, about, atlas, lighting }: DragonflyProps): JSX.Element {
  const meshRef = useRef<Mesh>(null);
  const color = DRAGONFLY_COLORS[index % DRAGONFLY_COLORS.length] ?? 'blue';
  const frame = atlas.frame(dragonflyKey(color));
  const geometry = useMemo(() => createSpriteGeometry(frame), [frame]);
  // Its own material: each beats its wings in its own time.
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
    const pose = dragonflyPose(
      spot,
      index,
      clock.elapsedTime,
      ISLAND_CONFIG.dragonflies,
      ISLAND_CONFIG.map.tileSizePx,
    );
    setAnimationFrame(material, pose.frame);
    // Drawn head to the right; mirrored to face left.
    mesh.scale.x = pose.facing === 'left' ? -1 : 1;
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

interface DragonfliesProps {
  readonly world: World;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
  /** True while it rains: they keep to the reeds. */
  readonly raining: () => boolean;
  /** Out this season? (Summer: see `seasonLife`.) */
  readonly inSeason: () => boolean;
}

/** Dragonflies darting and hovering over the lake's margins on summer days (island only). */
export function Dragonflies({
  world,
  atlas,
  lighting,
  raining,
  inSeason,
}: DragonfliesProps): JSX.Element {
  const spots = useMemo(() => {
    const { count, minSpacingTiles } = ISLAND_CONFIG.dragonflies;
    return dragonflySpots(world, count, minSpacingTiles);
  }, [world]);

  const about = (): boolean => lighting.uLightsOn.value < LIGHTS_ON && !raining() && inSeason();

  return (
    <group>
      {spots.map((spot, i) => (
        <Dragonfly key={i} spot={spot} index={i} about={about} atlas={atlas} lighting={lighting} />
      ))}
    </group>
  );
}
