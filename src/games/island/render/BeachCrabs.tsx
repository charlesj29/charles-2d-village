import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { CRAB_FRAMES, CRITTER_KEYS } from '../assets/paintCritters';
import { ISLAND_CONFIG } from '../core/config';
import { seasonOf, type GameState } from '../core/game/gameState';
import { crabSpots } from '../core/systems/critterSpots';
import { seasonShown } from '../core/systems/seasons';
import type { World } from '../core/world/world';
import { crabAt } from './crabWalk';
import type { LightingUniforms } from './lighting';
import { createSpriteGeometry } from './spriteGeometry';
import { createSpriteMaterial, setAnimationFrame } from './spriteMaterial';
import { standingSpriteZ, worldYFromMapPx } from './worldSpace';

/** Out by day only: once the lamps are this far on, the crabs are in their holes. */
const DUSK = 0.5;
/** A crab ducks into the sand when anyone comes this near (tiles). */
const SHY_TILES = 1.8;
/** Its feet are this far below its middle (map px), for its depth among standing things. */
const FEET_PX = 3;

interface BeachCrabsProps {
  readonly world: World;
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/** A crab or two on the beach by day, scuttling sideways along the water (not in winter). */
export function BeachCrabs({ world, state, atlas, lighting }: BeachCrabsProps): JSX.Element {
  const tile = ISLAND_CONFIG.map.tileSizePx;
  const frame = atlas.frame(CRITTER_KEYS.crab);
  const spots = useMemo(() => crabSpots(world), [world]);
  const geometry = useMemo(() => createSpriteGeometry(frame), [frame]);
  const materials = useMemo(
    () => spots.map(() => createSpriteMaterial(atlas.texture, lighting)),
    [spots, atlas, lighting],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => materials.forEach((m) => m.dispose()), [materials]);
  const meshes = useRef<(Mesh | null)[]>([]);
  // Odd-sized sprites sit half a pixel over, so their pixels land on the grid.
  const halfX = frame.width % 2 === 1 ? 0.5 : 0;
  const halfY = frame.height % 2 === 1 ? 0.5 : 0;

  useFrame(({ clock }) => {
    const out =
      lighting.uLightsOn.value < DUSK && seasonShown(seasonOf(state, ISLAND_CONFIG)) !== 'winter';
    const player = state.mapId === 'island' ? state.player : null;
    spots.forEach((spot, i) => {
      const mesh = meshes.current[i];
      const material = materials[i];
      if (!mesh || !material) return;
      const x = (spot.tile.x + 0.5) * tile;
      const y = (spot.tile.y + 0.5) * tile;
      const near = player !== null && Math.hypot(player.x - x, player.y - y) < SHY_TILES * tile;
      mesh.visible = out && !near;
      if (!mesh.visible) return;
      const { offset, pose } = crabAt(clock.elapsedTime, i);
      setAnimationFrame(material, CRAB_FRAMES[pose]);
      const [dx, dy] = spot.along === 'x' ? [offset, 0] : [0, offset];
      // Along a shore running north–south it walks turned a quarter round (still sideways).
      const turned = spot.along === 'y';
      mesh.rotation.z = turned ? Math.PI / 2 : 0;
      mesh.position.set(
        x + dx + (turned ? halfY : halfX),
        worldYFromMapPx(y + dy) - (turned ? halfX : halfY),
        standingSpriteZ(y + dy + FEET_PX),
      );
    });
  });

  return (
    <group>
      {spots.map((spot, i) => (
        <mesh
          key={`${String(spot.tile.x)},${String(spot.tile.y)}`}
          ref={(m) => {
            meshes.current[i] = m;
          }}
          geometry={geometry}
          material={materials[i]}
          visible={false}
        />
      ))}
    </group>
  );
}
