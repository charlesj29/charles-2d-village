import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Group, Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { FESTIVAL_SEASON_KEYS } from '../assets/paintFestivalSeasons';
import { ISLAND_CONFIG } from '../core/config';
import { seasonOf, villageTime, type GameState } from '../core/game/gameState';
import { duringTimes } from '../core/systems/dayNight';
import { festivalEvening } from '../core/systems/festival';
import { seasonShown } from '../core/systems/seasons';
import type { World } from '../core/world/world';
import { festivalTreeSpot } from './festivalTreeSpot';
import { DAYLIGHT, type LightingUniforms } from './lighting';
import { createSpriteGeometry } from './spriteGeometry';
import { createSpriteMaterial, setAnimationFrame } from './spriteMaterial';
import { standingSpriteZ, worldYFromMapPx } from './worldSpace';

/** Beside each festival pole's foot (as `Festival` stands them): just right of it. */
const POLE_TIE_X = 8;
const POLE_FOOT_UP = 4;
const BESIDE_POLE_PX = 7;
/** The tree's foot sits a little above its tile's bottom. */
const TREE_FOOT_UP = 2;
/** A hair in front of whatever stands at the same depth (the pole). */
const IN_FRONT = 0.0005;
/** The pumpkins' faces and the tree's lights shine once it is this dark (0..1); the lights twinkle. */
const GLOW_FROM_DARK = 0.25;
const TWINKLE_SECONDS = 0.6;

interface FestivalDecorProps {
  readonly world: World;
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/**
 * The festival's seasonal touches, out while the festival is: flower baskets at the poles for the
 * spring blossom fair, glowing carved pumpkins for the autumn harvest, and a fir tree with
 * twinkling lights on the plaza for the winter lantern night. (Summer's festival is as it was.)
 */
export function FestivalDecor({ world, state, atlas, lighting }: FestivalDecorProps): JSX.Element {
  const settings = ISLAND_CONFIG.festival;
  const tile = ISLAND_CONFIG.map.tileSizePx;
  const poles = state.routinePlaces.festival.poles.flat();
  const tree = useMemo(
    () => festivalTreeSpot(world, state.routinePlaces),
    [world, state.routinePlaces],
  );
  const frames = useMemo(
    () => ({
      basket: atlas.frame(FESTIVAL_SEASON_KEYS.basket),
      pumpkin: atlas.frame(FESTIVAL_SEASON_KEYS.pumpkin),
      tree: atlas.frame(FESTIVAL_SEASON_KEYS.tree),
    }),
    [atlas],
  );
  const geometries = useMemo(
    () => ({
      basket: createSpriteGeometry(frames.basket),
      pumpkin: createSpriteGeometry(frames.pumpkin),
      pumpkinGlow: createSpriteGeometry(atlas.frame(FESTIVAL_SEASON_KEYS.pumpkinGlow)),
      tree: createSpriteGeometry(frames.tree),
      treeLights: createSpriteGeometry(atlas.frame(FESTIVAL_SEASON_KEYS.treeLights)),
    }),
    [atlas, frames],
  );
  const material = useMemo(() => createSpriteMaterial(atlas.texture, lighting), [atlas, lighting]);
  const glowMaterial = useMemo(() => createSpriteMaterial(atlas.texture, DAYLIGHT), [atlas]);
  const lightsMaterial = useMemo(() => createSpriteMaterial(atlas.texture, DAYLIGHT), [atlas]);
  useEffect(() => () => Object.values(geometries).forEach((g) => g.dispose()), [geometries]);
  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => () => glowMaterial.dispose(), [glowMaterial]);
  useEffect(() => () => lightsMaterial.dispose(), [lightsMaterial]);
  const springRef = useRef<Group>(null);
  const autumnRef = useRef<Group>(null);
  const glowRef = useRef<Group>(null);
  const winterRef = useRef<Group>(null);
  const treeLightsRef = useRef<Mesh>(null);

  useFrame(({ clock }) => {
    const out =
      festivalEvening(state.day, settings) && duringTimes(villageTime(state), settings.decorated);
    const season = seasonShown(seasonOf(state, ISLAND_CONFIG));
    const glowing = lighting.uLightsOn.value >= GLOW_FROM_DARK;
    if (springRef.current) springRef.current.visible = out && season === 'spring';
    if (autumnRef.current) autumnRef.current.visible = out && season === 'autumn';
    if (glowRef.current) glowRef.current.visible = out && season === 'autumn' && glowing;
    if (winterRef.current) winterRef.current.visible = out && season === 'winter' && tree !== null;
    if (treeLightsRef.current) treeLightsRef.current.visible = glowing;
    setAnimationFrame(lightsMaterial, Math.floor(clock.elapsedTime / TWINKLE_SECONDS) % 2);
  });

  /** A decoration standing beside a pole's foot. */
  const besidePole = (
    p: { x: number; y: number },
    height: number,
    z = 0,
  ): [number, number, number] => {
    const footY = (p.y + 1) * tile - POLE_FOOT_UP;
    return [
      p.x * tile + POLE_TIE_X + BESIDE_POLE_PX,
      worldYFromMapPx(footY) + height / 2,
      standingSpriteZ(footY) + IN_FRONT + z,
    ];
  };
  const treeFootY = tree ? (tree.y + 1) * tile - TREE_FOOT_UP : 0;
  const treeAt: [number, number, number] = tree
    ? [
        (tree.x + 0.5) * tile,
        worldYFromMapPx(treeFootY) + frames.tree.height / 2,
        standingSpriteZ(treeFootY),
      ]
    : [0, 0, 0];

  return (
    <group>
      <group ref={springRef} visible={false}>
        {poles.map((p, i) => (
          <mesh
            key={i}
            geometry={geometries.basket}
            material={material}
            position={besidePole(p, frames.basket.height)}
          />
        ))}
      </group>
      <group ref={autumnRef} visible={false}>
        {poles.map((p, i) => (
          <mesh
            key={i}
            geometry={geometries.pumpkin}
            material={material}
            position={besidePole(p, frames.pumpkin.height)}
          />
        ))}
      </group>
      <group ref={glowRef} visible={false}>
        {poles.map((p, i) => (
          <mesh
            key={i}
            geometry={geometries.pumpkinGlow}
            material={glowMaterial}
            position={besidePole(p, frames.pumpkin.height, IN_FRONT)}
          />
        ))}
      </group>
      <group ref={winterRef} visible={false}>
        <mesh geometry={geometries.tree} material={material} position={treeAt} />
        <mesh
          ref={treeLightsRef}
          geometry={geometries.treeLights}
          material={lightsMaterial}
          position={[treeAt[0], treeAt[1], treeAt[2] + IN_FRONT]}
        />
      </group>
    </group>
  );
}
