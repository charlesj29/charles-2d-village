import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import { OrthographicCamera } from 'three';
import { ISLAND_CONFIG } from '../core/config';
import { firstName } from '../core/content/speakers';
import type { GameState } from '../core/game/gameState';
import { wordsNow } from '../core/systems/overhearing';
import { useIslandUiStore } from '../state';
import { HEAD_ABOVE_FEET_PX, SEAT_LIFT_PX } from './VillagerBubbles';
import { placeWords } from './overheardPlace';
import { worldYFromMapPx } from './worldSpace';
import './overheardWords.css';

interface OverheardWordsProps {
  readonly state: GameState;
}

/**
 * The words of a chat you stand near, in a paper bubble over whoever is speaking. Real text over the canvas
 * (readable at any zoom, and it follows the text size setting), moved each frame without React.
 */
export function OverheardWords({ state }: OverheardWordsProps): null {
  const canvas = useThree((three) => three.gl.domElement);
  const bubble = useRef<{ box: HTMLElement; name: HTMLElement; words: HTMLElement } | null>(null);
  const shown = useRef('');

  useEffect(() => {
    const box = document.createElement('div');
    const name = document.createElement('b');
    const words = document.createElement('span');
    box.className = 'island-overheard';
    box.setAttribute('aria-hidden', 'true');
    box.append(name, words);
    canvas.parentElement?.append(box);
    bubble.current = { box, name, words };
    shown.current = '';
    return () => {
      box.remove();
      bubble.current = null;
    };
  }, [canvas]);

  useFrame(({ camera, size }) => {
    const parts = bubble.current;
    if (!parts || !(camera instanceof OrthographicCamera)) return;
    const { box, name, words } = parts;
    const said = wordsNow(state.overhearing);
    const speaker = said && state.villagers.find((v) => v.id === said.speaker);
    if (!said || !speaker) {
      if (shown.current !== '') box.classList.remove('is-shown');
      shown.current = '';
      return;
    }
    const t = state.interpolation;
    const x = speaker.previousX + (speaker.x - speaker.previousX) * t;
    const feet = speaker.previousY + (speaker.y - speaker.previousY) * t;
    const lift = speaker.sitting && !speaker.sitting.onGround ? SEAT_LIFT_PX : 0;
    const head = worldYFromMapPx(feet - HEAD_ABOVE_FEET_PX - lift);
    const line = `${said.speaker}:${said.words}`;
    if (shown.current !== line) {
      name.textContent = firstName(speaker.role);
      words.textContent = said.words;
      const { textSize } = useIslandUiStore.getState();
      const scale = ISLAND_CONFIG.accessibility.textScale[textSize];
      box.style.setProperty('--island-text-scale', String(scale));
      // (Each line pops in afresh.)
      box.classList.remove('is-shown');
      void box.offsetWidth;
      box.classList.add('is-shown');
      shown.current = line;
    }
    const place = placeWords(
      {
        x: size.width / 2 + (x - camera.position.x) * camera.zoom,
        y: size.height / 2 - (head - camera.position.y) * camera.zoom,
      },
      { width: box.offsetWidth, height: box.offsetHeight },
      size,
    );
    box.style.visibility = place ? 'visible' : 'hidden';
    if (!place) return;
    box.style.transform = `translate(${place.left}px, ${place.top}px)`;
    box.style.setProperty('--tail', `${place.tail}px`);
  });
  return null;
}
