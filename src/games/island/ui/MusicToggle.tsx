import { useEffect, useRef, useState, type JSX, type MouseEvent } from 'react';
import { createMusicPlayer, type MusicPlayer } from '@/shared/audio/musicPlayer';
import type { Song } from '@/shared/audio/song';
import { ISLAND_CONFIG } from '../core/config';
import { onIsland, villageTime, type GameState } from '../core/game/gameState';
import { festiveMusicPlays } from '../core/systems/festival';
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

/** How often (ms) the festival is looked for: the festive tune comes in near the plaza. */
const FESTIVAL_CHECK_MS = 1000;

/** Is the festive tune for the player right now (a festival evening, by the plaza)? */
function festiveNow(game: GameState): boolean {
  const tile = ISLAND_CONFIG.map.tileSizePx;
  const player = onIsland(game)
    ? { x: Math.floor(game.player.x / tile), y: Math.floor(game.player.y / tile) }
    : null;
  return festiveMusicPlays(
    game.day,
    game.rainSense.raining,
    villageTime(game),
    player,
    game.routinePlaces.well?.tile ?? null,
    ISLAND_CONFIG.festival,
  );
}

interface MusicToggleProps {
  readonly song: Song;
  /** Played instead on a festival evening near the plaza (with `game` to tell when). */
  readonly festive?: Song;
  readonly game?: GameState;
}

/**
 * Background music with a mute button (top-left) and the M key. Browsers only
 * allow sound after the visitor interacts, so the music starts on the first
 * key press or click; the mute choice is remembered for the next visit.
 */
export function MusicToggle({ song, festive, game }: MusicToggleProps): JSX.Element {
  const isMuted = useIslandUiStore((state) => state.isMusicMuted);
  // Resting on a bench or touring: the music goes softer and warmer.
  const isMellow = useIslandUiStore((state) => state.calmMode !== null);
  const playerRef = useRef<MusicPlayer | null>(null);
  const festiveRef = useRef<MusicPlayer | null>(null);
  const hasGestureRef = useRef(false);
  const [isFestive, setFestive] = useState(false);
  const festiveSoundRef = useRef(false);
  useEffect(() => {
    festiveSoundRef.current = isFestive;
  }, [isFestive]);

  // The festival, looked for on a timer (never per frame).
  useEffect(() => {
    if (!game || !festive) return;
    const id = window.setInterval(() => setFestive(festiveNow(game)), FESTIVAL_CHECK_MS);
    return () => window.clearInterval(id);
  }, [game, festive]);

  useEffect(() => {
    useIslandUiStore.getState().setMusicMuted(readStoredMuted());
    const player = createMusicPlayer(song, ISLAND_CONFIG.music);
    playerRef.current = player;
    const party = festive ? createMusicPlayer(festive, ISLAND_CONFIG.music) : null;
    festiveRef.current = party;

    const onFirstGesture = (event: Event): void => {
      // A click on the button itself is handled by the toggle.
      if (event.target instanceof Element && event.target.closest('.island-music-toggle')) return;
      hasGestureRef.current = true;
      window.removeEventListener('pointerup', onFirstGesture);
      window.removeEventListener('keydown', onFirstGesture);
      if (useIslandUiStore.getState().isMusicMuted) return;
      void (festiveSoundRef.current && party ? party : player).start();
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
      player.dispose();
      party?.dispose();
      playerRef.current = null;
      festiveRef.current = null;
    };
  }, [song, festive]);

  // One tune at a time: the festive one by the plaza on a festival evening, the usual one otherwise.
  useEffect(() => {
    const player = playerRef.current;
    const party = festiveRef.current;
    if (!player) return;
    const partying = isFestive && party !== null;
    player.setMuted(isMuted || partying);
    party?.setMuted(isMuted || !partying);
    if (isMuted || !hasGestureRef.current) return;
    void (partying && party ? party : player).start();
  }, [isMuted, isFestive]);

  useEffect(() => {
    playerRef.current?.setMellow(isMellow);
    festiveRef.current?.setMellow(isMellow);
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
