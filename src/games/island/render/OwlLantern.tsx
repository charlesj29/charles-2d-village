import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { CHORE_KEYS } from '../assets/paintChoreProps';
import { ISLAND_CONFIG } from '../core/config';
import type { GameState } from '../core/game/gameState';
import { DAYLIGHT, type LightingUniforms } from './lighting';
import { putOut, shine } from './nightLight';
import { createSpriteGeometry } from './spriteGeometry';
import { createSpriteMaterial } from './spriteMaterial';
import { useLightSources } from './useLightSources';
import { standingSpriteZ, worldYFromMapPx } from './worldSpace';

/** Where the lantern stands: on the ground just in front of the bench, by the sitter's feet. */
const LANTERN_AT = { x: 9, y: 6 } as const;

interface OwlLanternProps {
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/**
 * The night owl's lantern: lit at their feet while they sit out on the plaza bench after dark. It gives off
 * its own light (untinted by the night), on them and all round.
 */
export function OwlLantern({ state, atlas, lighting }: OwlLanternProps): JSX.Element {
  const owl = useMemo(() => state.villagers.find((v) => v.role === 'owl'), [state]);
  const lanternFrame = atlas.frame(CHORE_KEYS.lantern);
  const lantern = useMemo(() => createSpriteGeometry(lanternFrame), [lanternFrame]);
  const lit = useMemo(() => createSpriteMaterial(atlas.texture, DAYLIGHT), [atlas]);
  useEffect(() => () => lantern.dispose(), [lantern]);
  useEffect(() => () => lit.dispose(), [lit]);
  const lights = useLightSources(lighting, 1);
  const lanternMesh = useRef<Mesh>(null);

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
    if (!out || !lanternMesh.current) {
      putOut(lights[0]);
      return;
    }
    const footX = Math.round(owl.x) + LANTERN_AT.x;
    const footY = Math.round(owl.y) + LANTERN_AT.y;
    lanternMesh.current.position.set(
      footX,
      worldYFromMapPx(footY) + lanternFrame.height / 2,
      standingSpriteZ(footY),
    );
    const { strength, handLanternPx } = ISLAND_CONFIG.lamplight;
    shine(lights[0], { x: footX, y: footY - 2 }, handLanternPx, strength * dark);
  });

  return <mesh ref={lanternMesh} geometry={lantern} material={lit} visible={false} />;
}
