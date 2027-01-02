import { Canvas } from '@react-three/fiber';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, type JSX } from 'react';
import type { WebGLRenderer } from 'three';
import { createIslandAtlas } from '../assets/islandSprites';
import { WATER_FRAME_COUNT } from '../assets/paintTiles';
import { ISLAND_CONFIG } from '../core/config';
import type { World } from '../core/world/world';
import { interpolatedPlayerPosition, seasonOf, type GameState } from '../core/game/gameState';
import { driftOf, seasonLife, winterAmount } from '../core/systems/seasons';
import { ISLAND_MAP } from '../core/game/mapTravel';
import { cameraFocus, noteActivity } from '../core/game/idleTour';
import { useIslandUiStore } from '../state';
import { Brook } from './Brook';
import { FollowCamera } from './FollowCamera';
import { DayNightLighting } from './DayNightLighting';
import { PhotoCapture } from './PhotoCapture';
import { GameLoop } from './GameLoop';
import { Campfire } from './Campfire';
import { LighthouseGlow } from './LighthouseGlow';
import { WindmillSails } from './WindmillSails';
import { WindmillLife } from './WindmillLife';
import { NoticePoster } from './NoticePoster';
import { BeachCrabs } from './BeachCrabs';
import { FarmGrain } from './FarmGrain';
import { MailboxFlag } from './MailboxFlag';
import { OrchardLife } from './OrchardLife';
import { OwlLantern } from './OwlLantern';
import { VillagerLanterns } from './VillagerLanterns';
import { KiteFlying } from './KiteFlying';
import { VillagerUmbrellas } from './VillagerUmbrellas';
import { BenchBirds } from './BenchBirds';
import { FavourInHands } from './FavourInHands';
import { FavourPointer } from './FavourPointer';
import type { FavourItem, NeighbourlyRole } from '../core/content/favours';
import { SnackInHand } from './SnackInHand';
import { APPLE, BUN } from './snacks';
import { SnowFootprints } from './SnowFootprints';
import { SkateMarks } from './SkateMarks';
import { ShoreFinds } from './ShoreFinds';
import { LakeMirror } from './LakeMirror';
import { LakeLanterns } from './LakeLanterns';
import { NewYearFireworks } from './NewYearFireworks';
import { WoodcutterProps } from './WoodcutterProps';
import { TeaTable } from './TeaTable';
import { Festival } from './Festival';
import { CocoaCups } from './CocoaCups';
import { CocoaStand } from './CocoaStand';
import { MerchantPack, MerchantStall } from './MerchantStall';
import { CottageTea } from './CottageTea';
import { BakeryLife } from './BakeryLife';
import { InnLife } from './InnLife';
import { PostOfficeLife } from './PostOfficeLife';
import { FamilyHouseLife } from './FamilyHouseLife';
import { GardenerHouseLife } from './GardenerHouseLife';
import { BramsCabinLife } from './BramsCabinLife';
import { GuestRoomLife } from './GuestRoomLife';
import { MillLife } from './MillLife';
import { FarmhouseLife } from './FarmhouseLife';
import { TeaHouseLife } from './TeaHouseLife';
import { AnimalLove } from './AnimalLove';
import { Keepsakes } from './Keepsakes';
import { BAKERY_MAP } from '../core/world/bakery';
import { INN_MAP } from '../core/world/inn';
import { POST_OFFICE_MAP } from '../core/world/postOffice';
import { FAMILY_HOUSE_MAP } from '../core/world/familyHouse';
import { GARDENER_HOUSE_MAP } from '../core/world/gardenerHouse';
import { BRAMS_CABIN_MAP } from '../core/world/bramsCabin';
import { GUEST_ROOM_MAP } from '../core/world/innRoom';
import { MILL_MAP } from '../core/world/millRoom';
import { FARMHOUSE_MAP } from '../core/world/farmhouse';
import { TEA_HOUSE_MAP } from '../core/world/teaHouse';
import { PathLanterns } from './PathLanterns';
import { LightMap } from './LightMap';
import { VillageLights } from './VillageLights';
import { Sunbeams } from './Sunbeams';
import { SeasonColours } from './SeasonColours';
import { FestivalDecor } from './FestivalDecor';
import { Snowman } from './Snowman';
import { NightOwl } from './NightOwl';
import { BoatAtDock } from './BoatAtDock';
import { Pasture } from './Pasture';
import { HomeDoors } from './HomeDoors';
import { HotSpring } from './HotSpring';
import { InteractPrompt } from './InteractPrompt';
import { Laundry } from './Laundry';
import { AnimalSprites } from './AnimalSprites';
import { ChimneySmoke } from './ChimneySmoke';
import { ForestAnimals } from './ForestAnimals';
import { FoxSprite } from './FoxSprite';
import { FoxTrail } from './FoxTrail';
import { RabbitSprites } from './RabbitSprites';
import { RoosterCrow } from './RoosterCrow';
import { DuckSprites } from './DuckSprites';
import { ChoreProps } from './ChoreProps';
import { DaysOut } from './DaysOut';
import { NeighbourProps } from './NeighbourProps';
import { HarvestTable } from './HarvestTable';
import { PicnicBlanket } from './PicnicBlanket';
import { PlayerFishing } from './PlayerFishing';
import { OverheardWords } from './OverheardWords';
import { VillagerBubbles } from './VillagerBubbles';
import { BreadSteam } from './BreadSteam';
import { Butterflies } from './Butterflies';
import { Dragonflies } from './Dragonflies';
import { Fireflies } from './Fireflies';
import { Puddles } from './Puddles';
import { SeasonGround } from './SeasonGround';
import { DoorstepSeasons } from './DoorstepSeasons';
import { EveningMusic } from './EveningMusic';
import { LakeFrogs } from './LakeFrogs';
import { LakeLife } from './LakeLife';
import { PlaymateSprites } from './PlaymateSprites';
import { BirdSprites } from './BirdSprites';
import { Geese } from './Geese';
import { NightWater } from './NightWater';
import { CloudShadows } from './CloudShadows';
import { Rain } from './Rain';
import { SceneShown } from './SceneShown';
import { BlossomFall } from './BlossomFall';
import { MorningMist } from './MorningMist';
import { DriftingLeaves } from './DriftingLeaves';
import { windStrength } from './breeze';
import { shownTime } from '../core/systems/dayNight';
import { seaMood } from './seaMood';
import { StudioMarker } from './StudioMarker';
import { TapMarks } from './TapMarks';
import { TapToWalk } from './TapToWalk';
import { createLightingUniforms } from './lighting';
import { Meadows } from './Meadows';
import { PlayerSprite } from './PlayerSprite';
import { Tilemap } from './Tilemap';
import { VillagerSprites } from './VillagerSprites';
import { useKeyboardInput } from './useKeyboardInput';
import { WindowShadows } from './WindowShadows';
import { WorldObjects } from './WorldObjects';
import { worldYFromMapPx } from './worldSpace';

