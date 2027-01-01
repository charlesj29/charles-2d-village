import { useEffect, useMemo, useRef, useState, type JSX, type MouseEvent } from 'react';
import { createMusicPlayer, type MusicPlayer } from '@/shared/audio/musicPlayer';
import type { Song } from '@/shared/audio/song';
import { soundAllowed } from '@/shared/audio/soundAllowed';
import { ISLAND_CONFIG } from '../core/config';
import { newYearTonight, onIsland, villageTime, type GameState } from '../core/game/gameState';
import { festiveMusicPlays } from '../core/systems/festival';
import { newYearMusicPlays } from '../core/systems/newYear';
import { tuneOfDay, type TuneOfDay } from '../core/systems/tuneOfDay';
import { useIslandUiStore } from '../state';
import './islandUi.css';

const TOGGLE_KEY = 'KeyM';
const STORAGE_KEY = 'island.musicMuted';

function readStoredMuted(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'true';
  } catch {
    return false; // storage blocked (private mode, settings): just start unmuted
  }
}

function storeMuted(muted: boolean): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, String(muted));
  } catch {
    // Not remembering the choice is fine.
  }
}

function SpeakerIcon({ muted }: { readonly muted: boolean }): JSX.Element {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" shapeRendering="crispEdges" fill="currentColor">
      <path d="M2 6h3l4-3v10L5 10H2z" />
      {muted ? (
        <path d="M11 6h1v1h1v1h1V7h-1V6h1V5h-1v1h-1V5h-1zM11 10h1V9h1v1h1v1h-1v-1h-1v1h-1z" />
      ) : (
        <path d="M11 6h1v4h-1zM13 4h1v8h-1z" />
      )}
    </svg>
  );
}

/** How often (ms) the clock and the festival are looked at: the tune follows the time of day. */
const TUNE_CHECK_MS = 1000;

/** Which tune is playing: one for the time of day, or the festive one. */
type TuneName = TuneOfDay | 'festive';

/** Is the festive tune for the player right now (a festival evening by the plaza, New Year by the lake)? */
function festiveNow(game: GameState): boolean {
  const tile = ISLAND_CONFIG.map.tileSizePx;
  const player = onIsland(game)
    ? { x: Math.floor(game.player.x / tile), y: Math.floor(game.player.y / tile) }
    : null;
  const time = villageTime(game);
  const raining = game.rainSense.raining;
  const festival = festiveMusicPlays(
    game.day,
    raining,
    time,
    player,
    game.routinePlaces.well?.tile ?? null,
    ISLAND_CONFIG.festival,
  );
  const shore = game.newYearPlaces?.shore[0]?.tile ?? null;
  const tonight = newYearTonight(game, ISLAND_CONFIG);
  return (
    festival || newYearMusicPlays(tonight, raining, time, player, shore, ISLAND_CONFIG.newYear)
  );
}

interface MusicToggleProps {
  /** The island tune: by day, and whenever there is no other. */
  readonly song: Song;
  /** Played instead on a festival evening near the plaza (with `game` to tell when). */
  readonly festive?: Song;
  /** At dawn and through the night (with `game` to tell the time). */
  readonly dawn?: Song;
  readonly night?: Song;
  readonly game?: GameState;
}

/** The tune for now, of those there are. */
function tuneNow(game: GameState | undefined, songs: Partial<Record<TuneName, Song>>): TuneName {
  if (!game) return 'day';
  if (songs.festive && festiveNow(game)) return 'festive';
  const tune = tuneOfDay(villageTime(game), ISLAND_CONFIG.tunes);
  return songs[tune] ? tune : 'day';
}

/**
 * Background music with a mute button (top-left) and the M key. Browsers only
 * allow sound after the visitor interacts, so the music starts on the first
 * key press or click; the mute choice is remembered for the next visit. The tune
 * follows the time of day (and the festival), one fading into the next.
 */
