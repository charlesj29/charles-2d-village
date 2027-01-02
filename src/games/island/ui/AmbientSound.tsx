import { useEffect, useMemo, useRef } from 'react';
import { createAmbiencePlayer } from '@/shared/audio/ambiencePlayer';
import { soundAllowed } from '@/shared/audio/soundAllowed';
import { ISLAND_CONFIG } from '../core/config';
import { seasonOf, snowingSeason, wetGround, type GameState } from '../core/game/gameState';
import { innMusician, innVoices } from '../core/game/innRoom';
import { strummedGuitar } from '../core/game/familyHouse';
import { farmhouseVoices } from '../core/game/farmhouseRoom';
import { teaRoomVoices } from '../core/game/teaHouseRoom';
import { seasonLife } from '../core/systems/seasons';
import { cameraFocus } from '../core/game/idleTour';
import { ISLAND_MAP } from '../core/game/mapTravel';
import { campfireLit } from '../core/systems/campfire';
import { FROGS_FROM_WET, frogSpots, OWL_FROM_DARK, owlTree } from '../core/systems/critterSpots';
import { shownTime, targetLighting } from '../core/systems/dayNight';
import {
  groundAt,
  brookDistances,
  seaDistances,
  soundscapeLevels,
  villageDistances,
  type SoundSources,
} from '../core/systems/soundscape';
import { eveningMusician } from '../core/systems/eveningMusic';
import { roosterCrowing } from '../core/systems/rooster';
import { useIslandUiStore } from '../state';

/** How often to check for a new footstep (ms): short, so steps land on the beat of the feet. */
const FOOTSTEP_CHECK_MS = 30;
/** A fish taking the float: a softer plop than the cast. */
const BITE_PLOP = 0.55;

/** The lumberjack swings his axe at his block, and at the fallen log by the forest. */
const CHOPPING: ReadonlySet<string> = new Set(['chop', 'forest']);
/** The owl's call comes from up in its tree, this far above its foot (tiles). */
const OWL_UP_TILES = 1.5;

/** Where the axe, the owl and the frogs are heard from now (see `SoundSources`). */
function soundSources(
  game: GameState,
  night: number,
  owl: { x: number; y: number } | null,
  frogs: readonly { x: number; y: number }[],
): SoundSources {
  const chopper = game.villagers.find(
    (v) => v.role === 'lumberjack' && CHOPPING.has(v.activity) && v.atErrand && !v.hidden,
  );
  return {
    axe: chopper && !chopper.talking ? { x: chopper.x, y: chopper.y } : null,
    owl: night >= OWL_FROM_DARK ? owl : null,
    frogs: wetGround(game, ISLAND_CONFIG) >= FROGS_FROM_WET ? frogs : [],
    voices: Math.max(innVoices(game), teaRoomVoices(game), farmhouseVoices(game)),
  };
}

/**
 * Nature sounds under the music (surf, birds, crickets, rain, the fire; the axe, the owl, the
 * frogs, the kettle at tea). They
 * start with the music on the first key press or click, and the same mute
 * button (M) silences both. The mix is sampled from the game a few times a
 * second (never per frame) from where the camera looks: the player, or the
 * ambient tour. Footsteps follow the player's steps (checked every few
 * frames' worth of time), and the village bell rings at its hours. Renders
 * nothing.
 */
