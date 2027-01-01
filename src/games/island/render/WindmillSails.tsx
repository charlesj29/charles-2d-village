import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { WINDMILL_SAIL_KEYS } from '../assets/paintWindmillSails';
import { ISLAND_CONFIG } from '../core/config';
import { OBJECT_REGISTRY } from '../core/world/objects';
import { WINDMILL_HUB_AT, WINDMILL_SPRITE } from '../core/world/windmill';
import type { World } from '../core/world/world';
import type { LightingUniforms } from './lighting';
import { createSpriteGeometry } from './spriteGeometry';
import { createSpriteMaterial } from './spriteMaterial';
import { standingSpriteZ, worldYFromMapPx } from './worldSpace';

/** Just in front of the tower (the sails turn on the front of its cap). */
const IN_FRONT = 0.001;
/** A quarter turn looks the same as none: the frames cover one. */
const QUARTER = 0.25;
/** Longest frame gap counted (s): after a hidden tab the sails don't leap round. */
const MOST_SECONDS = 0.1;

interface WindmillSailsProps {
  readonly world: World;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
  /** The breeze the trees sway to (render/breeze.ts): the sails turn faster as it picks up. */
  readonly windStrength: () => number;
}

/**
 * The windmill's sails (the tower is a world object): they turn with the wind, gently on a calm
 * night, racing in a shower. Lit like everything else (darker at night).
 */
export function WindmillSails({
  world,
  atlas,
  lighting,
  windStrength,
}: WindmillSailsProps): JSX.Element | null {
  const windmill = useMemo(() => world.objects.find((o) => o.kind === 'windmill'), [world]);
  const geometries = useMemo(
    () => WINDMILL_SAIL_KEYS.map((key) => createSpriteGeometry(atlas.frame(key))),
    [atlas],
  );
  const material = useMemo(() => createSpriteMaterial(atlas.texture, lighting), [atlas, lighting]);
  useEffect(() => () => geometries.forEach((g) => g.dispose()), [geometries]);
  useEffect(() => () => material.dispose(), [material]);
  const mesh = useRef<Mesh>(null);
  /** How far round the sails are (turns, kept within a quarter). */
  const turned = useRef(0);

  useFrame((_, delta) => {
    const sails = mesh.current;
    if (!sails) return;
    const turnsPerSecond = ISLAND_CONFIG.windmill.sailTurnsPerSecond * windStrength();
    turned.current = (turned.current + Math.min(delta, MOST_SECONDS) * turnsPerSecond) % QUARTER;
    const frame = Math.floor((turned.current / QUARTER) * geometries.length) % geometries.length;
    const geometry = geometries[frame];
    if (geometry && sails.geometry !== geometry) sails.geometry = geometry;
  });

  if (!windmill) return null;
  const tile = ISLAND_CONFIG.map.tileSizePx;
  const { footprint } = OBJECT_REGISTRY.windmill;
  const footY = (windmill.y + footprint.height) * tile;
  // The tower stands on its footprint's bottom edge, centred: the hub is this far up and across.
  const left = (windmill.x + footprint.width / 2) * tile - WINDMILL_SPRITE.width / 2;
  const top = footY - WINDMILL_SPRITE.height;
  return (
    <mesh
      ref={mesh}
      geometry={geometries[0]}
      material={material}
      position={[
        left + WINDMILL_HUB_AT.x,
        worldYFromMapPx(top + WINDMILL_HUB_AT.y),
        standingSpriteZ(footY) + IN_FRONT,
      ]}
    />
  );
}
