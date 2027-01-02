// Everything the game simulates, in plain mutable objects. The render layer
// calls `advanceGame` once per frame and reads positions; React never holds
// any of this in state.
import { advanceClock, createFixedStepClock, type FixedStepClock } from '@/shared/engine/fixedStep';
import { toIndex, type TilePoint } from '@/shared/engine/grid';
import {
  clearPresses,
  consumePress,
  createInputState,
  type InputState,
} from '@/shared/engine/input';
import { approach } from '@/shared/engine/math';
import { createRng, type Rng } from '@/shared/engine/random';
import type { IslandConfig } from '../config';
import { createPlayer, playerFootY, type Player } from '../entities/player';
import {
  stepsInto,
  createVillager,
  isNeighbour,
  LUMBERJACK_LOOK,
  POSTMAN_LOOK,
  RANCHER_LOOK,
  VISITOR_LOOK,
  MERCHANT_LOOK,
  type Errand,
  type Outing,
  type Villager,
  type VillagerRole,
} from '../entities/villager';
import { doorSteps, villageHouses, villagerSpawns, wanderTiles } from '../world/village';
import { OBJECT_REGISTRY } from '../world/objects';
import { getDoorFrontTile, type World } from '../world/world';
import { updatePlayerAnimation } from '../systems/animation';
import { readMovementIntent, type IslandAction, type MovementIntent } from '../systems/controls';
import { advanceTimeOfDay, dayPhase, duringTimes } from '../systems/dayNight';
import {
  findLandmarks,
  signpostPages,
  villagerGreeting,
  villagerTalk,
  type Landmarks,
} from '../systems/guidance';
import { innOpen } from '../systems/innEvening';
import {
  findInteractTarget,
  type Dialog,
  type InteractionSettings,
  type InteractTarget,
  type PanelOpen,
} from '../systems/interaction';
import {
  createAnimals,
  isGrazer,
  isPoultry,
  updateAnimal,
  type Animal,
  type AnimalRest,
} from '../systems/animals';
import {
  createRabbits,
  rabbitMeadow,
  updateRabbit,
  type Rabbit,
  type RabbitRest,
} from '../systems/rabbits';
import {
  createPlaymates,
  placeSnowman,
  settlePlay,
  updatePlaymates,
  type Playmates,
} from '../systems/playmates';
import type { BoatInSight } from '../systems/playShore';
import { birdAreas } from '../systems/birdAreas';
import { villagePuddles, wetness } from '../systems/puddles';
import { bumpsIntoSmall, tilesUnder, type Spot } from '../systems/bodies';
import { createBirds, updateBird, type Bird } from '../systems/birds';
import { createDuckFamily, duckWater, updateDuckFamily, type DuckFamily } from '../systems/ducks';
import { followWalk, planTap, walkLeftPx, type AutoWalk } from '../systems/tapToWalk';
import { stepTapMark, type TapMark } from '../systems/tapMark';
import { aimTap, goRound, keepAfter, markFor } from './tapping';
import {
  endFavourWalk,
  handingTo,
  inTheWay,
  reachedThem,
  startingWalk,
  stepFavourWalk,
} from './favourWalk';
import { cocoaErrand, cocoaGuests, cocoaIsHot, cocoaStand } from '../systems/cocoaStand';
import { browseErrand, createLookers, merchantStall, type MerchantPlan } from '../systems/merchant';
import { harvestPlace, harvestTiles } from '../systems/harvest';
import { LANTERN_BODY, lanternFoot, pathLanterns, type PathLantern } from '../systems/pathLanterns';
import { dayOutPlaces, NO_DAY_OUT } from '../systems/dayOutPlaces';
import { createFlock } from '../systems/flock';
import { picnicErrand, picnicPlace, picnicTiles, type Picnic } from '../systems/picnic';
import { gossipFor, type GossipFacts } from '../systems/gossip';
import { bestCatch } from '../systems/fishing';
import {
  createReveal,
  finishPage,
  isPageOut,
  stepReveal,
  type DialogReveal,
} from '../systems/dialogReveal';
import { createDoorways, type Doorways } from '../systems/doorways';
import { doorstepTool, gardenTool, type DoorstepTool } from '../systems/doorstepChore';
import { kiteWeather } from '../systems/kite';
import {
  inTileMiddle,
  startTalking,
  updateVillager,
  type Crowd,
  type ReadingSpot,
} from '../systems/wander';
import type { Transition } from '../systems/doors';
import { BAKERY_MAP } from '../world/bakery';
import { INN_MAP } from '../world/inn';
import { POST_OFFICE_MAP } from '../world/postOffice';
import { BRAMS_CABIN_MAP } from '../world/bramsCabin';
import { FAMILY_HOUSE_MAP } from '../world/familyHouse';
import { GARDENER_HOUSE_MAP } from '../world/gardenerHouse';
import { FARMHOUSE_MAP } from '../world/farmhouse';
import { TEA_HOUSE_MAP } from '../world/teaHouse';
import { buildInteriorWorld, INTERIORS } from '../world/interiors';
import {
  bakerGreeting,
  bakeryPages,
  bakeryPeople,
  createBakeryRoom,
  stepBakery,
  takeBun,
  type BakeryRoom,
} from './bakeryRoom';
import {
  behindPostCounter,
  createPostOfficeRoom,
  pipGreeting,
  postOfficePages,
  postOfficePeople,
  stepPostOffice,
  type PostOfficeRoom,
} from './postOfficeRoom';
import {
  afterUsing,
  createFamilyHouse,
  familyGreeting,
  familyPages,
  familyPeople,
  stepFamilyHouse,
  type FamilyHouse,
} from './familyHouse';
import {
  afterTending,
  createGardenerHouse,
  gardenerGreeting,
  gardenerPages,
  gardenerPeople,
  stepGardenerHouse,
  type GardenerHouse,
} from './gardenerHouse';
import {
  afterStoking,
  cabinGreeting,
  cabinPages,
  cabinPeople,
  createBramsCabin,
  stepBramsCabin,
  type BramsCabin,
} from './bramsCabin';
import { afterReading, createGuestRoom, guestRoomPages, type GuestRoom } from './guestRoom';
import { afterMilling, createMill, millPages, stepMill, type Mill } from './mill';
import {
  behindWorktable,
  createFarmhouseRoom,
  farmCall,
  farmhouseGreeting,
  farmhousePages,
  farmhousePeople,
  stepFarmhouse,
  type FarmhouseRoom,
} from './farmhouseRoom';
import {
  behindTeaCounter,
  createTeaRoom,
  stepTeaRoom,
  teaCall,
  teaRoomGreeting,
  teaRoomPages,
  teaRoomPeople,
  type TeaRoom,
} from './teaHouseRoom';
import {
  behindBar,
  createInnRoom,
  innGreeting,
  innOuting,
  innPages,
  innPeople,
  stepInn,
  type InnRoom,
} from './innRoom';
import { eventGround } from './eventGround';
import { stepHomeDoors } from './homeDoors';
import {
  createDaysOut,
  dayOutFor,
  dayOutStands,
  easelPages,
  groundSeatAt,
  onALongWalk,
  patchAt,
  pickPatch,
  sitOnTheGround,
  stepDaysOut,
  stepSwim,
  swimmingNow,
  tripsToday,
  type DaysOut,
} from './daysOut';
import { createForestLife, forestBodies, stepForestLife, type ForestLife } from './forestLife';
import { keepsakePages } from './keepsakes';
import {
  createPetting,
  crumbWater,
  ducksTrustYou,
  loveHearts,
  petsAbout,
  stepPetting,
  strokePet,
  throwCrumbs,
  type Petting,
} from './petting';
import {
  afterFavourTalk,
  doFavourThing,
  favourTalk,
  favourThing,
  friendHello,
  gotShell,
  isFriend,
  openFavours,
  stepFavours,
} from './favourRound';
import { skipAhead, stepQuickTour, type QuickTour } from './quickTour';
import { isGuiding, stepGuide } from './tourGuide';
import { leavesAWay } from '../systems/elbowRoom';
import { createNeighbours, neighbourHomes, placeForTheEvening, noCallersHere } from './neighbours';
import { canWalkIn, checkDoors, ISLAND_MAP, stepTransition, takeStairs } from './mapTravel';
import {
  applesRipe,
  createOrchard,
  orchardPages,
  pickApple,
  stepOrchard,
  type Orchard,
} from './orchardLife';
import { canFishThroughIce } from './iceFishing';
import { cocoaPagesAt, cocoaStandNow, stepCocoaCup, takeCocoa, type Cocoa } from './cocoaCup';
import {
  merchantAbout,
  merchantErrand,
  merchantGreeting,
  merchantHere,
  merchantStallNow,
  packingUp,
  stallOpen,
  stepMerchantStall,
  waresPagesAt,
  type Merchant,
} from './merchantStall';
import {
  canJoinHarvest,
  createHarvest,
  harvestErrand,
  harvestThings,
  harvestToday,
  joinHarvest,
  stepHarvest,
  type Harvest,
} from './harvestDay';
import { canJoinPicnic, joinPicnic, picnicToday, picnicUntil } from './picnicDay';
import { finishTea, goToBed, makeTea, stepSleep, type CottageTea, type Sleep } from './cottageLife';
import { stepIdleTour } from './idleTour';
import { sitOn, standUp, stepClimb } from '../systems/seat';
import {
  HEN_HOUSE_LINES,
  LAUNDRY_LINES,
  MARKET_STALL_LINES,
  MARKET_STALL_TODAY,
  LIGHTHOUSE_LOCKED,
  SEATS_TAKEN,
  STALL_EGGS,
  ANIMAL_LINES,
} from '../content/guidance';
import { noticePages } from '../content/notices';
import { noticesNow, type NoticeFacts } from '../systems/noticeBoard';
import { LETTER_WAITING } from '../content/letters';
import { anglerOnYourCatch } from '../content/fish';
import { fishableWater, isNightForFish } from '../systems/fishing';
import {
  anglerNews,
  castFrom,
  createDockFishing,
  stepLine,
  strike,
  toldTheAngler,
  type CatchTime,
  type DockFishing,
} from './dockFishing';
import { NO_CHAIR, type SeatPlace } from '../content/cottage';
import { flockLines } from '../content/daysOut';
import { firstName } from '../content/speakers';
import { createFarm, updateFarm, type FarmState } from '../systems/farm';
import {
  callFor,
  updatePasture,
  worldThroughGate,
  type PastureState,
} from '../systems/pastureChores';
import {
  createPost,
  postErrand,
  takeLetter,
  waitingLetter,
  walksBriskly,
  updatePost,
  type PostState,
} from '../systems/post';
import { createMarket, marketErrand, updateMarket, type MarketState } from '../systems/market';
import { festivalEvening, danceMoves } from '../systems/festival';
import { teaErrand, teaHouseTables, teaSpots, teaToday, type TeaSpot } from '../systems/tea';
import { boatAt, boatDay, boatPlaces, boatVisit, type BoatPlaces } from '../systems/boat';
import { festivalTreeSpot } from '../systems/festivalTreeSpot';
import { createLakeLanterns, lanternWater, type LakeLanterns } from '../systems/lakeLanterns';
import { familyFlightSeconds, stepDuckTrip } from '../systems/duckTrip';
import { neighbourPlaces, neighbourTiles, partyDay, winterDays } from '../systems/neighbourPlaces';
import { stepRound, type Rounds } from '../systems/neighbourRounds';
import { newYearEvening, newYearPlaces, type NewYearPlaces } from '../systems/newYear';
import { catCall, catPlaces, type CatPlaces } from '../systems/catDay';
import type { Call } from '../systems/pastureChores';
import {
  seasonAfter,
  seasonAmount,
  seasonNow,
  seasonShown,
  snowsInstead,
  winterAmount,
  type Season,
  type SeasonNow,
} from '../systems/seasons';
import { stopGliding } from '../systems/skating';
import { lanternsTonight, stepLakeLanterns } from './lakeLanternNight';
import {
  createLakeIce,
  groundUnderfoot,
  movePlayerOver,
  skateErrand,
  skatersToday,
  skatingNow,
  stepRinkSkater,
  updateLakeIce,
  type LakeIce,
} from './lakeSkating';
import { createCompany, companyLine, updateCompany, type Company } from '../systems/company';
import { senseRain, type RainSense } from '../systems/rainyDay';
import { updateSky, type SkyState } from '../systems/sky';
import { campfireDays, campfireSeating } from '../systems/campfireSeating';
import { campfireEvening, skatingUntil } from '../systems/campfire';
import { roosterCrowing } from '../systems/rooster';
import {
  laundryJob,
  laundryLines,
  laundryOut,
  laundryTarget,
  workOnLaundry,
  type LaundryLine,
} from '../systems/laundry';
import { settleIn } from '../systems/settleIn';
import { callOnFriend, createCalls, expectsCaller, type Calls } from '../systems/friends';
import { createOverhearing, updateOverhearing, type Overhearing } from '../systems/overhearing';
import { createFavours, type Favours } from '../systems/favours';
import { updateSocial } from '../systems/villagerSocial';
import {
  activityAt,
  dancing,
  roamTiles,
  roleFor,
  routinePlaces,
  timeLeftAt,
  updateRoutine,
  type RoutinePlaces,
} from '../systems/routine';
import { tourStops, type PixelPoint, type Tour, type TourReturn } from '../systems/tour';
import { createWeather, updateWeather, type Weather } from '../systems/weather';
import { createThunder, updateThunder, type Thunder } from '../systems/thunder';
import { createGeese, updateGeese, type Geese } from '../systems/geese';
import { FOX_HABITS } from '../systems/fox';
import { createFoxTracks, updateFoxTracks, type FoxTracks } from '../systems/foxTracks';
import { foxPlaces, type FoxPlaces } from '../systems/foxWays';
import { createVisitor, updateVisitor, type ShyVisitor } from '../systems/shyVisitor';
import {
  createDeeds,
  deedLine,
  foundOnShore,
  noticedDeed,
  sawMoment,
  type Deed,
  type Deeds,
} from '../systems/noticing';
import { createMoments, watchMoments, type MomentFacts, type Moments } from '../systems/moments';
import { momentFacts } from './momentFacts';
import { createBenchBirds, updateBenchBirds, type BenchBirds } from '../systems/benchBirds';
import { createShore, findAt, pickUp, updateShore, type Shore } from '../systems/shoreFinds';
import { pickUpPages } from '../content/shore';
import { benchPlace } from '../systems/benchPlace';
import {
  boatToday,
  createVisitorTour,
  visitorDay,
  visitorErrand,
  visitorPlan,
  type VisitorPlan,
  type VisitorTour,
} from '../systems/visitor';

/** True while the player is outdoors (where the villagers are). */
export function onIsland(state: GameState): boolean {
  return state.mapId === ISLAND_MAP;
}

