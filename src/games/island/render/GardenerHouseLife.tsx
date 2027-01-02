import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { POT_EARTH, POT_PLANT_KEY } from '../assets/paintJungle';
import { FLAME_FRAMES, LANTERN_FLAMES_KEY } from '../assets/paintNellsHalf';
import { POT_STAGES } from '../core/content/gardenerHouse';
import type { GameState } from '../core/game/gameState';
import type { World } from '../core/world/world';
import { useIslandUiStore } from '../state';
import { DAYLIGHT, type LightingUniforms } from './lighting';
import { pieceCorner } from './pieceCorner';
import { placeTopLeft } from './rodPose';
import { RoomWorker } from './RoomWorker';
import { createSpriteGeometry, stillFrame } from './spriteGeometry';
import { createSpriteMaterial } from './spriteMaterial';

const NOTHING: readonly string[] = [];
const holdsNothing = (): null => null;
const FLAME_FRAME_SECONDS = 0.28;

interface GardenerHouseLifeProps {
  readonly world: World;
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/** Poppy and Nell's house, its moving parts: whoever is home, your plant in its pot, the lanterns alight. */
export function GardenerHouseLife(props: GardenerHouseLifeProps): JSX.Element {
  const { world, state, atlas, lighting } = props;
  const home = state.gardenerHouse;
  const corners = useMemo(
    () => ({
      pot: pieceCorner(world, atlas, 'your_pot'),
      bench: pieceCorner(world, atlas, 'lantern_bench'),
    }),
    [world, atlas],
  );
  const art = useMemo(() => {
    const strip = (key: string, frames: number) =>
      Array.from({ length: frames }, (_, i) =>
        createSpriteGeometry(stillFrame(atlas.frame(key), i)),
      );
    return {
      plant: strip(POT_PLANT_KEY, POT_STAGES),
      flames: strip(LANTERN_FLAMES_KEY, FLAME_FRAMES),
    };
  }, [atlas]);
  useEffect(
    () => () =>
      Object.values(art)
        .flat()
        .forEach((geometry) => geometry.dispose()),
    [art],
  );
  const material = useMemo(() => createSpriteMaterial(atlas.texture, lighting), [atlas, lighting]);
  const bright = useMemo(() => createSpriteMaterial(atlas.texture, DAYLIGHT), [atlas]);
  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => () => bright.dispose(), [bright]);
  const plant = useRef<Mesh>(null);
  const flames = useRef<Mesh>(null);

  useFrame(({ clock }) => {
    const { pot, bench } = corners;
    if (plant.current && pot) {
      const frame = atlas.frame(POT_PLANT_KEY);
      plant.current.geometry = art.plant[home.pot.stage] ?? plant.current.geometry;
      const left = Math.round(pot.left + (pot.width - frame.width) / 2);
      placeTopLeft(plant.current, frame, left, pot.top + POT_EARTH - frame.height, pot.z);
    }
    if (flames.current && bench) {
      const { reduceMotion } = useIslandUiStore.getState();
      const step = reduceMotion ? 0 : Math.floor(clock.elapsedTime / FLAME_FRAME_SECONDS);
      flames.current.visible = home.lanternsLit;
      flames.current.geometry = art.flames[step % FLAME_FRAMES] ?? flames.current.geometry;
      placeTopLeft(flames.current, atlas.frame(LANTERN_FLAMES_KEY), bench.left, bench.top, bench.z);
    }
  });

  return (
    <>
      {home.people.map(({ shift }) => (
        <RoomWorker
          key={shift.body.id}
          body={shift.body}
          loads={NOTHING}
          carries={holdsNothing}
          state={state}
          atlas={atlas}
          lighting={lighting}
        />
      ))}
      <mesh ref={plant} geometry={art.plant[0]} material={material} />
      <mesh ref={flames} geometry={art.flames[0]} material={bright} visible={false} />
    </>
  );
}
