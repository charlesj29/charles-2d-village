import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { animalKey } from '../assets/animalFrames';
import { SLEEPING_CAT_KEY } from '../assets/paintCat';
import { DUCK_KEYS } from '../assets/paintDucks';
import { CRUMB_KEY, HEART_KEY } from '../assets/paintPetting';
import { dogKey } from '../assets/paintPuppy';
import { onIsland, type GameState } from '../core/game/gameState';
import type { Loved } from '../core/game/petting';
import { useIslandUiStore } from '../state';
import { CRUMB_COUNT, crumbAt } from './crumbFlight';
import type { LightingUniforms } from './lighting';
import { HEART_COUNT, heartAt } from './loveHeartMotion';
import { placeTopLeft } from './rodPose';
import { createSpriteGeometry } from './spriteGeometry';
import { createSpriteMaterial, setAnimationFrame } from './spriteMaterial';
import { standingSpriteZ } from './worldSpace';

/** Over everything in the world, just under the little arrow. */
const HEARTS_Z = 41;

/** The picture of whoever the hearts are over: they start at its top. */
function lovedKey(who: Loved): string {
  if (who === 'puppy') return dogKey('side');
  if (who === 'ducks') return DUCK_KEYS.mother;
  if (who === 'cottageCat') return SLEEPING_CAT_KEY;
  return animalKey(who, 'side');
}

interface AnimalLoveProps {
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/** Hearts floating up over an animal you stroke or feed, and the crumbs on the water for the ducks. */
export function AnimalLove({ state, atlas, lighting }: AnimalLoveProps): JSX.Element {
  const heart = atlas.frame(HEART_KEY);
  const crumb = atlas.frame(CRUMB_KEY);
  const geometries = useMemo(
    () => ({ heart: createSpriteGeometry(heart), crumb: createSpriteGeometry(crumb) }),
    [heart, crumb],
  );
  // (A heart each its own frame; they shine as they are, day and night, like the speech bubbles.)
  const materials = useMemo(
    () => Array.from({ length: HEART_COUNT }, () => createSpriteMaterial(atlas.texture)),
    [atlas],
  );
  const crumbMaterial = useMemo(
    () => createSpriteMaterial(atlas.texture, lighting),
    [atlas, lighting],
  );
  useEffect(() => () => Object.values(geometries).forEach((g) => g.dispose()), [geometries]);
  useEffect(() => () => materials.forEach((m) => m.dispose()), [materials]);
  useEffect(() => () => crumbMaterial.dispose(), [crumbMaterial]);
  const hearts = useRef<(Mesh | null)[]>([]);
  const crumbs = useRef<(Mesh | null)[]>([]);

  useFrame(() => {
    const love = state.petting.hearts;
    const calm = useIslandUiStore.getState().reduceMotion;
    const top = love ? love.y - atlas.frame(lovedKey(love.who)).height : 0;
    hearts.current.forEach((mesh, i) => {
      if (!mesh) return;
      const place = love ? heartAt(i, love.age, calm) : null;
      mesh.visible = place !== null;
      const material = materials[i];
      if (!love || !place || !material) return;
      setAnimationFrame(material, place.frame);
      const left = Math.round(love.x + place.dx - heart.width / 2);
      placeTopLeft(mesh, heart, left, Math.round(top - place.upPx) - heart.height, HEARTS_Z);
    });
    const meal = onIsland(state) ? (state.ducks?.meal ?? null) : null;
    crumbs.current.forEach((mesh, i) => {
      if (!mesh) return;
      const at = meal && crumbAt(meal, i);
      mesh.visible = at !== null;
      if (at) placeTopLeft(mesh, crumb, at.x - 1, at.y - 1 - at.upPx, standingSpriteZ(at.y));
    });
  });

  return (
    <group>
      {materials.map((material, i) => (
        <mesh
          key={`heart ${String(i)}`}
          ref={(mesh) => {
            hearts.current[i] = mesh;
          }}
          geometry={geometries.heart}
          material={material}
          visible={false}
        />
      ))}
      {Array.from({ length: CRUMB_COUNT }, (_, i) => (
        <mesh
          key={`crumb ${String(i)}`}
          ref={(mesh) => {
            crumbs.current[i] = mesh;
          }}
          geometry={geometries.crumb}
          material={crumbMaterial}
          visible={false}
        />
      ))}
    </group>
  );
}
