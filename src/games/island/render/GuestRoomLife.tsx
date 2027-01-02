import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { LAKE_BARS_KEY } from '../assets/paintGuestRoom';
import {
  LAKE_VIEWS,
  lakeViewKey,
  PANE,
  VIEW_BOAT_KEY,
  WATERLINE,
  type LakeView,
} from '../assets/paintLakeView';
import { ISLAND_CONFIG } from '../core/config';
import { seasonOf, type GameState } from '../core/game/gameState';
import { shownTime } from '../core/systems/dayNight';
import { winterAmount } from '../core/systems/seasons';
import type { World } from '../core/world/world';
import { useIslandUiStore } from '../state';
import { lakeViewAt, sailAt, sailIsOut } from './lakeView';
import { DAYLIGHT } from './lighting';
import { pieceCorner } from './pieceCorner';
import { placeTopLeft } from './rodPose';
import { createSpriteGeometry, stillFrame } from './spriteGeometry';
import { createMistMaterial, createSpriteMaterial, setMistOpacity } from './spriteMaterial';

/** Laid over the day's view one after another, each fading in as it comes. */
const OVER_THE_DAY = [
  'ice',
  'dusk',
  'rain',
  'night',
  'wet_night',
] as const satisfies readonly LakeView[];
/** One step nearer than what is behind it. */
const LAYER = 0.0005;
/** (The sail goes over every view, and the window's bars over the sail.) */
const SAIL_LAYER = OVER_THE_DAY.length + 1;
const BARS_LAYER = SAIL_LAYER + 1;
const SAIL_BELOW_SHORE = 3;

interface GuestRoomLifeProps {
  readonly world: World;
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
}

/** The window upstairs at the inn: the lake by day, at sundown, at night, under ice and in the rain, and a sail on it. */
export function GuestRoomLife({ world, state, atlas }: GuestRoomLifeProps): JSX.Element {
  const corner = useMemo(() => pieceCorner(world, atlas, 'lake_window'), [world, atlas]);
  const art = useMemo(() => {
    const boat = atlas.frame(VIEW_BOAT_KEY);
    const views = [...LAKE_VIEWS].map((view) =>
      createSpriteGeometry(atlas.frame(lakeViewKey(view))),
    );
    return {
      views,
      bars: createSpriteGeometry(atlas.frame(LAKE_BARS_KEY)),
      boats: [0, 1].map((tack) => createSpriteGeometry(stillFrame(boat, tack))),
    };
  }, [atlas]);
  useEffect(
    () => () =>
      Object.values(art)
        .flat()
        .forEach((geometry) => geometry.dispose()),
    [art],
  );
  // (The view is outdoors: the room's lamplight doesn't fall on it.)
  const fades = useMemo(
    () => OVER_THE_DAY.map(() => createMistMaterial(atlas.texture, DAYLIGHT)),
    [atlas],
  );
  const bright = useMemo(() => createSpriteMaterial(atlas.texture, DAYLIGHT), [atlas]);
  useEffect(() => () => fades.forEach((material) => material.dispose()), [fades]);
  useEffect(() => () => bright.dispose(), [bright]);
  const layers = useRef<(Mesh | null)[]>([]);
  const day = useRef<Mesh>(null);
  const bars = useRef<Mesh>(null);
  const sail = useRef<Mesh>(null);

  useFrame(({ clock }) => {
    if (!corner) return;
    const { dayNightMode, reduceMotion } = useIslandUiStore.getState();
    const winter = winterAmount(seasonOf(state, ISLAND_CONFIG));
    const { intensity } = state.weather;
    const amounts = lakeViewAt(shownTime(dayNightMode, state.timeOfDay), winter, intensity);
    const { left, top, z } = corner;
    const put = (mesh: Mesh | null, key: string, layer: number): void => {
      if (mesh) placeTopLeft(mesh, atlas.frame(key), left, top, z + layer * LAYER);
    };
    put(day.current, lakeViewKey('day'), 0);
    OVER_THE_DAY.forEach((view, i) => {
      const [mesh, fade] = [layers.current[i], fades[i]];
      if (!mesh || !fade) return;
      mesh.visible = amounts[view] > 0;
      setMistOpacity(fade, amounts[view]);
      put(mesh, lakeViewKey(view), i + 1);
    });
    if (sail.current) {
      sail.current.visible = sailIsOut(amounts);
      const { x, isBack } = sailAt(reduceMotion ? 0 : clock.elapsedTime);
      sail.current.geometry = art.boats[isBack ? 1 : 0] ?? sail.current.geometry;
      const boat = atlas.frame(VIEW_BOAT_KEY);
      const foot = top + PANE.y + WATERLINE + SAIL_BELOW_SHORE;
      placeTopLeft(
        sail.current,
        boat,
        left + PANE.x + x,
        foot - boat.height + 1,
        z + SAIL_LAYER * LAYER,
      );
    }
    put(bars.current, LAKE_BARS_KEY, BARS_LAYER);
  });

  return (
    <>
      <mesh ref={day} geometry={art.views[LAKE_VIEWS.indexOf('day')]} material={bright} />
      {OVER_THE_DAY.map((view, i) => (
        <mesh
          key={view}
          ref={(mesh) => {
            layers.current[i] = mesh;
          }}
          geometry={art.views[LAKE_VIEWS.indexOf(view)]}
          material={fades[i]}
          renderOrder={i + 1}
          visible={false}
        />
      ))}
      <mesh ref={sail} geometry={art.boats[0]} material={bright} visible={false} />
      <mesh ref={bars} geometry={art.bars} material={bright} />
    </>
  );
}
