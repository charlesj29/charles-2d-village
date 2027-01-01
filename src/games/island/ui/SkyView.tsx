import { useEffect, useMemo, useRef, type JSX } from 'react';
import { createRng } from '@/shared/engine/random';
import { ISLAND_CONFIG } from '../core/config';
import { seasonOf, type GameState } from '../core/game/gameState';
import { auroraAmount } from '../core/systems/aurora';
import { shownTime } from '../core/systems/dayNight';
import { constellationAt, createStars, skyLook } from '../core/systems/sky';
import { winterAmount } from '../core/systems/seasons';
import { useIslandUiStore } from '../state';
import { SkyPainter, STARRY } from './skyPainter';
import './skyView.css';

/** Art pixels along the view's short side, roughly (whole screen pixels per art pixel). */
const SHORT_SIDE_PX = 210;
const MIN_SCALE = 2;
/** How often the view is looked for while on the ground, and repainted while looking up. */
const IDLE_CHECK_MS = 100;
const FRAME_MS = 45;
/** How to come down again: shown for this long. */
const HINT_SECONDS = 7;

/** Whole screen pixels per art pixel, and the canvas sized to match. */
function fitCanvas(canvas: HTMLCanvasElement): void {
  const { clientWidth, clientHeight } = canvas;
  const scale = Math.max(
    MIN_SCALE,
    Math.round(Math.min(clientWidth, clientHeight) / SHORT_SIDE_PX),
  );
  const width = Math.ceil(clientWidth / scale);
  const height = Math.ceil(clientHeight / scale);
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
}

/**
 * The sky, from the lookout (or the sea under the night sky, from the lighthouse): fades over the
 * island (under the buttons), painted on its own small canvas. Taps go through to the game, which
 * brings the player down. Nothing here re-renders while it shows.
 */
export function SkyView({ game }: { readonly game: GameState }): JSX.Element {
  const view = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const name = useRef<HTMLParagraphElement>(null);
  const hint = useRef<HTMLParagraphElement>(null);
  const stars = useMemo(
    () => createStars(createRng(game.world.generationSeed), ISLAND_CONFIG.stargazing.stars),
    [game],
  );

  useEffect(() => {
    const root = view.current;
    const sheet = canvas.current;
    if (!root || !sheet) return;
    const painters = {
      sky: new SkyPainter(sheet, stars),
      sea: new SkyPainter(sheet, stars, 'sea'),
    };
    let timer = 0;
    const tick = (): void => {
      const { amount, topSeconds, view: shownView } = game.sky;
      root.style.opacity = amount.toFixed(3);
      root.style.visibility = amount > 0 ? 'visible' : 'hidden';
      const climb = game.player.sitting?.climb;
      if (amount > 0 || climb) {
        fitCanvas(sheet);
        const time = shownTime(useIslandUiStore.getState().dayNightMode, game.timeOfDay);
        const rain = game.weather.intensity;
        const scene = {
          time,
          rain,
          seconds: performance.now() / 1000,
          topSeconds,
          day: game.day,
          aurora: auroraAmount(game.day, time, game.seasonStart, ISLAND_CONFIG),
          snow: winterAmount(seasonOf(game, ISLAND_CONFIG)),
        };
        if (amount > 0) painters[shownView].paint(scene);
        else if (climb) painters[climb.view].warmUp(scene);
        const { constellationSeconds } = ISLAND_CONFIG.stargazing;
        // (The constellations are named from the lookout; from the lighthouse you watch the sea.)
        const shown =
          shownView === 'sky' && skyLook(time, rain).stars > STARRY
            ? constellationAt(topSeconds, constellationSeconds)
            : null;
        if (name.current) {
          if (shown) name.current.textContent = shown.constellation.name;
          name.current.style.opacity = shown ? shown.opacity.toFixed(2) : '0';
        }
        if (hint.current) hint.current.style.opacity = topSeconds < HINT_SECONDS ? '1' : '0';
      }
      timer = window.setTimeout(tick, amount > 0 ? FRAME_MS : IDLE_CHECK_MS);
    };
    tick();
    return () => window.clearTimeout(timer);
  }, [game, stars]);

  return (
    <div ref={view} className="island-sky" aria-hidden="true">
      <canvas ref={canvas} className="island-sky-canvas" />
      <p ref={name} className="island-sky-name" />
      <p ref={hint} className="island-sky-hint">
        Move or tap to go down
      </p>
    </div>
  );
}
