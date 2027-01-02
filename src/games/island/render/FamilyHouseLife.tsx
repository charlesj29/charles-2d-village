import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { TOY_BOX_AT, toyKey } from '../assets/paintFamilyCorners';
import { BENCH_TOY_AT } from '../assets/paintFamilyHouse';
import { NOTE_KEYS } from '../assets/paintMusic';
import { KID_FRAMES, kidKey } from '../assets/paintPlaymates';
import { TOY_STEPS, TOYS } from '../core/content/familyHouse';
import type { GameState } from '../core/game/gameState';
import { kidIsHome, strummedGuitar } from '../core/game/familyHouse';
import type { World } from '../core/world/world';
import { useIslandUiStore } from '../state';
import { DAYLIGHT, type LightingUniforms } from './lighting';
import { pieceCorner } from './pieceCorner';
import { placeTopLeft } from './rodPose';
import { RoomWorker } from './RoomWorker';
import { createSpriteGeometry, setSpriteGeometryFrame, stillFrame } from './spriteGeometry';
import { createSpriteMaterial } from './spriteMaterial';

const NOTHING: readonly string[] = [];
const holdsNothing = (): null => null;
/** The kid sits with their feet this far up from the stool's foot: behind the table, in front of the stool. */
const KID_LIFT = 3;
/** Now and then they look at what they've drawn and hold it up (seconds: how often, how long). */
const HOLD_UP = { every: 7, long: 1.2 } as const;
/** Notes float up off the strings: how far, how long each takes, and where they fade. */
const NOTE = { rise: 18, seconds: 2.2, sway: 3, fadeFrom: 0.82, side: 4, up: 20, z: 40 } as const;

interface FamilyHouseLifeProps {
  readonly world: World;
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/** The family's house, its moving parts: whoever is home, the kid drawing, the toys, the guitar's notes. */
export function FamilyHouseLife(props: FamilyHouseLifeProps): JSX.Element {
  const { world, state, atlas, lighting } = props;
  const home = state.familyHouse;
  const corners = useMemo(
    () => ({
      bench: pieceCorner(world, atlas, 'toy_bench'),
      box: pieceCorner(world, atlas, 'toy_box'),
      stool: pieceCorner(world, atlas, 'small_stool'),
    }),
    [world, atlas],
  );
  const art = useMemo(() => {
    const kid = atlas.frame(kidKey('front'));
    return {
      toys: new Map(
        TOYS.map((toy) => {
          const frame = atlas.frame(toyKey(toy));
          const steps = Array.from({ length: TOY_STEPS + 1 }, (_, i) =>
            createSpriteGeometry(stillFrame(frame, i)),
          );
          return [toy, { frame, steps }] as const;
        }),
      ),
      kidFrame: kid,
      kid: createSpriteGeometry(stillFrame(kid, KID_FRAMES.stand)),
      notes: NOTE_KEYS.map((key) => createSpriteGeometry(atlas.frame(key))),
    };
  }, [atlas]);
  useEffect(
    () => () => {
      art.toys.forEach(({ steps }) => steps.forEach((g) => g.dispose()));
      art.kid.dispose();
      art.notes.forEach((g) => g.dispose());
    },
    [art],
  );
  const material = useMemo(() => createSpriteMaterial(atlas.texture, lighting), [atlas, lighting]);
  const bright = useMemo(() => createSpriteMaterial(atlas.texture, DAYLIGHT), [atlas]);
  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => () => bright.dispose(), [bright]);
  const onBench = useRef<Mesh>(null);
  const onBox = useRef<(Mesh | null)[]>([]);
  const kid = useRef<Mesh>(null);
  const notes = useRef<(Mesh | null)[]>([]);

  useFrame(({ clock }) => {
    const seconds = clock.elapsedTime;
    const { reduceMotion } = useIslandUiStore.getState();
    const { bench, box, stool } = corners;
    const today = art.toys.get(home.toy);
    if (onBench.current && bench && today) {
      // (A finished toy has gone to the toy box.)
      onBench.current.visible = home.toySteps < TOY_STEPS;
      onBench.current.geometry = today.steps[home.toySteps] ?? onBench.current.geometry;
      const top = bench.top + BENCH_TOY_AT.foot - today.frame.height;
      placeTopLeft(onBench.current, today.frame, bench.left + BENCH_TOY_AT.left, top, bench.z);
    }
    onBox.current.forEach((mesh, i) => {
      const toy = home.toysMade[i];
      const made = toy && art.toys.get(toy);
      if (!mesh) return;
      mesh.visible = Boolean(made && box);
      if (!made || !box) return;
      mesh.geometry = made.steps[TOY_STEPS] ?? mesh.geometry;
      const top = box.top + TOY_BOX_AT.foot - made.frame.height;
      placeTopLeft(mesh, made.frame, box.left + (TOY_BOX_AT.lefts[i] ?? 0), top, box.z);
    });
    if (kid.current && stool) {
      kid.current.visible = kidIsHome(state);
      const holdsUp = !reduceMotion && seconds % HOLD_UP.every < HOLD_UP.long;
      const pose = holdsUp ? KID_FRAMES.cheer : KID_FRAMES.stand;
      setSpriteGeometryFrame(art.kid, stillFrame(art.kidFrame, pose));
      const { width, height } = art.kidFrame;
      const left = Math.round(stool.left + (stool.width - width) / 2);
      placeTopLeft(kid.current, art.kidFrame, left, stool.bottom - KID_LIFT - height, stool.z);
    }
    const guitar = strummedGuitar(state);
    notes.current.forEach((mesh, i) => {
      const key = NOTE_KEYS[i];
      if (!mesh || !key) return;
      const t = (seconds / NOTE.seconds + i / NOTE_KEYS.length) % 1;
      mesh.visible = guitar !== null && t < NOTE.fadeFrom;
      if (!guitar) return;
      const sway = reduceMotion ? 0 : Math.round(Math.sin(t * Math.PI * 2 + i) * NOTE.sway);
      const top = Math.round(guitar.y) - NOTE.up - Math.round(t * NOTE.rise);
      placeTopLeft(mesh, atlas.frame(key), Math.round(guitar.x) + NOTE.side + sway, top, NOTE.z);
    });
  });

  const anyToy = art.toys.values().next().value?.steps[0];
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
      <mesh ref={onBench} geometry={anyToy} material={material} visible={false} />
      {TOY_BOX_AT.lefts.map((left, i) => (
        <mesh
          key={left}
          ref={(mesh) => {
            onBox.current[i] = mesh;
          }}
          geometry={anyToy}
          material={material}
          visible={false}
        />
      ))}
      <mesh ref={kid} geometry={art.kid} material={material} visible={false} />
      {NOTE_KEYS.map((key, i) => (
        <mesh
          key={key}
          ref={(mesh) => {
            notes.current[i] = mesh;
          }}
          geometry={art.notes[i]}
          material={bright}
          visible={false}
        />
      ))}
    </>
  );
}
