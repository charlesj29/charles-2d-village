import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, type JSX } from 'react';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { KITCHEN_KEYS } from '../assets/paintKitchen';
import { WINDOW_NIGHT_KEY } from '../assets/paintInterior';
import { wallPieces } from '../assets/paintRoomWalls';
import { ISLAND_CONFIG } from '../core/config';
import type { GameState } from '../core/game/gameState';
import { OBJECT_REGISTRY } from '../core/world/objects';
import { TileId } from '../core/world/tiles';
import type { World } from '../core/world/world';
import { DAYLIGHT, type LightingUniforms } from './lighting';
import { objectSpriteKey } from './objectSpriteKeys';
import { spriteCatalogFor } from './spriteCatalog';
import { createSpriteGeometry, leftOfFrame } from './spriteGeometry';
import { createMistMaterial, setMistOpacity } from './spriteMaterial';
import { windowTiles } from './windowTiles';
import { GROUND_DECAL_Z, worldYFromMapPx } from './worldSpace';

/** Just above the floor and its rugs, under everything standing. */
const BEAM_Z = GROUND_DECAL_Z + 0.1;
/** Over the wall's window glass (walls are tiles), under anything standing in front. */
const PANE_Z = GROUND_DECAL_Z + 0.05;
/** At its brightest (a clear midday), and how much rain dims it. */
const BEAM_OPACITY = 0.8;
/** Points on a window's glass in its wall tile (see `upperWall`): painted over, it is hidden. */
const GLASS_SAMPLES: readonly (readonly [number, number])[] = [
  [5, 6],
  [10, 6],
  [5, 11],
  [10, 11],
];
/** The beam starts this far right of the window's left edge (map pixels), and leans right as it falls. */
const BEAM_SHIFT_PX = 2;

interface SunbeamsProps {
  readonly world: World;
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/**
 * Indoors by day: soft sunlight falls through each window onto the floor (dimmed by rain); after
 * dark the windows show the night sky instead of daylight.
 */
export function Sunbeams({ world, state, atlas, lighting }: SunbeamsProps): JSX.Element {
  const tile = ISLAND_CONFIG.map.tileSizePx;
  const frame = atlas.frame(KITCHEN_KEYS.sunbeam);
  const windows = useMemo(() => {
    const catalog = spriteCatalogFor(atlas);
    const { upper } = wallPieces(world.walls);
    const windowKey = `${upper}.0`;
    // (Not a window hidden behind something hung on the wall below it whose picture reaches up
    // over the glass: the studio's timeline board. Nor behind furniture tall enough to cover it all:
    // the bakery's shelves.)
    const pixels = atlas.texture.image as { data: Uint8Array; width: number };
    const hidden = (x: number, y: number): boolean =>
      world.objects.some((o) => {
        const { footprint, wallMounted } = OBJECT_REGISTRY[o.kind];
        if (x < o.x || x >= o.x + footprint.width) return false;
        // Is its picture (standing on its footprint's bottom, centred on it) painted over the glass?
        const frame = atlas.frame(objectSpriteKey(world, o, atlas));
        const left = (o.x + footprint.width / 2) * tile - frame.width / 2;
        const top = (o.y + footprint.height) * tile - frame.height;
        const covered = GLASS_SAMPLES.filter(([gx, gy]) => {
          const col = Math.floor(x * tile + gx - left);
          const row = Math.floor(y * tile + gy - top);
          if (col < 0 || row < 0 || col >= frame.width || row >= frame.height) return false;
          const alpha = pixels.data[((frame.y + row) * pixels.width + frame.x + col) * 4 + 3];
          return (alpha ?? 0) > 0;
        }).length;
        return wallMounted ? covered > 0 : covered === GLASS_SAMPLES.length;
      });
    return windowTiles(
      world,
      (x, y) => catalog.variantAt(upper, x, y) === windowKey && !hidden(x, y),
    );
  }, [world, atlas, tile]);
  // In the last column there is a wall beside it: the beam ends there.
  const cut = useMemo(() => leftOfFrame(frame, tile - BEAM_SHIFT_PX), [frame, tile]);
  const geometry = useMemo(() => createSpriteGeometry(frame), [frame]);
  const cutGeometry = useMemo(() => createSpriteGeometry(cut), [cut]);
  const material = useMemo(() => createMistMaterial(atlas.texture, DAYLIGHT), [atlas]);
  const nightGeometry = useMemo(() => createSpriteGeometry(atlas.frame(WINDOW_NIGHT_KEY)), [atlas]);
  const nightMaterial = useMemo(() => createMistMaterial(atlas.texture, DAYLIGHT), [atlas]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => cutGeometry.dispose(), [cutGeometry]);
  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => () => nightGeometry.dispose(), [nightGeometry]);
  useEffect(() => () => nightMaterial.dispose(), [nightMaterial]);

  useFrame(() => {
    const dark = lighting.uLightsOn.value;
    const rain = Math.min(1, state.weather.intensity);
    setMistOpacity(material, BEAM_OPACITY * (1 - dark) * (1 - rain));
    // The glass goes night blue through the evening.
    setMistOpacity(nightMaterial, dark);
  });

  const byTheWall = (w: { x: number; y: number }): boolean =>
    world.terrain[(w.y + 2) * world.width + w.x + 1] === TileId.Wall;

  return (
    <group>
      {windows.map((w, i) => (
        <group key={i}>
          <mesh
            geometry={nightGeometry}
            material={nightMaterial}
            position={[(w.x + 0.5) * tile, worldYFromMapPx((w.y + 0.5) * tile), PANE_Z]}
          />
          {/* From the floor just in front of the wall, under the window (a little to its right). */}
          <mesh
            geometry={byTheWall(w) ? cutGeometry : geometry}
            material={material}
            position={[
              w.x * tile + BEAM_SHIFT_PX + (byTheWall(w) ? cut : frame).width / 2,
              worldYFromMapPx((w.y + 2) * tile) - frame.height / 2,
              BEAM_Z,
            ]}
          />
        </group>
      ))}
    </group>
  );
}
