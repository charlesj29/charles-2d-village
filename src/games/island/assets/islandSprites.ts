import type { SpriteSource } from '@/shared/render/atlasLayout';
import { buildSpriteAtlas, type SpriteAtlas } from '@/shared/render/spriteAtlas';
import { OBJECT_KINDS, OBJECT_REGISTRY } from '../core/world/objects';
import { paintAnimalSprites } from './paintAnimals';
import { paintBubbleSprites } from './paintBubbles';
import { paintFishSprites } from './paintFish';
import { paintCatSprites } from './paintCat';
import { paintChorePropSprites } from './paintChoreProps';
import { paintSeasonToolSprites } from './paintSeasonTools';
import { paintHandLanternSprites } from './paintHandLantern';
import { paintKiteSprites } from './paintKite';
import { paintHarvestSprites } from './paintHarvest';
import { paintDayOutSprites } from './paintDaysOut';
import { paintPicnicSprites } from './paintPicnic';
import { paintCocoaSprites } from './paintCocoa';
import { paintMerchantSprites } from './paintMerchant';
import { paintFootprintSprites } from './paintFootprints';
import { paintSkateMarkSprites } from './paintSkateMarks';
import { paintIceHoleSprites } from './paintIceHole';
import { paintNeighbourPropSprites } from './paintNeighbourProps';
import { paintUmbrellaSprites } from './paintUmbrella';
import { paintCabinSprites } from './paintCabin';
import { paintCampfireSprites } from './paintCampfire';
import { paintWoodcutterSprites } from './paintWoodcutter';
import { paintBlossomTreeSprites } from './paintBlossomTree';
import { paintOrchardSprites } from './paintOrchard';
import { paintFavourItemSprites } from './paintFavourItems';
import { paintFlowerArchSprites } from './paintFlowerArch';
import { paintFlowerBedSprites } from './paintFlowerBeds';
import { paintSquareSprites } from './paintSquare';
import { paintFestivalSprites } from './paintFestival';
import { paintGardenSprites } from './paintGarden';
import { paintGroundSprites } from './paintGround';
import { paintHedgeSprites } from './paintHedge';
import { paintShoreSprites } from './paintShore';
import { paintShoreFindSprites } from './paintShoreFinds';
import { paintBoatSprites } from './paintBoat';
import { paintFestivalSeasonSprites } from './paintFestivalSeasons';
import { paintKeepsakeSprites } from './paintKeepsakes';
import { paintKitchenSprites } from './paintKitchen';
import { paintPettingSprites } from './paintPetting';
import { paintObjectSnow } from './paintObjectSnow';
import { paintLighthouseSprites } from './paintLighthouse';
import { paintNoticeBoardSprites } from './paintNoticeBoard';
import { paintRoofSnow } from './paintRoofSnow';
import { paintEaveLights } from './paintEaveLights';
import { paintDoorstepSeasons } from './paintDoorstepSeasons';
import { paintSnowmanSprites } from './paintSnowman';
import { paintCritterSprites } from './paintCritters';
import { paintCliffSprites } from './paintCliff';
import { paintDeadwoodSprites } from './paintDeadwood';
import { paintDuckSprites } from './paintDucks';
import { paintBookcaseSprites } from './paintBookcases';
import { paintHearthSprites } from './paintHearths';
import { paintFurnitureSprites } from './paintFurniture';
import { paintGrazerSprites } from './paintGrazers';
import { paintInteriorSprites } from './paintInterior';
import { paintCabinRoomSprites } from './paintCabinRoom';
import { paintCarvingSprites } from './paintCarvings';
import { paintGuestRoomSprites } from './paintGuestRoom';
import { paintJungleSprites } from './paintJungle';
import { paintNellsHalfSprites } from './paintNellsHalf';
import { paintMillRoomSprites } from './paintMillRoom';
import { paintMillWorkSprites } from './paintMillWorks';
import { paintRoomWallSprites } from './paintRoomWalls';
import { paintHotSpringSprites } from './paintHotSpring';
import { paintStreamSprites } from './paintStream';
import { paintHouseSprites } from './paintHouses';
import { paintInnFittingSprites } from './paintInnFittings';
import { paintInnRoomSprites } from './paintInnRoom';
import { paintInnSeatingSprites } from './paintInnSeating';
import { paintInnStairsSprites } from './paintInnStairs';
import { paintInsectSprites } from './paintInsects';
import { paintPostCornerSprites } from './paintPostCorner';
import { paintPostRoomSprites } from './paintPostRoom';
import { paintTeaCornerSprites } from './paintTeaCorner';
import { paintTeaRoomSprites } from './paintTeaRoom';
import { paintFamilyCornerSprites } from './paintFamilyCorners';
import { paintFamilyHouseSprites } from './paintFamilyHouse';
import { paintFarmKitchenSprites } from './paintFarmKitchen';
import { paintFarmTableSprites } from './paintFarmTable';
import { paintBakerySprites } from './paintBakery';
import { paintBakeryShopSprites } from './paintBakeryShop';
import { paintBakeryWallSprites } from './paintBakeryWall';
import { paintBirdSprites } from './paintBirds';
import { paintLakeLanternSprites } from './paintLakeLantern';
import { paintLakeLifeSprites } from './paintLakeLife';
import { paintPlaymateSprites } from './paintPlaymates';
import { paintPuppySprites } from './paintPuppy';
import { paintCoopSprites } from './paintCoop';
import { paintMusicSprites } from './paintMusic';
import { paintWaterLightSprites } from './paintWaterLights';
import { paintLaundrySprites } from './paintLaundry';
import { paintWindowLights } from './paintLights';
import { paintObjectSprites } from './paintObjects';
import { paintPastureSprites } from './paintPasture';
import { paintStargazingSprites } from './paintStargazing';
import { paintPlayerSprites } from './paintPlayer';
import { paintPlazaSprites } from './paintPlaza';
import { paintFoxSprites } from './paintFox';
import { paintDeerSprites } from './paintDeer';
import { paintHedgehogSprites } from './paintHedgehog';
import { paintSquirrelSprites } from './paintSquirrel';
import { paintRabbitSprites } from './paintRabbits';
import { paintRunPropSprites } from './paintRunProps';
import { paintPropSprites } from './paintProps';
import { paintShadowSprites } from './paintShadows';
import { paintSeasonGroundSprites } from './paintSeasonGround';
import { paintMeadowSprites } from './paintMeadow';
import { paintWoodlandSprites } from './paintWoodland';
import { paintOpenDoors } from './paintOpenDoors';
import { paintSmokeSprites } from './paintSmoke';
import { paintStructureSprites } from './paintStructures';
import { PATH_LANTERN_KEY, paintPathLanternSprites } from './paintPathLantern';
import { paintStudioSprites } from './paintStudio';
import { paintStudioFurnitureSprites } from './paintStudioFurniture';
import { paintTileSprites } from './paintTiles';
import { paintWeatherSprites } from './paintWeather';
import { paintUiSprites } from './paintUi';
import { paintVillagePropSprites } from './paintVillageProps';
import { paintWindmillSprites } from './paintWindmill';

