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
import { createShy, gone, nearestScareTiles, stepShy, type ShyTiming } from './shyAway';
import { createSpriteGeometry } from './spriteGeometry';
import { createSpriteMaterial, setAnimationFrame } from './spriteMaterial';
import { standingSpriteZ, worldYFromMapPx } from './worldSpace';

/** Out by day only: once the lamps are this far on, the crabs are in their holes. */
const DUSK = 0.5;
/** It digs itself in while you are still a few steps off, and stays down until you have gone. */
const CRAB_SHY: ShyTiming = {
  startleTiles: 3.2,
  calmTiles: 4.5,
  moveSeconds: 0.4,
  awaySeconds: 4,
};
/** Digging in, it is half under from the start and only its eyes show from here on (0..1). */
const EYES_FROM = 0.5;
/** A tab left alone comes back with one long frame: count no more than this of it. */
const LONGEST_FRAME_SECONDS = 0.1;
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
  const spots = useMemo(
    () => crabSpots(world).map((spot) => ({ ...spot, shy: createShy() })),
    [world],
  );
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

  useFrame((_, delta) => {
    const out =
      lighting.uLightsOn.value < DUSK && seasonShown(seasonOf(state, ISLAND_CONFIG)) !== 'winter';
    spots.forEach((spot, i) => {
      const mesh = meshes.current[i];
      const material = materials[i];
      if (!mesh || !material) return;
      const x = (spot.tile.x + 0.5) * tile;
      const y = (spot.tile.y + 0.5) * tile;
      const nearest = nearestScareTiles(state, x, y, tile);
      stepShy(spot.shy, Math.min(delta, LONGEST_FRAME_SECONDS), out, nearest, CRAB_SHY);
      const buried = gone(spot.shy, CRAB_SHY);
      mesh.visible = buried < 1;
      if (!mesh.visible) return;
      // It digs in (and comes up again) where it stood.
      const { offset, pose } = crabAt(spot.shy.about, i);
      const digging = buried >= EYES_FROM ? 'eyes' : 'half';
      setAnimationFrame(material, CRAB_FRAMES[spot.shy.mode === 'out' ? pose : digging]);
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