export interface GameState {
  /** The map the player is on now (the island or an interior). */
  world: World;
  /** Which map that is: `ISLAND_MAP` or an interior id. */
  mapId: string;
  /** The island and every interior, by id. */
  readonly maps: ReadonlyMap<string, World>;
  /** A door transition in progress (the player stands still meanwhile). */
  transition: Transition | null;
  /** The doors of the houses: which stand open, who is stepping through, and how many are at home. */
  readonly doorways: Doorways;
  /** The island tile in front of the door last walked through: where you come back out. */
  returnPoint: TilePoint | null;
  readonly player: Player;
  readonly input: InputState<IslandAction>;
  readonly clock: FixedStepClock;
  /** 0..1: how far rendering is between the previous and the current logic step. */
  interpolation: number;
  /** Smoothed frames per second, from the frame times the render loop reports. */
  framesPerSecond: number;
  /** What Space would interact with right now (drives the arrow above it). */
  interactTarget: InteractTarget | null;
  /** The open message, if any; the player stands still while Space turns its pages, then closes it. */
  dialog: Dialog | null;
  /** How much of its page has appeared. */
  readonly reveal: DialogReveal;
  /** The portfolio panel, if open; the UI closes it (the player stands still meanwhile). */
  panel: PanelOpen | null;
  /** Asleep in the cottage bed (the night passes in the dark), or null. */
  sleep: Sleep | null;
  /** A cup of tea at the cottage table, while you sit at it. */
  cottageTea: CottageTea | null;
  /** Where the spring picnic is laid (null: no room near this village). */
  readonly picnic: Picnic | null;
  /** Days out to the quiet ends of the island: the places there, who is out, and what is set up. */
  readonly daysOut: DaysOut;
  /** The autumn harvest table: where it goes, how far it is up, and what is on it. */
  readonly harvest: Harvest;
  /** The cocoa stand by the rink in winter, and the cup you took from it. */
  readonly cocoa: Cocoa;
  /** Inside the bakery: the baker at work, and the bun you took. */
  readonly bakery: BakeryRoom;
  /** Inside the inn: who is in, the innkeeper, and the bowls of soup. */
  readonly inn: InnRoom;
  /** Inside the tea house: who is in, Hana, and the cups of tea. */
  readonly teaRoom: TeaRoom;
  /** Inside the post office: Pip at work, once the round is done. */
  readonly postOffice: PostOfficeRoom;
  /** Inside Old Tom's farmhouse: him at the range, who has come to dinner, the bowls. */
  readonly farmhouse: FarmhouseRoom;
  /** Inside the kid's family's house: who is home, the toy on the bench, the guitar. */
  readonly familyHouse: FamilyHouse;
  /** Inside Poppy and Nell's house: who is home, your pot, the lanterns. */
  readonly gardenerHouse: GardenerHouse;
  /** Inside Bram's cabin: who is there, and the stove. */
  readonly bramsCabin: BramsCabin;
  /** Upstairs at the inn: the guest book. */
  readonly guestRoom: GuestRoom;
  /** Inside the windmill: the stones, and the day's flour. */
  readonly mill: Mill;
  /** Old Tom's orchard, and the apple you picked there. */
  readonly orchard: Orchard;
  /** The cat, the puppy and the ducks: how well they know you, and the hearts over them. */
  readonly petting: Petting;
  /** Small favours for the villagers, and how well they know you. */
  readonly favours: Favours;
  /** The quick tour for busy visitors: asking, or under way (null: not on one). */
  quickTour: QuickTour | null;
  /** Sitting beside a villager who is sitting too: now and then they say something. */
  readonly company: Company;
  /** Fishing off the dock: the line, if one is in, and this visit's catches (own rng). */
  readonly fishing: DockFishing;
  /** A page over the game (the Résumé) is open: the player stands still. */
  overlayOpen: boolean;
  /** Walking to a tapped spot (touch or mouse), if any; keys take over at once. */
  autoWalk: AutoWalk | null;
  /** The mark the last tap left (drawn by `render/TapMarks`). */
  tapMark: TapMark | null;
  /** The villager standing still for the player who tapped them and is nearly there. */
  awaiting: Villager | null;
  /** The floating joystick on phones, while a finger drags it: the way to walk (else null). */
  stick: MovementIntent | null;
  /** The washing lines and how much hangs on each (the keeper sees to them). */
  readonly laundry: LaundryLine[];
  /** Old Tom's chicken run: the hen house door, grain by the trough, the eggs. */
  readonly farm: FarmState;
  /** Old Tom's pasture: the hay in the rack, and its gate. */
  readonly pasture: PastureState;
  /** Where each villager could host afternoon tea (by villager id). */
  readonly teaSpots: ReadonlyMap<number, TeaSpot>;
  /** The tea house terrace's tables, left to right (none without a tea house): tea is there then. */
  readonly teaHouse: readonly TeaSpot[];
  /** Where the winter fir tree stands, all winter (null without a place for it). */
  readonly festivalTree: TilePoint | null;
  /** Where the village sees the New Year in by the lake (null without a shore for it). */
  readonly newYearPlaces: NewYearPlaces | null;
  /** The lanterns on the lake, on summer's last evening (null without a shore to set them from). */
  readonly lakeLanterns: LakeLanterns | null;
  /** Where the boat comes to on its mornings (null without a dock it can moor by). */
  readonly boat: BoatPlaces | null;
  /** The lake's ice: frozen deep in winter, skated on; and the villagers out on it. */
  readonly lakeIce: LakeIce;
  /** The cat's places in its day: sunny naps, watching the fishing, by the campfire. */
  readonly catPlaces: CatPlaces;
  /** The line at the market stall, and who has done their shopping. */
  readonly market: MarketState;
  /** The postman's round (null without a post office). */
  readonly post: PostState | null;
  /** Where a visitor off the boat goes (null: nowhere for them to land), how their tour is going. */
  readonly visitorPlan: VisitorPlan | null;
  readonly visitorTour: VisitorTour;
  /** The travelling merchant's day, and how far the stall on the plaza is up. */
  readonly merchant: Merchant;
  /** The island as Old Tom walks it (he alone can pass the pasture gate). */
  readonly ranchersIsland: World;
  /** Looking up from the lookout: how far the view has faded to the sky. */
  readonly sky: SkyState;
  /** Fraction of a day (0 = midnight, 0.5 = noon); keeps running in every day/night mode. */
  timeOfDay: number;
  /** Days gone by since arriving (counts up at midnight): some evenings are campfire evenings. */
  day: number;
  /** The season the visit started in (the visitor's calendar, set by the app; see `seasonOf`). */
  seasonStart: Season;
  /** The calendar says New Year (set by the app): the well's evenings go down to the lake. */
  newYear: boolean;
  /**
   * The time the scene shows when the day/night button holds day or night
   * (null: follow the clock). Villagers keep to it, so a held night is quiet.
   */
  heldTime: number | null;
  /** Where the village's day happens (the stall, the well, the dock end...). */
  readonly routinePlaces: RoutinePlaces;
  /** How far the neighbours are on their rounds (the hedges, the fences, the flowers, the tables). */
  readonly rounds: Rounds;
  /** Who is dropping in on whom, and where nobody stops to do that. */
  readonly calls: Calls;
  readonly noCallers: ReadonlySet<number>;
  /** The villagers' chat you can follow, standing near them. */
  readonly overhearing: Overhearing;
  /** The village's people (none if the world has no village). */
  readonly villagers: readonly Villager[];
  /** Randomness for wandering: seeded per world, so a session is reproducible. */
  readonly wanderRng: Rng;
  /** The village's chickens and cat (island only), with their own rng. */
  readonly animals: readonly Animal[];
  /** The sheep out in the far meadow, which aren't Old Tom's (none without a meadow). */
  readonly flock: readonly Animal[];
  readonly flockRng: Rng;
  readonly animalRng: Rng;
  /** The village tiles villagers and animals keep to. */
  readonly villageHome: ReadonlySet<number>;
  /** Wild rabbits round the village (island only), and the meadow they keep to. */
  readonly rabbits: readonly Rabbit[];
  readonly rabbitMeadow: ReadonlySet<number>;
  /** A mother duck and her ducklings on the lake (island only), and the water they keep to. */
  readonly ducks: DuckFamily | null;
  readonly duckWater: ReadonlySet<number>;
  /** Little birds in their places round the island (island only), with their own rng. */
  readonly birds: readonly Bird[];
  readonly birdRng: Rng;
  /** Sparrows that come to you while you sit on a bench, with their own rng. */
  readonly benchBirds: BenchBirds;
  readonly benchBirdRng: Rng;
  /** What the sea leaves on the beach today to pick up, and what you've found (island only). */
  readonly shore: Shore;
  /** The village kid and their puppy (island only, null without a village), with their own rng. */
  readonly playmates: Playmates | null;
  /** Where puddles form after rain: on the village paths and in the kid's field (tiles). */
  readonly puddles: readonly number[];
  /** The little stone lanterns beside the village paths. */
  readonly pathLanterns: readonly PathLantern[];
  readonly playRng: Rng;
  /** Clear spells and rain showers, with their own rng. */
  readonly weather: Weather;
  /** The weather as the villagers take it (they change what they do a little after it turns). */
  readonly rainSense: RainSense;
  readonly weatherRng: Rng;
  /** Distant thunder in a summer storm (flashes and rumbles), with its own rng. */
  readonly thunder: Thunder;
  readonly thunderRng: Rng;
  /** Geese flying south over the island in autumn. */
  readonly geese: Geese;
  /** The shy fox that crosses the village on some nights, and where it hides and stops. */
  readonly fox: ShyVisitor;
  readonly foxPlaces: FoxPlaces;
  /** Its paw prints in the snow, and what the village makes of it in the morning. */
  readonly foxTracks: FoxTracks;
  /** The animals of the woods: the shy deer, the hedgehog and the squirrels. */
  readonly forestLife: ForestLife;
  /** The special things you've been there to see (the journal's Moments page). */
  readonly moments: Moments;
  /** What you've been up to lately, for the villagers to bring up. */
  readonly deeds: Deeds;
  /** Seconds with no input; after a while the ambient tour starts (and runs until input). */
  idleSeconds: number;
  tour: Tour | null;
  /** The camera gliding back to the player after a tour. */
  tourReturn: TourReturn | null;
  /** The places the tour visits (map pixels). */
  readonly tourStops: readonly PixelPoint[];
  /** The island's studio, village and cottage: what hints and signposts point to. */
  readonly landmarks: Landmarks;
}

/** Outfits in sprite order; villagers take them in turn. */
const VILLAGER_LOOKS = 3;
/** The baker's outfit (the third look). */
const BAKER_LOOK = 2;
const WANDER_SEED_SALT = 0x5a11;
const WEATHER_SEED_SALT = 0x3a1e;
const BIRD_SEED_SALT = 0xb12d;
const PLAY_SEED_SALT = 0x9a1d;
const ANIMAL_SEED_SALT = 0xa41a;
const FLOCK_SEED_SALT = 0xf10c;
const FISH_SEED_SALT = 0xf15e;
/** Where what they say as they sit beside you depends on the room. */
const TABLE_TALK: Readonly<Partial<Record<string, SeatPlace>>> = {
  [TEA_HOUSE_MAP]: 'teaRoom',
  [FARMHOUSE_MAP]: 'farmhouse',
};
const THUNDER_SEED_SALT = 0x7d0e;
const BENCH_BIRD_SEED_SALT = 0xbe4c;
/** The visitor's (and the merchant's) day when it isn't theirs: away (waiting to leave is where they end up). */
const AWAY_DAY: readonly (readonly [number, string])[] = [[0, 'leave']];

function createVillagers(world: World, roam: ReadonlySet<number>, tileSizePx: number): Villager[] {
  if (!world.village) return [];
  const home = wanderTiles(world);
  // Outfits go round in turn, except that the baker lives in the bakery if there is one.
  const looks = villagerSpawns(world).map((_, id) => id % VILLAGER_LOOKS);
  const bakery = villageHouses(world).findIndex((house) => house.kind === 'house_bakery');
  const baker = looks.indexOf(BAKER_LOOK);
  if (bakery >= 0 && baker >= 0) [looks[bakery], looks[baker]] = [BAKER_LOOK, looks[bakery] ?? 0];
  const villagers = villagerSpawns(world).map((spawn, id) => {
    const look = looks[id] ?? id % VILLAGER_LOOKS;
    return createVillager(id, look, spawn, home, tileSizePx, roleFor(look), roam);
  });
  // Old Tom lives in the farmhouse by the chicken run (outside the village).
  const farmhouse = world.objects.find((object) => object.kind === 'farmhouse');
  if (farmhouse) {
    const door = getDoorFrontTile(farmhouse);
    // He alone can go through the pasture gate.
    const gate = world.objects.find((object) => object.kind === 'pasture_gate');
    const ranch = gate ? new Set([...roam, toIndex(world, gate.x, gate.y)]) : roam;
    villagers.push(
      createVillager(villagers.length, RANCHER_LOOK, door, home, tileSizePx, 'rancher', ranch),
    );
  }
  // The postman lives at the post office.
  const office = world.objects.find((object) => object.kind === 'post_office');
  if (office) {
    const door = getDoorFrontTile(office);
    villagers.push(
      createVillager(villagers.length, POSTMAN_LOOK, door, home, tileSizePx, 'postman', roam),
    );
  }
  // The lumberjack lives in his cabin by the forest.
  const cabin = world.objects.find((object) => object.kind === 'woodcutter_cabin');
  if (cabin) {
    const door = getDoorFrontTile(cabin);
    villagers.push(
      createVillager(villagers.length, LUMBERJACK_LOOK, door, home, tileSizePx, 'lumberjack', roam),
    );
  }
  return villagers;
}

/** Where the merchant lands, sets up and waits (null: no boat, or no room on the plaza). */
function planMerchant(
  world: World,
  places: RoutinePlaces,
  roam: ReadonlySet<number>,
  boat: BoatPlaces | null,
  visiting: VisitorPlan | null,
  config: IslandConfig,
  keepClear: readonly TilePoint[],
): MerchantPlan | null {
  if (!boat?.landing || !places.well) return null;
  const sights = visiting?.sights.map((e) => e.goal) ?? [];
  const stall = merchantStall(
    world,
    roam,
    places.well.tile,
    boat.landing.tile,
    new Set([...keepClear, ...sights].map((t) => toIndex(world, t.x, t.y))),
    config.merchant.reachTiles,
  );
  const { tile, facing } = boat.landing;
  return (
    stall && {
      landing: { goal: tile, facing, bench: null, goInside: false },
      waitBeside: boat.meet,
      stall,
    }
  );
}

/** The people where the player is: the villagers out and about, or whoever is in that room. */
export function peopleHere(state: GameState): Villager[] {
  return onIsland(state)
    ? state.villagers.filter((villager) => !villager.hidden)
    : [
        ...bakeryPeople(state),
        ...innPeople(state),
        ...teaRoomPeople(state),
        ...postOfficePeople(state),
        ...farmhousePeople(state),
        ...familyPeople(state),
        ...gardenerPeople(state),
        ...cabinPeople(state),
      ];
}

/** The season now, and how far the next has blended in. */
export function seasonOf(state: GameState, config: IslandConfig): SeasonNow {
  return seasonNow(state.day, state.timeOfDay, state.seasonStart, config.seasons);
}

/** What the keeper takes to her doorstep now: the season's tool (no watering in the rain). */
export function doorstepToolNow(state: GameState, config: IslandConfig): DoorstepTool {
  const raining = state.weather.intensity >= config.rainyDay.shelterAt;
  return doorstepTool(seasonShown(seasonOf(state, config)), raining);
}

