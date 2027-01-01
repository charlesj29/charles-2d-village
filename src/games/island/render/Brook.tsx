import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import { BufferAttribute } from 'three';
import { buildSpriteAtlas } from '@/shared/render/spriteAtlas';
import { BROOK_COURSE_KEY, paintBrook, type BrookPicture } from '../assets/paintBrook';
import { ISLAND_CONFIG } from '../core/config';
import { seasonOf, type GameState } from '../core/game/gameState';
import type { World } from '../core/world/world';
import { createBrookMaterial, createBrookWaterTexture, updateBrook } from './brookShader';
import type { LightingUniforms } from './lighting';
import type { SeaMood } from './seaMood';
import { perWorld } from './perWorld';
import { createSeasonPainter } from './seasonAtlas';
import { createSpriteGeometry } from './spriteGeometry';
import { BROOK_Z } from './worldSpace';

/** How often the season is looked at (seconds), as `SeasonColours` does. */
const SEASON_CHECK_SECONDS = 0.5;

interface BrookProps {
  readonly state: GameState;
  readonly world: World;
  readonly lighting: LightingUniforms;
  readonly seaMood: () => SeaMood;
}

const brookPictureOf = perWorld((world: World) => paintBrook(world));

/** The brook from its spring to the lake: one picture for the whole course, its water moving over it. */
export function Brook(props: BrookProps): JSX.Element | null {
  const brook = brookPictureOf(props.world);
  return brook && <RunningBrook {...props} brook={brook} />;
}

function RunningBrook({
  state,
  lighting,
  seaMood,
  brook,
}: BrookProps & { readonly brook: BrookPicture }): JSX.Element {
  // (An atlas of its own with the one picture, so the seasons can recolour it as they do every sprite.)
  const atlas = useMemo(
    () => buildSpriteAtlas([{ key: BROOK_COURSE_KEY, frames: [brook.canvas] }]),
    [brook],
  );
  const water = useMemo(() => createBrookWaterTexture(brook), [brook]);
  const painter = useMemo(() => createSeasonPainter(atlas), [atlas]);
  const material = useMemo(
    () => createBrookMaterial(atlas.texture, water, brook, ISLAND_CONFIG.render.brook, lighting),
    [atlas, water, brook, lighting],
  );
  const geometry = useMemo(() => {
    const plane = createSpriteGeometry(atlas.frame(BROOK_COURSE_KEY));
    // (Row 0 of the water's numbers is the top; the corners go top-left, top-right, bottom-left...)
    plane.setAttribute(
      'fieldUv',
      new BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), 2),
    );
    return plane;
  }, [atlas]);
  useEffect(() => () => atlas.dispose(), [atlas]);
  useEffect(() => () => water.dispose(), [water]);
  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  const since = useRef(SEASON_CHECK_SECONDS);
  useFrame((_, delta) => {
    const mood = seaMood();
    updateBrook(material, mood, delta);
    since.current += delta;
    if (since.current < SEASON_CHECK_SECONDS) return;
    since.current = 0;
    painter.show(seasonOf(state, ISLAND_CONFIG));
  });

  const { left, top, width, height } = brook.field;
  return (
    <mesh
      geometry={geometry}
      material={material}
      position={[left + width / 2, -(top + height / 2), BROOK_Z]}
    />
  );
}
