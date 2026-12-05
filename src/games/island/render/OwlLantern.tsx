import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { CHORE_KEYS } from '../assets/paintChoreProps';
import type { GameState } from '../core/game/gameState';
import { DAYLIGHT, type LightingUniforms } from './lighting';
import { createSpriteGeometry } from './spriteGeometry';
import { createMistMaterial, createSpriteMaterial, setMistOpacity } from './spriteMaterial';
import { GROUND_DECAL_Z, standingSpriteZ, worldYFromMapPx } from './worldSpace';

/** Where the lantern stands: on the ground just in front of the bench, by the sitter's feet. */
const LANTERN_AT = { x: 9, y: 6 } as const;
/** How strong its light on the ground is in full dark. */
const GLOW_OPACITY = 0.7;
const GLOW_Z = GROUND_DECAL_Z + 0.1;

interface OwlLanternProps {
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/**
 * The night owl's lantern: lit at their feet while they sit out on the plaza bench after dark. It gives off
 * its own light (untinted by the night) and a soft glow round it.
 */
export function OwlLantern({ state, atlas, lighting }: OwlLanternProps): JSX.Element {
  const owl = useMemo(() => state.villagers.find((v) => v.role === 'owl'), [state]);
  const lanternFrame = atlas.frame(CHORE_KEYS.lantern);
  const lantern = useMemo(() => createSpriteGeometry(lanternFrame), [lanternFrame]);
  const glow = useMemo(() => createSpriteGeometry(atlas.frame(CHORE_KEYS.lanternGlow)), [atlas]);
  const lit = useMemo(() => createSpriteMaterial(atlas.texture, DAYLIGHT), [atlas]);
  const glowMaterial = useMemo(() => createMistMaterial(atlas.texture, DAYLIGHT), [atlas]);
  useEffect(() => () => lantern.dispose(), [lantern]);
  useEffect(() => () => glow.dispose(), [glow]);
  useEffect(() => () => lit.dispose(), [lit]);
  useEffect(() => () => glowMaterial.dispose(), [glowMaterial]);
  const lanternMesh = useRef<Mesh>(null);
  const glowMesh = useRef<Mesh>(null);

  useFrame(() => {
    const dark = lighting.uLightsOn.value;
    const out =
      owl !== undefined &&
      !owl.hidden &&
      owl.activity === 'owl' &&
      owl.sitting !== null &&
      // (on the plaza bench: round the campfire there is light enough)
      owl.errand?.bench === state.routinePlaces.bench &&
      dark > 0;
    if (lanternMesh.current) lanternMesh.current.visible = out;
    if (glowMesh.current) glowMesh.current.visible = out;
    setMistOpacity(glowMaterial, out ? GLOW_OPACITY * dark : 0);
    if (!out || !lanternMesh.current || !glowMesh.current) return;
    const footX = Math.round(owl.x) + LANTERN_AT.x;
    const footY = Math.round(owl.y) + LANTERN_AT.y;
    lanternMesh.current.position.set(
      footX,
      worldYFromMapPx(footY) + lanternFrame.height / 2,
      standingSpriteZ(footY),
    );
    glowMesh.current.position.set(footX, worldYFromMapPx(footY - 2), GLOW_Z);
  });

  return (
    <group>
      <mesh ref={glowMesh} geometry={glow} material={glowMaterial} visible={false} />
      <mesh ref={lanternMesh} geometry={lantern} material={lit} visible={false} />
    </group>
  );
}
