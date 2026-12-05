import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, type JSX } from 'react';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { KITCHEN_KEYS } from '../assets/paintKitchen';
import { WALL_PIECES } from '../assets/paintInterior';
import { ISLAND_CONFIG } from '../core/config';
import type { GameState } from '../core/game/gameState';
import type { World } from '../core/world/world';
import { DAYLIGHT, type LightingUniforms } from './lighting';
import { spriteCatalogFor } from './spriteCatalog';
import { createSpriteGeometry } from './spriteGeometry';
import { createMistMaterial, setMistOpacity } from './spriteMaterial';
import { windowTiles } from './windowTiles';
import { GROUND_DECAL_Z, worldYFromMapPx } from './worldSpace';

/** Just above the floor and its rugs, under everything standing. */
const BEAM_Z = GROUND_DECAL_Z + 0.1;
/** At its brightest (a clear midday), and how much rain dims it. */
const BEAM_OPACITY = 0.8;
/** The beam starts this far right of the window's left edge (map pixels), and leans right as it falls. */
const BEAM_SHIFT_PX = 2;

interface SunbeamsProps {
  readonly world: World;
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/** Indoors by day: soft sunlight falls through each window onto the floor (dimmed by rain). */
export function Sunbeams({ world, state, atlas, lighting }: SunbeamsProps): JSX.Element {
  const tile = ISLAND_CONFIG.map.tileSizePx;
  const frame = atlas.frame(KITCHEN_KEYS.sunbeam);
  const beams = useMemo(() => {
    const catalog = spriteCatalogFor(atlas);
    const windowKey = `${WALL_PIECES.upper}.0`;
    return windowTiles(
      world,
      (x, y) => catalog.variantAt(WALL_PIECES.upper, x, y) === windowKey,
    ).map((w) => ({
      // From the floor just in front of the wall, under the window (a little to its right).
      left: w.x * tile + BEAM_SHIFT_PX,
      top: (w.y + 2) * tile,
    }));
  }, [world, atlas, tile]);
  const geometry = useMemo(() => createSpriteGeometry(frame), [frame]);
  const material = useMemo(() => createMistMaterial(atlas.texture, DAYLIGHT), [atlas]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);

  useFrame(() => {
    const day = 1 - lighting.uLightsOn.value;
    const rain = Math.min(1, state.weather.intensity);
    setMistOpacity(material, BEAM_OPACITY * day * (1 - rain));
  });

  return (
    <group>
      {beams.map((beam, i) => (
        <mesh
          key={i}
          geometry={geometry}
          material={material}
          position={[
            beam.left + frame.width / 2,
            worldYFromMapPx(beam.top) - frame.height / 2,
            BEAM_Z,
          ]}
        />
      ))}
    </group>
  );
}
