import { useEffect, useState, type JSX } from 'react';
import { ISLAND_CONFIG } from '../core/config';
import { seasonOf, skipSeason, snowingSeason, type GameState } from '../core/game/gameState';
import type { Season } from '../core/systems/seasons';
import { clockLabel12, dayPhase, shownTime, type DayPhase } from '../core/systems/dayNight';
import { useIslandUiStore } from '../state';
import './islandUi.css';

/** Above this the clock shows the rain cloud instead of the sun or moon. */
const RAINY = 0.3;

type ClockIcon = DayPhase | 'rain' | 'snow';

interface ClockFace {
  /** "8:15" and "AM" / "PM". */
  readonly time: string;
  readonly half: 'AM' | 'PM';
  /** Picks the icon and the night look. */
  readonly phase: DayPhase;
  readonly icon: ClockIcon;
  /** The season (the next one, once it has blended in more than half). */
  readonly season: Season;
}

function seasonShown(game: GameState): Season {
  const now = seasonOf(game, ISLAND_CONFIG);
  return now.blend > 0.5 ? now.next : now.season;
}

/** On the dev server, F4 moves on to the next season (to look at each one). */
const SEASON_KEY = 'F4';

function readClock(game: GameState): ClockFace {
  const time = shownTime(useIslandUiStore.getState().dayNightMode, game.timeOfDay);
  const phase = dayPhase(time);
  return {
    ...clockLabel12(time),
    phase,
    icon:
      game.weather.intensity > RAINY
        ? snowingSeason(game, ISLAND_CONFIG)
          ? 'snow'
          : 'rain'
        : phase,
    season: seasonShown(game),
  };
}

/** 16×16 pixel-art icons, one rect per run of pixels: [x, y, width, height, colour]. */
type Pixels = readonly (readonly [number, number, number, number, string])[];

const SUN = '#f6c445';
const SUN_LIGHT = '#fde58a';
const RAY = '#f29a2e';
const MOON = '#f3e6b4';
const MOON_SHADE = '#d4c48a';
const HORIZON = '#b86b3c';
const CLOUD = '#e8edf2';
const CLOUD_SHADE = '#a9b4c2';
const DROP = '#5aa2e0';
const PETAL = '#f4a6c0';
const PETAL_SHADE = '#d8789a';
const LEAF = '#5db24e';
const LEAF_SHADE = '#3f9142';
const MAPLE = '#e8762c';
const MAPLE_SHADE = '#b84a1c';
const SNOW = '#7fb2e8';
const SNOW_SHADE = '#4a7cc0';

// Small (10×10) season marks: a blossom, a summer leaf, a maple leaf, a snowflake.
// prettier-ignore
const SEASON_ICONS: Readonly<Record<Season, Pixels>> = {
  spring: [
    [4, 0, 2, 3, PETAL], [0, 4, 3, 2, PETAL], [7, 4, 3, 2, PETAL], [1, 7, 3, 2, PETAL], [6, 7, 3, 2, PETAL],
    [3, 3, 4, 4, PETAL_SHADE], [4, 4, 2, 2, SUN],
  ],
  summer: [
    [5, 0, 3, 1, LEAF], [3, 1, 6, 2, LEAF], [2, 3, 6, 2, LEAF], [1, 5, 5, 2, LEAF], [1, 7, 3, 1, LEAF],
    [3, 3, 1, 1, LEAF_SHADE], [4, 4, 1, 1, LEAF_SHADE], [2, 6, 1, 1, LEAF_SHADE], [0, 8, 2, 2, LEAF_SHADE],
  ],
  autumn: [
    [4, 0, 2, 2, MAPLE], [1, 2, 8, 2, MAPLE], [0, 4, 10, 2, MAPLE], [2, 6, 6, 2, MAPLE],
    [4, 2, 2, 6, MAPLE_SHADE], [4, 8, 2, 2, MAPLE_SHADE],
  ],
  winter: [
    [4, 0, 2, 10, SNOW], [0, 4, 10, 2, SNOW], [1, 1, 2, 2, SNOW_SHADE], [7, 1, 2, 2, SNOW_SHADE],
    [1, 7, 2, 2, SNOW_SHADE], [7, 7, 2, 2, SNOW_SHADE], [4, 4, 2, 2, SNOW_SHADE],
  ],
};

const SEASON_NAMES: Readonly<Record<Season, string>> = {
  spring: 'Spring',
  summer: 'Summer',
  autumn: 'Autumn',
  winter: 'Winter',
};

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