/** Is what falls now snow (winter), not rain? */
export function snowingSeason(state: GameState, config: IslandConfig): boolean {
  return snowsInstead(seasonOf(state, config));
}

/** How wet the ground is after rain (0..1); in winter it snows, so never (no puddles, no frogs). */
export function wetGround(state: GameState, config: IslandConfig): number {
  return snowingSeason(state, config) ? 0 : wetness(state.weather, config.afterRain);
}

/** On to the next season at once (a dev-server key, to look at each season). */
export function skipSeason(state: GameState): void {
  state.seasonStart = seasonAfter(state.seasonStart);
}

/** The time the village keeps: the held day or night, otherwise the clock. */
export function villageTime(state: GameState): number {
  return state.heldTime ?? state.timeOfDay;
}

/** The day/night button holds day or night (a time), or follows the clock (null). */
export function setHeldTime(state: GameState, time: number | null): void {
  state.heldTime = time;
}

/**
 * A new visit. `weatherSeed` loads the weather's dice: the app gives a new one every time (the
 * default only depends on the island, for tests).
 */
export function createGameState(
  world: World,
  config: IslandConfig,
  weatherSeed: number = world.generationSeed ^ WEATHER_SEED_SALT,
): GameState {
  const wanderRng = createRng(world.generationSeed ^ WANDER_SEED_SALT);
  const weatherRng = createRng(weatherSeed);
  const weather = createWeather(weatherRng, config.weather);
  const landmarks = findLandmarks(world);
  const roam = roamTiles(world);
  const home = wanderTiles(world);
  const places = routinePlaces(world, roam);
  const letterbox: Errand | null = places.post && {
    goal: places.post.letterbox.tile,
    facing: places.post.letterbox.facing,
    bench: null,
    goInside: false,
  };
  const villagers = createVillagers(world, roam, config.map.tileSizePx);
  const meadow = rabbitMeadow(world, config.rabbits);
  const water = duckWater(world);
  const birdRng = createRng(world.generationSeed ^ BIRD_SEED_SALT);
  const playmates = createPlaymates(
    world,
    roam,
    config.playmates,
    config.map.tileSizePx,
    config.afterRain.fieldPuddles,
  );
  const homes = neighbourHomes(world, playmates?.door ?? null);
  if (homes) villagers.push(...createNeighbours(world, homes, roam, villagers.length, config));
  const evening = placeForTheEvening(world, roam, villagers, places);
  const fire = world.objects.find((object) => object.kind === 'campfire');
  const seating = fire && campfireSeating(villagers, places.campfireSeats, fire);
  for (const villager of villagers) villager.campfireSeat = seating?.get(villager.id) ?? null;
  const animalRng = createRng(world.generationSeed ^ ANIMAL_SEED_SALT);
  const animals = createAnimals(world, home, animalRng, config.animals, config.map.tileSizePx);
  const boat = boatPlaces(world, roam, places.dockWait ? [places.dockWait.tile] : []);
  const cat = animals.find((a) => a.kind === 'cat');
  // (Tea runs into the evening: its table keeps off the gathering's spots.)
  const teaPlaces = teaSpots(
    world,
    roam,
    villagers,
    doorSteps(world),
    places.gather.map((spot) => spot.tile),
  );
  const teaHouse = teaHouseTables(world, roam);
  const lines = laundryLines(
    world,
    roam,
    !weather.raining &&
      duringTimes(config.dayNight.startTime, [config.laundry.hangOutAt, config.laundry.takeInAt]),
  );
  // Where the villagers stand for their errands (the cat naps clear of them).
  const post = createPost(
    world,
    roam,
    letterbox,
    villagers.find((v) => v.role === 'postman')?.door ?? null,
  );
  const dayTiles = [
    ...(post
      ? [...post.stops.flatMap((stop) => stop.spots.map((e) => e.goal)), post.back.goal]
      : []),
    ...[places.well, places.stall, places.dock, places.dockWait].flatMap((s) =>
      s ? [s.tile] : [],
    ),
    ...(places.market
      ? [places.market.counter.goal, ...places.market.line.map((e) => e.goal)]
      : []),
    ...[...teaPlaces.values(), ...teaHouse].flatMap((t) => [t.table, t.left.goal, t.right.goal]),
    ...lines.map((l) => l.spot.tile),
    ...(letterbox ? [letterbox.goal] : []),
    ...(boat ? [boat.meet.goal, ...(boat.meetElse ? [boat.meetElse.goal] : [])] : []),
  ];
  const errandTiles = [...dayTiles, ...places.gather.map((s) => s.tile)];
  // The kid's snowman keeps clear of every errand spot (nobody walks through it).
  // (Nor do the children hide, or wait for the boat, on one.)
  if (playmates) {
    placeSnowman(playmates, errandTiles);
    settlePlay(playmates, boat, errandTiles, config.playmates);
  }
  // The visitor off the boat: away until a visitor day brings them (no tea, no festival place).
  // (Their sights' viewing spots keep off everyone's places by day and the board's readers.)
  const visiting = visitorPlan(world, places, roam, boat, [
    ...dayTiles,
    ...(readingSpot(world, config)?.fronts ?? []),
  ]);
  if (visiting) {
    const visitor = createVillager(
      villagers.length,
      VISITOR_LOOK,
      visiting.landing.goal,
      home,
      config.map.tileSizePx,
      'visitor',
      roam,
    );
    visitor.hidden = true;
    visitor.activity = 'leave';
    visitor.errand = visiting.landing;
    visitor.atErrand = true;
    villagers.push(visitor);
  }
  // The winter fir tree on the plaza (up all winter): clear of everyone's places by day and by
  // evening, of the visitor's sights and the notice board's readers, and of the snowman.
  const snowman = playmates?.snowman;
  const festivalTree = festivalTreeSpot(world, places, [
    ...(snowman
      ? [{ x: snowman.spot % world.width, y: Math.floor(snowman.spot / world.width) }]
      : []),
    ...errandTiles,
    ...(visiting ? visiting.sights.map((e) => e.goal) : []),
    ...(readingSpot(world, config)?.fronts ?? []),
  ]);
  const lakeIce = createLakeIce(world, roam, config);
  // The cocoa stand by the rink: out of everyone's way, and of the kid's games.
  const keepOff = [
    ...errandTiles,
    ...(festivalTree ? [festivalTree] : []),
    ...(visiting ? visiting.sights.map((e) => e.goal) : []),
    ...(readingSpot(world, config)?.fronts ?? []),
  ].map((t) => toIndex(world, t.x, t.y));
  const cocoa = {
    stand: lakeIce.rink
      ? cocoaStand(
          world,
          roam,
          lakeIce.rink.entry,
          new Set([...keepOff, ...(playmates?.playground ?? [])]),
        )
      : null,
    cupSeconds: 0,
  };
  // The spring picnic, off all that too, and the tables, doorsteps and puddles.
  const offTheGrass = new Set([
    ...keepOff,
    ...(playmates?.playground ?? []),
    ...doorSteps(world).map((t) => toIndex(world, t.x, t.y)),
  ]);
  const picnic = places.well ? picnicPlace(world, roam, places.well.tile, offTheGrass) : null;
  // The harvest table: as much out of the way (the two are never out together).
  const harvest = places.well
    ? harvestPlace(world, roam, places.well.tile, offTheGrass, config.harvest.withinTiles)
    : null;
  // The travelling merchant's stall on the plaza: by day only, so just the gathering's places may
  // lie under it (the picnic's place in spring stays the picnic's); then the merchant, away until their day comes.
  const merchantPlan = planMerchant(world, places, roam, boat, visiting, config, [
    ...dayTiles,
    ...(places.bench ? [{ x: places.bench.x, y: places.bench.y + 1 }] : []),
    ...(readingSpot(world, config)?.fronts ?? []),
    ...doorSteps(world),
    ...(picnic ? picnicTiles(picnic) : []),
    ...[...(playmates?.playground ?? []), ...villagePuddles(world, home, config.afterRain)].map(
      (i) => ({ x: i % world.width, y: Math.floor(i / world.width) }),
    ),
  ]);
  if (merchantPlan) {
    const merchant = createVillager(
      villagers.length,
      MERCHANT_LOOK,
      merchantPlan.landing.goal,
      home,
      config.map.tileSizePx,
      'merchant',
      roam,
    );
    merchant.hidden = true;
    merchant.activity = 'leave';
    merchant.errand = merchantPlan.landing;
    merchant.atErrand = true;
    villagers.push(merchant);
  }
  const stallTiles = merchantPlan
    ? [
        ...merchantPlan.stall.tiles,
        merchantPlan.stall.counter.goal,
        ...merchantPlan.stall.fronts.map((e) => e.goal),
      ]
    : [];
  // The neighbours' places, off all of those.
  const indexOf = (t: TilePoint): number => toIndex(world, t.x, t.y);
  const neighbours =
    homes &&
    neighbourPlaces(
      world,
      roam,
      homes,
      places.bench,
      new Set(playmates?.playground ?? []),
      new Set(
        [
          ...dayTiles,
          ...stallTiles,
          ...doorSteps(world),
          ...(places.farm ? [places.farm.stall.tile] : []),
          ...(places.bench ? [{ x: places.bench.x, y: places.bench.y + 1 }] : []),
          ...(visiting ? visiting.sights.map((e) => e.goal) : []),
          ...(readingSpot(world, config)?.fronts ?? []),
          ...(festivalTree ? [festivalTree] : []),
          ...(picnic ? picnicTiles(picnic) : []),
          ...(harvest ? harvestTiles(harvest) : []),
          ...(cocoa.stand ? [cocoa.stand.tile, ...cocoa.stand.spots.map((e) => e.goal)] : []),
        ].map(indexOf),
      ),
      new Set(places.gather.map((s) => indexOf(s.tile))),
      config.neighbours,
    );
  // Standing round the well of a morning: off everyone's errands, and the merchant's stall.
  const taken = new Set(
    [
      ...(neighbours ? neighbourTiles(neighbours) : []),
      ...dayTiles,
      ...stallTiles,
      ...(places.farm ? [places.farm.stall.tile] : []),
      ...(places.bench ? [{ x: places.bench.x, y: places.bench.y + 1 }] : []),
      ...(readingSpot(world, config)?.fronts ?? []),
    ].map((t) => toIndex(world, t.x, t.y)),
  );
  const aside = places.gather.filter((s) => !taken.has(toIndex(world, s.tile.x, s.tile.y)));
  // (Not in the gap between the well and the stall, as long as there is room elsewhere.)
  const mingle = [
    ...aside.filter((s) => leavesAWay(world, roam, s.tile)),
    ...aside.filter((s) => !leavesAWay(world, roam, s.tile)),
  ];
  const lakeshore = newYearPlaces(world, roam, places);
  const puddles = [...villagePuddles(world, home, config.afterRain), ...(playmates?.puddles ?? [])];
  // The path lanterns, last of all: off the doorsteps, the games and what is set up on the grass.
  const lanterns = pathLanterns(
    world,
    new Set([
      ...(playmates?.playground ?? []),
      ...(playmates?.hideouts ?? []),
      ...puddles,
      ...[
        ...doorSteps(world),
        ...lines.map((l) => l.spot.tile),
        ...stallTiles,
        ...(picnic ? picnicTiles(picnic) : []),
        ...(harvest ? harvestTiles(harvest) : []),
      ].map((t) => toIndex(world, t.x, t.y)),
    ]),
    config.pathLanterns,
  );
  // Days out to the quiet ends of the island, off all of it.
  const daysOut = createDaysOut(
    places.well
      ? dayOutPlaces(
          world,
          roam,
          places.well.tile,
          new Set([
            ...(playmates?.playground ?? []),
            ...puddles,
            ...[
              ...errandTiles,
              ...doorSteps(world),
              ...stallTiles,
              ...places.campfireSeats.map((seat) => seat.goal),
              ...(neighbours ? neighbourTiles(neighbours) : []),
              ...(visiting ? visiting.sights.map((e) => e.goal) : []),
              ...(picnic ? picnicTiles(picnic) : []),
              ...(harvest ? harvestTiles(harvest) : []),
              ...(cocoa.stand ? [cocoa.stand.tile, ...cocoa.stand.spots.map((e) => e.goal)] : []),
              ...lanterns.flatMap(({ grass }) => grass),
            ].map(indexOf),
          ]),
          config.daysOut,
          config.woodland,
        )
      : NO_DAY_OUT,
  );
  const flockRng = createRng(world.generationSeed ^ FLOCK_SEED_SALT);
  const flock = createFlock(world, daysOut.places.meadow, animals.length, flockRng, config);
  const maps = new Map<string, World>([[ISLAND_MAP, world]]);
  for (const definition of Object.values(INTERIORS)) {
    maps.set(definition.id, buildInteriorWorld(definition));
  }
  const familyHouse = createFamilyHouse(world, maps.get(FAMILY_HOUSE_MAP), villagers, config);
  const routines: RoutinePlaces = {
    ...places,
    mingle,
    neighbours: neighbours && { ...neighbours, evening },
  };
  const farm = createFarm(config.farm);
  const { startTime } = config.dayNight;
  // (Not on a wet morning: then they come out as they do in the rain.)
  if (!weather.raining) {
    // (A boat day: the keeper sets off for the dock.)
    const meeting = boatVisit(0, startTime, boat, config.boat, null) !== null;
    settleIn(
      villagers,
      routines,
      startTime,
      config.villagerDay,
      world.spawn,
      config.map.tileSizePx,
      (v) => v.role === 'keeper' && meeting,
    );
    // (Old Tom with the eggs at the stall has taken them out of the nesting box.)
    if (villagers.some((v) => v.activity === 'eggRun')) farm.eggs = 0;
  }
  const state: Omit<GameState, 'forestLife'> = {
    world,
    mapId: ISLAND_MAP,
    maps,
    transition: null,
    doorways: createDoorways(),
    returnPoint: null,
    player: createPlayer(world.spawn, config.map.tileSizePx),
    input: createInputState<IslandAction>(),
    clock: createFixedStepClock(config.loop.stepsPerSecond, config.loop.maxStepsPerFrame),
    interpolation: 0,
    framesPerSecond: 0,
    interactTarget: null,
    dialog: null,
    reveal: createReveal(),
    panel: null,
    overlayOpen: false,
    quickTour: null,
    sleep: null,
    cottageTea: null,
    company: createCompany(),
    // (Per visit, like the weather: another visit, other fish.)
    fishing: createDockFishing(createRng(weatherSeed ^ FISH_SEED_SALT)),
    autoWalk: null,
    tapMark: null,
    awaiting: null,
    stick: null,
    timeOfDay: config.dayNight.startTime,
    day: 0,
    seasonStart: config.seasons.start,
    newYear: false,
    heldTime: null,
    routinePlaces: routines,
    rounds: new Map(),
    calls: createCalls(),
    noCallers: noCallersHere(world, routines.market?.line ?? []),
    overhearing: createOverhearing(),
    lakeIce,
    cocoa,
    bakery: createBakeryRoom(world, maps.get(BAKERY_MAP), villagers, config),
    inn: createInnRoom(world, maps.get(INN_MAP), villagers, config),
    teaRoom: createTeaRoom(world, maps.get(TEA_HOUSE_MAP), villagers, config),
    postOffice: createPostOfficeRoom(world, maps.get(POST_OFFICE_MAP), villagers, config),
    farmhouse: createFarmhouseRoom(world, maps.get(FARMHOUSE_MAP), villagers, config),
    mill: createMill(0),
    familyHouse,
    gardenerHouse: createGardenerHouse(
      world,
      maps.get(GARDENER_HOUSE_MAP),
      villagers,
      familyHouse.house,
      config,
    ),
    bramsCabin: createBramsCabin(world, maps.get(BRAMS_CABIN_MAP), villagers, config),
    guestRoom: createGuestRoom(),
    orchard: createOrchard(world),
    petting: createPetting(),
    favours: createFavours(),
    picnic,
    daysOut,
    harvest: createHarvest(harvest),
    farm,
    pasture: { haySeconds: 0, gateOpen: false, tending: null },
    post,
    visitorPlan: visiting,
    visitorTour: createVisitorTour(),
    merchant: { plan: merchantPlan, setUp: 0, lookers: createLookers() },
    market: createMarket(),
    teaSpots: teaPlaces,
    teaHouse,
    boat,
    festivalTree,
    newYearPlaces: lakeshore,
    lakeLanterns: createLakeLanterns(lanternWater(world, lakeshore, config.lakeLanterns)),
    catPlaces: catPlaces(
      world,
      cat?.home ?? new Set(home),
      doorSteps(world),
      places.campfireSeats.map((seat) => seat.goal),
      boat?.watch ?? null,
      [...errandTiles, ...stallTiles, ...(harvest ? harvestTiles(harvest) : [])],
      villagers.flatMap((v) => (v.campfireSeat ? [v.campfireSeat.goal] : [])),
    ),
    sky: { amount: 0, topSeconds: 0, view: 'sky' },
    ranchersIsland: worldThroughGate(world, places.pasture),
    // A visit on a dry day starts with the washing out.
    laundry: lines,
    villagers,
    wanderRng,
    animals,
    flock,
    flockRng,
    animalRng,
    villageHome: new Set(home),
    rabbits: createRabbits(world, meadow, wanderRng, config.rabbits, config.map.tileSizePx),
    rabbitMeadow: meadow,
    ducks: createDuckFamily(world, water, wanderRng, config.ducks, config.map.tileSizePx),
    duckWater: water,
    birds: createBirds(
      world,
      birdAreas(world, roam, config.birds.areaRadiusTiles),
      birdRng,
      config.birds,
      config.map.tileSizePx,
    ),
    birdRng,
    benchBirds: createBenchBirds(),
    benchBirdRng: createRng(world.generationSeed ^ BENCH_BIRD_SEED_SALT),
    shore: createShore(world, config.shore),
    playmates,
    puddles,
    pathLanterns: lanterns,
    playRng: createRng(world.generationSeed ^ PLAY_SEED_SALT),
    weather,
    rainSense: { raining: weather.raining, otherwise: 0 },
    weatherRng,
    thunder: createThunder(),
    thunderRng: createRng(weatherSeed ^ THUNDER_SEED_SALT),
    geese: createGeese(),
    fox: createVisitor(),
    foxPlaces: foxPlaces(world, config.fox.denTiles, config.map.tileSizePx),
    foxTracks: createFoxTracks(),
    moments: createMoments(),
    deeds: createDeeds(),
    idleSeconds: 0,
    tour: null,
    tourReturn: null,
    tourStops: tourStops(world, landmarks, config.map.tileSizePx),
    landmarks,
  };
  return { ...state, forestLife: createForestLife(world, eventGround(state), config) };
}