const BACKGROUND_COLOR = '#1f4e79';
/** Round a small room: dark, like the space beyond the walls. */
const INDOOR_BACKGROUND = '#140e0a';

declare global {
  interface Window {
    /** Dev only: lets performance/cleanup checks read `renderer.info` from the console. */
    __islandRenderer?: WebGLRenderer;
  }
}

function exposeRendererInDev({ gl }: { gl: WebGLRenderer }): void {
  if (import.meta.env.DEV) window.__islandRenderer = gl;
}

/** The camera looks at the player's body rather than their feet. */
const CAMERA_LOOK_ABOVE_FEET_PX = 8;
/** Sitting on a bench, the camera eases a little forward: you look out at the view. */
const SIT_LOOK_AHEAD_PX = 18;
/** Above this much rain the washing is too wet to sway. */
const WET_WASHING = 0.3;

interface GameCanvasProps {
  readonly game: GameState;
  /** Everybody's face, and the things you carry for them, as image URLs (`FavourPointer`). */
  readonly faces: Readonly<Record<NeighbourlyRole, string>>;
  readonly favourPictures: Readonly<Record<FavourItem, string>>;
}

/**
 * Root Three.js canvas for the island. 1 world unit = 1 source pixel.
 * `flat` + `linear` turn off tone mapping and colour-space conversion, so
 * painted palette colours reach the screen unchanged; antialiasing is off
 * because it blurs pixel art.
 */
