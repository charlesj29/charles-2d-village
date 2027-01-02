import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { KETTLE_SPOUT, STOVE_BLAZE_KEY, STOVE_FRAMES } from '../assets/paintCabinRoom';
import { BENCH_CARVING_AT, carvingKey, SHELF_AT } from '../assets/paintCarvings';
import { CARVINGS, carvingOf } from '../core/content/bramsCabin';
import type { GameState } from '../core/game/gameState';
import type { World } from '../core/world/world';
import { useIslandUiStore } from '../state';
import { DAYLIGHT, type LightingUniforms } from './lighting';
import { pieceCorner } from './pieceCorner';
import { PotSteam } from './PotSteam';
import { placeTopLeft } from './rodPose';
import { RoomWorker } from './RoomWorker';
import { createSpriteGeometry, stillFrame } from './spriteGeometry';
import { createSpriteMaterial } from './spriteMaterial';

const NOTHING: readonly string[] = [];
const holdsNothing = (): null => null;
const BLAZE_FRAME_SECONDS = { usual: 0.12, calmed: 0.5 } as const;
/** Steam curls a tile up from the kettle. */
const KETTLE = { kind: 'iron_stove', ...KETTLE_SPOUT, risePx: 14 } as const;

interface BramsCabinLifeProps {
  readonly world: World;
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/** Bram's cabin, its moving parts: Bram and friends, the carved animals, the fire and the kettle. */
export function BramsCabinLife(props: BramsCabinLifeProps): JSX.Element {
  const { world, state, atlas, lighting } = props;
  const cabin = state.bramsCabin;
  const corners = useMemo(
    () => ({
      shelf: pieceCorner(world, atlas, 'carved_shelf'),
      bench: pieceCorner(world, atlas, 'carving_bench'),
      stove: pieceCorner(world, atlas, 'iron_stove'),
    }),
    [world, atlas],
  );
  const art = useMemo(() => {
    const blaze = atlas.frame(STOVE_BLAZE_KEY);
    return {
      carvings: CARVINGS.map((animal) => createSpriteGeometry(atlas.frame(carvingKey(animal)))),
      blaze: Array.from({ length: STOVE_FRAMES }, (_, i) =>
        createSpriteGeometry(stillFrame(blaze, i)),
      ),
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
  const carvings = useRef<(Mesh | null)[]>([]);
  const blaze = useRef<Mesh>(null);

  useFrame(({ clock }) => {
    const { shelf, bench, stove } = corners;
    const today = carvingOf(state.day);
    CARVINGS.forEach((animal, i) => {
      const mesh = carvings.current[i];
      if (!mesh || !shelf || !bench) return;
      // Today's is still on the bench; its place on the shelf is empty.
      const isToday = animal === today;
      const { lefts, feet } = SHELF_AT;
      const at = isToday
        ? { on: bench, left: BENCH_CARVING_AT.left, foot: BENCH_CARVING_AT.foot }
        : {
            on: shelf,
            left: lefts[i % lefts.length] ?? 0,
            foot: feet[Math.floor(i / lefts.length)] ?? 0,
          };
      const frame = atlas.frame(carvingKey(animal));
      placeTopLeft(mesh, frame, at.on.left + at.left, at.on.top + at.foot - frame.height, at.on.z);
    });
    if (blaze.current && stove) {
      const { reduceMotion } = useIslandUiStore.getState();
      const seconds = reduceMotion ? BLAZE_FRAME_SECONDS.calmed : BLAZE_FRAME_SECONDS.usual;
      const step = Math.floor(clock.elapsedTime / seconds) % STOVE_FRAMES;
      blaze.current.visible = cabin.blazing > 0;
      blaze.current.geometry = art.blaze[step] ?? blaze.current.geometry;
      placeTopLeft(blaze.current, atlas.frame(STOVE_BLAZE_KEY), stove.left, stove.top, stove.z);
    }
  });

  return (
    <>
      {cabin.people.map(({ shift }) => (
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
      {CARVINGS.map((animal, i) => (
        <mesh
          key={animal}
          ref={(mesh) => {
            carvings.current[i] = mesh;
          }}
          geometry={art.carvings[i]}
          material={material}
        />
      ))}
      <mesh ref={blaze} geometry={art.blaze[0]} material={bright} visible={false} />
      <PotSteam
        world={world}
        from={KETTLE}
        steaming={() => cabin.blazing > 0}
        atlas={atlas}
        lighting={lighting}
      />
    </>
  );
}