/**
 * One fixed logic step: read input, face, move with collision, animate, then
 * see what's in reach. Space opens that thing's message; while a message is
 * open the player stands still and Space turns its pages, then closes it.
 */
export function stepGame(state: GameState, stepSeconds: number, config: IslandConfig): void {
  const { player, input } = state;
  const tileSizePx = config.map.tileSizePx;
  player.previousX = player.x;
  player.previousY = player.y;
  const before = state.timeOfDay;
  state.timeOfDay = advanceTimeOfDay(
    state.timeOfDay,
    stepSeconds,
    config.dayNight.dayLengthSeconds,
  );
  if (state.timeOfDay < before) state.day += 1;
  updateShore(state.shore, state.day, config.shore);
  updateLakeIce(state, winterAmount(seasonOf(state, config)), config);
  updateWeather(state.weather, state.weatherRng, stepSeconds, config.weather);
  updateThunder(
    state.thunder,
    state.weather.raining,
    state.weather.intensity,
    seasonShown(seasonOf(state, config)) === 'summer',
    state.thunderRng,
    stepSeconds,
    config.thunder,
  );
  updateGeese(
    state.geese,
    {
      day: state.day,
      time: state.timeOfDay,
      shownTime: villageTime(state),
      autumn: seasonAmount(seasonOf(state, config), 'autumn'),
      raining: state.weather.intensity > 0,
      player: onIsland(state) ? state.player : null,
      seed: state.world.generationSeed,
    },
    stepSeconds,
    config.geese,
  );
  stepIdleTour(state, stepSeconds, config);
  keepAfter(
    state,
    peopleHere(state),
    (tile, avoid) => walkToTile(state, tile, config, avoid),
    config,
  );
  goRound(
    state,
    [...peopleHere(state), ...smallOnesHere(state, config)],
    (tile, avoid, from) => walkToTile(state, tile, config, avoid, from),
    config.map.tileSizePx,
  );
  stepVillagers(state, stepSeconds, config);
  stepBakery(state, stepSeconds, config);
  stepInn(state, seasonShown(seasonOf(state, config)), stepSeconds, config);
  stepTeaRoom(state, seasonShown(seasonOf(state, config)), stepSeconds, config);
  stepPostOffice(state, stepSeconds, config);
  stepFarmhouse(state, seasonShown(seasonOf(state, config)), stepSeconds, config);
  stepFamilyHouse(state, stepSeconds, config);
  stepGardenerHouse(state, stepSeconds, config);
  stepBramsCabin(state, stepSeconds, config);
  stepMill(state.mill, state.day, stepSeconds);
  stepOrchard(state, stepSeconds);
  stepPetting(state, stepSeconds, config);
  stepFavours(state, config);
  stepFavourWalk(
    state,
    groundUnderfoot(state),
    (tile) => walkToTile(state, tile, config),
    stepSeconds,
    config,
  );
  stepAnimals(state, stepSeconds, config);
  stepRabbits(state, stepSeconds, config);
  stepDucks(state, stepSeconds, config);
  stepBirds(state, stepSeconds, config);
  if (state.playmates) {
    const player = onIsland(state) ? state.player : null;
    updatePlaymates(
      state.playmates,
      player,
      villageTime(state),
      state.playRng,
      stepSeconds,
      config.playmates,
      state.weather.intensity >= config.rainyDay.shelterAt,
      [
        ...villagersAbout(state),
        ...state.rabbits,
        ...animalsAbout(state),
        ...forestBodies(state.forestLife, config.map.tileSizePx),
      ],
      wetGround(state, config),
      snowingSeason(state, config),
      kiteWeather(villageTime(state), state.weather.intensity <= 0, config.playmates.kite.hours),
      postmanStopped(state),
      morningBoat(state, config),
    );
    // The puppy made it over to the postman: he smiles back.
    if (state.playmates.greetedPostman) {
      state.playmates.greetedPostman = false;
      const postman = postmanStopped(state);
      if (postman) postman.bubble = { kind: 'smile', seconds: config.social.waveSeconds };
    }
  }
  stepHomeDoors(state, stepSeconds, config);
  stepQuickTour(state, stepSeconds, config);
  stepReveal(state.reveal, state.dialog, stepSeconds);
  state.tapMark = state.dialog
    ? null
    : stepTapMark(state.tapMark, state.autoWalk !== null, stepSeconds);
  if (state.transition) {
    stepTransition(state, stepSeconds, config);
    player.moving = false;
    state.interactTarget = null;
    state.autoWalk = null;
  } else if (state.sleep) {
    stepSleep(state, stepSeconds, config);
    player.moving = false;
    state.interactTarget = null;
  } else if (state.dialog) {
    if (consumePress(input, 'interact')) turnPage(state, state.dialog);
    player.moving = false;
  } else if (player.sitting) {
    // Sitting on a bench: Space stands up again (on phones a tap, or a drag on the joystick).
    // On the lookout they walk up first; on top, any step comes down again (once the view
    // has begun to fade: a key still held from before doesn't count).
    const { climb } = player.sitting;
    const climbing = climb !== undefined && !climb.onTop;
    const stirring =
      climb?.onTop === true &&
      state.sky.topSeconds > config.stargazing.lookSeconds &&
      readMovementIntent(input).facing !== undefined;
    if (climbing) {
      stepClimb(player, stepSeconds, config.stargazing.climbTilesPerSecond * tileSizePx);
    } else {
      player.moving = false;
      if (consumePress(input, 'interact') || state.stick || stirring) standUp(player);
    }
    state.interactTarget = null;
  } else if (state.panel || state.overlayOpen || state.quickTour?.phase === 'asking') {
    // The panel or page has its own keys and buttons (UI); the game waits.
    player.moving = false;
  } else if (state.fishing.line) {
    const intent = state.stick ?? readMovementIntent(input);
    const interact = consumePress(input, 'interact');
    const { water } = state.fishing;
    const boatOnFloat = water !== null && boatNear(state, config, water);
    stepLine(state, intent, interact, stepSeconds, config, catchTime(state, config), boatOnFloat);
  } else {
    // The joystick (phones) or the keys; either takes over from a walk to a tap.
    let intent = state.stick ?? readMovementIntent(input);
    let interactNow = false;
    // (On a walk to a tap, how far it still goes: on the ice they keep to its way and slow to stop.)
    let walkLeft: number | null = null;
    if (intent.facing) {
      state.autoWalk = null;
      endFavourWalk(state);
    } else if (state.autoWalk) {
      const step = followWalk(state.autoWalk, player, stepSeconds, tileSizePx);
      if (step.kind === 'move') {
        intent = step.intent;
        walkLeft = walkLeftPx(state.autoWalk, player, tileSizePx);
      } else {
        interactNow = step.kind === 'interact';
        state.autoWalk = null;
        // (Arrived: out on the ice, they've slowed right down by now; there they stop.)
        stopGliding(player.skate);
      }
    }
    if (intent.facing) player.facing = intent.facing;
    movePlayerOver(state, intent, walkLeft, stepSeconds, config);
    const villagersHere = peopleHere(state);
    const smallHere = smallOnesHere(state, config);
    const lanternFeet = onIsland(state)
      ? state.pathLanterns.map((lantern) => lanternFoot(lantern, tileSizePx))
      : [];
    if (
      stepsInto(player, villagersHere, config.player) ||
      bumpsIntoSmall(player, smallHere, config.player) ||
      bumpsIntoSmall(player, lanternFeet, config.player, LANTERN_BODY)
    ) {
      // Villagers are solid: step back (out on the ice, stopped dead).
      player.x = player.previousX;
      player.y = player.previousY;
      player.moving = false;
      stopGliding(player.skate);
    }
    const settings = interactionSettings(state, config);
    state.interactTarget = findInteractTarget(
      state.world,
      player,
      villagersHere,
      settings,
      tileSizePx,
    );
    // Something for somebody before you: to them, not the seat beside them or the fence between.
    if (reachedThem(state, config)) interactNow = true;
    else if (interactNow && inTheWay(state, config)) interactNow = false;
    const handing = handingTo(state, config);
    if (handing && (state.favours.walk || state.interactTarget?.kind !== 'villager')) {
      const pages = settings.villagerPages(handing);
      state.interactTarget = { kind: 'villager', villager: handing, pages };
    }
    if (checkDoors(state, intent, config)) {
      player.moving = false;
      state.interactTarget = null;
    } else if ((consumePress(input, 'interact') || interactNow) && state.interactTarget) {
      openDialog(state, config);
    }
  }
  finishTea(state);
  stepCocoaCup(state, stepSeconds);
  sitTogether(state, stepSeconds, config);
  stepBenchBirds(state, stepSeconds, config);
  updateSky(state.sky, player, stepSeconds, config.stargazing);
  stepFox(state, stepSeconds, config);
  stepWoods(state, stepSeconds, config);
  updatePlayerAnimation(player, stepSeconds, config.player, tileSizePx);
  const { notes } = state.moments;
  watchMoments(
    state.moments,
    () => momentsNow(state, config),
    stepSeconds,
    config.moments,
    tileSizePx,
  );
  const { latest } = state.moments;
  if (latest && state.moments.notes > notes) sawMoment(state.deeds, latest, gameDays(state));
  clearPresses(input);
}

/** Game days since the visit's first day began. */
const gameDays = (state: GameState): number => state.day + state.timeOfDay;

/** What this villager has noticed about you and hasn't said yet, or null. */
function noticedBy(state: GameState, villager: Villager, config: IslandConfig): Deed | null {
  const { latest, lastSeen } = state.moments;
  const seenAt = latest === null ? undefined : lastSeen.get(latest);
  const nowSeconds = gameDays(state) * config.dayNight.dayLengthSeconds;
  return noticedDeed(
    state.deeds,
    {
      villagerId: villager.id,
      role: villager.role,
      now: gameDays(state),
      timeOfDay: state.timeOfDay,
      bunInHand: state.bakery.bunSeconds > 0,
      appleInHand: state.orchard.appleSeconds > 0,
      momentGoingOn:
        seenAt !== undefined && nowSeconds - seenAt < config.noticing.momentOverSeconds,
      fishSaid: anglerNews(state, villager) !== null,
    },
    config.noticing,
  );
}

/** After hello: what they've noticed about you, else the village's news. */
function newsFrom(state: GameState, villager: Villager, config: IslandConfig): string | null {
  const deed = noticedBy(state, villager, config);
  const noticed = deed && deedLine(deed, villager.role);
  if (noticed) return noticed;
  // (The merchant has only just got here: no news of the village from them.)
  return villager.role === 'merchant'
    ? null
    : gossipFor(gossipFacts(state, villager, config), villager.look, villager.timesTalked);
}

/** The fox goes by where everybody is now (so after they have all moved). */
function stepFox(state: GameState, stepSeconds: number, config: IslandConfig): void {
  const world = state.maps.get(ISLAND_MAP) ?? state.world;
  const tileSizePx = config.map.tileSizePx;
  const night = {
    world,
    places: state.foxPlaces,
    day: state.day,
    time: state.timeOfDay,
    isTime: state.weather.intensity <= 0 && duringTimes(villageTime(state), config.fox.hours),
    player: onIsland(state) ? state.player : null,
    others: villagersAbout(state),
    taken: () =>
      tilesUnder(
        [
          ...state.rabbits,
          ...playmateSpots(state),
          ...animalsAbout(state),
          ...standingThings(state, config),
        ],
        world,
        tileSizePx,
      ),
  };
  updateVisitor(state.fox, night, FOX_HABITS, stepSeconds, config.fox, tileSizePx);
  const ground = {
    world,
    places: state.foxPlaces,
    day: state.day,
    time: state.timeOfDay,
    snowLies: winterAmount(seasonOf(state, config)) >= config.footprints.fromWinter,
    snowfall: snowingSeason(state, config) ? state.weather.intensity : 0,
  };
  updateFoxTracks(
    state.foxTracks,
    state.fox.visit,
    ground,
    stepSeconds,
    config.fox.tracks,
    tileSizePx,
  );
}

