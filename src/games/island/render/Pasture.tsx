import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { FRESH_HAY_KEY, SHELTER_FLOOR_KEY, SHELTER_FRONT_KEY } from '../assets/paintPasture';
import { PASTURE_GATE_KEY, PASTURE_GATE_OPEN_KEY } from '../assets/paintRunProps';
import { ISLAND_CONFIG } from '../core/config';
import { seasonOf, type GameState } from '../core/game/gameState';
import { winterAmount } from '../core/systems/seasons';
import { roofSnowKey } from '../assets/paintRoofSnow';
import type { World } from '../core/world/world';
import type { LightingUniforms } from './lighting';
import { createSpriteGeometry } from './spriteGeometry';
import { createMistMaterial, createSpriteMaterial, setMistOpacity } from './spriteMaterial';
import { GROUND_DECAL_Z, standingSpriteZ, worldYFromMapPx } from './worldSpace';

/** The fresh hay's middle, from the shelter's top-left tile corner (map pixels, over its rack). */
const HAY_OFFSET = { x: 24, y: 2 } as const;
/** The shelter's middle, from its left edge (map pixels). */
const SHELTER_MIDDLE_PX = 24;
/** A hair in front of the shelter. */
const IN_FRONT = 0.001;

interface PastureProps {
  readonly world: World;
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/**
 * The pasture's gate (open while Old Tom goes through), the fresh hay in the rack, and the rest of
 * the shelter: its straw floor, and the roof on its front posts, in front of whoever is under it.
 */
export function Pasture({ world, state, atlas, lighting }: PastureProps): JSX.Element | null {
  const gate = useMemo(() => world.objects.find((o) => o.kind === 'pasture_gate'), [world]);
  const shelter = useMemo(() => world.objects.find((o) => o.kind === 'field_shelter'), [world]);
  const shut = useMemo(() => createSpriteGeometry(atlas.frame(PASTURE_GATE_KEY)), [atlas]);
  const open = useMemo(() => createSpriteGeometry(atlas.frame(PASTURE_GATE_OPEN_KEY)), [atlas]);
  const floor = useMemo(() => createSpriteGeometry(atlas.frame(SHELTER_FLOOR_KEY)), [atlas]);
  const frontFrame = atlas.frame(SHELTER_FRONT_KEY);
  const front = useMemo(() => createSpriteGeometry(frontFrame), [frontFrame]);
  const hay = useMemo(() => createSpriteGeometry(atlas.frame(FRESH_HAY_KEY)), [atlas]);
  // Snow on its roof in winter (as on the buildings': see `paintRoofSnow`).
  const snow = useMemo(
    () => createSpriteGeometry(atlas.frame(roofSnowKey(SHELTER_FRONT_KEY))),
    [atlas],
  );
  // ...and along the gate's rails, shut or swung open.
  const gateSnow = useMemo(
    () => ({
      shut: createSpriteGeometry(atlas.frame(roofSnowKey(PASTURE_GATE_KEY))),
      open: createSpriteGeometry(atlas.frame(roofSnowKey(PASTURE_GATE_OPEN_KEY))),
    }),
    [atlas],
  );
  useEffect(
    () => () => {
      gateSnow.shut.dispose();
      gateSnow.open.dispose();
    },
    [gateSnow],
  );
  const snowMaterial = useMemo(
    () => createMistMaterial(atlas.texture, lighting),
    [atlas, lighting],
  );
  useEffect(() => () => snow.dispose(), [snow]);
  useEffect(() => () => snowMaterial.dispose(), [snowMaterial]);
  const material = useMemo(() => createSpriteMaterial(atlas.texture, lighting), [atlas, lighting]);
  useEffect(() => () => shut.dispose(), [shut]);
  useEffect(() => () => open.dispose(), [open]);
  useEffect(() => () => hay.dispose(), [hay]);
  useEffect(() => () => floor.dispose(), [floor]);
  useEffect(() => () => front.dispose(), [front]);
  useEffect(() => () => material.dispose(), [material]);
  const gateMesh = useRef<Mesh>(null);
  const gateSnowMesh = useRef<Mesh>(null);
  const hayMesh = useRef<Mesh>(null);

  useFrame(() => {
    const geometry = state.pasture.gateOpen ? open : shut;
    if (gateMesh.current && gateMesh.current.geometry !== geometry) {
      gateMesh.current.geometry = geometry;
    }
    const snowGeometry = state.pasture.gateOpen ? gateSnow.open : gateSnow.shut;
    if (gateSnowMesh.current && gateSnowMesh.current.geometry !== snowGeometry) {
      gateSnowMesh.current.geometry = snowGeometry;
    }
    if (hayMesh.current) hayMesh.current.visible = state.pasture.haySeconds > 0;
    setMistOpacity(snowMaterial, winterAmount(seasonOf(state, ISLAND_CONFIG)));
  });

  if (!gate || !shelter) return null;
  const tile = ISLAND_CONFIG.map.tileSizePx;
  return (
    <group>
      <mesh
        ref={gateMesh}
        geometry={shut}
        material={material}
        position={[
          (gate.x + 0.5) * tile,
          worldYFromMapPx((gate.y + 0.5) * tile),
          standingSpriteZ((gate.y + 1) * tile),
        ]}
      />
      <mesh
        ref={gateSnowMesh}
        geometry={gateSnow.shut}
        material={snowMaterial}
        position={[
          (gate.x + 0.5) * tile,
          worldYFromMapPx((gate.y + 0.5) * tile),
          standingSpriteZ((gate.y + 1) * tile) + IN_FRONT / 2,
        ]}
      />
      <mesh
        geometry={floor}
        material={material}
        position={[
          shelter.x * tile + SHELTER_MIDDLE_PX,
          worldYFromMapPx((shelter.y + 1.5) * tile),
          GROUND_DECAL_Z,
        ]}
      />
      <mesh
        geometry={front}
        material={material}
        position={[
          shelter.x * tile + SHELTER_MIDDLE_PX,
          worldYFromMapPx((shelter.y + 2) * tile) + frontFrame.height / 2,
          standingSpriteZ((shelter.y + 2) * tile),
        ]}
      />
      <mesh
        geometry={snow}
        material={snowMaterial}
        position={[
          shelter.x * tile + SHELTER_MIDDLE_PX,
          worldYFromMapPx((shelter.y + 2) * tile) + frontFrame.height / 2,
          standingSpriteZ((shelter.y + 2) * tile) + IN_FRONT / 2,
        ]}
      />
      <mesh
        ref={hayMesh}
        geometry={hay}
        material={material}
        position={[
          shelter.x * tile + HAY_OFFSET.x,
          worldYFromMapPx(shelter.y * tile + HAY_OFFSET.y),
          standingSpriteZ((shelter.y + 1) * tile) + IN_FRONT,
        ]}
        visible={false}
      />
    </group>
  );
}
