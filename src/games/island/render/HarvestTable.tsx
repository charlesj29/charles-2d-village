import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Group, Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import {
  HARVEST_DISHES,
  HARVEST_KEYS,
  harvestDishAt,
  harvestDishKey,
  harvestStage,
} from '../assets/paintHarvest';
import { SHADOW_KEYS } from '../assets/paintShadows';
import { ISLAND_CONFIG } from '../core/config';
import { playerFootY, type Direction } from '../core/entities/player';
import type { VillagerRole } from '../core/entities/villager';
import type { GameState } from '../core/game/gameState';
import { HARVEST_BOARDS_FROM, harvestCarried } from '../core/game/harvestDay';
import { isAtHarvest } from '../core/systems/harvest';
import type { LightingUniforms } from './lighting';
import { placeTopLeft } from './rodPose';
import { createSpriteGeometry } from './spriteGeometry';
import { createShadowMaterial, createSpriteMaterial, setAnimationFrame } from './spriteMaterial';
import { SHADOW_Z, standingSpriteZ, worldYFromMapPx } from './worldSpace';

interface HarvestTableProps {
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/** The table's feet, from the top of its row (px), and the benches' from the top of theirs. */
const TABLE_FOOT_PX = 14;
const BACK_BENCH_FOOT_PX = 11;
const FRONT_BENCH_FOOT_PX = 10;
/** The stools', from the top of the table's row: up under those who sit sideways on them. */
const STOOL_FOOT_PX = 7;
/** (Before those who sit on it, though: their backs are to us.) */
const FRONT_BENCH_DEPTH_PX = 14;
/** The dishes stand on the table: drawn just before it, the nearer ones over the farther. */
const ON_TABLE = 0.0005;
const SHADOWS_AT = [18, 39, 60] as const;

/** In their arms (px from the middle of their feet): how far to the side they face, and up. */
const CARRIED_X: Readonly<Record<Direction, number>> = { left: -5, right: 5, down: 0, up: 0 };
const CARRIED_UP_PX = 7;
const IN_FRONT = 0.002;
/** The boards hang a little lower than a dish is held. */
const BOARDS_LOWER_PX = 1;

/** The harvest table on its afternoon, going up, laid and folded, and everything on it. */
export function HarvestTable({ state, atlas, lighting }: HarvestTableProps): JSX.Element | null {
  const { place } = state.harvest;
  const frame = atlas.frame(HARVEST_KEYS.table);
  const benchFrame = atlas.frame(HARVEST_KEYS.bench);
  const geometries = useMemo(
    () => ({
      table: createSpriteGeometry(frame),
      bench: createSpriteGeometry(benchFrame),
      stool: createSpriteGeometry(atlas.frame(HARVEST_KEYS.stool)),
      shadow: createSpriteGeometry(atlas.frame(SHADOW_KEYS.large)),
    }),
    [atlas, frame, benchFrame],
  );
  const tableMaterial = useMemo(
    () => createSpriteMaterial(atlas.texture, lighting),
    [atlas, lighting],
  );
  const material = useMemo(() => createSpriteMaterial(atlas.texture, lighting), [atlas, lighting]);
  const shadowMaterial = useMemo(
    () => createShadowMaterial(atlas.texture, lighting),
    [atlas, lighting],
  );
  useEffect(() => () => Object.values(geometries).forEach((g) => g.dispose()), [geometries]);
  useEffect(() => () => tableMaterial.dispose(), [tableMaterial]);
  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => () => shadowMaterial.dispose(), [shadowMaterial]);
  const atTheEnds = useMemo(
    () => (place ? place.seats.filter((seat) => seat.goal.y === place.ends[0].goal.y) : []),
    [place],
  );
  const group = useRef<Group>(null);
  const benches = useRef<Group>(null);
  const stools = useRef<Group>(null);

  useFrame(() => {
    if (!group.current || !benches.current || !stools.current) return;
    const { setUp } = state.harvest;
    group.current.visible = setUp > 0;
    benches.current.visible = setUp >= HARVEST_BOARDS_FROM;
    setAnimationFrame(tableMaterial, harvestStage(setUp));
    // (Everyone at the ends brings their own stool: it is there while they sit on it.)
    stools.current.children.forEach((stool, i) => {
      const seat = atTheEnds[i];
      stool.visible = state.villagers.some((v) => v.errand === seat && isAtHarvest(v));
    });
  });