/** The deer, the hedgehog and the squirrels, by where everybody is now. */
function stepWoods(state: GameState, stepSeconds: number, config: IslandConfig): void {
  const scene = {
    day: state.day,
    time: state.timeOfDay,
    shownTime: villageTime(state),
    dry: state.weather.intensity <= 0,
    winter: winterAmount(seasonOf(state, config)),
    player: onIsland(state) ? state.player : null,
    people: [...villagersAbout(state), ...playmateSpots(state)],
    animals: [...state.rabbits, ...animalsAbout(state)],
    things: () => standingThings(state, config),
  };
  stepForestLife(state.forestLife, scene, stepSeconds, config);
}

/** What is going on just now, for the journal's Moments. */
function momentsNow(state: GameState, config: IslandConfig): MomentFacts {
  const context = {
    outdoors: onIsland(state) && !state.transition,
    season: seasonOf(state, config),
    time: villageTime(state),
    snowing: snowingSeason(state, config),
    newYearTonight: newYearTonight(state, config),
  };
  return momentFacts(state, context, config);
}

/** Sparrows come while the player sits on a bench out on the island, by day and dry. */
function stepBenchBirds(state: GameState, stepSeconds: number, config: IslandConfig): void {
  const place =
    onIsland(state) && wildlifeRest(state, config) === 'free'
      ? benchPlace(state.world, state.player, villagersAbout(state), config.map.tileSizePx)
      : null;
  updateBenchBirds(state.benchBirds, place, state.benchBirdRng, stepSeconds, config.benchBirds);
}

/** The villagers out of doors (wherever the player is): others keep out of their way. */
function villagersAbout(state: GameState): Villager[] {
  return state.villagers.filter((villager) => !villager.hidden);
}

/** The chickens, the cat and the sheep, except those in the hen house for the night. */
function animalsAbout(state: GameState): Animal[] {
  return [...state.animals, ...state.flock].filter((animal) => !animal.hidden);
}

/** The postman, while he stands at a stop on his round (null otherwise). */
function postmanStopped(state: GameState): Villager | null {
  const postman = state.villagers.find((v) => v.role === 'postman');
  if (!postman || postman.hidden || postman.moving || postman.talking) return null;
  const onRound = postman.activity === 'deliver' || postman.activity === 'mail';
  return onRound && postman.atErrand ? postman : null;
}

/** The boat on its morning run (map pixels), for the children to run down to. */
function morningBoat(state: GameState, config: IslandConfig): BoatInSight | null {
  if (villageTime(state) >= config.boat.goneAt) return null;
  const boat = boatNow(state, config);
  const tile = config.map.tileSizePx;
  return boat && { x: (boat.x + 0.5) * tile, y: (boat.y + 0.5) * tile, sailing: !boat.moored };
}

/** The children (when out) and the puppy: where their feet are. */
function playmateSpots(state: GameState): Spot[] {
  const p = state.playmates;
  if (!p) return [];
  const children = [p.kid, ...(p.friend ? [p.friend] : [])];
  return [...children.filter((child) => !child.hidden), p.dog];
}

/** Is the fir tree up on the plaza now? All winter (its lights shine after dark). */
export function winterTreeUp(state: GameState, config: IslandConfig): boolean {
  return state.festivalTree !== null && snowingSeason(state, config);
}

/**
 * Things that stand in everyone's way, as bodies: the kid's snowman (once there is one), the winter
 * fir tree while it is up, the cocoa stand while the lake is frozen, the merchant's stall, and the harvest
 * table (its `benches` too, but for the villagers, who sit down on them).
 */
function standingThings(state: GameState, config: IslandConfig, benches = true): Spot[] {
  const tile = config.map.tileSizePx;
  const width = (state.maps.get(ISLAND_MAP) ?? state.world).width;
  const at = (x: number, y: number): Spot => ({ x: (x + 0.5) * tile, y: (y + 0.5) * tile });
  const things: Spot[] = [];
  const snowman = state.playmates?.snowman;
  if (snowman && snowman.size > 0) {
    things.push(at(snowman.spot % width, Math.floor(snowman.spot / width)));
  }
  if (state.festivalTree && winterTreeUp(state, config)) {
    things.push(at(state.festivalTree.x, state.festivalTree.y));
  }
  const cocoa = cocoaStandNow(state);
  if (cocoa) things.push(at(cocoa.tile.x, cocoa.tile.y));
  for (const tile of merchantStallNow(state)?.tiles ?? []) things.push(at(tile.x, tile.y));
  for (const tile of harvestThings(state, benches)) things.push(at(tile.x, tile.y));
  for (const tile of dayOutStands(state)) things.push(at(tile.x, tile.y));
  return things;
}

/** What the animals do now: out and about, sheltering from the rain, or asleep for the night. */
export function wildlifeRest(state: GameState, config: IslandConfig): RabbitRest {
  if (duringTimes(villageTime(state), config.wildlife.night)) return 'sleep';
  return state.weather.intensity >= config.rainyDay.shelterAt ? 'shelter' : 'free';
}

function stepRabbits(state: GameState, stepSeconds: number, config: IslandConfig): void {
  const rest = wildlifeRest(state, config);
  const island = state.maps.get(ISLAND_MAP) ?? state.world;
  // They only notice the player out on the island.
  const player = onIsland(state) ? state.player : null;
  const people = [
    ...villagersAbout(state),
    ...playmateSpots(state),
    ...animalsAbout(state),
    ...standingThings(state, config),
    ...forestBodies(state.forestLife, config.map.tileSizePx),
  ];
  for (const rabbit of state.rabbits) {
    const mates = state.rabbits.filter((r) => r !== rabbit);
    // Where the others are, and where any mid-hop are landing (two never hop into one tile).
    const landing = mates.flatMap((r) => (r.hop ? [{ x: r.hop.toX, y: r.hop.toY }] : []));
    const others = [...people, ...mates, ...landing];
    updateRabbit(
      rabbit,
      island,
      state.rabbitMeadow,
      player,
      state.wanderRng,
      stepSeconds,
      config.rabbits,
      config.map.tileSizePx,
      rest,
      others,
    );
  }
}

function stepBirds(state: GameState, stepSeconds: number, config: IslandConfig): void {
  const rest = wildlifeRest(state, config);
  const island = state.maps.get(ISLAND_MAP) ?? state.world;
  const player = onIsland(state) ? state.player : null;
  const walkers = [...villagersAbout(state), ...playmateSpots(state)];
  for (const bird of state.birds) {
    updateBird(
      bird,
      island,
      bird.homeSet,
      bird.home,
      player,
      state.birdRng,
      stepSeconds,
      config.birds,
      config.map.tileSizePx,
      rest === 'shelter',
      walkers,
    );
  }
}

function stepDucks(state: GameState, stepSeconds: number, config: IslandConfig): void {
  // (While they are away for the winter, out of sight, their day still goes on, so the rest of
  // the island's day, which shares their dice, goes on as it always has.)
  if (!state.ducks) return;
  const island = state.maps.get(ISLAND_MAP) ?? state.world;
  updateDuckFamily(
    state.ducks,
    island,
    state.duckWater,
    onIsland(state) ? state.player : null,
    state.wanderRng,
    stepSeconds,
    config.ducks,
    config.map.tileSizePx,
    wildlifeRest(state, config) === 'sleep',
    ducksTrustYou(state, config),
  );
  flyOffForWinter(state, state.ducks, stepSeconds, config);
}

/** Off before the lake freezes, and back once the ice is gone (they finish their crumbs first). */
function flyOffForWinter(
  state: GameState,
  family: DuckFamily,
  stepSeconds: number,
  config: IslandConfig,
): void {
  const winter = winterAmount(seasonOf(state, config));
  const cold = winter >= config.ducks.leaveFromWinter && !family.meal;
  family.trip = stepDuckTrip(
    family.trip,
    cold || state.lakeIce.frozen,
    family.ducks[0]?.facing ?? 'left',
    stepSeconds,
    familyFlightSeconds(family.ducks.length, config.ducks),
  );
}

function stepAnimals(state: GameState, stepSeconds: number, config: IslandConfig): void {
  const island = state.maps.get(ISLAND_MAP) ?? state.world;
  const tileSizePx = config.map.tileSizePx;
  const rest = wildlifeRest(state, config);
  const tom = state.villagers.find((v) => v.role === 'rancher') ?? null;
  // The player, the kid and the puppy send the chickens scurrying.
  const scarers = [...(onIsland(state) ? [state.player] : []), ...playmateSpots(state)];
  const people = [
    ...scarers,
    ...villagersAbout(state),
    ...state.rabbits,
    ...standingThings(state, config),
  ];
  // Where their feet are (a villager's or the player's position is the middle of their feet box).
  const onFoot = (body: Player): Spot => ({ x: body.x, y: playerFootY(body.y, config.player) });
  const feetAbout: Spot[] = [
    ...(onIsland(state) ? [onFoot(state.player)] : []),
    ...villagersAbout(state).map(onFoot),
    ...playmateSpots(state),
    ...state.rabbits,
    ...standingThings(state, config),
  ];
  for (const animal of state.animals) {
    // (Being stroked: the cat stays where it is.)
    if (animal.kind === 'cat' && state.petting.catStays > 0) {
      animal.previousX = animal.x;
      animal.previousY = animal.y;
      continue;
    }
    // The other animals' spots and where they are heading: no two make for the same tile.
    const mates = animalsAbout(state).filter((a) => a !== animal);
    // (The hen house door doesn't count: the chickens go in one after another.)
    const atDoor = (a: Animal): boolean =>
      a.den !== null && a.target?.x === a.den.x && a.target.y === a.den.y;
    // When two want the same tile, the one listed first goes first (nobody waits for ever).
    const heading = mates.flatMap((a) =>
      a.target && a.id < animal.id && !atDoor(a) ? [a.target] : [],
    );
    const others = [...people, ...mates, ...heading];
    // A chick trots after its mother (keeping a little apart, like everyone).
    const mother = state.animals.find((a) => a.id === animal.follows && !a.hidden) ?? null;
    // The chicks go to bed a little before the grown-ups (so nobody jostles at the door).
    const [bedtime] = config.wildlife.night;
    const chickBedtime: readonly [number, number] = [
      bedtime - config.animals.chicksToBedEarly,
      bedtime,
    ];
    // The cat's day (by day; at night only to sleep by the campfire).
    const catWish = animal.kind === 'cat' ? catWants(state, animal, config) : null;
    const catAnswers =
      catWish !== null && (rest === 'free' || (rest === 'sleep' && catWish.pose === 'sleep'));
    const ownRest = catAnswers
      ? 'free'
      : // (whatever the weather: a chick already inside stays in when a shower starts)
        animal.kind === 'chick' && rest !== 'sleep' && duringTimes(villageTime(state), chickBedtime)
        ? 'sleep'
        : rest;
    const called = isGrazer(animal.kind)
      ? callFor(animal, state.pasture, tom, state.routinePlaces.pasture, tileSizePx)
      : catAnswers
        ? catWish
        : null;
    updateAnimal(
      animal,
      island,
      state.animalRng,
      stepSeconds,
      config.animals,
      tileSizePx,
      ownRest,
      scarers,
      tilesUnder(others, island, tileSizePx),
      // Keeping a body-width apart. On the way home (all making for the same spot) the one
      // listed first goes first, so two never stall; anyone already settled is gone round.
      [
        ...feetAbout,
        ...(rest === 'free' && !called
          ? mates
          : mates.filter((a) => a.id < animal.id || a.target === null)),
      ],
      rest === 'free' && !called ? [] : mates.filter((a) => a.id > animal.id && a.target !== null),
      onIsland(state) ? onFoot(state.player) : null,
      mother,
      animal.kind === 'rooster' && roosterCrowing(villageTime(state), config.animals),
      isPoultry(animal.kind) && !state.farm.open,
      isPoultry(animal.kind) && state.farm.grainSeconds > 0,
      called,
    );
  }
  const you = onIsland(state) ? onFoot(state.player) : null;
  stepFlock(state, rest, people, feetAbout, you, stepSeconds, config);
}

/** The flock in the far meadow: grazing, or lying down together under their tree. */
function stepFlock(
  state: GameState,
  rest: AnimalRest,
  people: readonly Spot[],
  feet: readonly Spot[],
  you: Spot | null,
  stepSeconds: number,
  config: IslandConfig,
): void {
  const island = state.maps.get(ISLAND_MAP) ?? state.world;
  const tile = config.map.tileSizePx;
  for (const sheep of state.flock) {
    const mates = animalsAbout(state).filter((a) => a !== sheep);
    const heading = mates.flatMap((a) => (a.target && a.id < sheep.id ? [a.target] : []));
    // (On the way to their tree the one listed first goes first, as on the farm.)
    const free = rest === 'free';
    // (And while they graze, a tile of grass between any two.)
    const elbowRoom = free
      ? mates.flatMap(({ x, y }) => [
          { x: x - tile, y },
          { x: x + tile, y },
          { x, y: y - tile },
          { x, y: y + tile },
        ])
      : [];
    updateAnimal(
      sheep,
      island,
      state.flockRng,
      stepSeconds,
      config.animals,
      tile,
      rest,
      [],
      tilesUnder([...people, ...mates, ...heading, ...elbowRoom], island, tile),
      [...feet, ...(free ? mates : mates.filter((a) => a.id < sheep.id || a.target === null))],
      free ? [] : mates.filter((a) => a.id > sheep.id && a.target !== null),
      you,
    );
  }
}

/** Where the cat wants to be now (see `catCall`), or null for its usual pottering about. */
function catWants(state: GameState, cat: Animal, config: IslandConfig): Call | null {
  const tileSizePx = config.map.tileSizePx;
  const island = state.maps.get(ISLAND_MAP) ?? state.world;
  const tile = (x: number, y: number): number =>
    toIndex(island, Math.floor(x / tileSizePx), Math.floor(y / tileSizePx));
  const here = tile(cat.x, cat.y);
  const outside = !cat.home.has(here) && here !== tile(cat.shelter.x, cat.shelter.y);
  return catCall(
    cat,
    state.catPlaces,
    villageTime(state),
    state.day,
    state.weather.intensity >= config.rainyDay.shelterAt,
    state.villagers.find((v) => v.role === 'owl') ?? null,
    outside,
    config.campfire,
    tileSizePx,
  );
}

/** What the hen house says: asleep behind a shut door, fresh eggs, collected, settling in. */
function henHouseLine(state: GameState): string {
  const phase = dayPhase(villageTime(state));
  if (!state.farm.open) return HEN_HOUSE_LINES.night ?? '';
  if (phase === 'evening' || phase === 'night') return HEN_HOUSE_LINES.evening ?? '';
  return (state.farm.eggs > 0 ? HEN_HOUSE_LINES.morning : HEN_HOUSE_LINES.collected) ?? '';
}