export function MusicToggle({ song, festive, dawn, night, game }: MusicToggleProps): JSX.Element {
  const isMuted = useIslandUiStore((state) => state.isMusicMuted);
  // Resting on a bench or touring: the music goes softer and warmer.
  const isMellow = useIslandUiStore((state) => state.calmMode !== null);
  const playersRef = useRef<Map<TuneName, MusicPlayer>>(new Map());
  /** The players that have started (the first start fades in, and needs a gesture). */
  const startedRef = useRef<Set<TuneName>>(new Set());
  const hasGestureRef = useRef(false);
  const songs = useMemo(() => ({ day: song, festive, dawn, night }), [song, festive, dawn, night]);
  const [tune, setTune] = useState<TuneName>(() => tuneNow(game, songs));
  const tuneRef = useRef(tune);
  /** The tune last played: a change of tune crossfades slowly, a mute is quick. */
  const playedRef = useRef(tune);

  // The time of day and the festival, looked at on a timer (never per frame).
  useEffect(() => {
    if (!game) return;
    const check = (): void => setTune(tuneNow(game, songs));
    check();
    const id = window.setInterval(check, TUNE_CHECK_MS);
    return () => window.clearInterval(id);
  }, [game, songs]);

  const startTune = (name: TuneName): void => {
    const player = playersRef.current.get(name);
    if (!player || startedRef.current.has(name)) return;
    startedRef.current.add(name);
    void player.start();
  };

  useEffect(() => {
    useIslandUiStore.getState().setMusicMuted(readStoredMuted());
    const players = new Map<TuneName, MusicPlayer>();
    for (const [name, tuneSong] of Object.entries(songs) as [TuneName, Song | undefined][]) {
      if (tuneSong) players.set(name, createMusicPlayer(tuneSong, ISLAND_CONFIG.music));
    }
    playersRef.current = players;
    startedRef.current = new Set();

    const onFirstGesture = (event: Event): void => {
      // A click on the button itself is handled by the toggle.
      if (event.target instanceof Element && event.target.closest('.island-music-toggle')) return;
      if (!soundAllowed()) return;
      hasGestureRef.current = true;
      window.removeEventListener('pointerup', onFirstGesture);
      window.removeEventListener('keydown', onFirstGesture);
      if (useIslandUiStore.getState().isMusicMuted) return;
      const name = tuneRef.current;
      const player = players.get(name);
      if (!player || startedRef.current.has(name)) return;
      startedRef.current.add(name);
      void player.start();
    };
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.code !== TOGGLE_KEY || event.repeat || event.ctrlKey || event.metaKey) return;
      useIslandUiStore.getState().toggleMusicMuted();
    };
    // On the finger's lift (or the mouse's release): a touch only counts as the gesture that may
    // start sound when the finger comes up, so starting on the press is refused on phones.
    window.addEventListener('pointerup', onFirstGesture);
    window.addEventListener('keydown', onFirstGesture);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerup', onFirstGesture);
      window.removeEventListener('keydown', onFirstGesture);
      window.removeEventListener('keydown', onKeyDown);
      for (const player of players.values()) player.dispose();
      playersRef.current = new Map();
    };
  }, [songs]);

  // One tune at a time: the one for now plays, the others are quiet.
  useEffect(() => {
    tuneRef.current = tune;
    const fade =
      playedRef.current !== tune
        ? ISLAND_CONFIG.tunes.crossfadeSeconds
        : ISLAND_CONFIG.music.fadeSeconds;
    playedRef.current = tune;
    for (const [name, player] of playersRef.current)
      player.setMuted(isMuted || name !== tune, fade);
    if (isMuted || !hasGestureRef.current) return;
    startTune(tune);
  }, [isMuted, tune]);

  useEffect(() => {
    for (const player of playersRef.current.values()) player.setMellow(isMellow);
  }, [isMellow]);

  const toggle = (event: MouseEvent<HTMLButtonElement>): void => {
    // Let go of focus, or Space (interact) would press the button again.
    event.currentTarget.blur();
    hasGestureRef.current = true;
    useIslandUiStore.getState().toggleMusicMuted();
  };

  // Remember the choice (button or M) for the next visit.
  useEffect(() => {
    storeMuted(isMuted);
  }, [isMuted]);

  return (
    <button
      type="button"
      className="island-hud-button island-music-toggle"
      onClick={toggle}
      aria-pressed={isMuted}
      aria-label={isMuted ? 'Unmute sound (M)' : 'Mute sound (M)'}
      title={isMuted ? 'Unmute sound (M)' : 'Mute sound (M)'}
    >
      <SpeakerIcon muted={isMuted} />
    </button>
  );
}