  const [first] = place?.table ?? [];
  if (!first) return null;
  const tile = ISLAND_CONFIG.map.tileSizePx;
  const middle = (first.x + (place?.table.length ?? 0) / 2) * tile;
  const left = middle - frame.width / 2;
  const top = first.y * tile;
  const standing = (footY: number, height: number, depthY = footY): [number, number, number] => [
    middle,
    worldYFromMapPx(footY) + height / 2,
    standingSpriteZ(depthY),
  ];
  const tableFoot = top + TABLE_FOOT_PX;
  return (
    <>
      <group ref={group} visible={false}>
        {SHADOWS_AT.map((x) => (
          <mesh
            key={x}
            geometry={geometries.shadow}
            material={shadowMaterial}
            position={[left + x, worldYFromMapPx(tableFoot - 1), SHADOW_Z]}
          />
        ))}
        <mesh
          geometry={geometries.table}
          material={tableMaterial}
          position={standing(tableFoot, frame.height)}
        />
        <group ref={benches} visible={false}>
          <mesh
            geometry={geometries.bench}
            material={material}
            position={standing(top - tile + BACK_BENCH_FOOT_PX, benchFrame.height)}
          />
          <mesh
            geometry={geometries.bench}
            material={material}
            position={standing(
              top + tile + FRONT_BENCH_FOOT_PX,
              benchFrame.height,
              top + tile + FRONT_BENCH_DEPTH_PX,
            )}
          />
        </group>
      </group>
      <group ref={stools}>
        {atTheEnds.map(({ goal }) => (
          <mesh
            key={goal.x}
            geometry={geometries.stool}
            material={material}
            visible={false}
            position={[
              (goal.x + 0.5) * tile,
              worldYFromMapPx(top + STOOL_FOOT_PX) + benchFrame.height / 2,
              standingSpriteZ(top + STOOL_FOOT_PX),
            ]}
          />
        ))}
      </group>
      {HARVEST_DISHES.map((role) => (
        <Dish
          key={role}
          role={role}
          state={state}
          atlas={atlas}
          lighting={lighting}
          tableLeft={left}
          tableTop={tableFoot - frame.height}
          tableZ={standingSpriteZ(tableFoot)}
        />
      ))}
    </>
  );
}

interface DishProps extends HarvestTableProps {
  readonly role: VillagerRole;
  readonly tableLeft: number;
  readonly tableTop: number;
  readonly tableZ: number;
}

/** One villager's dish: in their arms on the way over, then on the table (and the boards before that). */
function Dish(props: DishProps): JSX.Element {
  const { role, state, atlas, lighting, tableLeft, tableTop, tableZ } = props;
  const tableRows = atlas.frame(HARVEST_KEYS.table).height;
  const dishFrame = atlas.frame(harvestDishKey(role));
  const boardsFrame = atlas.frame(HARVEST_KEYS.boards);
  const dishGeometry = useMemo(() => createSpriteGeometry(dishFrame), [dishFrame]);
  const boardsGeometry = useMemo(() => createSpriteGeometry(boardsFrame), [boardsFrame]);
  const material = useMemo(() => createSpriteMaterial(atlas.texture, lighting), [atlas, lighting]);
  useEffect(() => () => dishGeometry.dispose(), [dishGeometry]);
  useEffect(() => () => boardsGeometry.dispose(), [boardsGeometry]);
  useEffect(() => () => material.dispose(), [material]);
  const dish = useRef<Mesh>(null);
  const boards = useRef<Mesh>(null);

  useFrame(() => {
    if (!dish.current || !boards.current) return;
    const bringer = state.villagers.find((v) => v.role === role);
    const carried = bringer ? harvestCarried(state, bringer) : null;
    const laid = state.harvest.dishes.has(role);
    dish.current.visible = laid || carried === 'dish';
    boards.current.visible = carried === 'boards';
    if (laid) {
      const { x, footY } = harvestDishAt(role);
      const at = { x: tableLeft + x - Math.floor(dishFrame.width / 2), y: tableTop + footY };
      const z = tableZ + ON_TABLE * (1 + footY / tableRows);
      placeTopLeft(dish.current, dishFrame, at.x, at.y - dishFrame.height, z);
      return;
    }
    if (!bringer || !carried) return;
    // Where they are drawn (between logic steps), so it stays in their arms.
    const t = state.interpolation;
    const smoothY = bringer.previousY + (bringer.y - bringer.previousY) * t;
    const footY = Math.round(playerFootY(smoothY, ISLAND_CONFIG.player));
    const x = Math.round(bringer.previousX + (bringer.x - bringer.previousX) * t);
    const frame = carried === 'dish' ? dishFrame : boardsFrame;
    placeTopLeft(
      carried === 'dish' ? dish.current : boards.current,
      frame,
      x + CARRIED_X[bringer.facing] - Math.floor(frame.width / 2),
      footY - CARRIED_UP_PX - frame.height + (carried === 'boards' ? BOARDS_LOWER_PX : 0),
      standingSpriteZ(footY) + (bringer.facing === 'up' ? -IN_FRONT : IN_FRONT),
    );
  });

  return (
    <>
      <mesh ref={dish} geometry={dishGeometry} material={material} visible={false} />
      <mesh ref={boards} geometry={boardsGeometry} material={material} visible={false} />
    </>
  );
}