/** Should the washing be out right now (by day, dry; it can wait on harvest day)? */
function washingOut(state: GameState, config: IslandConfig, time: number): boolean {
  return (
    !harvestToday(state, config) &&
    laundryOut(
      time,
      state.weather,
      config.laundry,
      config.rainyDay.shelterAt,
      config.afterRain.drySeconds,
    )
  );
}

/**
 * The line the keeper should see to now (taking the washing in, or hanging it out), as an
 * errand; null when all is as it should be. While she's home for the night, the lines just
 * are as they should be (she saw to them before bed, or will first thing).
 */
function laundryErrand(state: GameState, config: IslandConfig, time: number): Errand | null {
  const out = washingOut(state, config, time);
  if (activityAt(config.villagerDay.keeper, time) === 'home') {
    for (const line of state.laundry) line.stage = laundryTarget(out);
    return null;
  }
  const job = laundryJob(state.laundry, out);
  if (!job) return null;
  return { goal: job.spot.tile, facing: job.spot.facing, bench: null, goInside: false };
}

/** The keeper at a line works on it, a piece at a time; the basket goes with what she took in. */
function workOnTheWashing(
  state: GameState,
  config: IslandConfig,
  time: number,
  stepSeconds: number,
): void {
  const keeper = state.villagers.find((v) => v.role === 'keeper');
  if (!keeper) return;
  if (keeper.activity === 'laundry' && keeper.atErrand && !keeper.talking && keeper.errand) {
    const goal = keeper.errand.goal;
    const line = state.laundry.find((l) => l.spot.tile.x === goal.x && l.spot.tile.y === goal.y);
    const out = washingOut(state, config, time);
    if (line && workOnLaundry(line, out, stepSeconds, config.laundry)) keeper.carrying = !out;
  }
  // The basket stays with her until she is home or settled in at what she does next.
  if (keeper.hidden || (keeper.activity !== 'laundry' && keeper.atErrand)) keeper.carrying = false;
}

/** Shopping goes on until they are served and home with the bread (but never past the evening). */
function stillShopping(
  state: GameState,
  villager: Villager,
  time: number,
  config: IslandConfig,
): boolean {
  if (villager.activity !== 'shop' || villager.hidden) return false;
  const next = activityAt(config.villagerDay[villager.role], time);
  if (next === 'gather' || next === 'home' || next === 'owl') return false;
  return villager.groceries || state.market.queue.includes(villager.id) || joining(state, villager);
}

/** On the way to the line (not served yet today, the stall still open). */
function joining(state: GameState, villager: Villager): boolean {
  const baker = state.villagers.find((v) => v.role === 'baker');
  return state.market.served.get(villager.id) !== state.day && baker?.activity === 'bake';
}

/** Where the game sends a villager now (the postman's round, the market's line, the neighbours' stops), if anywhere. */
function assignedErrand(
  state: GameState,
  villager: Villager,
  stepSeconds: number,
  config: IslandConfig,
): Errand | null {
  if (villager.role === 'postman' && state.post) return postErrand(state.post, villager);
  const spots = state.routinePlaces.market;
  if (villager.activity === 'shop' && spots) {
    return marketErrand(state.market, spots, villager, state.day);
  }
  return stepRound(
    state.rounds,
    state.routinePlaces.neighbours,
    villager,
    stepSeconds,
    config.neighbours,
    config.map.tileSizePx,
    expectsCaller(state.calls, villager.id),
  );
}

/** The postman's round: on to the next stop once a letter is posted. */
function stepPost(state: GameState, crowd: Crowd, stepSeconds: number, config: IslandConfig): void {
  const postman = state.villagers.find((v) => v.role === 'postman');
  if (!state.post || !postman) return;
  const others = [
    ...(crowd.player ? [crowd.player] : []),
    ...crowd.villagers.filter((v) => v !== postman),
    ...(crowd.others ?? []),
  ];
  updatePost(
    state.post,
    postman,
    state.day,
    others,
    crowd.villagers.flatMap((v) => (v !== postman && v.errand ? [v.errand.goal] : [])),
    stepSeconds,
    config.post,
    config.map.tileSizePx,
  );
}

/** The lumberjack's long walks: from his cabin by the forest to the village, the campfire, home. */
const LONG_WALKS: ReadonlySet<string> = new Set(['firewood', 'gather', 'home', 'tea']);

/** On a lakeside evening nobody has a place at the well. */
const NO_PLACES: ReadonlyMap<VillagerRole, Errand> = new Map();

/** Not on a doorstep, in the line at the stall or in a lane: others want to get by. */
function roomToStop(state: GameState, island: World, v: Villager, tileSizePx: number): boolean {
  // (They stop in the middle of a tile: of the next one, when they are past this one's.)
  const here = { x: Math.floor(v.x / tileSizePx), y: Math.floor(v.y / tileSizePx) };
  const tile = inTileMiddle(v, tileSizePx) ? here : (v.route[0] ?? here);
  return !state.noCallers.has(toIndex(island, tile.x, tile.y)) && leavesAWay(island, v.roam, tile);
}

function stepVillagers(state: GameState, stepSeconds: number, config: IslandConfig): void {
  const tileSizePx = config.map.tileSizePx;
  // Villagers live on the island; the player only gets in their way when out there too.
  const out = state.villagers.filter((villager) => !villager.hidden);
  const time = villageTime(state);
  const bodies = [
    ...(onIsland(state) ? [state.player] : []),
    ...out,
    ...state.rabbits,
    ...playmateSpots(state),
    ...animalsAbout(state),
  ];
  stepMerchantStall(state, bodies, time, stepSeconds, config);
  const crowd = {
    player: onIsland(state) ? state.player : null,
    villagers: out,
    others: [
      ...state.rabbits,
      ...playmateSpots(state),
      ...animalsAbout(state),
      ...forestBodies(state.forestLife, tileSizePx),
    ],
    solid: standingThings(state, config, false),
  };
  const island = state.maps.get(ISLAND_MAP) ?? state.world;
  senseRain(
    state.rainSense,
    state.weather.intensity >= config.rainyDay.shelterAt,
    stepSeconds,
    config.rainyDay.reactSeconds,
  );
  const rain = {
    raining: state.rainSense.raining,
    hurryFactor: config.rainyDay.hurryFactor,
    comeBackFor: config.rainyDay.comeBackFor,
  };
  stepHarvest(state, bodies, time, rain.raining, stepSeconds, config);
  const harvestFor = (v: Villager): Errand | null =>
    harvestErrand(state, v, time, rain.raining, config);
  const laundry = laundryErrand(state, config, time);
  const festival =
    festivalEvening(state.day, config.festival) && !rain.raining ? config.festival : null;
  // New Year, and the lanterns: the evening's gathering is on the lakeshore by the dock, not round
  // the well.
  const lakeside =
    newYearTonight(state, config) || lanternsTonight(state, config) ? state.newYearPlaces : null;
  const picnic = picnicToday(
    state,
    seasonOf(state, config),
    rain.raining,
    wetGround(state, config),
    config,
  );
  const picnicFor = (v: Villager): Errand | null =>
    picnic &&
    picnicErrand(
      picnic,
      v,
      time,
      config.picnic.from,
      picnicUntil(state.day, config),
      config.villagerDay,
    );
  // Everybody eats together then.
  const eatingOut = picnic !== null || harvestToday(state, config);
  const byTheFire = campfireEvening(state.day, config.campfire);
  // No tea on the afternoon of a picnic or the harvest table, nor on a festival, New Year or lantern evening: it would run into it
  // (the two would miss the start; the lake is a long walk).
  const tea =
    festival || lakeside || eatingOut
      ? null
      : teaToday(state.day, state.villagers, state.teaSpots, state.teaHouse);
  const teaFor = (v: Villager): Errand | null =>
    teaErrand(tea, v, time, rain.raining, config.tea, byTheFire, snowingSeason(state, config));
  // Skating on the frozen lake (not those having tea).
  const atTea = new Set(
    tea ? [tea.host.id, tea.guest.id, ...tea.others.map((o) => o.villager.id)] : [],
  );
  const skaters = skatersToday(state.day, state.villagers, atTea, config.skating.villagers);
  const skateFor = (v: Villager): Errand | null =>
    skateErrand(state, v, time, rain.raining, skaters, config);
  // Off the ice again, a cup of cocoa before the evening.
  const cocoaOut = cocoaStandNow(state);
  const party = festival !== null || lakeside !== null;
  const guests = cocoaOut
    ? cocoaGuests(
        cocoaOut,
        skaters,
        state.villagers,
        party,
        skatingUntil(state.day, config),
        config.cocoa,
        byTheFire,
      )
    : [];
  const cocoaFor = (v: Villager): Errand | null =>
    cocoaErrand(cocoaOut, v, guests, time, rain.raining);
  const outingFor = (v: Villager): Outing | null => {
    const blanket = picnicFor(v);
    if (blanket) return { activity: 'picnic', errand: blanket };
    const table = harvestFor(v);
    if (table) return { activity: 'harvest', errand: table };
    // (Out for the day: nothing in the village calls them back before they have been.)
    const isOut = state.daysOut.trips.has(v.id);
    const skate = isOut ? null : skateFor(v);
    if (skate) return { activity: 'skate', errand: skate };
    const cup = isOut ? null : cocoaFor(v);
    if (cup) return { activity: 'cocoa', errand: cup };
    // A look at what the merchant brought.
    const stall = isOut ? null : merchantStallNow(state);
    const look =
      stall &&
      browseErrand(
        stall,
        state.merchant.lookers,
        v,
        time,
        selling,
        playerTile,
        stepSeconds,
        config.merchant,
      );
    if (look) return { activity: 'browse', errand: look };
    // Out to the lookout, the woods, the beach or the sheep.
    const dayOut = dayOutFor(
      state,
      v,
      {
        time,
        raining: rain.raining,
        eatingOut,
        earlyEvening: party || byTheFire,
        scheduled: activityAt(schedule[v.role], time),
      },
      stepSeconds,
      config,
    );
    if (dayOut) return dayOut;
    return (
      innOuting(state, v, innFacts, config) ??
      teaCall(state, v, time, rain.raining, config.teaHouse) ??
      (eatingOut ? null : farmCall(state, v, time, rain.raining, config.farmhouse)) ??
      callFor(v)
    );
  };
  // Nothing else to do: dropping in on a friend.
  const callFor = (v: Villager): Outing | null => {
    const strolling =
      !rain.raining &&
      !festival &&
      (v.activity === 'wander' || v.activity === 'call') &&
      activityAt(schedule[v.role], time) === 'wander';
    const scene = {
      world: island,
      villagers: state.villagers,
      keepOff: state.noCallers,
      secondsLeft: (who: Villager) =>
        timeLeftAt(schedule[who.role], time) * config.dayNight.dayLengthSeconds,
      tileSizePx,
      walkTilesPerSecond: config.villagers.walkSpeedTilesPerSecond,
    };
    const errand = callOnFriend(state.calls, v, strolling, scene, stepSeconds, config.friends);
    return errand && { activity: 'call', errand };
  };
  const playerTile = crowd.player
    ? { x: Math.floor(crowd.player.x / tileSizePx), y: Math.floor(crowd.player.y / tileSizePx) }
    : null;
  // (Not in the rain.)
  const selling = stallOpen(state, time, config) && !rain.raining;
  // (Nobody goes down to the boat in the rain.)
  // (Nor in winter: the lake's edge is frozen, the boat stays at home.)
  const boatIn =
    rain.raining || snowingSeason(state, config)
      ? null
      : boatVisit(state.day, time, state.boat, config.boat, playerTile);
  const queueing = (v: Villager): boolean => state.market.queue.includes(v.id);
  stepPost(state, crowd, stepSeconds, config);
  if (state.routinePlaces.market) {
    updateMarket(
      state.market,
      state.routinePlaces.market,
      state.villagers,
      state.day,
      stepSeconds,
      config.market,
      tileSizePx,
    );
  }
  const reading = readingSpot(island, config);
  // The visitor is away unless today brings them (on the boat, so not in winter).
  const visitorToday = visitorHere(state, config);
  const merchantToday = merchantAbout(state, time, config);
  const ordinaryDay = {
    ...config.villagerDay,
    ...(snowingSeason(state, config) ? winterDays(config.villagerDay) : {}),
  };
  const schedule = {
    ...ordinaryDay,
    ...(byTheFire ? campfireDays(ordinaryDay, config.campfire) : {}),
    ...(party ? partyDay(ordinaryDay, config.neighbours) : {}),
    ...(visitorToday ? {} : { visitor: AWAY_DAY }),
    ...(merchantToday ? {} : { merchant: AWAY_DAY }),
  };
  // In out of the rain, or for a late bowl of soup.
  const innFacts = {
    day: state.day,
    time,
    raining: rain.raining,
    party: party || byTheFire,
    schedule,
    comeBackFor: config.rainyDay.comeBackFor,
  };
  const { routinePlaces } = state;
  const atTheShore = routinePlaces.neighbours && {
    ...routinePlaces.neighbours,
    evening: NO_PLACES,
  };
  // (The shore has room for so many: the rest keep the village company.)
  const placesFor = (v: Villager): RoutinePlaces =>
    lakeside && v.id < lakeside.shore.length
      ? { ...routinePlaces, gather: lakeside.shore, neighbours: atTheShore }
      : routinePlaces;
  for (const villager of state.villagers) {
    // (Showing you the way to the studio: the day's chores wait.)
    if (isGuiding(state, villager)) {
      stepGuide(state, stepSeconds, config);
      continue;
    }
    const visitor = villager.role === 'visitor' && state.visitorPlan ? state.visitorPlan : null;
    const trader = villager.role === 'merchant' ? state.merchant.plan : null;
    const ground = villager.role === 'rancher' ? state.ranchersIsland : island;
    // Who is out right now (someone may just have come out of a door, or gone in).
    const here = { ...crowd, villagers: state.villagers.filter((v) => !v.hidden) };
    updateRoutine(
      villager,
      time,
      placesFor(villager),
      ground,
      here,
      state.wanderRng,
      schedule,
      tileSizePx,
      rain,
      // (Nobody sits round the fire in the rain.)
      byTheFire && !rain.raining,
      villager.role === 'keeper' ? laundry : null,
      visitor
        ? visitorErrand(
            villager,
            visitor,
            state.visitorTour,
            state.wanderRng,
            stepSeconds,
            config.visitor,
          )
        : trader
          ? merchantErrand(villager, trader, visitorToday)
          : assignedErrand(state, villager, stepSeconds, config),
      // (Tea comes before taking the bread home: the basket goes to tea too.)
      (stillShopping(state, villager, time, config) &&
        !(
          (teaFor(villager) ?? picnicFor(villager) ?? harvestFor(villager)) &&
          !queueing(villager)
        )) ||
        // (Out on the ice: back to the bank first.)
        skatingNow(state, villager) ||
        // (Or out of the sea.)
        swimmingNow(state, villager) ||
        // (The stall goes back in the pack before the merchant goes.)
        packingUp(state, villager),
      teaFor(villager),
      festival,
      villager.role === 'keeper' ? boatIn : null,
      outingFor(villager),
    );
    if (villager.role === 'postman' && walksBriskly(villager) && !villager.atErrand) {
      villager.speedFactor = Math.max(villager.speedFactor, config.post.paceFactor);
    }
    // (The tea house is further off than a neighbour's doorstep: they step out to get there; and to
    // either of them when there is a campfire to go on to.)
    const briskTea = villager.activity === 'tea' && (tea?.spot.furnished === true || byTheFire);
    if (briskTea && !villager.atErrand) {
      villager.speedFactor = Math.max(villager.speedFactor, config.tea.housePace);
    }
    if (villager.activity === 'picnic' && !villager.atErrand) {
      villager.speedFactor = Math.max(villager.speedFactor, config.picnic.pace);
    }
    const fireside = villager.errand === villager.campfireSeat || villager.activity === 'home';
    if (byTheFire && fireside && !rain.raining && !villager.atErrand) {
      villager.speedFactor = Math.max(villager.speedFactor, config.campfire.pace);
    }
    if (villager.activity === 'skate' && !villager.atErrand) {
      villager.speedFactor = Math.max(villager.speedFactor, config.skating.pace);
    }
    if (villager.activity === 'cocoa' && !villager.atErrand) {
      villager.speedFactor = Math.max(villager.speedFactor, config.cocoa.pace);
    }
    if (villager.activity === 'harvest' && !villager.atErrand) {
      villager.speedFactor = Math.max(villager.speedFactor, config.harvest.pace);
    }
    if ((trader || villager.activity === 'browse') && !villager.atErrand) {
      villager.speedFactor = Math.max(villager.speedFactor, config.merchant.pace);
    }
    if (onALongWalk(state, villager)) {
      villager.speedFactor = Math.max(villager.speedFactor, config.daysOut.pace);
    }
    if (villager.activity === 'call' && !villager.atErrand) {
      villager.speedFactor = Math.max(villager.speedFactor, config.friends.pace);
    }
    if (villager.activity === 'inn' && !villager.atErrand) {
      villager.speedFactor = Math.max(villager.speedFactor, config.inn.pace);
    }
    if (villager.role === 'lumberjack' && LONG_WALKS.has(villager.activity) && !villager.atErrand) {
      villager.speedFactor = Math.max(villager.speedFactor, config.woodcutter.paceFactor);
    }
    if (villager.activity === 'skate' && villager.atErrand) {
      // At the rink: out onto the ice and round (back to the bank when it's time).
      stepRinkSkater(state, villager, skateFor(villager) === null, stepSeconds, config);
    } else if (!stepSwim(state, villager, stepSeconds, config)) {
      updateVillager(
        villager,
        ground,
        here,
        state.wanderRng,
        stepSeconds,
        config.villagers,
        config.player,
        tileSizePx,
        // (Old Tom keeps to the farm.)
        ground === island ? reading : undefined,
      );
    }
    // Dancing: stepping on the spot.
    if (festival && dancing(villager)) {
      villager.moving = danceMoves(time, villager.facing, festival).stepping;
    }
    updatePlayerAnimation(villager, stepSeconds, config.player, tileSizePx);
    if (visitor || trader) boardTheBoat(state, villager, config, time);
  }
  stepDaysOut(state, time, stepSeconds, config);
  stepLakeLanterns(state, time, stepSeconds, config);
  workOnTheWashing(state, config, time, stepSeconds);
  const tom = state.villagers.find((v) => v.role === 'rancher') ?? null;
  const birdsIn = state.animals.every((a) => !isPoultry(a.kind) || a.hidden);
  updateFarm(state.farm, tom, birdsIn, stepSeconds, config.farm);
  updatePasture(
    state.pasture,
    tom,
    state.routinePlaces.pasture,
    state.animals,
    rain.raining,
    stepSeconds,
    config.farm,
    tileSizePx,
  );
  // Chats, waves and hums (after moving, so who stands where is up to date).
  updateSocial(
    state.villagers,
    crowd.player,
    state.wanderRng,
    stepSeconds,
    config.social,
    tileSizePx,
    (v) => !rain.raining && !festival && roomToStop(state, island, v, tileSizePx),
    (v) => isFriend(state, v.role, config),
  );
  const listening =
    onIsland(state) &&
    !state.dialog &&
    !state.panel &&
    !state.overlayOpen &&
    !state.tour &&
    state.quickTour?.phase !== 'asking';
  updateOverhearing(
    state.overhearing,
    {
      villagers: state.villagers,
      player: listening ? state.player : null,
      time,
      season: seasonShown(seasonOf(state, config)),
      seed: state.world.generationSeed,
    },
    stepSeconds,
    config.overhearing,
    tileSizePx,
  );
}