export function GameCanvas({ game, faces, favourPictures }: GameCanvasProps): JSX.Element {
  // Re-render (and rebuild the scene) when the player goes through a door.
  const mapId = useIslandUiStore((state) => state.mapId);
  const world = game.maps.get(mapId) ?? game.world;
  const background = world.indoor ? INDOOR_BACKGROUND : BACKGROUND_COLOR;
  const { tileSizePx, chunkSizeTiles } = ISLAND_CONFIG.map;
  const sceneShownRef = useRef<World | null>(null);
  // The newest game: the canvas takes a moment to follow, and runs the old one meanwhile.
  const newestGameRef = useRef(game);
  useLayoutEffect(() => {
    newestGameRef.current = game;
  }, [game]);
  const atlas = useMemo(() => createIslandAtlas(), []);
  useEffect(() => () => atlas.dispose(), [atlas]);
  // One set of lighting uniforms shared by every world material.
  const lighting = useMemo(() => createLightingUniforms(), []);

  useKeyboardInput(
    game.input,
    useCallback(() => noteActivity(game, ISLAND_CONFIG), [game]),
  );

  const mapWidthPx = world.width * tileSizePx;
  const mapHeightPx = world.height * tileSizePx;
  const bounds = useMemo(
    () => ({ minX: 0, maxX: mapWidthPx, minY: worldYFromMapPx(mapHeightPx), maxY: 0 }),
    [mapWidthPx, mapHeightPx],
  );
  const roomArea = useMemo(
    () => ({ widthPx: mapWidthPx, heightPx: mapHeightPx }),
    [mapWidthPx, mapHeightPx],
  );
  // The washing hangs still in the rain.
  const drift = useCallback(() => driftOf(seasonOf(game, ISLAND_CONFIG)), [game]);
  const wintry = useCallback(() => winterAmount(seasonOf(game, ISLAND_CONFIG)), [game]);
  const butterfliesOut = useCallback(
    () => seasonLife(seasonOf(game, ISLAND_CONFIG)).butterflies,
    [game],
  );
  const firefliesOut = useCallback(
    () => seasonLife(seasonOf(game, ISLAND_CONFIG)).fireflies,
    [game],
  );
  const dragonfliesOut = useCallback(
    () => seasonLife(seasonOf(game, ISLAND_CONFIG)).dragonflies,
    [game],
  );
  const isBreezy = useCallback(() => game.weather.intensity < WET_WASHING, [game]);
  // The breeze: a little stronger as a shower comes on, calmer at night.
  const wind = useCallback(
    () => windStrength(game.weather.intensity, lighting.uLightsOn.value, ISLAND_CONFIG.breeze),
    [game, lighting],
  );
  // The time of day the scene shows (the clock, or the held noon or midnight).
  const sceneTime = useCallback(
    () => shownTime(useIslandUiStore.getState().dayNightMode, game.timeOfDay),
    [game],
  );
  // Raining hard enough for animals to take shelter.
  const raining = useCallback(
    () => game.weather.intensity >= ISLAND_CONFIG.rainyDay.shelterAt,
    [game],
  );
  const sea = useCallback(
    () =>
      seaMood(
        {
          day: game.day,
          time: sceneTime(),
          seasonStart: game.seasonStart,
          winter: wintry(),
          rain: game.weather.intensity,
          reduceMotion: useIslandUiStore.getState().reduceMotion,
        },
        ISLAND_CONFIG,
      ),
    [game, sceneTime, wintry],
  );
  const followTarget = useCallback(() => {
    const { x, y } = interpolatedPlayerPosition(game);
    const lookAhead = game.player.sitting ? SIT_LOOK_AHEAD_PX : 0;
    const player = { x, y: y - CAMERA_LOOK_ABOVE_FEET_PX + lookAhead };
    // The ambient tour (or the glide back from it) takes the camera off the player.
    const focus = cameraFocus(game, player, ISLAND_CONFIG);
    return { x: focus.x, y: worldYFromMapPx(focus.y) };
  }, [game]);

  return (
    <Canvas flat linear gl={{ antialias: false }} onCreated={exposeRendererInDev}>
      <color attach="background" args={[background]} />
      <GameLoop
        state={game}
        atlas={atlas}
        newestGameRef={newestGameRef}
        sceneShownRef={sceneShownRef}
      />
      <SceneShown world={world} shownRef={sceneShownRef} />
      <PhotoCapture />
      <TapToWalk state={game} atlas={atlas} />
      <DayNightLighting
        key={`light:${mapId}`}
        state={game}
        lighting={lighting}
        background={background}
      />
      <FollowCamera
        getTarget={followTarget}
        bounds={bounds}
        tileSizePx={tileSizePx}
        fitArea={world.indoor ? roomArea : undefined}
      />
      <Tilemap
        key={`tiles:${mapId}`}
        world={world}
        atlas={atlas}
        tileSizePx={tileSizePx}
        chunkSizeTiles={chunkSizeTiles}
        waterFrameSeconds={ISLAND_CONFIG.render.waterFrameSeconds}
        waterFrameCount={WATER_FRAME_COUNT}
        lighting={lighting}
        seaMood={sea}
      />
      {mapId === ISLAND_MAP && (
        <Brook state={game} world={world} lighting={lighting} seaMood={sea} />
      )}
      <WorldObjects
        key={`objects:${mapId}`}
        world={world}
        atlas={atlas}
        tileSizePx={tileSizePx}
        flowerFrameSeconds={ISLAND_CONFIG.render.flowerFrameSeconds}
        lighting={lighting}
        windStrength={wind}
        sceneTime={sceneTime}
        winter={wintry}
      />
      {mapId === ISLAND_MAP && (
        <Meadows state={game} world={world} atlas={atlas} lighting={lighting} windStrength={wind} />
      )}
      <PlayerSprite state={game} atlas={atlas} lighting={lighting} />
      {mapId === ISLAND_MAP && (
        <PathLanterns
          state={game}
          world={world}
          atlas={atlas}
          lighting={lighting}
          winter={wintry}
        />
      )}
      {mapId === ISLAND_MAP && <VillagerSprites state={game} atlas={atlas} lighting={lighting} />}
      {mapId === ISLAND_MAP && <ChoreProps state={game} atlas={atlas} lighting={lighting} />}
      {mapId === ISLAND_MAP && <NeighbourProps state={game} atlas={atlas} lighting={lighting} />}
      {mapId === ISLAND_MAP && <PlayerFishing state={game} atlas={atlas} lighting={lighting} />}
      {mapId === ISLAND_MAP && <OwlLantern state={game} atlas={atlas} lighting={lighting} />}
      {mapId === ISLAND_MAP && <VillagerLanterns state={game} atlas={atlas} lighting={lighting} />}
      {mapId === ISLAND_MAP && <VillagerUmbrellas state={game} atlas={atlas} lighting={lighting} />}
      {mapId === ISLAND_MAP && <BenchBirds state={game} atlas={atlas} lighting={lighting} />}
      {mapId === ISLAND_MAP && <Geese state={game} atlas={atlas} lighting={lighting} />}
      {mapId === ISLAND_MAP && <ShoreFinds state={game} atlas={atlas} lighting={lighting} />}
      {mapId === ISLAND_MAP && <LakeLanterns state={game} atlas={atlas} lighting={lighting} />}
      {mapId === ISLAND_MAP && <NewYearFireworks state={game} atlas={atlas} />}
      {/* (Always mounted: your prints wait outside while you're indoors.) */}
      <SnowFootprints state={game} atlas={atlas} lighting={lighting} />
      {mapId === ISLAND_MAP && <FoxTrail state={game} atlas={atlas} lighting={lighting} />}
      {mapId === ISLAND_MAP && <HarvestTable state={game} atlas={atlas} lighting={lighting} />}
      {mapId === ISLAND_MAP && (
        <OrchardLife world={world} state={game} atlas={atlas} lighting={lighting} />
      )}
      {mapId === ISLAND_MAP && <DaysOut state={game} atlas={atlas} lighting={lighting} />}
      {mapId === ISLAND_MAP && <PicnicBlanket state={game} atlas={atlas} lighting={lighting} />}
      {mapId === ISLAND_MAP && <CocoaStand state={game} atlas={atlas} lighting={lighting} />}
      {mapId === ISLAND_MAP && <CocoaCups state={game} atlas={atlas} lighting={lighting} />}
      {mapId === ISLAND_MAP && <MerchantStall state={game} atlas={atlas} lighting={lighting} />}
      {mapId === ISLAND_MAP && <MerchantPack state={game} atlas={atlas} lighting={lighting} />}
      <AnimalLove state={game} atlas={atlas} lighting={lighting} />
      <SkateMarks state={game} atlas={atlas} lighting={lighting} />
      {mapId === ISLAND_MAP && <TeaTable state={game} atlas={atlas} lighting={lighting} />}
      {mapId === 'cottage' && (
        <Keepsakes world={world} state={game} atlas={atlas} lighting={lighting} />
      )}
      {(mapId === 'cottage' || mapId === BAKERY_MAP) && (
        <CottageTea state={game} atlas={atlas} lighting={lighting} />
      )}
      {mapId === BAKERY_MAP && (
        <BakeryLife world={world} state={game} atlas={atlas} lighting={lighting} />
      )}
      {mapId === INN_MAP && (
        <InnLife world={world} state={game} atlas={atlas} lighting={lighting} />
      )}
      {mapId === TEA_HOUSE_MAP && (
        <TeaHouseLife world={world} state={game} atlas={atlas} lighting={lighting} />
      )}
      {mapId === FARMHOUSE_MAP && (
        <FarmhouseLife world={world} state={game} atlas={atlas} lighting={lighting} />
      )}
      {mapId === MILL_MAP && (
        <MillLife
          world={world}
          state={game}
          atlas={atlas}
          lighting={lighting}
          windStrength={wind}
        />
      )}
      {mapId === FAMILY_HOUSE_MAP && (
        <FamilyHouseLife world={world} state={game} atlas={atlas} lighting={lighting} />
      )}
      {mapId === GARDENER_HOUSE_MAP && (
        <GardenerHouseLife world={world} state={game} atlas={atlas} lighting={lighting} />
      )}
      {mapId === BRAMS_CABIN_MAP && (
        <BramsCabinLife world={world} state={game} atlas={atlas} lighting={lighting} />
      )}
      {mapId === GUEST_ROOM_MAP && <GuestRoomLife world={world} state={game} atlas={atlas} />}
      {mapId === POST_OFFICE_MAP && (
        <PostOfficeLife state={game} atlas={atlas} lighting={lighting} />
      )}
      <SnackInHand snack={BUN} state={game} atlas={atlas} lighting={lighting} />
      <SnackInHand snack={APPLE} state={game} atlas={atlas} lighting={lighting} />
      <FavourInHands state={game} atlas={atlas} lighting={lighting} />
      <SeasonColours state={game} atlas={atlas} indoors={world.indoor === true} />
      {world.indoor && <Sunbeams world={world} state={game} atlas={atlas} lighting={lighting} />}
      {mapId === ISLAND_MAP && (
        <>
          <NightOwl world={world} atlas={atlas} lighting={lighting} />
          <LakeFrogs world={world} state={game} atlas={atlas} lighting={lighting} />
          <BoatAtDock state={game} atlas={atlas} lighting={lighting} />
        </>
      )}
      {mapId === ISLAND_MAP && (
        <VillageLights world={world} lighting={lighting} sceneTime={sceneTime} />
      )}
      {mapId === ISLAND_MAP && (
        <Festival world={world} state={game} atlas={atlas} lighting={lighting} />
      )}
      {mapId === ISLAND_MAP && <FestivalDecor state={game} atlas={atlas} lighting={lighting} />}
      {mapId === ISLAND_MAP && <WoodcutterProps state={game} atlas={atlas} lighting={lighting} />}
      {mapId === ISLAND_MAP && (
        <Laundry state={game} atlas={atlas} lighting={lighting} isBreezy={isBreezy} />
      )}
      {mapId === ISLAND_MAP && <EveningMusic state={game} atlas={atlas} lighting={lighting} />}
      {mapId === ISLAND_MAP && <PlaymateSprites state={game} atlas={atlas} lighting={lighting} />}
      {mapId === ISLAND_MAP && (
        <KiteFlying
          state={game}
          atlas={atlas}
          lighting={lighting}
          windStrength={wind}
          calmWind={ISLAND_CONFIG.breeze.base}
        />
      )}
      {mapId === ISLAND_MAP && <Snowman state={game} atlas={atlas} lighting={lighting} />}
      {mapId === ISLAND_MAP && <VillagerBubbles state={game} atlas={atlas} />}
      {mapId === ISLAND_MAP && <OverheardWords state={game} />}
      {mapId === ISLAND_MAP && (
        <BreadSteam world={world} state={game} atlas={atlas} lighting={lighting} />
      )}
      <FavourPointer state={game} faces={faces} pictures={favourPictures} />
      <InteractPrompt state={game} atlas={atlas} />
      <TapMarks state={game} atlas={atlas} />
      {mapId === ISLAND_MAP && <AnimalSprites state={game} atlas={atlas} lighting={lighting} />}
      {mapId === ISLAND_MAP && (
        <>
          <MailboxFlag world={world} state={game} atlas={atlas} lighting={lighting} />
          <FarmGrain world={world} state={game} atlas={atlas} lighting={lighting} />
          <Pasture world={world} state={game} atlas={atlas} lighting={lighting} />
        </>
      )}
      {mapId === ISLAND_MAP && <RoosterCrow state={game} atlas={atlas} sceneTime={sceneTime} />}
      {mapId === ISLAND_MAP && <RabbitSprites state={game} atlas={atlas} lighting={lighting} />}
      {mapId === ISLAND_MAP && <FoxSprite state={game} atlas={atlas} lighting={lighting} />}
      {mapId === ISLAND_MAP && <ForestAnimals state={game} atlas={atlas} lighting={lighting} />}
      {mapId === ISLAND_MAP && <DuckSprites state={game} atlas={atlas} lighting={lighting} />}
      {mapId === ISLAND_MAP && <LakeLife state={game} atlas={atlas} lighting={lighting} />}
      {mapId === ISLAND_MAP && <Puddles state={game} atlas={atlas} lighting={lighting} />}
      {mapId === ISLAND_MAP && (
        <SeasonGround state={game} world={world} atlas={atlas} lighting={lighting} />
      )}
      {mapId === ISLAND_MAP && (
        <DoorstepSeasons state={game} world={world} atlas={atlas} lighting={lighting} />
      )}
      {mapId === ISLAND_MAP && (
        <HomeDoors state={game} world={world} atlas={atlas} lighting={lighting} />
      )}
      {mapId === ISLAND_MAP && (
        <HotSpring
          world={world}
          state={game}
          atlas={atlas}
          lighting={lighting}
          sceneTime={sceneTime}
        />
      )}
      {mapId === ISLAND_MAP && (
        <Campfire world={world} atlas={atlas} lighting={lighting} sceneTime={sceneTime} />
      )}
      {mapId === ISLAND_MAP && <LighthouseGlow world={world} atlas={atlas} lighting={lighting} />}
      {mapId === ISLAND_MAP && (
        <WindmillSails world={world} atlas={atlas} lighting={lighting} windStrength={wind} />
      )}
      {mapId === ISLAND_MAP && (
        <WindmillLife world={world} state={game} atlas={atlas} lighting={lighting} />
      )}
      {mapId === ISLAND_MAP && (
        <NoticePoster world={world} state={game} atlas={atlas} lighting={lighting} />
      )}
      {mapId === ISLAND_MAP && (
        <BeachCrabs world={world} state={game} atlas={atlas} lighting={lighting} />
      )}
      {mapId === ISLAND_MAP && (
        <Butterflies
          world={world}
          atlas={atlas}
          lighting={lighting}
          raining={raining}
          inSeason={butterfliesOut}
        />
      )}
      {mapId === ISLAND_MAP && (
        <Dragonflies
          world={world}
          atlas={atlas}
          lighting={lighting}
          raining={raining}
          inSeason={dragonfliesOut}
        />
      )}
      {mapId === ISLAND_MAP && (
        <BirdSprites
          state={game}
          atlas={atlas}
          lighting={lighting}
          sceneTime={sceneTime}
          raining={raining}
        />
      )}
      {mapId === ISLAND_MAP && (
        <Fireflies
          world={world}
          atlas={atlas}
          lighting={lighting}
          raining={raining}
          inSeason={firefliesOut}
        />
      )}
      {mapId === ISLAND_MAP && <NightWater state={game} atlas={atlas} sceneTime={sceneTime} />}
      {mapId === ISLAND_MAP && (
        <CloudShadows world={world} state={game} atlas={atlas} lighting={lighting} />
      )}
      {mapId === ISLAND_MAP && (
        <DriftingLeaves atlas={atlas} lighting={lighting} windStrength={wind} drift={drift} />
      )}
      {mapId === ISLAND_MAP && (
        <BlossomFall world={world} atlas={atlas} lighting={lighting} drift={drift} />
      )}
      {mapId === ISLAND_MAP && (
        <MorningMist world={world} state={game} atlas={atlas} lighting={lighting} />
      )}
      {mapId === ISLAND_MAP && (
        <Rain world={world} state={game} atlas={atlas} lighting={lighting} windStrength={wind} />
      )}
      {mapId === ISLAND_MAP && (
        <ChimneySmoke
          state={game}
          world={world}
          atlas={atlas}
          lighting={lighting}
          sceneTime={sceneTime}
        />
      )}
      {mapId === ISLAND_MAP && (
        <WindowShadows
          state={game}
          world={world}
          atlas={atlas}
          lighting={lighting}
          sceneTime={sceneTime}
        />
      )}
      {mapId === ISLAND_MAP && <StudioMarker world={world} atlas={atlas} />}
      {/* (Last: every light has taken its place for this frame.) */}
      {mapId === ISLAND_MAP && (
        <LightMap lighting={lighting} widthPx={mapWidthPx} heightPx={mapHeightPx} />
      )}
      {mapId === ISLAND_MAP && <LakeMirror world={world} tileSizePx={tileSizePx} />}
    </Canvas>
  );
}