export function AmbientSound({ game }: { readonly game: GameState }): null {
  const isMuted = useIslandUiStore((state) => state.isMusicMuted);
  const hasGestureRef = useRef(false);
  const island = game.maps.get(ISLAND_MAP) ?? game.world;
  const distances = useMemo(
    () => ({
      sea: seaDistances(island),
      village: villageDistances(island),
      brook: brookDistances(island),
    }),
    [island],
  );
  // Where the owl and the frogs live (fixed for the island).
  const critters = useMemo(() => {
    const tile = ISLAND_CONFIG.map.tileSizePx;
    const tree = owlTree(island);
    return {
      owl: tree ? { x: (tree.x + 0.5) * tile, y: (tree.y + 1 - OWL_UP_TILES) * tile } : null,
      frogs: frogSpots(island).map((spot) => ({
        x: (spot.tile.x + 0.5) * tile,
        y: (spot.tile.y + 0.5) * tile,
      })),
    };
  }, [island]);
  const player = useMemo(
    () =>
      createAmbiencePlayer({
        volume: ISLAND_CONFIG.ambience.volume,
        fadeSeconds: ISLAND_CONFIG.music.fadeSeconds,
        fadeInSeconds: ISLAND_CONFIG.music.fadeInSeconds,
        layerVolumes: ISLAND_CONFIG.ambience.layerVolumes,
      }),
    [],
  );

  useEffect(() => {
    const onFirstGesture = (): void => {
      if (!soundAllowed()) return;
      hasGestureRef.current = true;
      window.removeEventListener('pointerup', onFirstGesture);
      window.removeEventListener('keydown', onFirstGesture);
      if (!useIslandUiStore.getState().isMusicMuted) void player.start();
    };
    // On the finger's lift (or the mouse's release): a touch only counts as the gesture that may
    // start sound when the finger comes up, so starting on the press is refused on phones.
    window.addEventListener('pointerup', onFirstGesture);
    window.addEventListener('keydown', onFirstGesture);
    return () => {
      window.removeEventListener('pointerup', onFirstGesture);
      window.removeEventListener('keydown', onFirstGesture);
      player.dispose();
    };
  }, [player]);

  useEffect(() => {
    player.setMuted(isMuted);
    // Arrived muted, unmuted later: start now (the click was the gesture).
    if (!isMuted && hasGestureRef.current) void player.start();
  }, [player, isMuted]);

  useEffect(() => {
    const settings = ISLAND_CONFIG.ambience;
    const sample = (): void => {
      const mode = useIslandUiStore.getState().dayNightMode;
      const night = targetLighting(mode, game.timeOfDay).lights;
      const where = cameraFocus(game, { x: game.player.x, y: game.player.y }, ISLAND_CONFIG);
      const levels = soundscapeLevels(
        { world: game.world, x: where.x, y: where.y },
        night,
        game.weather.intensity,
        distances,
        settings,
        ISLAND_CONFIG.map.tileSizePx,
        game.mapId === ISLAND_MAP
          ? eveningMusician(game.villagers)
          : (innMusician(game) ?? strummedGuitar(game)),
        campfireLit(shownTime(mode, game.timeOfDay), ISLAND_CONFIG.campfire),
        soundSources(game, night, critters.owl, critters.frogs),
      );
      // Snow falls quietly (only a hush of the rain's sound); crickets and birds by the season.
      const snowing = snowingSeason(game, ISLAND_CONFIG);
      const life = seasonLife(seasonOf(game, ISLAND_CONFIG));
      player.setLevels({
        ...levels,
        rain: snowing ? levels.rain * ISLAND_CONFIG.seasons.snowHush : levels.rain,
        crickets: life.crickets ? levels.crickets : 0,
        birds: levels.birds * life.birds,
      });
    };
    sample();
    const timer = window.setInterval(sample, settings.sampleMs);
    return () => window.clearInterval(timer);
  }, [game, player, distances, critters]);

  // The kettle: it boils and whistles each time you sit down to tea at the cottage table.
  useEffect(() => {
    let hadTea = game.cottageTea !== null;
    const timer = window.setInterval(() => {
      const tea = game.cottageTea !== null;
      if (tea && !hadTea) player.boilKettle();
      hadTea = tea;
    }, ISLAND_CONFIG.ambience.sampleMs);
    return () => window.clearInterval(timer);
  }, [game, player]);

  // Fishing: the float's plop as the line goes in, a softer one when a fish takes it, and a
  // splash as the catch comes up. (Casts and bites are seconds apart: the sampling sees each.)
  useEffect(() => {
    let was = game.fishing.line?.phase ?? null;
    let landed = game.fishing.landed;
    const timer = window.setInterval(() => {
      const now = game.fishing.line?.phase ?? null;
      if (now === 'waiting' && was === null) player.plop(1);
      if (now === 'bite' && was !== 'bite') player.plop(BITE_PLOP);
      if (game.fishing.landed !== null && game.fishing.landed !== landed) player.splash();
      was = now;
      landed = game.fishing.landed;
    }, ISLAND_CONFIG.ambience.sampleMs);
    return () => window.clearInterval(timer);
  }, [game, player]);

  // Thunder: a rumble each time one rolls in from a storm's far-off lightning.
  useEffect(() => {
    let heard = game.thunder.rumbles;
    const timer = window.setInterval(() => {
      if (game.thunder.rumbles === heard) return;
      heard = game.thunder.rumbles;
      player.thunder(game.thunder.loudness);
    }, ISLAND_CONFIG.ambience.sampleMs);
    return () => window.clearInterval(timer);
  }, [game, player]);

  // Geese: a call each time the flock flying over calls (softer while it's still far off).
  useEffect(() => {
    let heard = game.geese.calls;
    const timer = window.setInterval(() => {
      if (game.geese.calls === heard) return;
      heard = game.geese.calls;
      player.geese(game.geese.callLoudness);
    }, ISLAND_CONFIG.ambience.sampleMs);
    return () => window.clearInterval(timer);
  }, [game, player]);

  // Footsteps: one sound per step the player takes, on the ground underfoot.
  useEffect(() => {
    let heard = game.player.footfalls;
    const timer = window.setInterval(() => {
      const { player: body } = game;
      if (body.footfalls === heard) return;
      heard = body.footfalls;
      player.footstep(groundAt(game.world, body.x, body.y, ISLAND_CONFIG.map.tileSizePx));
    }, FOOTSTEP_CHECK_MS);
    return () => window.clearInterval(timer);
  }, [game, player]);

  // The village bell, when the clock passes one of its hours (not while day or night is held).
  useEffect(() => {
    let last = game.timeOfDay;
    const timer = window.setInterval(() => {
      const now = game.timeOfDay;
      const passed = ISLAND_CONFIG.ambience.bellTimes.some((hour) =>
        now >= last ? last < hour && hour <= now : hour > last || hour <= now,
      );
      last = now;
      if (passed && game.heldTime === null) player.ringBell();
    }, ISLAND_CONFIG.ambience.sampleMs);
    return () => window.clearInterval(timer);
  }, [game, player]);

  // The rooster: a crow each time one of his dawn bursts begins (not while day or night is held).
  useEffect(() => {
    let wasCrowing = false;
    const timer = window.setInterval(() => {
      const crowing = roosterCrowing(game.timeOfDay, ISLAND_CONFIG.animals);
      const rooster = game.animals.some((a) => a.kind === 'rooster' && !a.hidden);
      if (crowing && !wasCrowing && rooster && game.heldTime === null) player.crow();
      wasCrowing = crowing;
    }, ISLAND_CONFIG.ambience.sampleMs);
    return () => window.clearInterval(timer);
  }, [game, player]);

  return null;
}