/** A visitor day, with somewhere for them to land (the boat stays home in winter). */
export function visitorHere(state: GameState, config: IslandConfig): boolean {
  return (
    state.visitorPlan !== null &&
    visitorDay(state.day, config.boat, config.visitor) &&
    !snowingSeason(state, config)
  );
}

/** Where the boat is now (tile units), on its morning run or a visitor's or merchant's evening run; or null. */
export function boatNow(state: GameState, config: IslandConfig): ReturnType<typeof boatToday> {
  if (!state.boat || !boatDay(state.day, config.boat) || snowingSeason(state, config)) return null;
  const time = villageTime(state);
  const evening = visitorHere(state, config) || merchantHere(state, config);
  return boatToday(time, state.boat, config.boat, config.visitor, evening);
}

/**
 * The visitor (or the merchant) waiting on the shore steps aboard once the evening boat is moored (and away, should
 * they have missed it: they never stay the night).
 */
function boardTheBoat(
  state: GameState,
  visitor: Villager,
  config: IslandConfig,
  time: number,
): void {
  if (visitor.hidden || visitor.activity !== 'leave') return;
  const run = config.visitor.evening;
  const boat = state.boat ? boatAt(time, state.boat, run) : null;
  const leaveFrom =
    config.villagerDay[visitor.role].find(([, activity]) => activity === 'leave')?.[0] ?? 0;
  const missedIt = time >= run.goneAt || time < leaveFrom;
  const aboard = visitor.atErrand && !visitor.talking && boat?.moored === true;
  if (!aboard && !missedIt) return;
  standUp(visitor);
  visitor.hidden = true;
  visitor.route = [];
  visitor.chat = null;
  visitor.bubble = null;
  visitor.talking = false;
}

/** How near the boat (it sails in to moor beside the dock's end) keeps a float away from it (tiles). */
const BOAT_CLEARANCE_TILES = 1.5;

/** Whether the boat is out on the water near a tile right now (on its days, but not in winter). */
function boatNear(state: GameState, config: IslandConfig, tile: TilePoint): boolean {
  const boat = boatNow(state, config);
  return (
    boat !== null &&
    Math.abs(boat.x - tile.x) < BOAT_CLEARANCE_TILES &&
    Math.abs(boat.y - tile.y) < BOAT_CLEARANCE_TILES
  );
}

/** What bites now depends on the season and on whether it is night; in the rain, sooner. */
function catchTime(state: GameState, config: IslandConfig): CatchTime {
  return {
    season: seasonShown(seasonOf(state, config)),
    night: isNightForFish(dayPhase(villageTime(state))),
    raining: state.weather.intensity >= config.rainyDay.shelterAt,
    throughIce: state.lakeIce.frozen,
  };
}

/** What the notice board goes by right now (it's only read out on the island). */
/** What a villager knows of the day's news (the board's facts, and your fishing). */
function gossipFacts(state: GameState, villager: Villager, config: IslandConfig): GossipFacts {
  return {
    notices: noticesNow(noticeFacts(state, config), config),
    phase: dayPhase(villageTime(state)),
    // (The angler has their own word for it.)
    goldenCarp: villager.role !== 'owl' && bestCatch(state.fishing.caught) === 'goldenCarp',
    visitor:
      villager.role !== 'visitor' && state.villagers.some((v) => v.role === 'visitor' && !v.hidden),
    merchant: stallOpen(state, villageTime(state), config),
    fox: state.foxTracks.news?.morning === state.day ? state.foxTracks.news : null,
    pawPrints: state.foxTracks.prints.length > 0,
    picnic: picnicAhead(state, config),
    apples: state.orchard.planted && applesRipe(seasonShown(seasonOf(state, config))),
    innInRain:
      state.inn.visit !== null &&
      state.rainSense.raining &&
      villager.activity !== 'inn' &&
      innOpen(villageTime(state), config.inn),
    cocoa: cocoaStandNow(state) !== null && cocoaIsHot(villageTime(state), config.cocoa),
  };
}

/** There is a picnic today, and it isn't over yet (nor is it still the night before). */
function picnicAhead(state: GameState, config: IslandConfig): boolean {
  const season = seasonOf(state, config);
  const wet = wetGround(state, config);
  const time = villageTime(state);
  return (
    dayPhase(time) !== 'night' &&
    time < picnicUntil(state.day, config) &&
    picnicToday(state, season, state.rainSense.raining, wet, config) !== null
  );
}

/** In front of the notice board, facing it: where strolling villagers stop to read (none without one). */
function readingSpot(island: World, config: IslandConfig): ReadingSpot | undefined {
  const board = island.objects.find((o) => o.kind === 'notice_board');
  if (!board) return undefined;
  const { width, height } = OBJECT_REGISTRY.notice_board.footprint;
  const { readChance, readSeconds, readBubbleSeconds } = config.noticeBoard;
  return {
    fronts: Array.from({ length: width }, (_, dx) => ({ x: board.x + dx, y: board.y + height })),
    facing: 'up',
    chance: readChance,
    minSeconds: readSeconds[0],
    maxSeconds: readSeconds[1],
    bubbleSeconds: readBubbleSeconds,
  };
}

/** What the notice board knows now (its pages, and the poster in its corner). */
export function noticeFacts(state: GameState, config: IslandConfig): NoticeFacts {
  const island = state.maps.get(ISLAND_MAP) ?? state.world;
  const has = (kind: string): boolean => island.objects.some((o) => o.kind === kind);
  return {
    day: state.day,
    time: villageTime(state),
    seasonStart: state.seasonStart,
    raining: state.weather.intensity >= config.rainyDay.shelterAt,
    hasBoat: state.boat !== null,
    hasStall: has('market_stall'),
    hasLighthouse: has('lighthouse'),
    hasLookout: island.objects.some((o) => o.kind.startsWith('lookout_')),
    newYear: newYearTonightPossible(state),
    hasLanterns: state.lakeLanterns !== null,
    hasMerchant: state.merchant.plan !== null,
    hasHarvest: state.harvest.place !== null,
    hasInn: state.inn.visit !== null,
    needAHand: openFavours(state, config),
    daysOut: tripsToday(state, villageTime(state), config).map(({ to, who }) => ({
      to,
      who: who.map(firstName),
    })),
    throughIce: state.lakeIce.frozen,
  };
}

/** New Year on the calendar, and a shore to see it in from. */
function newYearTonightPossible(state: GameState): boolean {
  return state.newYear && state.newYearPlaces !== null;
}

/** Is tonight New Year by the lake (whatever the weather)? */
export function newYearTonight(state: GameState, config: IslandConfig): boolean {
  return newYearTonightPossible(state) && newYearEvening(true, state.day, config);
}

/** The postman out and about, with a letter of yours in the mailbox. */
function hasLetterForYou(state: GameState, villager: Villager): boolean {
  return villager.role === 'postman' && state.post?.letterWaiting === true;
}

/** Hello from a villager, as things are with them (and with you) just now. */
function greetingOf(state: GameState, villager: Villager, config: IslandConfig): string {
  if (hasLetterForYou(state, villager)) return LETTER_WAITING;
  const time = villageTime(state);
  const raining = state.weather.intensity >= config.rainyDay.shelterAt;
  return (
    merchantGreeting(state, villager, time, config) ??
    anglerGreeting(state, villager) ??
    bakerGreeting(state, villager, time, config) ??
    innGreeting(state, villager, time, raining, config) ??
    teaRoomGreeting(state, villager, time, raining, config) ??
    pipGreeting(state, villager, time, config) ??
    farmhouseGreeting(state, villager, time, raining, config) ??
    familyGreeting(state, villager, time, config) ??
    gardenerGreeting(state, villager, time, config) ??
    cabinGreeting(state, villager, time, config) ??
    friendHello(state, villager, config) ??
    villagerGreeting(
      // (With nowhere on this island for it, they are only out for a stroll.)
      isNeighbour(villager.role) && !villager.errand ? 'wander' : villager.activity,
      dayPhase(time),
      raining,
      doorstepToolNow(state, config),
      gardenTool(seasonShown(seasonOf(state, config))),
    )
  );
}

/** Where on the island someone is, for pointing the way: whoever is in this room is at its door. */
function islandTileOf(state: GameState, villager: Villager, tileSizePx: number): TilePoint {
  if (!onIsland(state) && state.returnPoint) return state.returnPoint;
  return { x: Math.floor(villager.x / tileSizePx), y: Math.floor(villager.y / tileSizePx) };
}

/** How to reach things, and what villagers and signposts say on this island. */
function interactionSettings(state: GameState, config: IslandConfig): InteractionSettings {
  const tile = config.map.tileSizePx;
  return {
    ...config.player,
    ...config.interaction,
    villagerPages: (villager) =>
      favourTalk(state, villager, greetingOf(state, villager, config), config)?.pages ??
      villagerTalk(
        villager.look,
        villager.timesTalked,
        islandTileOf(state, villager, tile),
        state.landmarks.studio,
        greetingOf(state, villager, config),
        newsFrom(state, villager, config),
      ),
    signPages: (sign) => signpostPages({ x: sign.x, y: sign.y }, state.landmarks),
    livePages: (object) => {
      if (object.kind === 'chicken_coop') return [henHouseLine(state)];
      if (object.kind === 'lighthouse') {
        return duringTimes(villageTime(state), config.lighthouse.openTimes)
          ? null
          : LIGHTHOUSE_LOCKED;
      }
      if (object.kind === 'notice_board') {
        return noticePages(noticesNow(noticeFacts(state, config), config));
      }
      if (object.kind === 'market_stall') {
        // What is on the stall today follows the season (and the eggs, once Old Tom brings them).
        const today = MARKET_STALL_TODAY[seasonShown(seasonOf(state, config))];
        return [
          MARKET_STALL_LINES[0] ?? '',
          today,
          ...(state.farm.eggsAtStall ? [STALL_EGGS] : []),
        ];
      }
      if (object.kind === 'mailbox' && state.post) {
        return waitingLetter(state.post, object, state.landmarks.studio);
      }
      const season = seasonShown(seasonOf(state, config));
      const time = villageTime(state);
      const here =
        favourThing(state, object, config)?.dialog.pages ??
        orchardPages(state, object, time, season) ??
        bakeryPages(state, object, time, season, config) ??
        innPages(object, time, season, config) ??
        teaRoomPages(state, object, time, season, config) ??
        postOfficePages(state, object, time, config) ??
        farmhousePages(state, object, time, season, config) ??
        familyPages(state, object, time, config) ??
        gardenerPages(state, object, time, config) ??
        cabinPages(state, object, time, config) ??
        guestRoomPages(state, object) ??
        millPages(state, object, config) ??
        keepsakePages(state, object);
      if (here) return here;
      const line = state.laundry.find((l) => l.object === object);
      return line ? [LAUNDRY_LINES[line.stage]] : null;
    },
    behindCounter: (object) =>
      behindBar(state, object) ??
      behindTeaCounter(state, object) ??
      behindWorktable(state, object) ??
      behindPostCounter(state, object),
    animals: onIsland(state) ? animalsAbout(state).filter((a) => isGrazer(a.kind)) : [],
    findAt: (tile) => (onIsland(state) ? findAt(state.shore, tile) : null),
    picnicAt: (tile) => canJoinPicnic(state, tile, config),
    groundSeatAt: (tile) => groundSeatAt(state, tile),
    patchAt: (tile) => patchAt(state, tile),
    easelAt: (tile) => easelPages(state, tile),
    harvestAt: (tile) => canJoinHarvest(state, tile),
    cocoaAt: (tile) => cocoaPagesAt(state, tile, villageTime(state), config),
    waresAt: (tile) => waresPagesAt(state, tile, villageTime(state), config),
    animalPages: (animal) =>
      (state.flock.includes(animal) ? flockLines(animal.id) : ANIMAL_LINES[animal.kind]) ?? [],
    pets: petsAbout(state),
    petReachPx: config.petting.reachPx,
    crumbsAt: (stand, faced) => crumbWater(state, stand, faced, config),
    // Off the dock (in winter the shallows are ice: only open water), clear of the boat; frozen
    // over, through a hole in the ice.
    canFish: (stand, water) =>
      state.lakeIce.frozen
        ? canFishThroughIce(state, stand, water)
        : onIsland(state) &&
          fishableWater(state.world, stand, water, snowingSeason(state, config)) &&
          !boatNear(state, config, water),
  };
}