/** Buildings and lamps get a night-time light overlay (registry: `litAtNight`). */
const LIT_SPRITE_KEYS = [
  ...OBJECT_KINDS.filter((kind) => OBJECT_REGISTRY[kind].litAtNight).map(
    (kind) => OBJECT_REGISTRY[kind].spriteKey,
  ),
  PATH_LANTERN_KEY,
];

/** Every sprite the island needs, painted in code. */
export function paintIslandSprites(): SpriteSource[] {
  const sprites = [
    ...paintTileSprites(),
    ...paintCliffSprites(),
    ...paintInteriorSprites(),
    ...paintRoomWallSprites(),
    ...paintMillWorkSprites(),
    ...paintMillRoomSprites(),
    ...paintObjectSprites(),
    ...paintDeadwoodSprites(),
    ...paintStructureSprites(),
    ...paintPropSprites(),
    ...paintVillagePropSprites(),
    ...paintPlazaSprites(),
    ...paintFlowerArchSprites(),
    ...paintFlowerBedSprites(),
    ...paintGardenSprites(),
    ...paintHedgeSprites(),
    ...paintSquareSprites(),
    ...paintBlossomTreeSprites(),
    ...paintOrchardSprites(),
    ...paintFavourItemSprites(),
    ...paintFurnitureSprites(),
    ...paintHearthSprites(),
    ...paintBookcaseSprites(),
    ...paintStudioFurnitureSprites(),
    ...paintCabinSprites(),
    ...paintHouseSprites(),
    ...paintStudioSprites(),
    ...paintPlayerSprites(),
    ...paintAnimalSprites(),
    ...paintGrazerSprites(),
    ...paintRabbitSprites(),
    ...paintFoxSprites(),
    ...paintDeerSprites(),
    ...paintHedgehogSprites(),
    ...paintSquirrelSprites(),
    ...paintDuckSprites(),
    ...paintInsectSprites(),
    ...paintBirdSprites(),
    ...paintLakeLifeSprites(),
    ...paintPlaymateSprites(),
    ...paintPuppySprites(),
    ...paintCoopSprites(),
    ...paintRunPropSprites(),
    ...paintPastureSprites(),
    ...paintStargazingSprites(),
    ...paintHotSpringSprites(),
    ...paintPathLanternSprites(),
    ...paintStreamSprites(),
    ...paintLighthouseSprites(),
    ...paintNoticeBoardSprites(),
    ...paintWindmillSprites(),
    ...paintCampfireSprites(),
    ...paintWoodcutterSprites(),
    ...paintFestivalSprites(),
    ...paintGroundSprites(),
    ...paintShoreSprites(),
    ...paintShoreFindSprites(),
    ...paintCritterSprites(),
    ...paintPettingSprites(),
    ...paintBoatSprites(),
    ...paintKeepsakeSprites(),
    ...paintKitchenSprites(),
    ...paintBakerySprites(),
    ...paintBakeryShopSprites(),
    ...paintBakeryWallSprites(),
    ...paintInnRoomSprites(),
    ...paintInnFittingSprites(),
    ...paintInnSeatingSprites(),
    ...paintInnStairsSprites(),
    ...paintTeaRoomSprites(),
    ...paintFamilyHouseSprites(),
    ...paintFamilyCornerSprites(),
    ...paintNellsHalfSprites(),
    ...paintJungleSprites(),
    ...paintCabinRoomSprites(),
    ...paintCarvingSprites(),
    ...paintGuestRoomSprites(),
    ...paintFarmKitchenSprites(),
    ...paintFarmTableSprites(),
    ...paintTeaCornerSprites(),
    ...paintPostRoomSprites(),
    ...paintPostCornerSprites(),
    ...paintFestivalSeasonSprites(),
    ...paintSnowmanSprites(),
    ...paintSeasonGroundSprites(),
    ...paintMeadowSprites(),
    ...paintWoodlandSprites(),
    ...paintMusicSprites(),
    ...paintWaterLightSprites(),
    ...paintCatSprites(),
    ...paintBubbleSprites(),
    ...paintFishSprites(),
    ...paintChorePropSprites(),
    ...paintSeasonToolSprites(),
    ...paintHandLanternSprites(),
    ...paintLakeLanternSprites(),
    ...paintKiteSprites(),
    ...paintFootprintSprites(),
    ...paintCocoaSprites(),
    ...paintMerchantSprites(),
    ...paintDayOutSprites(),
    ...paintPicnicSprites(),
    ...paintHarvestSprites(),
    ...paintSkateMarkSprites(),
    ...paintIceHoleSprites(),
    ...paintNeighbourPropSprites(),
    ...paintUmbrellaSprites(),
    ...paintLaundrySprites(),
    ...paintWeatherSprites(),
    ...paintShadowSprites(),
    ...paintSmokeSprites(),
    ...paintUiSprites(),
  ];
  return [
    ...sprites,
    ...paintWindowLights(sprites, LIT_SPRITE_KEYS),
    ...paintRoofSnow(sprites),
    ...paintEaveLights(sprites),
    ...paintObjectSnow(sprites),
    ...paintDoorstepSeasons(sprites),
    ...paintOpenDoors(sprites),
  ];
}

/** Builds the island's texture atlas. The caller owns it and must call `dispose()`. */
export function createIslandAtlas(): SpriteAtlas {
  return buildSpriteAtlas(paintIslandSprites());
}
