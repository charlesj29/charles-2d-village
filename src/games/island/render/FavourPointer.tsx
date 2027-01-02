import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import { OrthographicCamera } from 'three';
import { ISLAND_CONFIG } from '../core/config';
import { FAVOURS, type FavourItem, type NeighbourlyRole } from '../core/content/favours';
import { favourGoal, type FavourGoal } from '../core/game/favourWay';
import type { GameState } from '../core/game/gameState';
import { objectBox } from '../core/systems/tapToWalk';
import { isTouchFirst } from '../device';
import { useIslandUiStore } from '../state';
import { edgePlace, isCovered, isInView, type Clearance } from './edgePlace';
import { worldYFromMapPx } from './worldSpace';
import './favourPointer.css';

/** Clear of the buttons, the clock with its notes, and the controls list (or the phone's button). */
const ROOM: Readonly<Record<'desktop' | 'phone', Clearance>> = {
  desktop: {
    left: 84,
    right: 42,
    top: 42,
    bottom: 42,
    topRight: { width: 390, height: 190 },
    bottomRight: { width: 230, height: 215 },
  },
  phone: {
    left: 38,
    right: 38,
    top: 185,
    bottom: 38,
    topRight: { width: 330, height: 185 },
    bottomRight: { width: 130, height: 140 },
  },
};
/** In view once it is this far in from the edge (and not behind the clock's notes). */
const IN_VIEW_PX = 30;
/** Where the middle of somebody is above their feet (map pixels), and how far over a thing the marker is. */
const BODY_PX = 12;
const OVER_PX = 40;

interface Spot {
  readonly x: number;
  readonly y: number;
}

/** What to point at (map pixels): somebody as they walk, or the top of a thing. */
function spotOf(goal: FavourGoal, t: number): Spot {
  const { tileSizePx } = ISLAND_CONFIG.map;
  if (goal.kind === 'person') {
    const { previousX, previousY, x, y } = goal.who;
    return { x: previousX + (x - previousX) * t, y: previousY + (y - previousY) * t - BODY_PX };
  }
  if (goal.kind === 'thing' && goal.object) {
    const { left, right, top } = objectBox(goal.object, tileSizePx);
    return { x: (left + right) / 2, y: top };
  }
  return { x: (goal.tile.x + 0.5) * tileSizePx, y: goal.tile.y * tileSizePx };
}

interface FavourPointerProps {
  readonly state: GameState;
  /** Everybody's face, and each thing's picture (image URLs). */
  readonly faces: Readonly<Record<NeighbourlyRole, string>>;
  readonly pictures: Readonly<Record<FavourItem, string>>;
}

/**
 * Whoever you have something for, when you can't see them: their face at the edge of the screen, the way
 * they are, or over the door they are behind (what is still to be fetched: its picture, over where it is to be had).
 * Once in view, the mark over their head says it (`VillagerBubbles`). Over the canvas, moved each
 * frame without React.
 */
export function FavourPointer({ state, faces, pictures }: FavourPointerProps): null {
  const canvas = useThree((three) => three.gl.domElement);
  const marker = useRef<{ box: HTMLElement; picture: HTMLImageElement } | null>(null);
  const room = ROOM[isTouchFirst() ? 'phone' : 'desktop'];

  useEffect(() => {
    const box = document.createElement('div');
    const face = document.createElement('span');
    const picture = document.createElement('img');
    box.className = 'island-favour-pointer';
    box.setAttribute('aria-hidden', 'true');
    picture.alt = '';
    face.append(picture);
    box.append(face);
    canvas.parentElement?.append(box);
    marker.current = { box, picture };
    return () => {
      box.remove();
      marker.current = null;
    };
  }, [canvas]);

  useFrame(({ camera, size }) => {
    if (!marker.current || !(camera instanceof OrthographicCamera)) return;
    const { box, picture } = marker.current;
    const { active } = state.favours;
    const away =
      state.dialog ?? state.transition ?? state.tour ?? state.player.sitting?.climb ?? state.panel;
    const goal = active && !away ? favourGoal(state, ISLAND_CONFIG) : null;
    const spot = goal && goal.kind !== 'exit' ? spotOf(goal, state.interpolation) : null;
    const at = spot && {
      x: size.width / 2 + (spot.x - camera.position.x) * camera.zoom,
      y: size.height / 2 - (worldYFromMapPx(spot.y) - camera.position.y) * camera.zoom,
    };
    const inView = at !== null && isInView(at, size, IN_VIEW_PX) && !isCovered(at, size, room);
    const shown = active !== null && at !== null && !(inView && goal?.kind === 'person');
    box.style.visibility = shown ? 'visible' : 'hidden';
    if (!shown) return;
    const { to, item } = FAVOURS[active.id];
    const url = active.step === 'fetch' ? pictures[item] : faces[to];
    if (picture.src !== url) picture.src = url;
    box.classList.toggle('is-thing', active.step === 'fetch');
    box.classList.toggle('is-over', inView);
    box.classList.toggle('is-calm', useIslandUiStore.getState().reduceMotion);
    const place = inView
      ? { x: at.x, y: Math.max(at.y - OVER_PX, OVER_PX), angle: 90 }
      : edgePlace(at, size, room);
    box.style.transform = `translate(${String(Math.round(place.x))}px, ${String(Math.round(place.y))}px)`;
    box.style.setProperty('--angle', `${String(Math.round(place.angle))}deg`);
  });
  return null;
}