/** The angler, once you've caught something better than they last heard about, mentions it. */
function anglerGreeting(state: GameState, villager: Villager): string | undefined {
  const news = anglerNews(state, villager);
  return news ? anglerOnYourCatch(news) : undefined;
}

/** Whose words a message is: a villager's, or a signpost's. */
function saidBy(target: InteractTarget): Pick<Dialog, 'from'> {
  if (target.kind === 'villager') return { from: { kind: 'villager', villager: target.villager } };
  const isSign = target.kind === 'object' && OBJECT_REGISTRY[target.object.kind].signpost;
  return isSign ? { from: { kind: 'sign' } } : {};
}

function openDialog(state: GameState, config: IslandConfig): void {
  const tileSizePx = config.map.tileSizePx;
  const target = state.interactTarget;
  if (!target) return;
  state.player.moving = false;
  state.autoWalk = null;
  const forFavour = target.kind === 'object' && doFavourThing(state, target.object, config);
  if (forFavour) {
    state.dialog = { ...forFavour.dialog, page: 0 };
    return;
  }
  if (target.kind === 'object' && target.sit) {
    const others = onIsland(state) ? state.villagers : peopleHere(state);
    if (!sitOn(state.player, target.object, tileSizePx, others)) {
      state.dialog = { pages: [SEATS_TAKEN], page: 0 };
    }
    return;
  }
  if (target.kind === 'object' && target.panel) {
    state.panel = target.panel;
    return;
  }
  if (target.kind === 'object' && target.leadsTo) {
    takeStairs(state, target.leadsTo);
    return;
  }
  if (target.kind === 'object' && target.sleep) {
    goToBed(state, config.sleep);
    return;
  }
  if (target.kind === 'find') {
    foundOnShore(state.deeds, target.find.kind, gameDays(state));
    const id = target.find.kind;
    const newKinds = pickUp(state.shore, target.find);
    const forThem = gotShell(state, id);
    state.dialog = {
      pages: [...pickUpPages(id, newKinds), ...(forThem ? [forThem] : [])],
      page: 0,
      from: { kind: 'find', id, isNew: newKinds !== null },
    };
    return;
  }
  if (target.kind === 'pet') {
    state.dialog = { pages: [strokePet(state, target.pet, config)], page: 0 };
    return;
  }
  if (target.kind === 'crumbs') {
    state.dialog = { pages: [throwCrumbs(state, target.landing, config)], page: 0 };
    return;
  }
  if (target.kind === 'picnic') {
    joinPicnic(state, tileSizePx);
    return;
  }
  if (target.kind === 'ground') {
    sitOnTheGround(state, target.seat, tileSizePx);
    return;
  }
  if (target.kind === 'patch') {
    state.dialog = { pages: pickPatch(state, target.patch, config), page: 0 };
    return;
  }
  if (target.kind === 'harvest') {
    joinHarvest(state, tileSizePx);
    return;
  }
  if (target.kind === 'cocoa') {
    state.dialog = { pages: target.pages, page: 0 };
    takeCocoa(state, villageTime(state), config);
    return;
  }
  if (target.kind === 'water') {
    castFrom(state, config, target.tile, catchTime(state, config).raining);
    return;
  }
  if (target.kind === 'object' && target.tea) {
    if (!makeTea(state, target.object, tileSizePx)) state.dialog = { pages: [NO_CHAIR], page: 0 };
    return;
  }
  state.dialog = { pages: target.pages, page: 0, ...saidBy(target) };
  state.player.moving = false;
  // (The pasture's animals over their fence, and the cat asleep by your fire, like a stroke too.)
  if (target.kind === 'animal') loveHearts(state, target.animal.kind, target.animal);
  if (target.kind === 'object' && target.object.kind === 'cat_sleeping') {
    const { x, y } = target.object;
    loveHearts(state, 'cottageCat', { x: (x + 0.5) * tileSizePx, y: (y + 1) * tileSizePx });
  }
  if (target.kind === 'object') {
    afterUsing(state, target.object, config);
    afterTending(state, target.object);
    afterStoking(state, target.object, config);
    afterReading(state, target.object);
    afterMilling(state, target.object, config);
  }
  if (target.kind === 'object' && target.bun) takeBun(state, config);
  if (target.kind === 'object' && target.apple) {
    pickApple(state, seasonShown(seasonOf(state, config)), config);
  }
  if (target.kind === 'object' && target.object.kind === 'mailbox' && state.post) {
    takeLetter(state.post);
  }
  if (target.kind === 'villager') {
    const greeting = greetingOf(state, target.villager, config);
    const favour = favourTalk(state, target.villager, greeting, config);
    const noticed = favour ? null : noticedBy(state, target.villager, config);
    if (noticed) {
      noticed.mentionedBy.push(target.villager.id);
      target.villager.bubble = { kind: 'smile', seconds: config.social.waveSeconds };
    }
    // (Said only if hello was: not when they've something else on their mind.)
    if (!favour || favour.kind === 'ask') toldTheAngler(state, target.villager);
    if (favour) afterFavourTalk(state, target.villager, favour, config);
    startTalking(target.villager, state.player);
    target.villager.timesTalked += 1;
    // (What is said to them in a room counts out on the island too.)
    const resident = state.villagers.find(({ id }) => id === target.villager.id);
    if (resident) resident.timesTalked = target.villager.timesTalked;
  }
}

/**
 * Sitting beside a sitting villager (out on the island, in the inn or the tea house, nothing else open): now and then they say
 * something quiet, and give a smile.
 */
function sitTogether(state: GameState, stepSeconds: number, config: IslandConfig): void {
  const people = onIsland(state) ? state.villagers : peopleHere(state);
  const busy = state.dialog !== null || state.panel !== null || state.overlayOpen;
  const mate = busy
    ? null
    : updateCompany(
        state.company,
        state.player,
        people,
        stepSeconds,
        config.company,
        config.map.tileSizePx,
      );
  if (!mate) return;
  const phase = dayPhase(villageTime(state));
  const night = phase === 'evening' || phase === 'night';
  state.dialog = {
    pages: [companyLine(mate, state.company.said - 1, night, TABLE_TALK[state.mapId])],
    page: 0,
    from: { kind: 'villager', villager: mate },
  };
  mate.bubble = { kind: 'smile', seconds: config.social.waveSeconds };
}

/** How fast messages appear (null: a page is there at once). */
export function setLettersPerSecond(state: GameState, perSecond: number | null): void {
  state.reveal.perSecond = perSecond;
}

/** Space shows the rest of the page at once, then the next one; after the last it closes the message. */
function turnPage(state: GameState, dialog: Dialog): void {
  if (!isPageOut(state.reveal, dialog)) {
    finishPage(state.reveal, dialog);
    return;
  }
  if (dialog.page + 1 < dialog.pages.length) dialog.page += 1;
  else closeDialog(state);
}

function closeDialog(state: GameState): void {
  state.dialog = null;
  state.fishing.landed = null;
  for (const villager of state.villagers) villager.talking = false;
  for (const villager of peopleHere(state)) villager.talking = false;
}

/** The UI closed the portfolio panel: play goes on, and the key that closed it must not reopen it. */
export function closePortfolioPanel(state: GameState): void {
  state.panel = null;
  clearPresses(state.input);
}

/**
 * A tap (or click) at a map point: turns the page of an open message, or walks
 * to the spot (and interacts with what's there). Ignored during a door fade or
 * while a panel or page is open. With `canWalk` false (clicking to walk is
 * switched off) it only turns message pages.
 */
/** The floating joystick moved (or let go: null). Set by the touch input, read by the next step. */
export function setStick(state: GameState, intent: MovementIntent | null): void {
  state.stick = intent;
}

export function tapAt(
  state: GameState,
  point: { readonly x: number; readonly y: number },
  config: IslandConfig,
  canWalk = true,
  /** How far off a tap may be and still count for somebody or something (map pixels). */
  slackPx = 0,
): void {
  if (state.transition || state.panel || state.overlayOpen) return;
  if (state.quickTour) {
    // (On the quick tour a tap is "go on", like Space; the question has its own buttons.)
    if (state.quickTour.phase !== 'asking') skipAhead(state);
    return;
  }
  if (!canWalk) {
    if (state.dialog) turnPage(state, state.dialog);
    return;
  }
  if (state.player.sitting) {
    // (On the way up, a tap waits.)
    const { climb } = state.player.sitting;
    if (!climb || climb.onTop) standUp(state.player);
    return;
  }
  if (state.dialog) {
    turnPage(state, state.dialog);
    return;
  }
  if (state.fishing.line) {
    // A tap anywhere with the line in: strike (or wind it in before a bite).
    strike(state, catchTime(state, config));
    return;
  }
  endFavourWalk(state);
  const tileSizePx = config.map.tileSizePx;
  const ground = groundUnderfoot(state);
  const aim = aimTap(
    state,
    ground,
    point,
    peopleHere(state),
    standsHere(state),
    slackPx,
    tileSizePx,
  );
  const tile = { x: Math.floor(point.x / tileSizePx), y: Math.floor(point.y / tileSizePx) };
  // (Somebody you can't get up to, behind a counter say: then to what is under the finger.)
  const toThem = walkToTile(state, aim.tile, config);
  const walk = toThem ?? walkToTile(state, tile, config);
  const after = toThem && aim.who ? { who: aim.who, aimedAt: aim.tile } : undefined;
  state.autoWalk = walk && { ...walk, tapped: toThem ? aim.tile : tile, after };
  state.tapMark = markFor(aim, walk, point, state.player, tileSizePx);
}

/**
 * A tap on the favour's note: off you go to whoever it is for, or to where you can get it (again: you
 * stop). A message still open is put away; on the way up the lookout, or with a line in, it waits.
 */
export function walkForFavour(state: GameState): void {
  const { favours, player } = state;
  if (state.transition || state.panel || state.overlayOpen || state.quickTour || state.sleep)
    return;
  if (!favours.active || state.fishing.line || player.sitting?.climb) return;
  if (favours.walk) {
    endFavourWalk(state);
    return;
  }
  if (state.dialog) closeDialog(state);
  if (player.sitting) standUp(player);
  state.autoWalk = null;
  favours.walk = startingWalk();
}

/** Animals, children and small things you walk round, on the island. */
function smallOnesHere(state: GameState, config: IslandConfig): Spot[] {
  if (!onIsland(state)) return [];
  return [
    ...state.rabbits,
    ...playmateSpots(state),
    ...animalsAbout(state),
    ...standingThings(state, config),
    ...forestBodies(state.forestLife, config.map.tileSizePx),
  ];
}

/** The tiles of what is put up for a season and can be used: the cocoa stand, the merchant's stall. */
function standsHere(state: GameState): TilePoint[] {
  if (!onIsland(state)) return [];
  const cocoa = cocoaStandNow(state);
  return [
    ...(cocoa ? [cocoa.tile] : []),
    ...(merchantStallNow(state)?.tiles ?? []),
    ...dayOutStands(state),
  ];
}

/** The way to a tapped tile, and what to do there; null if there is none. */
function walkToTile(
  state: GameState,
  tile: TilePoint,
  config: IslandConfig,
  avoid: readonly TilePoint[] = [],
  from: Spot = state.player,
): AutoWalk | null {
  const walk = planTap(
    // (Onto the ice too, while the lake is frozen.)
    groundUnderfoot(state),
    from,
    [...peopleHere(state), ...petsAbout(state).map(({ at }) => at)],
    tile,
    config.map.tileSizePx,
    standsHere(state),
    (building) => canWalkIn(state, building, config),
    onIsland(state) ? harvestThings(state, true) : [],
    avoid,
  );
  // A tap on something on the beach: walk onto it and pick it up.
  const onFind = onIsland(state) && findAt(state.shore, tile) !== null;
  // Or on the picnic blanket: over to it, and sit down with them.
  const toPicnic = canJoinPicnic(state, tile, config) || groundSeatAt(state, tile) !== null;
  const toPick = patchAt(state, tile) !== null;
  return walk && (onFind || toPicnic || toPick) ? { ...walk, arrival: 'interact' } : walk;
}

/** A page over the game (the Résumé) opened or closed; the game waits while it is open. */
export function setOverlayOpen(state: GameState, open: boolean): void {
  state.overlayOpen = open;
  state.autoWalk = null;
  clearPresses(state.input);
}

/** Runs the fixed steps owed for this frame and records the interpolation factor. */
export function advanceGame(state: GameState, frameSeconds: number, config: IslandConfig): void {
  state.interpolation = advanceClock(state.clock, frameSeconds, (step) =>
    stepGame(state, step, config),
  );
  if (frameSeconds > 0) {
    const instant = 1 / frameSeconds;
    state.framesPerSecond =
      state.framesPerSecond === 0
        ? instant
        : approach(
            state.framesPerSecond,
            instant,
            config.debug.fpsSmoothingSharpness,
            frameSeconds,
          );
  }
}

/** The tile under the player's feet. */
export function playerTile(state: GameState, tileSizePx: number): TilePoint {
  return {
    x: Math.floor(state.player.x / tileSizePx),
    y: Math.floor(state.player.y / tileSizePx),
  };
}

/** Player position between the last two steps, for smooth rendering on any refresh rate. */
export function interpolatedPlayerPosition(state: GameState): { x: number; y: number } {
  const { player, interpolation: t } = state;
  return {
    x: player.previousX + (player.x - player.previousX) * t,
    y: player.previousY + (player.y - player.previousY) * t,
  };
}
