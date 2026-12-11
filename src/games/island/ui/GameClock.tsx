import { useEffect, useState, type JSX } from 'react';
import { ISLAND_CONFIG } from '../core/config';
import { skipSeason, type GameState } from '../core/game/gameState';
import type { Season } from '../core/systems/seasons';
import {
  readClock,
  SEASON_ICONS,
  SEASON_NAMES,
  type ClockFace,
  type ClockIcon,
  type Pixels,
  SUN,
  SUN_LIGHT,
  RAY,
  MOON,
  MOON_SHADE,
  HORIZON,
  CLOUD,
  CLOUD_SHADE,
  DROP,
  SNOW,
  SNOW_SHADE,
} from './clockFace';
import './islandUi.css';

/** On the dev server, F4 moves on to the next season (to look at each one). */
const SEASON_KEY = 'F4';

function SeasonIconImage({ season }: { readonly season: Season }): JSX.Element {
  return (
    <svg
      className="island-clock-season"
      viewBox="0 0 10 10"
      aria-hidden="true"
      shapeRendering="crispEdges"
    >
      {SEASON_ICONS[season].map(([x, y, width, height, fill], i) => (
        <rect key={i} x={x} y={y} width={width} height={height} fill={fill} />
      ))}
    </svg>
  );
}

// prettier-ignore
const ICONS: Readonly<Record<ClockIcon, Pixels>> = {
  morning: [
    [7, 0, 2, 2, RAY], [7, 14, 2, 2, RAY], [0, 7, 2, 2, RAY], [14, 7, 2, 2, RAY],
    [2, 2, 2, 2, RAY], [12, 2, 2, 2, RAY], [2, 12, 2, 2, RAY], [12, 12, 2, 2, RAY],
    [6, 4, 4, 1, SUN], [5, 5, 6, 1, SUN], [4, 6, 8, 4, SUN], [5, 10, 6, 1, SUN], [6, 11, 4, 1, SUN],
    [6, 5, 2, 2, SUN_LIGHT],
  ],
  afternoon: [
    [7, 0, 2, 2, RAY], [7, 14, 2, 2, RAY], [0, 7, 2, 2, RAY], [14, 7, 2, 2, RAY],
    [2, 2, 2, 2, RAY], [12, 2, 2, 2, RAY], [2, 12, 2, 2, RAY], [12, 12, 2, 2, RAY],
    [6, 4, 4, 1, SUN], [5, 5, 6, 1, SUN], [4, 6, 8, 4, SUN], [5, 10, 6, 1, SUN], [6, 11, 4, 1, SUN],
    [6, 5, 2, 2, SUN_LIGHT],
  ],
  dawn: [
    [7, 2, 2, 2, RAY], [2, 5, 2, 2, RAY], [12, 5, 2, 2, RAY],
    [6, 6, 4, 1, SUN], [5, 7, 6, 1, SUN], [4, 8, 8, 3, SUN], [6, 7, 2, 2, SUN_LIGHT],
    [0, 11, 16, 2, HORIZON], [3, 13, 10, 1, HORIZON],
  ],
  evening: [
    [7, 3, 2, 2, RAY], [2, 6, 2, 2, RAY], [12, 6, 2, 2, RAY],
    [6, 7, 4, 1, RAY], [5, 8, 6, 1, RAY], [4, 9, 8, 2, RAY], [6, 8, 2, 2, SUN],
    [0, 11, 16, 2, HORIZON], [3, 13, 10, 1, HORIZON],
  ],
  night: [
    [6, 2, 4, 1, MOON], [4, 3, 4, 1, MOON], [3, 4, 4, 2, MOON], [2, 6, 4, 4, MOON],
    [3, 10, 4, 2, MOON], [4, 12, 5, 1, MOON], [6, 13, 5, 1, MOON], [9, 12, 3, 1, MOON],
    [3, 7, 1, 3, MOON_SHADE], [12, 3, 1, 1, MOON], [14, 7, 1, 1, MOON], [11, 9, 1, 1, MOON],
  ],
  rain: [
    [5, 2, 4, 1, CLOUD], [3, 3, 8, 1, CLOUD], [2, 4, 12, 2, CLOUD], [1, 6, 14, 2, CLOUD],
    [2, 8, 12, 1, CLOUD_SHADE], [10, 3, 3, 1, CLOUD],
    [4, 10, 1, 2, DROP], [8, 11, 1, 2, DROP], [12, 10, 1, 2, DROP], [6, 13, 1, 2, DROP], [10, 14, 1, 2, DROP],
  ],
  snow: [
    [5, 2, 4, 1, CLOUD], [3, 3, 8, 1, CLOUD], [2, 4, 12, 2, CLOUD], [1, 6, 14, 2, CLOUD],
    [2, 8, 12, 1, CLOUD_SHADE], [10, 3, 3, 1, CLOUD],
    [4, 10, 1, 1, SNOW], [3, 11, 3, 1, SNOW], [4, 12, 1, 1, SNOW],
    [10, 11, 1, 1, SNOW], [9, 12, 3, 1, SNOW], [10, 13, 1, 1, SNOW],
    [7, 14, 1, 1, SNOW_SHADE],
  ],
};

function ClockIconImage({ icon }: { readonly icon: ClockIcon }): JSX.Element {
  return (
    <svg
      className="island-clock-icon"
      viewBox="0 0 16 16"
      aria-hidden="true"
      shapeRendering="crispEdges"
    >
      {ICONS[icon].map(([x, y, width, height, fill], i) => (
        <rect key={i} x={x} y={y} width={width} height={height} fill={fill} />
      ))}
    </svg>
  );
}

/**
 * The island clock, top right: a little parchment plaque (like the message
 * box) with a pixel sun, moon or rain cloud, a 12-hour time ("8:15 AM") and a small mark for
 * the season.
 * It shows the held noon or midnight when the day/night button holds one, and
 * samples the game a few times a second (never per frame).
 */
export function GameClock({ game }: { readonly game: GameState }): JSX.Element {
  const [face, setFace] = useState<ClockFace>(() => readClock(game));

  useEffect(() => {
    const timer = window.setInterval(() => {
      setFace(readClock(game));
    }, ISLAND_CONFIG.debug.overlayRefreshMs);
    return () => window.clearInterval(timer);
  }, [game]);

  useEffect(() => {
    if (!import.meta.env.DEV) return; // a dev-server tool, like F3
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.code !== SEASON_KEY) return;
      event.preventDefault();
      skipSeason(game);
      setFace(readClock(game));
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [game]);

  return (
    <div
      className={`island-clock${face.phase === 'night' ? ' is-night' : ''}`}
      role="timer"
      aria-label={`${face.time} ${face.half}, ${SEASON_NAMES[face.season]}`}
      title={SEASON_NAMES[face.season]}
    >
      <ClockIconImage icon={face.icon} />
      <span className="island-clock-time">
        {face.time}
        <span className="island-clock-half">{face.half}</span>
      </span>
      <SeasonIconImage season={face.season} />
    </div>
  );
}
