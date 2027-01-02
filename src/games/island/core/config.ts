// All tunable numbers for the island game live here. Generation, movement and
// rendering read from this object instead of hard-coding values.
// Set up CONFIG
import type { FractalNoiseOptions } from '@/shared/engine/noise';
import type { VillagerRole } from './entities/villager';
import type { FishingSettings } from './systems/fishing';
import type { BramJob } from './world/bramsCabin';
import type { FamilyJob } from './world/familyHouse';
import type { GardenerJob } from './world/gardenerHouse';

/** An inclusive whole-number range. */
export interface Range {
  readonly min: number;
  readonly max: number;
}

export interface IslandConfig {
  readonly map: {
    /** Size of a generated map (the baked map file defines the live world's size). */
    readonly widthTiles: number;
    readonly heightTiles: number;
    readonly tileSizePx: number;
    /** Map files store terrain in square chunks of this many tiles, so the world can grow. */
    readonly chunkSizeTiles: number;
  };
  readonly generation: {
    /** Attempts (original seed + derived retry seeds) before giving up. */
    readonly maxAttempts: number;
    /** Seed used by `npm run bake:island` when none is given. */
    readonly authoringSeed: number;
  };
  readonly island: {
    readonly noise: FractalNoiseOptions;
    /** 0 = pure noise, 1 = pure radial gradient. Higher = rounder island. */
    readonly radialWeight: number;
    /** Tiles from the map edge that are always deep sea. */
    readonly edgeWaterTiles: number;
  };
  /** Elevation thresholds (0..1): below deepSeaMax is deep sea, etc.; above sandMax is grass. */
  readonly terrain: {
    readonly deepSeaMax: number;
    readonly shallowSeaMax: number;
    readonly sandMax: number;
  };
  readonly lake: {
    readonly minRadius: number;
    readonly maxRadius: number;
    readonly shapeNoise: FractalNoiseOptions;
    /** How much the noise bends the lake edge, as a fraction of the radius. */
    readonly shapeNoiseAmount: number;
    readonly shallowWidthTiles: number;
    readonly shoreWidthTiles: number;
    /** Extra grass tiles required between the lake shore and the coast. */
    readonly minCoastGapTiles: number;
  };
  readonly cabin: {
    /** Grass ring around the cabin kept free of trees. */
    readonly marginTiles: number;
    /** Clear grass rows in front of (below) the door. */
    readonly frontClearanceTiles: number;
    readonly minWaterDistanceTiles: number;
    /** Preferred maximum distance from the lake, so the cabin overlooks it. */
    readonly maxLakeDistanceTiles: number;
    /**
     * Authoring hint: put the cabin on the suitable site nearest this tile (its top-left)
     * instead of a random one, so the landmark stays put when the cabin's size or the
     * placement rules change. null = random.
     */
    readonly anchor: { readonly x: number; readonly y: number } | null;
  };
  readonly dock: {
    readonly lengthTiles: number;
  };
  readonly paths: {
    /** Bends trails; higher = more winding. */
    readonly meanderNoise: FractalNoiseOptions;
    readonly meanderStrength: number;
    /** The same for the short paths to people's doors, which go more directly. */
    readonly doorMeanderStrength: number;
    readonly grassCost: number;
    readonly sandCost: number;
    /** Walking an existing trail is cheap, so trails merge instead of running in parallel. */
    readonly existingPathCost: number;
    /** Number of beach destinations for trails from the cabin. */
    readonly beachTrails: number;
  };
  readonly rocks: {
    readonly clusterNoise: FractalNoiseOptions;
    readonly clusterThreshold: number;
    readonly clusterDensity: number;
    readonly scatteredChance: number;
  };
  readonly trees: {
    readonly forestNoise: FractalNoiseOptions;
    /** Forest noise above this value counts as forest. */
    readonly forestThreshold: number;
    /**
     * Forest cores (forest noise above denseThreshold) become dense, interlocking
     * canopy, but only where the low-frequency character noise is above
     * characterThreshold — so some forests are dense and others stay loose.
     */
    readonly denseThreshold: number;
    readonly characterNoise: FractalNoiseOptions;
    readonly characterThreshold: number;
    /** Chance of a tree on a free tile in loose forest. */
    readonly looseDensity: number;
    /** Share of loose-forest and meadow trees that are big (2×2) rather than small. */
    readonly bigTreeShare: number;
    /** Share of broadleaf big trees that are great (wide-crowned) forest trees. */
    readonly giantShare: number;
    readonly meadowTreeChance: number;
    readonly meadowBushChance: number;
    /** Low-frequency noise that groups oaks and pines into stands. */
    readonly speciesNoise: FractalNoiseOptions;
  };
  /** Rocky ledges where the grass drops straight down to a beach (south-facing coasts). */
  /** The small village near the cottage (layout in core/world/village.ts). */
  /**
   * A brook from a spring to the lake, crossed by a trail at a footbridge (see carveStream.ts).
   * Laid last; an island without room for one has none.
   */
  readonly stream: {
    readonly enabled: boolean;
    /** Tiles of brook on each straight stretch (it runs straight, turning at most once). */
    readonly legTiles: Range;
    /** Tiles of brook in all, from the lake to the spring. */
    readonly lengthTiles: Range;
    /** Where it meets the lake keeps at least this far (tiles) from the dock. */
    readonly dockClearanceTiles: number;
    /** Trees counted round the spring within this many tiles (it rises at the edge of a wood). */
    readonly woodsReachTiles: number;
  };
  /** The small fenced village near the cottage; its shape and layout vary per seed. */
  readonly village: {
    /** How far from the cottage (in tiles) to look for a clear spot. */
    readonly searchRadiusTiles: number;
    /** Size of the inside of the fence before corners are cut away. */
    readonly interiorWidth: Range;
    readonly interiorHeight: Range;
    /** Up to this many corners are notched out (an irregular, sometimes L-shaped outline). */
    readonly maxNotches: number;
    readonly notchWidth: Range;
    readonly notchHeight: Range;
    /** Open grass between the fence and the houses. */
    readonly gapTiles: Range;
    readonly lampPosts: number;
    /** Houses per village, picked from the house styles (VILLAGE_HOUSE_KINDS). */
    readonly houses: number;
    /** Shapes to try before giving up on a village for this seed. */
    readonly shapeAttempts: number;
    /** Each tree or rock a site would clear counts like this many tiles of distance. */
    readonly clearedObjectCost: number;
    /** Washing lines hung beside the houses (placed last, so nothing else moves). */
    readonly laundryLines: number;
    /** The flower arch stands over the path at most this many steps from the village's entrance. */
    readonly archReachTiles: number;
    /** Round the village square: at most this many flower beds and big flower pots. */
    readonly squareBeds: number;
    readonly squarePots: number;
    /**
     * The blossom lane: cherry trees either side of the way into the village, over at most this much
     * of it outside the entrance (and as much inside); none at all with room for fewer than the least.
     */
    readonly laneTiles: number;
    readonly laneMostTrees: number;
    readonly laneLeastTrees: number;
    /** A fenced chicken run with a hen house just outside the village (placed last, like the lines). */
    readonly chickenCoop: boolean;
    /** The chicken run keeps at least this many tiles from the cottage and the workspace. */
    readonly chickenCoopHomesGapTiles: number;
    /** Old Tom's pasture (a field, not a building) keeps at least this many. */
    readonly pastureHomesGapTiles: number;
    /** The post office keeps at least this many tiles from the cottage and the workspace... */
    readonly postOfficeHomesGapTiles: number;
    /** ...and stands at most this far from the village (further only if nothing fits). */
    readonly postOfficeReachTiles: number;
    /** The lumberjack's cabin keeps at least this many tiles from the cottage and the workspace... */
    readonly woodcutterHomesGapTiles: number;
    /** ...and stands at most this far from the village (by the forest; further only if nothing fits). */
    readonly woodcutterReachTiles: number;
    /** The tea house keeps at least this many tiles from the cottage and the workspace... */
    readonly teaHouseHomesGapTiles: number;
    /** ...and stands at most this far from the village (further only if nothing fits). */
    readonly teaHouseReachTiles: number;
    /** The inn keeps at least this many tiles from the cottage and the workspace... */
    readonly innHomesGapTiles: number;
    /** ...and stands at most this far from the village (none if nothing fits). */
    readonly innReachTiles: number;
  };
  /** The village's animals: the chickens and the cat, and the pasture's cow, sheep and llama. */
  readonly animals: {
    /** false = no animals in the village (the code and art stay, ready to switch back on). */
    readonly enabled: boolean;
    readonly chickens: number;
    /** In the chicken run too: a rooster, and chicks that follow the first hen about. */
    readonly roosters: number;
    readonly chicks: number;
    /** The chicks go into the hen house this much earlier than the others (fraction of a day). */
    readonly chicksToBedEarly: number;
    readonly cats: number;
    /** In Old Tom's pasture: a cow, a sheep, a llama (how many of each), their pace and rests. */
    readonly cows: number;
    readonly sheep: number;
    readonly llamas: number;
    readonly grazerSpeedTilesPerSecond: number;
    /** How much faster they come when Old Tom wants them (hay, milking, brushing). */
    readonly grazerCalledFactor: number;
    readonly grazerMinRestSeconds: number;
    readonly grazerMaxRestSeconds: number;
    /** How often a hen (or the rooster) picks the feed trough or the water dish instead of a random spot (0..1). */
    readonly choreChance: number;
    /** When the rooster crows (island time, 0..1): a few short bursts at dawn, once the run is up (after `wildlife.night`). */
    readonly crowTimes: readonly (readonly [number, number])[];
    readonly chickenSpeedTilesPerSecond: number;
    readonly catSpeedTilesPerSecond: number;
    /** How far (tiles) an animal wanders from where it stands. */
    readonly wanderRadiusTiles: number;
    readonly minRestSeconds: number;
    readonly maxRestSeconds: number;
    /** Chickens scurry off when someone is this close (tiles), this much faster than a stroll. */
    readonly fleeRadiusTiles: number;
    readonly fleeSpeedFactor: number;
  };
  /**
   * The animals' night and rainy days: rabbits sleep by a tree or bush at night and huddle there
   * in the rain; the ducks sleep by the shore; birds shelter under trees in the rain; butterflies,
   * fireflies and gulls hide while it rains. (Rain counts once it is `rainyDay.shelterAt` heavy.)
   */
  readonly wildlife: {
    /** When the animals sleep (times of day; wraps past midnight). */
    readonly night: readonly [from: number, to: number];
  };
  /** Wild rabbits in the meadows around the village. */
  readonly rabbits: {
    readonly enabled: boolean;
    readonly white: number;
    readonly brown: number;
    /** Their meadow: open land this many steps from the village's edge... */
    readonly nearVillageTiles: Range;
    /** ...and at least this many tiles from any building (cottage, studio, houses). */
    readonly buildingClearanceTiles: number;
    /** One hop (one tile). */
    readonly hopSeconds: number;
    /** How far a run of hops goes, at most (tiles). */
    readonly hopRangeTiles: number;
    readonly minIdleSeconds: number;
    readonly maxIdleSeconds: number;
    /** Closer than this (tiles) and a rabbit hops away, this many hops. */
    readonly fleeRadiusTiles: number;
    readonly fleeHops: number;
  };
  /**
   * Little birds hopping and pecking in flocks before the studio, before the cottage and round the
   * village well (they flutter off when you come close),
   * and seagulls gliding over the sea. Out by day only.
   */
  readonly birds: {
    readonly enabled: boolean;
    readonly brown: number;
    readonly blue: number;
    /** The times of day they are out (0.25 = 6 AM, 0.75 = 6 PM). */
    readonly awake: readonly [from: number, to: number];
    readonly fleeRadiusTiles: number;
    /** How big each flock's place is (studio, cottage, village well: radius in tiles). */
    readonly areaRadiusTiles: number;
    /** How far a startled bird flies (tiles), and how fast (map pixels per second). */
    readonly flyTiles: Range;
    readonly flySpeedPx: number;
    readonly minIdleSeconds: number;
    readonly maxIdleSeconds: number;
    readonly gulls: number;
    /** How long a bird's song bubble shows as it comes out from shelter after rain. */
    readonly songSeconds: number;
    /** How wide a seagull's lazy loop is (map pixels), and how long one loop takes. */
    readonly gullLoopPx: number;
    readonly gullLoopSeconds: number;
  };
  /**
   * The shy fox: on dry nights (`hours`, the scene's time) it may cross the village. The day is cut
   * into `slotsPerDay` stretches; each night one brings it by `chance`. It comes from behind a big
   * tree `denTiles` outside the village, stops `stops` times for `pauseSeconds` (first, by `sniffChance`,
   * at one of the village's things: the bakery, the stall, the well), and goes again. It
   * stops to look at you within `noticeTiles` and bolts within `shyTiles`, or only `stillShyTiles` once
   * you've kept still for `stillSeconds`; from villagers within `villagerShyTiles`. Its
   * `tracks` in the winter snow (as deep as `footprints.fromWinter`): a paw print every
   * `everyPx` (`boltingEveryPx` running), at most `max`, filled in again after `fadeSeconds`,
   * `snowingFadeFactor` times as fast while it snows.
   */
  readonly fox: {
    readonly hours: readonly [from: number, to: number];
    readonly slotsPerDay: number;
    readonly chance: number;
    readonly denTiles: Range;
    readonly stops: Range;
    readonly pauseSeconds: { readonly min: number; readonly max: number };
    readonly sniffChance: number;
    readonly trotTilesPerSecond: number;
    readonly boltTilesPerSecond: number;
    readonly noticeTiles: number;
    readonly shyTiles: number;
    readonly stillShyTiles: number;
    readonly stillSeconds: number;
    readonly villagerShyTiles: number;
    readonly tracks: {
      readonly everyPx: number;
      readonly boltingEveryPx: number;
      readonly max: number;
      readonly fadeSeconds: number;
      readonly snowingFadeFactor: number;
    };
  };
  /**
   * The shy deer at the edge of the woods: dry days at `dawn` and sometimes `dusk`. It comes only where you
   * are (`nearYouTiles`: its den and its stops), to spots `stopsFromDepth` under the trees (0 the open, 1 the thick of
   * the forest). The rest is as the fox's.
   */
  readonly deer: {
    readonly dawn: readonly [from: number, to: number];
    readonly dusk: readonly [from: number, to: number];
    readonly stopsFromDepth: number;
    readonly slotsPerDay: number;
    readonly chance: number;
    readonly nearYouTiles: { readonly den: number; readonly stop: number };
    readonly stops: Range;
    readonly pauseSeconds: { readonly min: number; readonly max: number };
    readonly sniffChance: number;
    readonly trotTilesPerSecond: number;
    readonly boltTilesPerSecond: number;
    readonly noticeTiles: number;
    readonly shyTiles: number;
    readonly stillShyTiles: number;
    readonly stillSeconds: number;
    readonly villagerShyTiles: number;
  };
  /**
   * The hedgehog on the forest floor, on dry evenings and nights (`hours`), asleep once winter is
   * `sleepsFromWinter` in. As the fox's, but it never bolts: anybody too near and it curls up until they
   * have been gone for `curlSeconds`.
   */
  readonly hedgehog: {
    readonly hours: readonly [from: number, to: number];
    readonly sleepsFromWinter: number;
    readonly stopsFromDepth: number;
    readonly slotsPerDay: number;
    readonly chance: number;
    readonly nearYouTiles: { readonly den: number; readonly stop: number };
    readonly stops: Range;
    readonly pauseSeconds: { readonly min: number; readonly max: number };
    readonly sniffChance: number;
    readonly trotTilesPerSecond: number;
    readonly boltTilesPerSecond: number;
    readonly noticeTiles: number;
    readonly shyTiles: number;
    readonly stillShyTiles: number;
    readonly stillSeconds: number;
    readonly villagerShyTiles: number;
    readonly curlSeconds: number;
  };
  /**
   * The squirrels in the woods, out by day (`hours`) in dry weather: `count` homes at least `gapTiles` apart, each
   * squirrel within `roamTiles` of its own. It makes `stops` stops of `pauseSeconds`, in dashes of `dashTiles`, and digging
   * turns up a nut by `nutChance` (eaten there by `nibbleChance`, else carried up a tree); then it stays among the leaves for
   * `hiddenSeconds`. It runs up a tree from you within `shyTiles` (`stillShyTiles` once you've kept still for
   * `stillSeconds`), from people within `peopleShyTiles` and from other animals within `animalShyTiles`.
   */
  readonly squirrels: {
    readonly count: number;
    readonly hours: readonly [from: number, to: number];
    readonly gapTiles: number;
    readonly roamTiles: number;
    readonly stops: Range;
    readonly dashTiles: { readonly min: number; readonly max: number };
    readonly pauseSeconds: { readonly min: number; readonly max: number };
    readonly hiddenSeconds: { readonly min: number; readonly max: number };
    readonly nutChance: number;
    readonly nibbleChance: number;
    readonly dashTilesPerSecond: number;
    readonly climbPxPerSecond: number;
    readonly shyTiles: number;
    readonly stillShyTiles: number;
    readonly stillSeconds: number;
    readonly peopleShyTiles: number;
    readonly animalShyTiles: number;
  };
  /**
   * Geese flying south in autumn (once it is `fromAutumn` in), by day (`hours`, the scene's time)
   * and only when it's dry. The day is cut into `slotsPerDay` stretches; each brings a flock by
   * `chance` (one at a time). A flock of `flockSize` flies a V (`spacingBackPx` behind and
   * `spacingSidePx` out per place) at `speedPx` per second, from `approachPx` away (out of sight) over
   * the player, within `passWithinPx` to one side, leaning up to `turnRadians` east or west of due
   * south; they call every `callEverySeconds`.
   */
  readonly geese: {
    readonly fromAutumn: number;
    readonly hours: readonly [from: number, to: number];
    readonly slotsPerDay: number;
    readonly chance: number;
    readonly flockSize: Range;
    readonly speedPx: number;
    readonly approachPx: number;
    readonly passWithinPx: number;
    readonly turnRadians: number;
    readonly spacingBackPx: number;
    readonly spacingSidePx: number;
    readonly callEverySeconds: number;
  };
  /**
   * A village kid, their friend and a puppy who play in a field just outside the village by day
   * (fetch, chase, tag, hide-and-seek, a rest) and go home at
   * dusk; the puppy trots over to say hello when you come near.
   */
  readonly playmates: {
    readonly enabled: boolean;
    /** The times of day they are out playing (0.25 = 6 AM, 0.75 = 6 PM). */
    readonly awake: readonly [from: number, to: number];
    readonly kidSpeedTilesPerSecond: number;
    readonly dogSpeedTilesPerSecond: number;
    /** The puppy dashing after the ball. */
    readonly dogRunSpeedTilesPerSecond: number;
    /** How far the ball is thrown (tiles), and how many throws a game of fetch lasts. */
    readonly throwTiles: Range;
    readonly throwsPerGame: Range;
    readonly chaseSeconds: number;
    readonly restSeconds: number;
    /** The puppy comes to say hello when you are this close (tiles), then not again for a while. */
    readonly greetRangeTiles: number;
    readonly greetCooldownSeconds: number;
    /**
     * The puppy runs to meet the postman when he stops on his round within this many tiles, then not
     * again for a while.
     */
    readonly postmanRangeTiles: number;
    readonly postmanCooldownSeconds: number;
    /** After a shower, how long the kid splashes about in a puddle. */
    readonly splashSeconds: number;
    /**
     * In winter the kid builds a snowman: this long in all (seconds of building), this long at a
     * time between games, how likely a break goes to it; after winter it melts over this long.
     */
    readonly snowmanSeconds: number;
    readonly snowmanSessionSeconds: number;
    readonly snowmanChance: number;
    readonly snowmanMeltSeconds: number;
    /**
     * Flying a kite on dry afternoons (`hours`, not raining): how likely a break goes to it, how long
     * a flight lasts (seconds), how long the kid stands holding it between strolls, and how long the
     * kite takes to climb all the way up (or come down).
     */
    readonly kite: {
      readonly hours: readonly [from: number, to: number];
      readonly chance: number;
      readonly flySeconds: number;
      readonly holdSeconds: Range;
      readonly riseSeconds: number;
    };
    /** A second child, from another house, who joins in with everything. */
    readonly friend: boolean;
    /**
     * The games for two: how likely a break goes to a game of tag, and how long one lasts (seconds);
     * how likely to hide-and-seek (looked at first), how long they count, how far from the field the
     * hiding places may be (tiles), and when they give up at the latest (seconds).
     */
    readonly tagChance: number;
    readonly tagSeconds: number;
    readonly hideChance: number;
    readonly hideCountSeconds: number;
    readonly hideReachTiles: number;
    readonly hideMostSeconds: number;
    /** On boat mornings they run down to the dock, unless it's later than this (time of day). */
    readonly meetBoatUntil: number;
    /** Their field: how far outside the village edge (tiles), and how big (radius, tiles). */
    readonly fieldTiles: Range;
    readonly playRadiusTiles: number;
  };
  /** A mother duck and her ducklings on the lake. */
  readonly ducks: {
    readonly enabled: boolean;
    readonly ducklings: number;
    /** Gliding speed (map pixels per second); a little faster when shooed. */
    readonly swimSpeedPx: number;
    readonly shooedSpeedFactor: number;
    /** How far one outing goes, at most (tiles). */
    readonly roamRangeTiles: number;
    readonly minIdleSeconds: number;
    readonly maxIdleSeconds: number;
    /** Chance that a pause is spent dabbling (head under, tail up), and for how long. */
    readonly dabbleChance: number;
    readonly dabbleSeconds: number;
    /** Ducklings keep this gap (map pixels, centre to centre) to the duck ahead, closing it at this rate (1/s). */
    readonly followGapPx: number;
    /** The first duckling stays a little further back: the mother is bigger. */
    readonly motherGapPx: number;
    readonly followRate: number;
    /** Closer than this (tiles) and the family paddles away from the player. */
    readonly shyRadiusTiles: number;
    /** Coming for crumbs they paddle this much faster, and aren't shy for this long after (seconds). */
    readonly hungrySpeedFactor: number;
    readonly calmSeconds: number;
    /**
     * They fly away once winter is this far in (0..1: a little before the lake freezes, see
     * `skating.fromWinter`), and come back once it is less again and the ice is gone.
     */
    readonly leaveFromWinter: number;
    /** One duck's flight, and how long after the one before each sets off (seconds). */
    readonly flightSeconds: number;
    readonly flightGapSeconds: number;
  };
  /**
   * Small favours for the villagers: how many could use a hand each day, and how many kindnesses make a
   * friend. Something to fetch is forgotten again after `lapseDays`.
   */
  readonly favours: {
    readonly enabled: boolean;
    readonly perDay: number;
    readonly friendAfter: number;
    readonly lapseDays: number;
    /** From how near you see that somebody could use a hand (tiles). */
    readonly markTiles: number;
    /** This near, the note under the clock needs no arrow (tiles). */
    readonly nearTiles: number;
    /** The note says what somebody is by if it is this near them (tiles). */
    readonly landmarkTiles: number;
    /** How long the heart stays over whoever you helped (seconds). */
    readonly heartSeconds: number;
    /** How long the note about a new friend shows (seconds). */
    readonly noteSeconds: number;
  };
  /** Stroking the village cat and the puppy, and crumbs for the ducks. */
  readonly petting: {
    /** How near your hand one must be (map pixels). */
    readonly reachPx: number;
    /** Stroked or fed this many times, they are fond of you. */
    readonly fondAfter: number;
    /** How long the cat stays with you once stroked (seconds). */
    readonly staySeconds: number;
    /** A fond cat looks up when you are this near (tiles), this often at most (seconds). */
    readonly greetTiles: number;
    readonly greetEverySeconds: number;
    /** How far out the crumbs can land, and how far off the ducks notice them (tiles). */
    readonly throwTiles: number;
    readonly ducksComeFromTiles: number;
    /** How long the crumbs last once the ducks are there (seconds). */
    readonly mealSeconds: number;
  };
  /**
   * Dragonflies over the lake's margins on summer days: how many, how far apart (tiles), how far
   * each darts about its spot (map pixels), how long it hovers and how quick a dart is (seconds), how
   * high it flies (map pixels), and one wing beat frame (seconds).
   */
  readonly dragonflies: {
    readonly count: number;
    readonly minSpacingTiles: number;
    readonly rangePx: number;
    readonly hoverSeconds: number;
    readonly dartSeconds: number;
    readonly heightPx: number;
    readonly flapFrameSeconds: number;
  };
  /**
   * Thunder in a summer storm: a shower in summer turns stormy this often (0..1); once it rains this
   * hard (intensity), a far-off flash now and then (the first after `firstAfterSeconds`, then every
   * `everySeconds`), its rumble `rumbleAfterSeconds` later, as loud as `loudness` (0..1). The flash
   * lasts `flashSeconds` and lightens the scene by up to `flashStrength`.
   */
  readonly thunder: {
    readonly stormChance: number;
    readonly stormFrom: number;
    readonly firstAfterSeconds: Range;
    readonly everySeconds: Range;
    readonly rumbleAfterSeconds: Range;
    readonly loudness: Range;
    readonly flashSeconds: number;
    readonly flashStrength: number;
  };
  /**
   * The Accessibility panel. Reduce motion: rain and snow fall at `calmFallFactor` of their speed, with
   * `calmDensityFactor` of the drops and flakes (and lake rings); no lightning flash (the thunder still
   * rolls). Text size: the message box's text, this many times its usual size.
   */
  readonly accessibility: {
    readonly calmFallFactor: number;
    readonly calmDensityFactor: number;
    readonly textScale: {
      readonly normal: number;
      readonly large: number;
      readonly larger: number;
    };
  };
  /**
   * Footprints in the snow behind you (once winter is this far in, `fromWinter`, on the snowy
   * grass): at most `max` at a time, each fading away over `fadeSeconds` (sooner while it snows, by
   * `snowingFadeFactor`); left and right feet this far apart (px).
   */
  readonly footprints: {
    readonly max: number;
    readonly fadeSeconds: number;
    readonly snowingFadeFactor: number;
    readonly fromWinter: number;
    readonly feetApartPx: number;
  };
  /**
   * Skating on the frozen lake (once winter is this far in, `fromWinter`; it thaws again only when
   * nobody is out on it). You glide at `speedTilesPerSecond` (`runSpeedTilesPerSecond` holding
   * run), getting up to speed and turning at `pushPerSecond` (`steerPerSecond` on a walk to a tap,
   * which slows to arrive: no faster than `arrivePerSecond` times the px still to go, per second),
   * and coast on when you let go, slowing by `coastPerSecond` until below `stopTilesPerSecond`.
   * One stroke (a push with each foot) covers `strokeCyclePx`; at full speed you push for
   * `pushStrokes` strokes, then glide `glidePx`. Villagers (`villagers` of them, by turns, not those
   * at tea) skate a loop from `from` to `to` (the island clock) at `villagerTilesPerSecond`, keeping
   * `clearancePx` behind anyone ahead. Their loop is an oval well out on the ice (a tile clear of
   * every bank), its radii from `minRadiusTiles` to `maxRadiusTiles`. Skate marks: at most `marks`,
   * one every `markEveryPx`, fading over `markFadeSeconds`.
   */
  readonly skating: {
    readonly fromWinter: number;
    readonly speedTilesPerSecond: number;
    readonly runSpeedTilesPerSecond: number;
    readonly pushPerSecond: number;
    readonly steerPerSecond: number;
    readonly arrivePerSecond: number;
    readonly coastPerSecond: number;
    readonly stopTilesPerSecond: number;
    readonly strokeCyclePx: number;
    readonly pushStrokes: number;
    readonly glidePx: number;
    readonly villagers: number;
    readonly from: number;
    readonly to: number;
    /** ...and sooner with a campfire to walk to. */
    readonly toBeforeCampfire: number;
    /** How briskly they walk there, against a stroll. */
    readonly pace: number;
    readonly villagerTilesPerSecond: number;
    readonly clearancePx: number;
    readonly minRadiusTiles: number;
    readonly maxRadiusTiles: number;
    readonly marks: number;
    readonly markEveryPx: number;
    readonly markFadeSeconds: number;
  };
  /**
   * The spring picnic: once spring is this far in (`fromSpring`), on a dry afternoon, from `from` till
   * `to` (the island clock), whoever is free sits on a blanket under the trees. It breaks up at
   * `toBeforeCampfire` when there is a campfire that evening (a long walk). They go there at `pace`
   * times their usual speed.
   */
  readonly picnic: {
    readonly fromSpring: number;
    readonly from: number;
    readonly to: number;
    readonly toBeforeCampfire: number;
    readonly pace: number;
  };
  /**
   * Days out: every dry day a few villagers go out to the quiet ends of the island. `trips` lists them by
   * turns (a day each, by `day % 4`): who goes where, and when (times of day). On a day with a meal outdoors they are
   * back by `backForLunch`, and before a campfire or a party by `backForEvening`. They walk there and back at `pace` times their usual speed, stay
   * `staySeconds` at each stop, and give up on a stop they can't get to after `giveUpSeconds`; nobody sets out in the
   * last `lastCall` of a trip.
   *
   * Places (tiles): painting within `lookoutWithinTiles` of the lookout; picking between `woodsFromTiles` and `woodsToTiles` from the
   * well, in the forest from `woodsFromDepth` (0..1) in, `patches` of it (at least `fewestPatches`, or none)
   * `patchSpacingTiles` apart within `woodsReachTiles`; the towels at least `beachFromTiles` from the well
   * and `beachFromFireTiles` from the campfire, where one can swim within `swimWithinTiles` (worth `swimMatters`
   * tiles further to walk, and `southMatters` more where the sea is to the south); `combStops` along the water `combSpacingTiles` apart within `combWithinTiles`; the
   * meadow between `meadowFromTiles` and `meadowToTiles` away (each tile further worth `meadowFarMatters` tiles
   * of grass), `meadowReachTiles` round and of at least `meadowFewestTiles`, for `sheep` sheep that
   * lie `sheepBedsApart` from each other, and `minderStops` places for whoever minds them.
   *
   * The parasols are up within `parasols` (times of day) on summer days; they, like the easel, only come and go
   * with you at least `unseenTiles` away. Swimmers go `swimTilesPerSecond`; a painting takes `paintSeconds`.
   */
  readonly daysOut: {
    readonly enabled: boolean;
    readonly trips: readonly (readonly {
      readonly to: 'lookout' | 'woods' | 'beach' | 'meadow';
      readonly who: readonly VillagerRole[];
      readonly during: readonly [from: number, to: number];
    }[])[];
    readonly backForLunch: number;
    readonly backForEvening: number;
    readonly lastCall: number;
    readonly pace: number;
    readonly staySeconds: number;
    readonly giveUpSeconds: number;
    readonly lookoutWithinTiles: number;
    readonly woodsFromTiles: number;
    readonly woodsToTiles: number;
    readonly woodsFromMeadowMatters: number;
    readonly woodsFromDepth: number;
    readonly woodsReachTiles: number;
    readonly patches: number;
    readonly fewestPatches: number;
    readonly patchSpacingTiles: number;
    readonly beachFromTiles: number;
    readonly beachFromFireTiles: number;
    readonly swimWithinTiles: number;
    readonly swimMatters: number;
    readonly southMatters: number;
    readonly combStops: number;
    readonly combSpacingTiles: number;
    readonly combWithinTiles: number;
    readonly meadowFromTiles: number;
    readonly meadowToTiles: number;
    readonly meadowFarMatters: number;
    readonly meadowReachTiles: number;
    readonly meadowFewestTiles: number;
    readonly sheep: number;
    readonly sheepBedsApart: number;
    readonly minderStops: number;
    readonly parasols: readonly [from: number, to: number];
    readonly unseenTiles: number;
    readonly swimTilesPerSecond: number;
    readonly paintSeconds: number;
  };
  /**
   * The autumn harvest table, on one dry afternoon (`hours`, the island clock; till `toBeforeCampfire` when
   * there is a campfire that evening; nobody sets out for it in the last `lastCall` of it). It stands within `withinTiles` of the well. One villager puts it up (or folds
   * it) in `setUpSeconds`, two in half that; after `clearBy` (part of a day) it is folded without them. They go
   * there at `pace` times their usual speed.
   */
  readonly harvest: {
    readonly hours: readonly [from: number, to: number];
    readonly toBeforeCampfire: number;
    readonly lastCall: number;
    readonly withinTiles: number;
    readonly setUpSeconds: number;
    readonly clearBy: number;
    readonly pace: number;
  };
  /**
   * The cocoa stand on the bank by the rink, out while the lake is frozen. Its pot is hot within
   * `hours` (the scene's time). The day's skaters come off the ice (`skating.to`) and stop there
   * till `until`; if that leaves a place, the postman comes by `from` then on. A cup of your own lasts `cupSeconds`.
   */
  /**
   * The bakery you can walk into: the door is `open` between these times of day (its windows are lit
   * then too, after dark); how long the baker stays at each job (seconds) and how quick the kneading
   * is (against a breath); how long a bun from the counter lasts; the oven's glow on the floor by day
   * and by night (0..1) and how much it flickers.
   */
  readonly bakery: {
    readonly open: readonly [from: number, to: number];
    readonly workSeconds: Readonly<Record<'knead' | 'oven' | 'shelf' | 'counter', number>>;
    readonly kneadPace: number;
    readonly bunSeconds: number;
    readonly glowByDay: number;
    readonly glowAtNight: number;
    readonly glowFlicker: number;
  };
  /**
   * The inn you can walk into: the door is `open` between these times of day (past midnight). In the
   * rain, everyone whose plans it spoils drops in. On a dry evening with nothing on out of doors,
   * `lateGuests` villagers (by turns) come straight after work, from `lateFrom`, and the night owl
   * plays there during `music`; after a campfire or a festival as many come for a late bowl. Each
   * goes home at their `homeAt`. They walk there at `pace` against a stroll.
   * The innkeeper, on their feet at `keeperPace`, spends `workSeconds` on each job; a bowl of soup
   * lasts `bowlSeconds`, and whoever stays gets another `againAfterSeconds` after it. The night owl
   * plays for `playSeconds` before the first bowl. Now and then somebody says something
   * (`chatEverySeconds`, for `chatSeconds`). The hearth glows on the floor by day and at night
   * (0..1), flickering by `glowFlicker`. `company`: this many guests sitting with you make an
   * evening for the journal.
   */
  readonly inn: {
    readonly open: readonly [from: number, to: number];
    readonly lateFrom: number;
    readonly lateGuests: number;
    readonly music: readonly [from: number, to: number];
    readonly homeAt: Readonly<
      Record<
        'baker' | 'rancher' | 'postman' | 'keeper' | 'lumberjack' | 'owl' | 'innkeeper',
        number
      >
    >;
    readonly pace: number;
    readonly keeperPace: number;
    readonly workSeconds: Readonly<Record<'counter' | 'stir' | 'ladle' | 'serve', number>>;
    readonly bowlSeconds: number;
    readonly againAfterSeconds: number;
    readonly playSeconds: number;
    readonly chatEverySeconds: Range;
    readonly chatSeconds: number;
    readonly glowByDay: number;
    readonly glowAtNight: number;
    readonly glowFlicker: number;
    readonly company: number;
  };
  /**
   * The tea house you can walk into: the door is `open` between these times of day. Hana, at `keeperPace`,
   * spends `workSeconds` on each job; a cup lasts `bowlSeconds`, and whoever stays gets another
   * `againAfterSeconds` after it. Now and then somebody says something (`chatEverySeconds`, for
   * `chatSeconds`). `callers`: who drops in on a dry day and when, one list a day in turn.
   */
  readonly teaHouse: {
    readonly open: readonly [from: number, to: number];
    readonly keeperPace: number;
    readonly workSeconds: Readonly<Record<'counter' | 'stir' | 'ladle' | 'serve', number>>;
    readonly bowlSeconds: number;
    readonly againAfterSeconds: number;
    readonly chatEverySeconds: Range;
    readonly chatSeconds: number;
    readonly callers: readonly (readonly {
      readonly role: 'keeper' | 'owl' | 'grandmother' | 'gardener';
      readonly during: readonly [from: number, to: number];
    }[])[];
  };
  /**
   * The post office you can walk into: the door is `open` between these times of day; how long Pip stays
   * at each job in there (seconds), once the round is done.
   */
  readonly postOffice: {
    readonly open: readonly [from: number, to: number];
    readonly workSeconds: Readonly<Record<'sort' | 'pigeonholes' | 'parcels' | 'counter', number>>;
  };
  /**
   * Old Tom's farmhouse, which you can walk into: the door is `open` between these times of day. He works at
   * `keeperPace`, spending `workSeconds` on each job; a bowl lasts `bowlSeconds`, and whoever stays gets
   * another `againAfterSeconds` after it. `dinners`: who comes to dinner on a dry day and when, one
   * tableful a day in turn (not when there is a picnic or the harvest table).
   */
  readonly farmhouse: {
    readonly open: readonly [from: number, to: number];
    readonly keeperPace: number;
    readonly workSeconds: Readonly<Record<'counter' | 'stir' | 'ladle' | 'serve', number>>;
    readonly bowlSeconds: number;
    readonly againAfterSeconds: number;
    readonly chatEverySeconds: Range;
    readonly chatSeconds: number;
    readonly dinners: readonly (readonly {
      readonly role: 'mother' | 'father' | 'grandmother' | 'gardener' | 'owl';
      readonly during: readonly [from: number, to: number];
    }[])[];
  };
  /**
   * The kid's family's house, which you can walk into: the door is `open` while they are up. At home they
   * spend `workSeconds` on each thing; the guitar sounds for `strumSeconds` once you have strummed it.
   */
  readonly familyHouse: {
    readonly open: readonly [from: number, to: number];
    readonly workSeconds: Readonly<Record<FamilyJob, number>>;
    readonly strumSeconds: number;
  };
  /** Poppy and Nell's house: when its door is open, and how long they spend on each thing at home. */
  readonly gardenerHouse: {
    readonly open: readonly [from: number, to: number];
    readonly workSeconds: Readonly<Record<GardenerJob, number>>;
  };
  /** Bram's cabin: the same; and how long the stove blazes once you have put a log on. */
  readonly bramsCabin: {
    readonly open: readonly [from: number, to: number];
    readonly workSeconds: Readonly<Record<BramJob, number>>;
    readonly blazeSeconds: number;
  };
  readonly cocoa: {
    readonly hours: readonly [from: number, to: number];
    readonly from: number;
    readonly until: number;
    /** From when till when with a campfire to walk to. */
    readonly beforeCampfire: readonly [from: number, until: number];
    /** How briskly they walk there, against a stroll. */
    readonly pace: number;
    readonly cupSeconds: number;
  };
  /**
   * Sparrows come to you on a bench by day (dry): the first after you've sat `firstAfterSeconds`,
   * then another every `everySeconds`, `count` in all. They hop about every `hopSeconds`; now and then
   * (`seatChance` a hop) one hops up onto the seat beside you for `seatSeconds`. A flight in or off
   * takes `flySeconds`.
   */
  readonly benchBirds: {
    readonly firstAfterSeconds: number;
    readonly everySeconds: number;
    readonly count: Range;
    readonly hopSeconds: Range;
    readonly seatChance: number;
    readonly seatSeconds: Range;
    readonly flySeconds: number;
  };
  /**
   * A visitor off the boat: every `everyBoats` boat days (from the `offsetBoats`th), a traveller
   * steps off it and goes round the island's sights (`lookSeconds` at each, on to the next after
   * `giveUpSeconds` without getting there), then waits on the shore for the boat's evening run
   * (`evening`: island times it sets out, moors, casts off and is gone) and leaves on it.
   */
  readonly visitor: {
    readonly everyBoats: number;
    readonly offsetBoats: number;
    readonly lookSeconds: Range;
    readonly giveUpSeconds: number;
    readonly evening: {
      readonly arriveAt: number;
      readonly mooredAt: number;
      readonly leaveAt: number;
      readonly goneAt: number;
    };
  };
  /**
   * The travelling merchant, once a season (not in winter), off the boat: the stall in the village is
   * open `sells` (times of day; it takes `setUpSeconds` to put up, and to take down again), within
   * `reachTiles` of the well. The merchant and the customers walk at `pace` against a stroll. `guests`: who comes to look,
   * and from when, as soon as they aren't busy: two at a time, `lookSeconds` each, on the way for
   * at most `giveUpSeconds`; nobody sets out within `lastCall` (part of a day) of packing up.
   */
  readonly merchant: {
    readonly sells: readonly [from: number, to: number];
    readonly setUpSeconds: number;
    readonly pace: number;
    readonly reachTiles: number;
    readonly guests: readonly {
      readonly role:
        'keeper' | 'owl' | 'postman' | 'lumberjack' | 'gardener' | 'mother' | 'grandmother';
      readonly from: number;
    }[];
    readonly lookSeconds: number;
    readonly giveUpSeconds: number;
    readonly lastCall: number;
  };
  /** The message box: how many letters a second a page appears with (0: all at once). */
  readonly messages: { readonly lettersPerSecond: number };
  /**
   * The quick tour for busy visitors: offered on a first visit, the keeper walking you to the studio.
   * You set off once they are `followTiles` ahead; a way longer than `maxWalkTiles`, or a walk longer
   * than `giveUpSeconds`, goes straight to the studio; nobody guides under `guideFromTiles`. Somebody
   * in the way: another way is tried every `retrySeconds`.
   */
  readonly quickTour: {
    readonly enabled: boolean;
    readonly followTiles: number;
    readonly guideFromTiles: number;
    readonly maxWalkTiles: number;
    readonly giveUpSeconds: number;
    readonly retrySeconds: number;
  };
  /** Remembering the visit in the browser (where you were, the time, your fish): saved this often. */
  readonly memory: { readonly saveEverySeconds: number };
  /**
   * The journal's Moments: what you've seen happen. Looked for every `checkEverySeconds`; things
   * on the island count within `seeTiles` of you; seen again after `apartSeconds` (game time)
   * without it, it counts as another time. A new one is noted on screen for `noteSeconds`.
   */
  readonly moments: {
    readonly checkEverySeconds: number;
    readonly seeTiles: number;
    readonly apartSeconds: number;
    readonly noteSeconds: number;
  };
  /**
   * Villagers bring up what you've been doing: news stays fresh for `newsDays`; a journal moment is
   * talked about once you've been away from it for `momentOverSeconds` (game time); that you slept
   * in until `sleptInUntil` that day; that you've been away after `awayDays` real days.
   */
  readonly noticing: {
    readonly newsDays: number;
    readonly momentOverSeconds: number;
    readonly sleptInUntil: number;
    readonly awayDays: number;
  };
  /**
   * String lights along the homes' eaves in winter: up once winter is this far in (0..1), lit once it
   * is this dark (the lamps' evening light, 0..1), the colours stepping along every `twinkleSeconds`.
   */
  /**
   * New Year by the lake (while the calendar says New Year, on the evenings round the well): the
   * fireworks go up `show` (times of day), one every `fireworkEverySeconds`; the festive tune plays
   * `music` within `musicRangeTiles` of the shore.
   */
  readonly newYear: {
    readonly show: readonly [from: number, to: number];
    readonly fireworkEverySeconds: number;
    readonly music: readonly [from: number, to: number];
    readonly musicRangeTiles: number;
  };
  /**
   * Lanterns on the lake: on the evening of this `season` that would be round the well (its last), the
   * village gathers on the lakeshore and sets paper lanterns on the water. They're out `hours` (in the
   * hands from the first, all gone by the last), and set during `setting`, one every `everySeconds`,
   * at most `perVillager` each and `most` in all. Each is lowered to the water over `lowerSeconds`,
   * drifts to its place (within `reachTiles` of the shore) over `driftSeconds`, burns `burnSeconds`
   * and goes out over `fadeSeconds`. `glowOpacity`: its light on the water, in full dark.
   */
  readonly lakeLanterns: {
    readonly season: 'spring' | 'summer' | 'autumn' | 'winter';
    readonly hours: readonly [from: number, to: number];
    readonly setting: readonly [from: number, to: number];
    readonly everySeconds: number;
    readonly perVillager: number;
    readonly most: number;
    readonly reachTiles: number;
    readonly lowerSeconds: number;
    readonly driftSeconds: number;
    readonly burnSeconds: { readonly min: number; readonly max: number };
    readonly fadeSeconds: number;
    readonly glowOpacity: number;
  };
  readonly winterLights: {
    readonly fromWinter: number;
    readonly fromDark: number;
    readonly twinkleSeconds: number;
  };
  /** Butterflies flitting between flowers (daytime only; drawn, not simulated). */
  readonly butterflies: {
    readonly count: number;
    /** Each one keeps to its own patch of flowers, this far (tiles) from the others. */
    readonly minSpacingTiles: number;
    /** It flies to a second flower up to this far away (tiles), rests, and flies back. */
    readonly hopRangeTiles: number;
    readonly flightSeconds: number;
    readonly restSeconds: number;
    /** How far a flight wanders off the straight line (map pixels), and how high it goes. */
    readonly wanderPx: number;
    readonly heightPx: number;
    /** One wing beat frame while flying. */
    readonly flapFrameSeconds: number;
  };
  /** Little swarms of fireflies by the lake (night only; drawn, not simulated). */
  readonly fireflies: {
    readonly swarms: number;
    readonly perSwarm: number;
    readonly minSpacingTiles: number;
    /** How far a firefly drifts from its swarm's centre (map pixels). */
    readonly driftPx: number;
    /** One blink cycle lasts between these (seconds); about half of it is lit. */
    readonly minBlinkSeconds: number;
    readonly maxBlinkSeconds: number;
  };
  /** The Developer's Studio: placed near the cottage, after the village. */
  readonly studio: {
    /** How far from the cottage door (in tiles) to look. */
    readonly searchRadiusTiles: number;
    /** Ideal distance from the cottage door: a short walk. */
    readonly preferredDistanceTiles: number;
    readonly minDistanceTiles: number;
    /** Rows of clear ground kept in front of the door. */
    readonly frontClearanceTiles: number;
    /** Each tree or rock the site would clear counts like this many tiles of distance. */
    readonly clearedObjectCost: number;
  };
  readonly ledges: {
    /** Runs of ledge follow this noise along the coast. */
    readonly noise: FractalNoiseOptions;
    readonly threshold: number;
    /** Shorter runs are dropped (a lone ledge tile looks like a mistake). */
    readonly minRunTiles: number;
  };
  /** Stumps and fallen branches near trees. */
  readonly deadwood: {
    readonly searchRadiusTiles: number;
    /** Trees within the radius needed before a tile counts as woodland. */
    readonly minNearbyTrees: number;
    readonly stumpChance: number;
    readonly branchChance: number;
  };
  readonly decorations: {
    readonly flowerPatchNoise: FractalNoiseOptions;
    readonly flowerPatchThreshold: number;
    readonly flowerPatchDensity: number;
    readonly scatteredFlowerChance: number;
    /** Picks the dominant flower colour of a patch. */
    readonly flowerColorNoise: FractalNoiseOptions;
    readonly grassTuftChance: number;
  };
  readonly loop: {
    /** Fixed logic rate; rendering interpolates between steps. */
    readonly stepsPerSecond: number;
    /** After a stall, run at most this many steps in one frame (no catch-up burst). */
    readonly maxStepsPerFrame: number;
  };
  /** The beach campfire: where it goes (generation), when it burns, and its glow. */
  readonly campfire: {
    /** Generation: at least this many tiles from the village, the houses and the hot spring. */
    readonly minGapTiles: number;
    /** Generation: the fire stands on sand at most this many tiles from the sea. */
    readonly maxSeaTiles: number;
    /** Generation: picks at random among this many of the spots nearest the village. */
    readonly choices: number;
    /** Generation: so many seats round it, where there is room: one for everybody in the village, for you, and a spare. */
    readonly seats: number;
    /** When it burns (island time, 0..1; from dusk round to dawn). */
    readonly litTimes: readonly [number, number];
    /** The village gathers round it every this many evenings (the first one too); 0: never. */
    readonly everyDays: number;
    /** That evening they all set out by `setOut` and stay till `homeFrom`; the beach is a long walk, so they step out (`pace` against a stroll). */
    readonly setOut: number;
    readonly homeFrom: number;
    readonly pace: number;
    /** How bright its light is in full dark (1: a lamp post; see `lamplight`), and how much it flickers. */
    readonly glowStrength: number;
    readonly glowFlicker: number;
    /** Sparks rising from the flames at once; how long each one flies, and how high. */
    readonly sparks: number;
    readonly sparkSeconds: number;
    readonly sparkRisePx: number;
  };
  /** The boat: some mornings it sails across the lake to the dock and leaves crates on the shore. */
  readonly boat: {
    /** It comes every this many days (0: never), starting on day `offsetDays`. */
    readonly everyDays: number;
    readonly offsetDays: number;
    /** Its morning (island time, 0..1): sets out, moors by the dock, casts off, gone. */
    readonly arriveAt: number;
    readonly mooredAt: number;
    readonly leaveAt: number;
    readonly goneAt: number;
    /** The keeper is down by the dock to meet it (island time, from / to: she sets off early, it is a walk). */
    readonly meet: readonly [number, number];
    /** The sailor sets a crate on the shore every this long (island time) after mooring. */
    readonly crateEvery: number;
    /** The crates are taken up to the village by this time. */
    readonly cratesGoneAt: number;
  };
  /** Old Tom's chicken run: grain, eggs. */
  readonly farm: {
    /** Grain he scatters lies by the trough this long (seconds): the hens keep coming to it. */
    readonly grainSeconds: number;
    /** Eggs waiting in the nesting box each morning, and how long he takes to collect them. */
    readonly eggsPerMorning: number;
    readonly collectSeconds: number;
    /** How long the hay Old Tom puts in the rack lasts. */
    readonly haySeconds: number;
  };
  /** The washing lines: the keeper hangs the washing out and takes it in. */
  readonly laundry: {
    /** By day (island time, 0..1) the washing is out: hung out from, taken in at. */
    readonly hangOutAt: number;
    readonly takeInAt: number;
    /** Seconds to take one piece down (or hang it up). */
    readonly pieceSeconds: number;
  };
  /** The hot spring: where it goes (generation) and its steam. */
  /** The lookout: where it goes (generation), the fade up to the sky, and what's up there. */
  /**
   * Meteor shower nights: every `everyDays` nights (counting from `offsetDays`), between `hours`
   * (time of day, through midnight), shooting stars come about every `skyEverySeconds` in the views
   * from the lookout and the lighthouse and every `waterEverySeconds` on the water.
   */
  readonly meteorShower: {
    readonly everyDays: number;
    readonly offsetDays: number;
    readonly hours: readonly [from: number, to: number];
    readonly skyEverySeconds: number;
    readonly waterEverySeconds: number;
  };
  /**
   * The northern lights on winter nights: every `everyDays` days (from `offsetDays`) if it is
   * winter then, the hours they run (through midnight), and how long they take to fade in or out
   * (a share of the day). Seen in the views from the lookout and the lighthouse.
   */
  readonly aurora: {
    readonly everyDays: number;
    readonly offsetDays: number;
    readonly hours: readonly [from: number, to: number];
    readonly fade: number;
  };
  /**
   * Flower meadows on the open lawns: where they grow (`noise` over `threshold`, at their thickest
   * `lushOver` above it; no drift smaller than `leastTiles`), how far they keep from buildings and
   * from what else people put up (tiles), how many plants grow on a tile, thin at the edge and thick
   * inside, how far they sway (px) and how near you must pass for them to lean out of your way (px).
   */
  readonly meadows: {
    readonly noise: FractalNoiseOptions;
    readonly threshold: number;
    readonly lushOver: number;
    readonly leastTiles: number;
    readonly fromBuildings: number;
    readonly fromStructures: number;
    readonly perTile: { readonly edge: number; readonly lush: number };
    readonly swayPx: number;
    readonly brushPx: number;
  };
  /**
   * Under the trees: how far a tree's shade reaches (`crownTiles`), how much shade together makes the
   * forest's edge and the thick of it (`shade`), from how deep in (0..1) the forest's own plants grow, on
   * how many tiles out of 100, and how many of those are flowers and mushrooms (the rest are ferns).
   */
  readonly woodland: {
    readonly crownTiles: number;
    readonly shade: { readonly from: number; readonly to: number };
    readonly plantsFrom: number;
    readonly grownOutOf100: number;
    readonly outOf100: {
      readonly flowers: { readonly edge: number; readonly deep: number };
      readonly mushrooms: { readonly edge: number; readonly deep: number };
    };
    readonly swayPx: number;
    readonly brushPx: number;
  };
  /**
   * Glowing seas: on these days of the season (1 = its first) the waves along the shore glow a soft
   * blue through the `hours` (past midnight), fading in and out over `fade` (a share of the day).
   */
  readonly glowingSea: {
    readonly season: 'spring' | 'summer' | 'autumn' | 'winter';
    readonly seasonDays: readonly number[];
    readonly hours: readonly [from: number, to: number];
    readonly fade: number;
  };
  readonly stargazing: {
    /** Generation: at least this many tiles from the village, the houses and the other quiet places. */
    readonly minGapTiles: number;
    /** Generation: picks at random among this many of the best spots. */
    readonly choices: number;
    /** How fast you walk up its steps. */
    readonly climbTilesPerSecond: number;
    /** Standing on top for this long before the view fades up; how long it takes, and back again. */
    readonly lookSeconds: number;
    readonly fadeInSeconds: number;
    readonly fadeOutSeconds: number;
    readonly stars: number;
    readonly twinkleSeconds: number;
    /** Each constellation's turn (seconds). */
    readonly constellationSeconds: number;
    readonly shootingStarEverySeconds: number;
    readonly shootingStarSeconds: number;
    /** Clouds in the day sky, and how long one takes to cross the view. */
    readonly clouds: number;
    readonly cloudCrossSeconds: number;
    /** Gulls gliding by in the day. */
    readonly gulls: number;
    /** Rain: drops at once in full rain. */
    readonly rainDrops: number;
  };
  readonly lighthouse: {
    /** Generation: at least this many tiles from the village, the houses and the other quiet places. */
    readonly minGapTiles: number;
    /** Generation: picks at random among this many of the best spots. */
    readonly choices: number;
    /** Generation: a trail is laid to its door from the nearest one, if it is no longer than this. */
    readonly trailTiles: number;
    /** The door opens at these times of day (evening till dawn; locked by day). */
    readonly openTimes: readonly [from: number, to: number];
    /** Its lamp's soft glow at night (0..1, in full dark). */
    readonly glowOpacity: number;
    /** From up there: a ship crosses the horizon this slowly. */
    readonly shipCrossSeconds: number;
  };
  /** The village notice board: what's on today, tonight and tomorrow (pinned up by the plaza). */
  readonly noticeBoard: {
    /** Generation: it stands at most this many tiles from the well (further only if nothing fits). */
    readonly nearWellTiles: number;
    /**
     * Villagers out for a stroll go and read it now and then: the share of strolls that end there,
     * how long they stand reading (seconds, from..to), and their "..." bubble as they start.
     */
    readonly readChance: number;
    readonly readSeconds: readonly [from: number, to: number];
    readonly readBubbleSeconds: number;
  };
  /** Old Tom's windmill by the farm: where it goes (generation), and how fast its sails turn. */
  readonly windmill: {
    /** Generation: at least this many tiles from the cottage and the workspace. */
    readonly homesGapTiles: number;
    /** Generation: at most this many tiles from the village (further only if nothing fits). */
    readonly reachTiles: number;
    /** Generation: each tile from the farmyard costs this (more than crowding saves: it stays close). */
    readonly farmCost: number;
    /** Generation: high ground is worth this much (the height map runs 0..1): more wind up there. */
    readonly heightWorth: number;
    /** Turns of the sails a second at full wind (the breeze the trees sway to; see render/breeze.ts). */
    readonly sailTurnsPerSecond: number;
    /** Inside: how long the stones grind for a pull at the rope, and how many sacks the cart holds (a day's). */
    readonly grindSeconds: number;
    readonly cartHolds: number;
  };
  /** The orchard and its beehives, by the farm. */
  readonly orchard: {
    /** Generation: at most this many tiles from the farmyard (no room there: no orchard). */
    readonly farmReachTiles: number;
    /** Generation: each tile from the farmyard costs this, against 1 for each tree that must go. */
    readonly farmCost: number;
    /** How long an apple lasts once you have picked it (seconds). */
    readonly appleSeconds: number;
    /** Bees to each hive. */
    readonly beesPerHive: number;
    /** How far from its hive a bee looks for flowers (tiles). */
    readonly beeRangeTiles: number;
    /** A bee's trip out and back, and its rest inside the hive (seconds). */
    readonly beeTripSeconds: number;
    readonly beeRestSeconds: number;
  };
  readonly hotSpring: {
    /** Generation: at least this many tiles from the village, the cottage and the workspace. */
    readonly minGapTiles: number;
    /** Generation: picks at random among this many of the cosiest spots (trees round, near a trail). */
    readonly choices: number;
    /** Steam puffs over the water at once, how long each one rises, and how high it gets. */
    readonly steamPuffs: number;
    readonly steamSeconds: number;
    readonly steamRisePx: number;
    /** How thick the steam is (0..1) by day, on a cool morning, and in the rain (the most wins). */
    readonly steamDay: number;
    readonly steamMorning: number;
    readonly steamRain: number;
    /** The cool morning (island time, 0..1): the steam is thickest. */
    readonly morning: readonly [number, number];
  };
  readonly player: {
    readonly walkSpeedTilesPerSecond: number;
    readonly runSpeedTilesPerSecond: number;
    /** Collision box around the feet (the body above can overlap things behind it). */
    readonly hitboxWidthPx: number;
    readonly hitboxHeightPx: number;
    /** When walking into an obstacle's corner by up to this many px, slide around it. */
    readonly cornerSlidePx: number;
    /** Distance one full walk / run cycle (two steps) covers, so the feet don't slide. */
    readonly walkCyclePx: number;
    readonly runCyclePx: number;
    /** Idle: one slow breath (standing for breathHoldSeconds, then sinking a pixel). */
    readonly breathCycleSeconds: number;
    readonly breathHoldSeconds: number;
    /** A blink of blinkSeconds every blinkEverySeconds (not a multiple of the breath, so they drift). */
    readonly blinkEverySeconds: number;
    readonly blinkSeconds: number;
  };
  readonly dayNight: {
    /** Real seconds for one full day (dawn, day, dusk, night). */
    readonly dayLengthSeconds: number;
    /** Time of day when the game starts (0 = midnight, 0.5 = noon). */
    readonly startTime: number;
    /** How quickly the light follows a change of mode (higher = faster). */
    readonly transitionSharpness: number;
  };
  /**
   * The golden hour: late in the afternoon the light turns warm (see dayNight.ts) and the shadows
   * stretch to the east, until the sun sets. Times are fractions of a day (0.75 = 6 PM).
   */
  readonly goldenHour: {
    /** The shadows start to stretch; are at their longest; have faded away; are back by moonlight. */
    readonly from: number;
    readonly sunset: number;
    readonly gone: number;
    readonly moonlight: number;
    /** How much longer a shadow gets, as a share of its width, but never more than this (px). */
    readonly stretch: number;
    readonly mostPx: number;
  };
  readonly doors: {
    /** Each half of a door transition: fading to black, then back in. */
    readonly fadeSeconds: number;
  };
  readonly interaction: {
    /** How far past the feet hitbox, in the facing direction, the player can reach. */
    readonly reachPx: number;
    /** How far from a pasture animal's feet you can look at it (over the fence). */
    readonly animalReachPx: number;
  };
  readonly villagers: {
    /** Strolling pace (the player walks at 4). */
    readonly walkSpeedTilesPerSecond: number;
    /** Standing around between walks. */
    readonly minRestSeconds: number;
    readonly maxRestSeconds: number;
    /** Give up on a walk after being blocked this long. */
    readonly giveUpSeconds: number;
  };
  /**
   * Villagers in the rain: once a shower is this heavy (0..1) the keeper hurries home, the baker
   * shelters under the market stall's awning and the night owl carries on in a raincoat.
   */
  readonly rainyDay: {
    readonly shelterAt: number;
    /** How much faster than a stroll they hurry to shelter. */
    readonly hurryFactor: number;
    /** How long rain (or dry weather) lasts before the villagers change what they do (seconds). */
    readonly reactSeconds: number;
    /**
     * Home out of the rain, they only come back out when it stops if there is at least this much of
     * what they were doing left (a fraction of the day: 0.05 is about an hour and a quarter on the island clock).
     */
    readonly comeBackFor: number;
  };
  /**
   * Each villager's day: from each start time (fraction of a day: 0.25 = 6 AM,
   * 0.5 = noon) they do that activity until the next one; the last runs past
   * midnight into the first. The night owl stays out on the plaza bench.
   */
  /** Villagers being social: chatting when they meet, waving at you, humming at their chores. */
  readonly social: {
    /** Two strolling villagers this close (tiles) stop for a chat, this long, taking turns. */
    readonly chatRangeTiles: number;
    readonly chatSeconds: number;
    readonly chatTurnSeconds: number;
    /** Gathered round the well in the evening (or the night owl on its bench), they chat across a wider circle. */
    readonly gatherChatRangeTiles: number;
    /** After a chat, a villager waits this long before the next. */
    readonly chatCooldownSeconds: number;
    /** You within this many tiles: a wave (shown this long), at most every so often. */
    readonly waveRangeTiles: number;
    readonly waveSeconds: number;
    readonly waveCooldownSeconds: number;
    /** At a chore, a hum (a little note) every so often, shown this long. */
    readonly humMinSeconds: number;
    readonly humMaxSeconds: number;
    readonly humSeconds: number;
    /** Of the fisher's hums, the share that show off a caught fish instead (0..1). */
    readonly catchShare: number;
    /** Passing each other (within this many tiles): a wave and a smile this long, and not again for a while. */
    readonly greetRangeTiles: number;
    readonly greetSeconds: number;
    readonly greetCooldownSeconds: number;
    /** Two who meet on the way stop for a word this long (where there is room to). */
    readonly passingChatSeconds: number;
  };
  /** Life on the lake: now and then a fish leaps out (about how often, how long, how high). */
  readonly lakeLife: {
    readonly fishJumpEverySeconds: number;
    readonly fishJumpSeconds: number;
    readonly fishJumpHeightPx: number;
  };
  readonly villagerDay: Readonly<
    Record<
      | 'baker'
      | 'keeper'
      | 'owl'
      | 'rancher'
      | 'postman'
      | 'lumberjack'
      | 'visitor'
      | 'merchant'
      | 'innkeeper'
      | 'mother'
      | 'father'
      | 'grandmother'
      | 'gardener'
      | 'teaHost',
      readonly (readonly [start: number, activity: string])[]
    >
  >;
  /**
   * Dropping in on a friend at work (`systems/friends.ts`): at most `withinTiles` off, for `staySeconds`
   * at most; `restSeconds` of strolling before the next; not there after `giveUpSeconds`: never mind. They
   * step out (`pace`), or the day is over before they have sat down.
   */
  readonly friends: {
    readonly withinTiles: number;
    readonly staySeconds: number;
    readonly restSeconds: number;
    readonly giveUpSeconds: number;
    readonly pace: number;
  };
  /**
   * Overhearing a chat (`systems/overhearing.ts`): from `hearTiles` near, until you are `leaveTiles` off;
   * each line stays long enough to read; `quietSeconds` before the next conversation.
   */
  readonly overhearing: {
    readonly hearTiles: number;
    readonly leaveTiles: number;
    readonly minSeconds: number;
    readonly baseSeconds: number;
    readonly perLetterSeconds: number;
    readonly quietSeconds: number;
  };
  /**
   * The neighbours' days out (`systems/neighbourPlaces.ts`): at most `stops` to a round of the gardens (or
   * the fences, or the flowers), at least `apartTiles` apart and `withinTiles` on foot of home, `workSeconds` at
   * each (one not reached in `giveUpSeconds` is left); the ducks' shore `lakeWithinTiles` of home.
   */
  readonly neighbours: {
    /** On a party evening the tea house shuts this early: it is a long walk. */
    readonly partyFrom: number;
    readonly stops: number;
    readonly apartTiles: number;
    readonly withinTiles: number;
    readonly workSeconds: number;
    readonly giveUpSeconds: number;
    readonly lakeWithinTiles: number;
  };
  /** The postman's round. */
  /** The lumberjack: his big strides on the long walks (to the bakery, the gathering, home). */
  readonly woodcutter: { readonly paceFactor: number };
  /** Shopping at the market stall: how long each is served, how near the line they join it. */
  readonly market: { readonly serveSeconds: number; readonly joinTiles: number };
  /**
   * Festival evenings (in turn with the campfire's and the well's): every `everyDays` days, from day
   * `offsetDays`. Dancing in beats (a fraction of the day each: about half a second, so change it with `dayNight.dayLengthSeconds`): this
   * many to a dance, this many resting. Lanterns and flags are up `decorated` (times of day),
   * fireworks go up `fireworks`, one every `fireworkEverySeconds`; the kid's sparkler until `sparklerUntil`.
   */
  readonly festival: {
    readonly everyDays: number;
    readonly offsetDays: number;
    readonly danceBeat: number;
    readonly danceBeats: number;
    readonly restBeats: number;
    readonly decorated: readonly [from: number, to: number];
    readonly fireworks: readonly [from: number, to: number];
    readonly fireworkEverySeconds: number;
    readonly sparklerUntil: number;
    /** The festive tune plays then (times of day), within this many tiles of the well. */
    readonly music: readonly [from: number, to: number];
    readonly musicRangeTiles: number;
  };
  /**
   * Sleeping in the cottage bed: you can from `sleepyFrom` until `sleepyUntil` (times of day), and
   * wake at `wakeAt`; the night passes in `asleepSeconds` of darkness.
   */
  readonly sleep: {
    readonly sleepyFrom: number;
    readonly sleepyUntil: number;
    readonly wakeAt: number;
    /** To bed this late (or later): you sleep in, until `sleepInUntil`. */
    readonly lateFrom: number;
    readonly sleepInUntil: number;
    readonly asleepSeconds: number;
  };
  /**
   * Sitting beside a villager who sits too (within `nearTiles`): they first speak after
   * `firstAfterSeconds`, then every `everySeconds`.
   */
  readonly company: {
    readonly firstAfterSeconds: number;
    readonly everySeconds: number;
    readonly nearTiles: number;
  };
  /**
   * Fishing off the dock: a fish bites after a random wait between the two (seconds), and lets
   * go again if not struck within `biteWindowSeconds`; in the rain the wait is `rainWaitFactor` of it.
   */
  readonly fishing: FishingSettings;
  /**
   * Finds on the beach to pick up: `findsPerDay` wash up each day, at least `spacingTiles` apart, on
   * open sand within `seaReachTiles` of the sea and not within `dockClearanceTiles` of the dock. In
   * the world each glints for `glintSeconds` every `glintEverySeconds` (not with reduce motion).
   */
  readonly shore: {
    readonly findsPerDay: number;
    readonly spacingTiles: number;
    readonly seaReachTiles: number;
    readonly dockClearanceTiles: number;
    readonly glintEverySeconds: number;
    readonly glintSeconds: number;
  };
  /**
   * Afternoon tea (times of day: 0.62 = about 3 PM). To the tea house they walk at `housePace`
   * against a stroll (it's further than a neighbour's doorstep). Sooner with a campfire to walk to.
   */
  readonly tea: {
    readonly from: number;
    readonly to: number;
    readonly beforeCampfire: readonly [from: number, to: number];
    readonly housePace: number;
  };
  readonly post: {
    /** His pace on the round, against a stroll. */
    readonly paceFactor: number;
    /** Seconds at each stop. */
    readonly postSeconds: number;
    /** Kept waiting this long (someone in the way), or this long on the way: on to the next. */
    readonly waitSeconds: number;
    readonly giveUpSeconds: number;
  };
  /** The weather rolls its dice again and again (see `core/systems/weather.ts`). */
  readonly weather: {
    /** Seconds (of real time) between rolls. */
    readonly rollEverySeconds: number;
    /** At each roll (0..1): dry, the chance that rain starts; raining, the chance that it stops. */
    readonly startChance: number;
    readonly stopChance: number;
    /** The chance (0..1) that it is raining already when you arrive. */
    readonly rainingOnArrival: number;
    /** How long rain takes to come on or die away. */
    readonly fadeSeconds: number;
    /** Daylight is multiplied by this in full rain (a soft grey). */
    readonly rainTint: readonly [r: number, g: number, b: number];
    /** Rain streaks per 1,000 square map pixels of view at full rain (capped), and rings on the lake. */
    readonly dropDensity: number;
    readonly maxDrops: number;
    readonly lakeRings: number;
    /** Map pixels per second: falling, and blown sideways. */
    readonly fallSpeedPx: number;
    readonly windPx: number;
  };
  /** Morning mist over the lake and meadows: comes at dawn, lifts by mid-morning. */
  readonly mist: {
    readonly patches: number;
    /** Times of day (fractions: 0.25 = 6 AM): starts, fully there, starts lifting, gone. */
    readonly appears: number;
    readonly thickFrom: number;
    readonly thickUntil: number;
    readonly gone: number;
    /** At its thickest, 0..1. */
    readonly maxOpacity: number;
    /** Drift (map pixels per second). */
    readonly driftPx: number;
  };
  /**
   * Lamp posts light one by one at dusk, in a wave out from the village well:
   * each switches on when the evening light passes its own point in this range
   * (0.5 = when lamps start coming on, 1 = full night).
   */
  readonly lanterns: { readonly first: number; readonly last: number };
  /**
   * Lamplight after dark: how bright it is (1: as it was made; 0: none), and how far each light
   * falls to the sides (map pixels; a tile is 16). `windows`: this far past the building's sides.
   */
  readonly lamplight: {
    readonly strength: number;
    readonly lampPx: number;
    readonly pathLanternPx: number;
    readonly windowsPx: number;
    readonly campfirePx: number;
    readonly handLanternPx: number;
    readonly festivalPx: number;
  };
  /**
   * Small stone lanterns beside the village paths and the way to the cottage (they light with the
   * lamp posts, see `lanterns`): how far apart and how far from other lamps (tiles).
   */
  readonly pathLanterns: {
    readonly spacing: number;
    readonly fromLamps: number;
  };
  /**
   * The village going to sleep (times of day: 0.25 = 6 AM, 0.5 = noon, 0.75 = 6 PM):
   * house windows go dark one by one between `lightsOutFrom` and `lightsOutTo` (until dawn,
   * `wakeAt`); the market stall is open from `stallOpens` to `stallCloses`; chimneys smoke
   * most at breakfast and dinner.
   */
  readonly villageNight: {
    readonly lightsOutFrom: number;
    readonly lightsOutTo: number;
    readonly wakeAt: number;
    readonly stallOpens: number;
    readonly stallCloses: number;
    readonly breakfast: readonly [from: number, to: number];
    readonly dinner: readonly [from: number, to: number];
  };
  /**
   * The houses as homes. A door opens for whoever comes within `reachTiles` of going in; it stands ajar for
   * `ajarSeconds` as it opens and shuts, and stepping through it takes `throughSeconds`. In the evening the
   * shadows of those at home pass behind the lit windows: `shadowPace` is how fast they walk (pixels a second),
   * and they stay `shadowStays` seconds (at least, at most) wherever they stop.
   */
  readonly homeLife: {
    readonly reachTiles: number;
    readonly ajarSeconds: number;
    readonly throughSeconds: number;
    readonly shadowPace: number;
    readonly shadowStays: readonly [least: number, most: number];
  };
  /**
   * Light on the water: stars and the moon reflected at night (now and then a shooting star),
   * golden sparkles on the lake at sunrise and sunset (times of day: 0.25 = 6 AM).
   */
  readonly waterLights: {
    /** Stars reflected on the sea, and (closer together) on the lake. */
    readonly stars: number;
    readonly lakeStars: number;
    readonly glints: number;
    /** The sun glinting off the sea by day: how many spots, at most how far out from the shore, and when. */
    readonly seaGlints: number;
    readonly seaGlintReachTiles: number;
    readonly day: readonly [from: number, to: number];
    readonly night: readonly [from: number, to: number];
    readonly dawn: readonly [from: number, to: number];
    readonly dusk: readonly [from: number, to: number];
    /** How fast the stars twinkle (seconds per twinkle). */
    readonly twinkleSeconds: number;
    /** About how often a shooting star crosses the water at night, and how long it takes. */
    readonly shootingStarEverySeconds: number;
    readonly shootingStarSeconds: number;
  };
  /**
   * After a shower: puddles (on village paths and in the kid's field) that dry up over
   * `drySeconds`, and the kid splashing in them; the birds sing as they come out from under the
   * trees (`birds.songSeconds`).
   */
  readonly afterRain: {
    readonly villagePuddles: number;
    readonly fieldPuddles: number;
    readonly drySeconds: number;
  };
  /** A breeze through the island: trees, bushes and grass sway; a few leaves drift by day. */
  readonly breeze: {
    /** How far the top of a tree leans at full wind (map pixels); the base stays rooted. */
    readonly swayPx: number;
    /** Usual wind strength (0..1), how much a shower adds, and how much calmer night is. */
    readonly base: number;
    readonly rainBoost: number;
    readonly nightCalm: number;
    /** Leaves drifting across the view at full wind, and their speed (map pixels per second). */
    readonly leaves: number;
    readonly leafSpeedPx: number;
  };
  /** Along the blossom lane: what each tree keeps in the air (petals in spring, leaves in autumn). */
  readonly blossomFall: { readonly perTree: number; readonly seconds: number };
  /** Soft cloud shadows drifting over the island by day. */
  readonly clouds: {
    readonly count: number;
    /** Drift (map pixels per second). */
    readonly speedPx: number;
  };
  /** After a while with no input, the camera glides slowly round the island. */
  readonly tour: {
    /** false: no ambient tour (the camera always stays with the player). */
    readonly enabled: boolean;
    readonly idleSeconds: number;
    /** Gliding speed (map pixels per second) and the pause at each place. */
    readonly speedPx: number;
    readonly holdSeconds: number;
    /** Gliding back to the player when the tour ends. */
    readonly returnSeconds: number;
  };
  /** Nature sounds under the music. */
  readonly ambience: {
    /** 0..1 volume of the whole layer. */
    readonly volume: number;
    /** Each sound at full strength, 0..1 (balance them here; e.g. lower `rain` for softer rain). */
    readonly layerVolumes: {
      readonly waves: number;
      readonly birds: number;
      readonly crickets: number;
      readonly rain: number;
      readonly fire: number;
      readonly chimes: number;
      readonly chatter: number;
      readonly steps: number;
      readonly bell: number;
      readonly guitar: number;
      readonly spring: number;
      readonly rooster: number;
      readonly kettle: number;
      readonly axe: number;
      readonly owl: number;
      readonly frogs: number;
      readonly brook: number;
    };
    /** The evening guitar is loudest within `nearTiles` of the player, gone by `farTiles`. */
    readonly guitar: { readonly nearTiles: number; readonly farTiles: number };
    /** The rooster's crow is loudest within `nearTiles` of the hen house, gone by `farTiles`. */
    readonly rooster: { readonly nearTiles: number; readonly farTiles: number };
    /** The lumberjack's axe, the owl's hoot and the frogs: loudest within `nearTiles`, gone by `farTiles`. */
    readonly axe: { readonly nearTiles: number; readonly farTiles: number };
    readonly owl: { readonly nearTiles: number; readonly farTiles: number };
    readonly frogs: { readonly nearTiles: number; readonly farTiles: number };
    /** The campfire (while it burns) is loudest within `nearTiles` of it, gone by `farTiles`. */
    readonly campfire: { readonly nearTiles: number; readonly farTiles: number };
    /** The hot spring is loudest within `nearTiles` of it, gone by `farTiles`. */
    readonly spring: { readonly nearTiles: number; readonly farTiles: number };
    /** The brook is loudest within `nearTiles` of its water, gone by `farTiles`. */
    readonly brook: { readonly nearTiles: number; readonly farTiles: number };
    /** Wind chimes and voices are loudest within `nearTiles` of the village, gone by `farTiles`. */
    readonly village: { readonly nearTiles: number; readonly farTiles: number };
    /** When the distant village bell rings (fractions of a day: 0.5 = noon, 0.75 = 6 PM). */
    readonly bellTimes: readonly number[];
    /** Waves are loudest within `nearTiles` of the sea and fade out by `farTiles`. */
    readonly waves: {
      readonly nearTiles: number;
      readonly farTiles: number;
      readonly floor: number;
    };
    /** Indoors, outside sounds are this much quieter; a fire is loud within `fireNearTiles`. */
    readonly indoorDamping: number;
    readonly fireNearTiles: number;
    /** How often the UI updates the mix (ms). */
    readonly sampleMs: number;
  };
  /** The seasons: spring, summer, autumn, winter in turn (summer is the island as painted). */
  readonly seasons: {
    /** Each season lasts this many island days; the next blends in over its last `blendDays`. */
    readonly lengthDays: number;
    readonly blendDays: number;
    /** Start in the season of the visitor's calendar month (else in `start`). */
    readonly followCalendar: boolean;
    readonly start: 'spring' | 'summer' | 'autumn' | 'winter';
    /** Snow falls this much slower than rain, and drifts this much with the wind. */
    readonly snowFallFactor: number;
    readonly snowDriftFactor: number;
    /** Snow is quiet: the rain's sound at this share (0..1). */
    readonly snowHush: number;
    /** Drifting on the breeze: this many times the usual leaves (spring petals, autumn leaves). */
    readonly petalsFactor: number;
    readonly autumnLeavesFactor: number;
    /** Winter's colder light outdoors: the daylight is multiplied by this at the height of winter. */
    readonly winterLight: readonly [r: number, g: number, b: number];
  };
  /** Which tune plays when: a soft piano at dawn, the island tune by day, a slow guitar at night. */
  readonly tunes: {
    readonly dawn: readonly [from: number, to: number];
    readonly night: readonly [from: number, to: number];
    /** One tune fades into the next over this long (seconds). */
    readonly crossfadeSeconds: number;
  };
  readonly music: {
    /** 0..1 master volume: background music should sit under the game, not over it. */
    readonly volume: number;
    readonly fadeSeconds: number;
    /** The first start fades in gently instead of bursting in. */
    readonly fadeInSeconds: number;
    /** Sitting or touring: the music goes softer and warmer (lowpass Hz, volume factor). */
    readonly mellowLowpassHz: number;
    readonly mellowVolume: number;
    readonly mellowSeconds: number;
  };
  /**
   * Phones and tablets (touch first, no keys): a tap walks there (or up to what you tapped, to
   * use it); a drag anywhere brings up a joystick under the thumb that walks the player that way.
   */
  readonly touch: {
    /** The small interact button that pops up when something is in reach. */
    readonly controls: boolean;
    /** A drag shorter than this (CSS pixels) from where the finger came down does not move. */
    readonly deadZonePx: number;
    /**
     * How far the joystick's knob goes (CSS pixels): pulled further, the ring comes along under the
     * thumb. Out past `runFrom` of it (0..1) the player runs, and the ring lights up.
     */
    readonly reachPx: number;
    readonly runFrom: number;
    /** A tap this near (CSS pixels) somebody, or something to use, counts for them. */
    readonly tapSlackPx: number;
    /** A villager you tapped waits for you once you are this near (tiles). */
    readonly waitTiles: number;
  };
  /** Clicking the screen to walk there (and on things, to walk up and use them). */
  readonly pointer: {
    /**
     * Mouse and pen clicks walk the player (false: walk with the keys only;
     * clicks still turn message pages). Phones always tap to walk: they have no keys.
     */
    readonly clickToWalk: boolean;
  };
  /**
   * The note under the clock: what's on now or coming up next (`enabled`), and which way it lies
   * until you're within `nearTiles` of it. `evening`: when the village gathers of an evening, and
   * when it starts going home.
   */
  readonly comingUp: {
    readonly enabled: boolean;
    readonly nearTiles: number;
    readonly evening: readonly [from: number, to: number];
  };
  readonly debug: {
    /** How quickly the FPS readout follows frame-time changes (higher = jumpier). */
    readonly fpsSmoothingSharpness: number;
    /** How often the F3 overlay refreshes its text. */
    readonly overlayRefreshMs: number;
    /** The island clock (a plaque with the time and part of the day), top right. F3 adds the FPS under it. */
    readonly showClock: boolean;
    /** true: F3 adds only the FPS; false: also the tile and camera. */
    readonly fpsOnly: boolean;
    /** Always show the FPS under the clock, on the live site too (F3 works on the dev server only). */
    readonly alwaysShowFps: boolean;
  };
  readonly render: {
    /** Handheld-like framing: pick the whole-number scale that shows about this many tiles across. */
    readonly targetTilesAcross: number;
    /** ...but never fewer than this many tiles top to bottom (wide, short windows). */
    readonly minTilesTall: number;
    /**
     * Zoom steps applied on load, relative to the automatic framing (negative = further out).
     * The user's preferred view is three steps out (as if pressing "−" three times).
     */
    readonly defaultZoomSteps: number;
    /**
     * Phones and tablets: the automatic scale aims for this many tiles across instead (about
     * the framing three zoom steps in from the desktop default), then `touchDefaultZoomSteps`.
     */
    readonly touchTargetTilesAcross: number;
    readonly touchDefaultZoomSteps: number;
    /**
     * Lets visitors zoom (+ / − keys, the zoom buttons on phones). false = the camera stays at
     * the default framing above and the zoom controls are hidden.
     */
    readonly zoomEnabled: boolean;
    readonly minPixelScale: number;
    readonly maxPixelScale: number;
    readonly waterFrameSeconds: number;
    readonly flowerFrameSeconds: number;
    /** How long each frame of the fireplace flames shows. */
    readonly fireFrameSeconds: number;
    /** The brook's water: how fast its light glides downstream. */
    readonly brook: { readonly flowPxPerSecond: number };
    /** How long a chimney smoke puff takes to rise and fade. */
    readonly smokePuffSeconds: number;
    /** Soft, dithered patches of slightly deeper grass (shaded in the tilemap shader). */
    readonly grassPatches: {
      readonly noise: FractalNoiseOptions;
      readonly threshold: number;
      readonly shade: readonly [r: number, g: number, b: number];
      readonly sunny: number;
      readonly sun: readonly [r: number, g: number, b: number];
      readonly ditherSpread: number;
    };
    /**
     * The forest floor: how deep in (0..1) the ground turns mossy, then dark, and each one's colour
     * multiplier; the spots of sun between the trees: how far apart (px), how big (px) and the light in
     * them, and how long the leaves take to sway them round (seconds).
     */
    readonly forestFloor: {
      readonly mossy: number;
      readonly dark: number;
      readonly mossShade: readonly [r: number, g: number, b: number];
      readonly darkShade: readonly [r: number, g: number, b: number];
      readonly sunSpots: {
        readonly gapPx: number;
        readonly sizePx: Range;
        readonly light: readonly [r: number, g: number, b: number];
        readonly swaySeconds: number;
      };
    };
    /**
     * Flagstones on the paths: how much of a village lane is stone (0..1; 0: bare earth), and how many
     * tiles outside the village, and from any other door, the last ones lie.
     */
    readonly stoneLanes: {
      readonly village: number;
      readonly fadeTiles: number;
      readonly doorstepTiles: number;
    };
    /** The lake: how many tiles out it gets deep, and how far its beach reaches over its tiles' edge. */
    readonly lake: {
      readonly deepensTiles: number;
      readonly shoreTiles: number;
      /**
       * What stands by the lake shows in it: as far as `reachTiles` above its shore, with `beachShare` of the
       * beach between left out (1: as if it stood in the water). `strength`: how clearly. Drawn anew every
       * `everySeconds`. The sky's share: `clouds` by day, `sunset` colours while the sun is low.
       */
      readonly mirror: {
        readonly reachTiles: number;
        readonly beachShare: number;
        readonly strength: number;
        readonly everySeconds: number;
        readonly clouds: number;
        readonly sunset: number;
      };
    };
    /**
     * The sea: how many tiles out it takes to get deep (bigger: a wider, paler shelf); the waves
     * along the shore and the swells further out: how far apart (tiles) and how long until the next
     * one is where this one was; `calmPace`: their speed with reduce motion on.
     */
    readonly sea: {
      readonly deepensTiles: number;
      readonly waveGapTiles: number;
      readonly waveSeconds: number;
      readonly swellGapTiles: number;
      readonly swellSeconds: number;
      readonly calmPace: number;
    };
    /** How quickly the camera catches up with the player (higher = snappier). */
    readonly cameraFollowSharpness: number;
  };
  readonly validation: {
    readonly minLandShare: number;
    readonly maxLandShare: number;
    /** Share of walkable land the player must be able to reach from spawn. */
    readonly minReachableShare: number;
  };
}

const noise = (scale: number, octaves = 1): FractalNoiseOptions => ({
  scale,
  octaves,
  persistence: 0.5,
  lacunarity: 2,
});

export const ISLAND_CONFIG: IslandConfig = {
  map: { widthTiles: 96, heightTiles: 96, tileSizePx: 16, chunkSizeTiles: 32 },
  generation: { maxAttempts: 30, authoringSeed: 4178021422 },
  island: { noise: noise(0.03, 4), radialWeight: 0.55, edgeWaterTiles: 6 },
  terrain: { deepSeaMax: 0.32, shallowSeaMax: 0.37, sandMax: 0.4 },
  lake: {
    minRadius: 6,
    maxRadius: 8,
    shapeNoise: noise(0.12, 2),
    shapeNoiseAmount: 0.38,
    shallowWidthTiles: 1,
    shoreWidthTiles: 1,
    minCoastGapTiles: 3,
  },
  cabin: {
    marginTiles: 1,
    frontClearanceTiles: 3,
    minWaterDistanceTiles: 4,
    maxLakeDistanceTiles: 12,
    anchor: { x: 52, y: 50 },
  },
  dock: { lengthTiles: 4 },
  paths: {
    meanderNoise: noise(0.06, 2),
    meanderStrength: 3,
    doorMeanderStrength: 1.2,
    grassCost: 1,
    sandCost: 3,
    existingPathCost: 0.4,
    beachTrails: 2,
  },
  rocks: {
    clusterNoise: noise(0.1, 2),
    clusterThreshold: 0.72,
    clusterDensity: 0.25,
    scatteredChance: 0.002,
  },
  trees: {
    forestNoise: noise(0.05, 3),
    forestThreshold: 0.56,
    denseThreshold: 0.62,
    characterNoise: noise(0.024),
    characterThreshold: 0.45,
    looseDensity: 0.2,
    bigTreeShare: 0.6,
    giantShare: 0.3,
    meadowTreeChance: 0.005,
    meadowBushChance: 0.008,
    speciesNoise: noise(0.04),
  },
  stream: {
    enabled: true,
    legTiles: { min: 3, max: 18 },
    lengthTiles: { min: 12, max: 34 },
    dockClearanceTiles: 4,
    woodsReachTiles: 3,
  },
  village: {
    searchRadiusTiles: 30,
    interiorWidth: { min: 21, max: 25 },
    interiorHeight: { min: 17, max: 20 },
    maxNotches: 2,
    notchWidth: { min: 4, max: 6 },
    notchHeight: { min: 3, max: 5 },
    gapTiles: { min: 2, max: 3 },
    lampPosts: 4,
    houses: 3,
    shapeAttempts: 12,
    clearedObjectCost: 3,
    laundryLines: 2,
    archReachTiles: 18,
    squareBeds: 4,
    squarePots: 4,
    laneTiles: 26,
    laneMostTrees: 12,
    laneLeastTrees: 4,
    chickenCoop: true,
    chickenCoopHomesGapTiles: 7,
    pastureHomesGapTiles: 4,
    postOfficeHomesGapTiles: 5,
    postOfficeReachTiles: 8,
    woodcutterHomesGapTiles: 5,
    woodcutterReachTiles: 14,
    teaHouseHomesGapTiles: 5,
    teaHouseReachTiles: 5,
    innHomesGapTiles: 5,
    innReachTiles: 6,
  },
  animals: {
    enabled: true,
    chickens: 2,
    roosters: 1,
    chicks: 2,
    chicksToBedEarly: 0.012,
    cats: 1,
    cows: 1,
    sheep: 1,
    llamas: 1,
    grazerSpeedTilesPerSecond: 0.6,
    grazerCalledFactor: 1.7,
    grazerMinRestSeconds: 4,
    grazerMaxRestSeconds: 12,
    choreChance: 0.35,
    crowTimes: [
      [0.245, 0.252],
      [0.262, 0.268],
      [0.282, 0.287],
    ],
    chickenSpeedTilesPerSecond: 1.6,
    catSpeedTilesPerSecond: 0.9,
    wanderRadiusTiles: 3,
    minRestSeconds: 1.5,
    maxRestSeconds: 6,
    fleeRadiusTiles: 1.8,
    fleeSpeedFactor: 2,
  },
  wildlife: { night: [0.84, 0.24] },
  rabbits: {
    enabled: true,
    white: 1,
    brown: 2,
    nearVillageTiles: { min: 3, max: 10 },
    buildingClearanceTiles: 4,
    hopSeconds: 0.34,
    hopRangeTiles: 4,
    minIdleSeconds: 1.5,
    maxIdleSeconds: 5,
    fleeRadiusTiles: 2.5,
    fleeHops: 3,
  },
  birds: {
    enabled: true,
    brown: 4,
    blue: 2,
    awake: [0.24, 0.8],
    fleeRadiusTiles: 2.2,
    areaRadiusTiles: 5,
    flyTiles: { min: 4, max: 8 },
    flySpeedPx: 70,
    minIdleSeconds: 0.8,
    maxIdleSeconds: 3,
    gulls: 3,
    songSeconds: 2.5,
    gullLoopPx: 40,
    gullLoopSeconds: 26,
  },
  fox: {
    hours: [0.9, 0.2],
    slotsPerDay: 12,
    chance: 0.35,
    denTiles: { min: 2, max: 14 },
    stops: { min: 1, max: 3 },
    pauseSeconds: { min: 2.5, max: 5 },
    sniffChance: 0.6,
    trotTilesPerSecond: 3,
    boltTilesPerSecond: 8.5,
    noticeTiles: 8,
    shyTiles: 4.5,
    stillShyTiles: 1.8,
    stillSeconds: 2,
    villagerShyTiles: 2.5,
    tracks: {
      everyPx: 8,
      boltingEveryPx: 13,
      max: 360,
      fadeSeconds: 530,
      snowingFadeFactor: 8,
    },
  },
  deer: {
    dawn: [0.19, 0.39],
    dusk: [0.72, 0.84],
    stopsFromDepth: 0.02,
    slotsPerDay: 30,
    chance: 0.4,
    nearYouTiles: { den: 26, stop: 15 },
    stops: { min: 2, max: 4 },
    pauseSeconds: { min: 3, max: 7 },
    sniffChance: 0,
    trotTilesPerSecond: 2.2,
    boltTilesPerSecond: 9,
    noticeTiles: 8.5,
    shyTiles: 5,
    stillShyTiles: 2.5,
    stillSeconds: 2,
    villagerShyTiles: 4,
  },
  hedgehog: {
    hours: [0.76, 0.2],
    sleepsFromWinter: 0.5,
    stopsFromDepth: 0.02,
    slotsPerDay: 20,
    chance: 0.5,
    nearYouTiles: { den: 16, stop: 12 },
    stops: { min: 2, max: 4 },
    pauseSeconds: { min: 2, max: 5 },
    sniffChance: 0,
    trotTilesPerSecond: 0.9,
    boltTilesPerSecond: 0.9,
    noticeTiles: 0,
    shyTiles: 2.6,
    stillShyTiles: 1.4,
    stillSeconds: 2.5,
    villagerShyTiles: 1.6,
    curlSeconds: 2.4,
  },
  squirrels: {
    count: 7,
    hours: [0.25, 0.75],
    gapTiles: 11,
    roamTiles: 5,
    stops: { min: 3, max: 6 },
    dashTiles: { min: 1.2, max: 4.5 },
    pauseSeconds: { min: 1, max: 3 },
    hiddenSeconds: { min: 4, max: 14 },
    nutChance: 0.65,
    nibbleChance: 0.5,
    dashTilesPerSecond: 6,
    climbPxPerSecond: 26,
    shyTiles: 3.4,
    stillShyTiles: 1.8,
    stillSeconds: 1.5,
    peopleShyTiles: 2.6,
    animalShyTiles: 1.4,
  },
  geese: {
    fromAutumn: 0.5,
    hours: [0.28, 0.72],
    slotsPerDay: 12,
    chance: 0.45,
    flockSize: { min: 5, max: 9 },
    speedPx: 52,
    approachPx: 380,
    passWithinPx: 56,
    turnRadians: 0.3,
    spacingBackPx: 10,
    spacingSidePx: 9,
    callEverySeconds: 2.8,
  },
  playmates: {
    enabled: true,
    awake: [0.3, 0.78],
    kidSpeedTilesPerSecond: 1.8,
    dogSpeedTilesPerSecond: 2.4,
    dogRunSpeedTilesPerSecond: 4.5,
    throwTiles: { min: 3, max: 5 },
    throwsPerGame: { min: 2, max: 4 },
    chaseSeconds: 12,
    restSeconds: 8,
    greetRangeTiles: 3,
    greetCooldownSeconds: 30,
    postmanRangeTiles: 7,
    postmanCooldownSeconds: 60,
    splashSeconds: 8,
    snowmanSeconds: 40,
    snowmanSessionSeconds: 12,
    snowmanChance: 0.6,
    snowmanMeltSeconds: 150,
    kite: {
      hours: [0.5, 0.74],
      chance: 0.5,
      flySeconds: 40,
      holdSeconds: { min: 3, max: 7 },
      riseSeconds: 2.5,
    },
    friend: true,
    tagChance: 0.4,
    tagSeconds: 24,
    hideChance: 0.35,
    hideCountSeconds: 6,
    hideReachTiles: 6,
    hideMostSeconds: 50,
    meetBoatUntil: 0.36,
    fieldTiles: { min: 2, max: 6 },
    playRadiusTiles: 4,
  },
  ducks: {
    enabled: true,
    ducklings: 2,
    swimSpeedPx: 9,
    shooedSpeedFactor: 1.8,
    roamRangeTiles: 6,
    minIdleSeconds: 2,
    maxIdleSeconds: 6,
    dabbleChance: 0.4,
    dabbleSeconds: 1.6,
    followGapPx: 10,
    motherGapPx: 13,
    followRate: 3,
    shyRadiusTiles: 2.5,
    hungrySpeedFactor: 3,
    calmSeconds: 25,
    leaveFromWinter: 0.72,
    flightSeconds: 6,
    flightGapSeconds: 0.35,
  },
  favours: {
    enabled: true,
    perDay: 2,
    friendAfter: 2,
    lapseDays: 2,
    markTiles: 9,
    nearTiles: 3,
    landmarkTiles: 5,
    heartSeconds: 4,
    noteSeconds: 4.5,
  },
  petting: {
    reachPx: 12,
    fondAfter: 5,
    staySeconds: 2.5,
    greetTiles: 2.5,
    greetEverySeconds: 40,
    throwTiles: 4,
    ducksComeFromTiles: 16,
    mealSeconds: 8,
  },
  dragonflies: {
    count: 4,
    minSpacingTiles: 5,
    rangePx: 22,
    hoverSeconds: 1.6,
    dartSeconds: 0.3,
    heightPx: 6,
    flapFrameSeconds: 0.05,
  },
  thunder: {
    stormChance: 0.6,
    stormFrom: 0.6,
    firstAfterSeconds: { min: 3, max: 8 },
    everySeconds: { min: 9, max: 22 },
    rumbleAfterSeconds: { min: 1.2, max: 3.5 },
    loudness: { min: 0.55, max: 1 },
    flashSeconds: 0.5,
    flashStrength: 0.45,
  },
  accessibility: {
    calmFallFactor: 0.5,
    calmDensityFactor: 0.4,
    textScale: { normal: 1, large: 1.2, larger: 1.4 },
  },
  footprints: {
    max: 56,
    fadeSeconds: 50,
    snowingFadeFactor: 2.5,
    fromWinter: 0.85,
    feetApartPx: 4,
  },
  skating: {
    fromWinter: 0.8,
    speedTilesPerSecond: 5,
    runSpeedTilesPerSecond: 8,
    pushPerSecond: 2.6,
    steerPerSecond: 9,
    arrivePerSecond: 3,
    coastPerSecond: 1.1,
    stopTilesPerSecond: 0.25,
    strokeCyclePx: 44,
    pushStrokes: 1,
    glidePx: 30,
    villagers: 2,
    from: 0.58,
    to: 0.76,
    toBeforeCampfire: 0.69,
    pace: 1.5,
    villagerTilesPerSecond: 2.6,
    clearancePx: 14,
    minRadiusTiles: 1.5,
    maxRadiusTiles: 6,
    marks: 260,
    markEveryPx: 3,
    markFadeSeconds: 40,
  },
  picnic: { fromSpring: 0.7, from: 0.53, to: 0.72, toBeforeCampfire: 0.69, pace: 1.5 },
  daysOut: {
    enabled: true,
    // (Whoever has no tea at Hana's and no dinner at Old Tom's that day: see `teaHouse.callers` and
    // `farmhouse.dinners`, which take turns by even and odd days.)
    trips: [
      [
        { to: 'beach', who: ['mother', 'father'], during: [0.4, 0.61] },
        { to: 'meadow', who: ['lumberjack'], during: [0.49, 0.61] },
      ],
      [{ to: 'lookout', who: ['lumberjack', 'keeper'], during: [0.43, 0.61] }],
      [{ to: 'woods', who: ['lumberjack'], during: [0.49, 0.61] }],
      [
        { to: 'meadow', who: ['keeper'], during: [0.43, 0.61] },
        { to: 'woods', who: ['lumberjack'], during: [0.49, 0.61] },
      ],
    ],
    backForLunch: 0.525,
    backForEvening: 0.64,
    lastCall: 0.08,
    pace: 2,
    staySeconds: 11,
    giveUpSeconds: 45,
    lookoutWithinTiles: 14,
    woodsFromTiles: 20,
    woodsToTiles: 44,
    woodsFromMeadowMatters: 0.5,
    woodsFromDepth: 0.45,
    woodsReachTiles: 7,
    patches: 6,
    fewestPatches: 3,
    patchSpacingTiles: 3,
    beachFromTiles: 14,
    beachFromFireTiles: 7,
    swimWithinTiles: 5,
    swimMatters: 30,
    southMatters: 25,
    combStops: 5,
    combSpacingTiles: 3,
    combWithinTiles: 9,
    meadowFromTiles: 22,
    meadowToTiles: 52,
    meadowFarMatters: 0.6,
    meadowReachTiles: 5,
    meadowFewestTiles: 36,
    sheep: 4,
    sheepBedsApart: 1.9,
    minderStops: 3,
    parasols: [0.3, 0.8],
    unseenTiles: 17,
    swimTilesPerSecond: 0.9,
    paintSeconds: 50,
  },
  harvest: {
    hours: [0.505, 0.715],
    toBeforeCampfire: 0.69,
    lastCall: 0.04,
    withinTiles: 26,
    setUpSeconds: 7,
    clearBy: 0.03,
    pace: 2,
  },
  bakery: {
    open: [0.18, 0.93],
    workSeconds: { knead: 10, oven: 4, shelf: 5, counter: 11 },
    kneadPace: 2,
    bunSeconds: 40,
    glowByDay: 0.45,
    glowAtNight: 0.95,
    glowFlicker: 0.12,
  },
  inn: {
    open: [0.42, 0.1],
    lateFrom: 0.72,
    lateGuests: 3,
    music: [0.76, 0.07],
    homeAt: {
      baker: 0,
      rancher: 0.01,
      postman: 0.02,
      keeper: 0.03,
      lumberjack: 0.05,
      owl: 0.07,
      innkeeper: 0.1,
    },
    pace: 1.5,
    keeperPace: 2.1,
    workSeconds: { counter: 12, stir: 6, ladle: 1.8, serve: 0.7 },
    bowlSeconds: 45,
    againAfterSeconds: 40,
    playSeconds: 60,
    chatEverySeconds: { min: 4, max: 10 },
    chatSeconds: 2.4,
    glowByDay: 0.4,
    glowAtNight: 0.9,
    glowFlicker: 0.12,
    company: 2,
  },
  teaHouse: {
    open: [0.23, 0.87],
    keeperPace: 1.9,
    workSeconds: { counter: 11, stir: 6, ladle: 2.2, serve: 0.8 },
    bowlSeconds: 40,
    againAfterSeconds: 30,
    chatEverySeconds: { min: 5, max: 12 },
    chatSeconds: 2.4,
    callers: [
      [
        { role: 'grandmother', during: [0.445, 0.55] },
        { role: 'keeper', during: [0.45, 0.545] },
      ],
      [
        { role: 'owl', during: [0.49, 0.58] },
        { role: 'gardener', during: [0.48, 0.57] },
      ],
    ],
  },
  postOffice: {
    open: [0.22, 0.88],
    workSeconds: { sort: 9, pigeonholes: 5, parcels: 4, counter: 10 },
  },
  farmhouse: {
    open: [0.22, 0.94],
    keeperPace: 2.3,
    workSeconds: { counter: 8, stir: 5, ladle: 1.5, serve: 0.6 },
    bowlSeconds: 40,
    againAfterSeconds: 30,
    chatEverySeconds: { min: 4, max: 9 },
    chatSeconds: 2.4,
    dinners: [
      [
        { role: 'owl', during: [0.495, 0.612] },
        { role: 'gardener', during: [0.505, 0.615] },
      ],
      [
        { role: 'mother', during: [0.495, 0.615] },
        { role: 'father', during: [0.5, 0.61] },
        { role: 'grandmother', during: [0.505, 0.615] },
      ],
    ],
  },
  familyHouse: {
    // (While there is a light on: see `villageNight`.)
    open: [0.22, 0.935],
    workSeconds: { flowers: 10, table: 7, fire: 9, kid: 6, bench: 16, window: 7, visit: 20 },
    strumSeconds: 7,
  },
  gardenerHouse: {
    open: [0.22, 0.935],
    // prettier-ignore
    workSeconds: { seedlings: 12, jungle: 10, ferns: 7, table: 7, lanterns: 14, map: 8, brooms: 6, visit: 20 },
  },
  bramsCabin: {
    open: [0.22, 0.935],
    workSeconds: { carve: 16, stove: 8, logs: 6, table: 9, visit: 20 },
    blazeSeconds: 16,
  },
  cocoa: {
    hours: [0.42, 0.94],
    from: 0.7,
    until: 0.84,
    beforeCampfire: [0.6, 0.74],
    pace: 1.5,
    cupSeconds: 45,
  },
  benchBirds: {
    firstAfterSeconds: 5,
    everySeconds: 3,
    count: { min: 2, max: 3 },
    hopSeconds: { min: 1.2, max: 3.5 },
    seatChance: 0.25,
    seatSeconds: { min: 4, max: 8 },
    flySeconds: 1.3,
  },
  visitor: {
    everyBoats: 2,
    offsetBoats: 0,
    lookSeconds: { min: 11, max: 19 },
    giveUpSeconds: 40,
    evening: { arriveAt: 0.67, mooredAt: 0.7, leaveAt: 0.75, goneAt: 0.78 },
  },
  merchant: {
    sells: [0.42, 0.62],
    setUpSeconds: 12,
    pace: 1.6,
    reachTiles: 14,
    guests: [
      { role: 'keeper', from: 0.415 },
      { role: 'owl', from: 0.49 },
      { role: 'postman', from: 0.55 },
      { role: 'lumberjack', from: 0.5 },
      { role: 'gardener', from: 0.43 },
      { role: 'mother', from: 0.46 },
      { role: 'grandmother', from: 0.52 },
    ],
    lookSeconds: 14,
    giveUpSeconds: 30,
    lastCall: 0.025,
  },
  messages: { lettersPerSecond: 50 },
  quickTour: {
    enabled: true,
    followTiles: 1.6,
    guideFromTiles: 4,
    maxWalkTiles: 45,
    giveUpSeconds: 20,
    retrySeconds: 0.5,
  },
  memory: { saveEverySeconds: 5 },
  moments: { checkEverySeconds: 0.5, seeTiles: 10, apartSeconds: 120, noteSeconds: 4.5 },
  noticing: { newsDays: 1, momentOverSeconds: 20, sleptInUntil: 0.6, awayDays: 3 },
  newYear: {
    show: [0.79, 0.885],
    fireworkEverySeconds: 0.45,
    music: [0.7, 0.89],
    musicRangeTiles: 16,
  },
  lakeLanterns: {
    season: 'summer',
    hours: [0.74, 0.15],
    setting: [0.78, 0.885],
    everySeconds: 2.2,
    perVillager: 6,
    most: 22,
    reachTiles: 13,
    lowerSeconds: 0.9,
    driftSeconds: 40,
    burnSeconds: { min: 68, max: 86 },
    fadeSeconds: 3,
    glowOpacity: 0.95,
  },
  winterLights: { fromWinter: 0.6, fromDark: 0.25, twinkleSeconds: 0.7 },
  butterflies: {
    count: 4,
    minSpacingTiles: 8,
    hopRangeTiles: 4,
    flightSeconds: 7,
    restSeconds: 3.5,
    wanderPx: 14,
    heightPx: 10,
    flapFrameSeconds: 0.07,
  },
  fireflies: {
    swarms: 3,
    perSwarm: 4,
    minSpacingTiles: 6,
    driftPx: 18,
    minBlinkSeconds: 2.4,
    maxBlinkSeconds: 3.6,
  },
  studio: {
    searchRadiusTiles: 28,
    preferredDistanceTiles: 12,
    minDistanceTiles: 8,
    frontClearanceTiles: 2,
    clearedObjectCost: 1,
  },
  ledges: { noise: noise(0.08, 2), threshold: 0.35, minRunTiles: 2 },
  deadwood: { searchRadiusTiles: 2, minNearbyTrees: 2, stumpChance: 0.015, branchChance: 0.03 },
  decorations: {
    flowerPatchNoise: noise(0.09, 2),
    flowerPatchThreshold: 0.66,
    flowerPatchDensity: 0.35,
    scatteredFlowerChance: 0.01,
    flowerColorNoise: noise(0.06),
    grassTuftChance: 0.05,
  },
  loop: { stepsPerSecond: 60, maxStepsPerFrame: 5 },
  campfire: {
    minGapTiles: 4,
    maxSeaTiles: 3,
    choices: 3,
    seats: 13,
    litTimes: [0.68, 0.25],
    everyDays: 3,
    setOut: 0.66,
    homeFrom: 0.9,
    pace: 1.5,
    glowStrength: 1.5,
    glowFlicker: 0.08,
    sparks: 5,
    sparkSeconds: 1.6,
    sparkRisePx: 22,
  },
  boat: {
    everyDays: 2,
    offsetDays: 0,
    arriveAt: 0.26,
    mooredAt: 0.29,
    leaveAt: 0.4,
    goneAt: 0.43,
    meet: [0.235, 0.38],
    crateEvery: 0.012,
    cratesGoneAt: 0.62,
  },
  farm: { grainSeconds: 40, eggsPerMorning: 3, collectSeconds: 3, haySeconds: 48 },
  laundry: { hangOutAt: 0.23, takeInAt: 0.5, pieceSeconds: 1.2 },
  meteorShower: {
    everyDays: 4,
    offsetDays: 2,
    hours: [0.85, 0.2],
    skyEverySeconds: 1.5,
    waterEverySeconds: 6,
  },
  aurora: { everyDays: 2, offsetDays: 0, hours: [0.84, 0.2], fade: 0.03 },
  meadows: {
    noise: noise(0.11, 2),
    threshold: 0.52,
    lushOver: 0.16,
    leastTiles: 6,
    fromBuildings: 2,
    fromStructures: 1,
    perTile: { edge: 1, lush: 3 },
    swayPx: 2,
    brushPx: 11,
  },
  woodland: {
    crownTiles: 2,
    shade: { from: 1.1, to: 4.5 },
    plantsFrom: 0.3,
    grownOutOf100: 62,
    outOf100: { flowers: { edge: 34, deep: 10 }, mushrooms: { edge: 8, deep: 30 } },
    swayPx: 1,
    brushPx: 10,
  },
  glowingSea: { season: 'summer', seasonDays: [1, 2], hours: [0.84, 0.12], fade: 0.025 },
  stargazing: {
    minGapTiles: 6,
    choices: 3,
    climbTilesPerSecond: 3.4,
    lookSeconds: 1,
    fadeInSeconds: 1.8,
    fadeOutSeconds: 0.8,
    stars: 260,
    twinkleSeconds: 4,
    constellationSeconds: 12,
    shootingStarEverySeconds: 7,
    shootingStarSeconds: 0.9,
    clouds: 7,
    cloudCrossSeconds: 90,
    gulls: 5,
    rainDrops: 110,
  },
  lighthouse: {
    minGapTiles: 6,
    choices: 1,
    trailTiles: 26,
    openTimes: [0.71, 0.2],
    glowOpacity: 0.8,
    shipCrossSeconds: 150,
  },
  noticeBoard: { nearWellTiles: 6, readChance: 0.25, readSeconds: [4, 7], readBubbleSeconds: 2 },
  windmill: {
    homesGapTiles: 5,
    reachTiles: 24,
    farmCost: 6,
    heightWorth: 6,
    sailTurnsPerSecond: 0.12,
    grindSeconds: 12,
    cartHolds: 3,
  },
  orchard: {
    farmReachTiles: 9,
    farmCost: 2,
    appleSeconds: 40,
    beesPerHive: 4,
    beeRangeTiles: 7,
    beeTripSeconds: 14,
    beeRestSeconds: 3,
  },
  hotSpring: {
    minGapTiles: 6,
    choices: 3,
    steamPuffs: 6,
    steamSeconds: 5,
    steamRisePx: 14,
    steamDay: 0.35,
    steamMorning: 0.75,
    steamRain: 0.6,
    morning: [0.2, 0.36],
  },
  player: {
    walkSpeedTilesPerSecond: 4,
    runSpeedTilesPerSecond: 7.5,
    hitboxWidthPx: 10,
    hitboxHeightPx: 6,
    cornerSlidePx: 5,
    walkCyclePx: 40,
    runCyclePx: 60,
    breathCycleSeconds: 2.6,
    breathHoldSeconds: 1.5,
    blinkEverySeconds: 3.7,
    blinkSeconds: 0.14,
  },
  dayNight: {
    // One full day (dawn → day → dusk → night) in real seconds: 480 = 8 minutes.
    dayLengthSeconds: 480,
    startTime: 0.33,
    transitionSharpness: 2.5,
  },
  goldenHour: {
    from: 0.6,
    sunset: 0.78,
    gone: 0.815,
    moonlight: 0.86,
    stretch: 1,
    mostPx: 30,
  },
  doors: { fadeSeconds: 0.3 },
  interaction: { reachPx: 8, animalReachPx: 26 },
  villagers: {
    walkSpeedTilesPerSecond: 1.5,
    minRestSeconds: 5,
    maxRestSeconds: 14,
    giveUpSeconds: 1.5,
  },
  rainyDay: { shelterAt: 0.35, hurryFactor: 1.7, reactSeconds: 5, comeBackFor: 0.05 },
  social: {
    chatRangeTiles: 2,
    chatSeconds: 6,
    chatTurnSeconds: 1.5,
    gatherChatRangeTiles: 5,
    chatCooldownSeconds: 12,
    waveRangeTiles: 2.5,
    waveSeconds: 1.8,
    waveCooldownSeconds: 40,
    humMinSeconds: 8,
    humMaxSeconds: 20,
    humSeconds: 2.5,
    catchShare: 0.5,
    greetRangeTiles: 1.8,
    greetSeconds: 1.4,
    greetCooldownSeconds: 40,
    passingChatSeconds: 4.5,
  },
  friends: { withinTiles: 26, staySeconds: 26, restSeconds: 8, giveUpSeconds: 30, pace: 1.5 },
  overhearing: {
    hearTiles: 3.5,
    leaveTiles: 5,
    minSeconds: 2.4,
    baseSeconds: 1.2,
    perLetterSeconds: 0.045,
    quietSeconds: 10,
  },
  lakeLife: { fishJumpEverySeconds: 8, fishJumpSeconds: 0.9, fishJumpHeightPx: 12 },
  neighbours: {
    partyFrom: 0.645,
    stops: 4,
    apartTiles: 3,
    withinTiles: 28,
    workSeconds: 22,
    giveUpSeconds: 40,
    lakeWithinTiles: 45,
  },
  villagerDay: {
    // (The neighbours: by turns in the square all day, so it is never long without somebody. Over
    // midday they go home for something to eat and a rest, a few at a time.)
    mother: [
      [0.255, 'posy'],
      [0.32, 'shop'],
      [0.365, 'mingle'],
      [0.42, 'mind'],
      [0.48, 'home'],
      [0.56, 'wander'],
      [0.61, 'mind'],
      [0.66, 'gather'],
      [0.85, 'home'],
    ],
    father: [
      [0.245, 'mend'],
      [0.34, 'mingle'],
      [0.4, 'mend'],
      [0.485, 'home'],
      [0.56, 'mind'],
      [0.625, 'mend'],
      [0.67, 'gather'],
      [0.885, 'home'],
    ],
    grandmother: [
      [0.27, 'knit'],
      [0.35, 'mingle'],
      [0.38, 'ducks'],
      [0.51, 'home'],
      [0.6, 'knit'],
      [0.67, 'gather'],
      [0.83, 'home'],
    ],
    gardener: [
      [0.21, 'tend'],
      [0.35, 'mingle'],
      [0.41, 'tend'],
      [0.5, 'wander'],
      [0.545, 'home'],
      [0.635, 'tend'],
      [0.66, 'gather'],
      [0.895, 'home'],
    ],
    teaHost: [
      // (Behind her counter in the tea house, then out to the terrace for the afternoon's tea.)
      [0.23, 'brew'],
      [0.295, 'shop'],
      [0.35, 'mingle'],
      [0.4, 'brew'],
      [0.57, 'serve'],
      [0.73, 'gather'],
      [0.87, 'home'],
    ],
    baker: [
      // (In the bakery, before the sun is up and again in the afternoon; the stall in between.)
      [0.18, 'oven'],
      [0.25, 'bake'],
      [0.62, 'oven'],
      [0.68, 'gather'],
      [0.9, 'home'],
    ],
    keeper: [
      // (Market morning: to the well, a word with whoever is about, bread from the stall.)
      [0.22, 'sweep'],
      [0.285, 'water'],
      [0.345, 'mingle'],
      [0.385, 'shop'],
      [0.45, 'sweep'],
      [0.51, 'home'],
      [0.58, 'wander'],
      [0.68, 'gather'],
      [0.9, 'home'],
    ],
    owl: [
      [0.22, 'fish'],
      [0.43, 'shop'],
      [0.49, 'read'],
      [0.55, 'soak'],
      [0.72, 'owl'],
    ],
    // Old Tom: the hen house at dawn, feeding, water, eggs to the stall and the news of
    // the morning, the pasture (hay, milking), in to cook dinner, back to brush the llama, a look at the pasture,
    // the gathering, closing the hen house once the birds are in, home.
    rancher: [
      [0.22, 'coopOpen'],
      [0.25, 'feed'],
      [0.28, 'refill'],
      [0.3, 'eggs'],
      [0.325, 'eggRun'],
      [0.378, 'mingle'],
      [0.402, 'hay'],
      [0.472, 'milk'],
      [0.524, 'cook'],
      [0.612, 'brush'],
      [0.68, 'pastureCheck'],
      [0.698, 'gather'],
      [0.85, 'coopClose'],
      [0.88, 'home'],
    ],
    // The postman: sorts the letters, his round (the stall on it), a sandwich on the plaza bench, what is left of the
    // round and the post office letterbox, the gathering, home.
    postman: [
      [0.21, 'sort'],
      [0.235, 'deliver'],
      [0.57, 'lunch'],
      [0.62, 'mail'],
      [0.7, 'gather'],
      [0.88, 'home'],
    ],
    // The lumberjack: splits logs at his block, takes firewood to the bakery and stays for the
    // market, works on a fallen log at the forest's edge, stacks the woodpile, lunch on his stump, the
    // village, the gathering.
    lumberjack: [
      [0.22, 'chop'],
      [0.28, 'firewood'],
      [0.325, 'mingle'],
      [0.42, 'forest'],
      [0.495, 'stack'],
      [0.55, 'lunch'],
      [0.595, 'home'],
      [0.67, 'wander'],
      [0.7, 'gather'],
      [0.86, 'home'],
    ],
    // The visitor (on a visitor day; otherwise away): off the boat to see the sights, then back to
    // the shore to wait for the boat's evening run.
    visitor: [
      [0.3, 'visit'],
      [0.6, 'leave'],
    ],
    // The travelling merchant (on a merchant day; otherwise away): up to the village to put up the
    // stall, and back down with it all for the boat's evening run.
    merchant: [
      [0.315, 'trade'],
      [0.65, 'leave'],
    ],
    // The innkeeper never leaves the inn (their work in there: `inn.workSeconds`).
    innkeeper: [[0, 'wander']],
  },
  post: { paceFactor: 1.9, postSeconds: 3, waitSeconds: 8, giveUpSeconds: 45 },
  woodcutter: { paceFactor: 1.5 },
  market: { serveSeconds: 3, joinTiles: 3 },
  tea: { from: 0.62, to: 0.74, beforeCampfire: [0.57, 0.7], housePace: 1.6 },
  fishing: { biteAfterSeconds: [4, 10], biteWindowSeconds: 1.1, rainWaitFactor: 0.6 },
  shore: {
    findsPerDay: 5,
    spacingTiles: 6,
    seaReachTiles: 2,
    dockClearanceTiles: 3,
    glintEverySeconds: 2.6,
    glintSeconds: 0.45,
  },
  sleep: {
    sleepyFrom: 0.7,
    sleepyUntil: 0.22,
    wakeAt: 0.24,
    lateFrom: 0.04,
    sleepInUntil: 0.34,
    asleepSeconds: 1.6,
  },
  company: { firstAfterSeconds: 6, everySeconds: 45, nearTiles: 2.5 },
  festival: {
    everyDays: 3,
    offsetDays: 1,
    danceBeat: 0.00106,
    danceBeats: 24,
    restBeats: 10,
    decorated: [0.6, 0.93],
    fireworks: [0.79, 0.86],
    fireworkEverySeconds: 1.1,
    sparklerUntil: 0.8,
    music: [0.68, 0.88],
    musicRangeTiles: 16,
  },
  weather: {
    rollEverySeconds: 10,
    startChance: 0.08,
    stopChance: 0.15,
    rainingOnArrival: 0.25,
    fadeSeconds: 10,
    rainTint: [0.625, 0.715, 0.78],
    dropDensity: 0.55,
    maxDrops: 600,
    lakeRings: 15,
    fallSpeedPx: 210,
    windPx: 45,
  },
  mist: {
    patches: 7,
    appears: 0.17,
    thickFrom: 0.22,
    thickUntil: 0.29,
    gone: 0.4,
    maxOpacity: 0.6,
    driftPx: 2.5,
  },
  lanterns: { first: 0.5, last: 0.95 },
  lamplight: {
    strength: 1,
    lampPx: 78,
    pathLanternPx: 42,
    windowsPx: 30,
    campfirePx: 112,
    handLanternPx: 40,
    festivalPx: 46,
  },
  pathLanterns: { spacing: 3, fromLamps: 2 },
  villageNight: {
    // (Everybody is home by about 0.95, and up for a little while after that.)
    lightsOutFrom: 0.935,
    lightsOutTo: 0.985,
    wakeAt: 0.22,
    stallOpens: 0.29,
    stallCloses: 0.8,
    breakfast: [0.26, 0.34],
    dinner: [0.72, 0.8],
  },
  homeLife: {
    reachTiles: 1.1,
    ajarSeconds: 0.12,
    throughSeconds: 0.5,
    shadowPace: 11,
    shadowStays: [2, 6],
  },
  waterLights: {
    stars: 60,
    lakeStars: 16,
    glints: 24,
    seaGlints: 120,
    seaGlintReachTiles: 8,
    day: [0.3, 0.72],
    night: [0.83, 0.2],
    dawn: [0.21, 0.3],
    dusk: [0.72, 0.81],
    twinkleSeconds: 3,
    shootingStarEverySeconds: 50,
    shootingStarSeconds: 1.2,
  },
  afterRain: {
    villagePuddles: 4,
    fieldPuddles: 2,
    drySeconds: 40,
  },
  breeze: { swayPx: 3, base: 0.7, rainBoost: 0.5, nightCalm: 0.5, leaves: 10, leafSpeedPx: 20 },
  blossomFall: { perTree: 2, seconds: 5 },
  clouds: { count: 5, speedPx: 4 },
  tour: { enabled: true, idleSeconds: 60, speedPx: 14, holdSeconds: 7, returnSeconds: 2.5 },
  ambience: {
    volume: 0.5,
    layerVolumes: {
      waves: 0.5,
      birds: 0.35,
      crickets: 0.16,
      rain: 0.2,
      fire: 0.5,
      chimes: 0.22,
      chatter: 0.1,
      steps: 0.3,
      bell: 0.28,
      guitar: 0.3,
      spring: 0.3,
      rooster: 0.3,
      kettle: 0.3,
      axe: 0.25,
      owl: 0.3,
      frogs: 0.2,
      brook: 0.25,
    },
    guitar: { nearTiles: 3, farTiles: 14 },
    spring: { nearTiles: 2, farTiles: 9 },
    brook: { nearTiles: 1, farTiles: 6 },
    campfire: { nearTiles: 2, farTiles: 10 },
    rooster: { nearTiles: 4, farTiles: 30 },
    axe: { nearTiles: 3, farTiles: 20 },
    owl: { nearTiles: 3, farTiles: 18 },
    frogs: { nearTiles: 2, farTiles: 12 },
    village: { nearTiles: 1, farTiles: 14 },
    bellTimes: [0.5, 0.75],
    waves: { nearTiles: 2, farTiles: 16, floor: 0.06 },
    indoorDamping: 0.3,
    fireNearTiles: 3,
    sampleMs: 250,
  },
  seasons: {
    lengthDays: 3,
    blendDays: 1,
    followCalendar: true,
    start: 'summer',
    snowFallFactor: 0.22,
    snowDriftFactor: 0.5,
    snowHush: 0.15,
    petalsFactor: 1.5,
    autumnLeavesFactor: 2,
    winterLight: [0.93, 0.965, 1],
  },
  tunes: { dawn: [0.2, 0.3], night: [0.86, 0.2], crossfadeSeconds: 4 },
  music: {
    volume: 0.55,
    fadeSeconds: 0.4,
    fadeInSeconds: 3,
    mellowLowpassHz: 1300,
    mellowVolume: 0.7,
    mellowSeconds: 2.5,
  },
  touch: {
    controls: true,
    deadZonePx: 10,
    reachPx: 40,
    runFrom: 0.85,
    tapSlackPx: 12,
    waitTiles: 4,
  },
  pointer: { clickToWalk: false },
  comingUp: { enabled: true, nearTiles: 8, evening: [0.68, 0.88] },
  debug: {
    fpsSmoothingSharpness: 3,
    overlayRefreshMs: 250,
    showClock: true,
    fpsOnly: true,
    alwaysShowFps: false,
  },
  render: {
    targetTilesAcross: 20,
    minTilesTall: 11,
    defaultZoomSteps: -3,
    touchTargetTilesAcross: 18,
    touchDefaultZoomSteps: 0,
    zoomEnabled: false,
    minPixelScale: 1,
    maxPixelScale: 12,
    waterFrameSeconds: 0.5,
    flowerFrameSeconds: 0.6,
    fireFrameSeconds: 0.14,
    brook: { flowPxPerSecond: 15 },
    smokePuffSeconds: 3.6,
    grassPatches: {
      noise: noise(0.07, 2),
      threshold: 0.56,
      shade: [0.88, 0.94, 0.96],
      sunny: 0.4,
      sun: [1.07, 1.035, 0.96],
      ditherSpread: 0.14,
    },
    forestFloor: {
      mossy: 0.24,
      dark: 0.68,
      mossShade: [0.74, 0.84, 0.82],
      darkShade: [0.56, 0.7, 0.74],
      sunSpots: { gapPx: 22, sizePx: { min: 3, max: 7 }, light: [1.1, 1.07, 0.9], swaySeconds: 14 },
    },
    stoneLanes: { village: 0.94, fadeTiles: 5, doorstepTiles: 4 },
    lake: {
      deepensTiles: 2.3,
      shoreTiles: 0.56,
      mirror: {
        reachTiles: 3.5,
        beachShare: 0.88,
        strength: 0.78,
        everySeconds: 1 / 40,
        clouds: 0.3,
        sunset: 0.72,
      },
    },
    sea: {
      deepensTiles: 6,
      waveGapTiles: 2.2,
      waveSeconds: 9,
      swellGapTiles: 5,
      swellSeconds: 16,
      calmPace: 0.4,
    },
    cameraFollowSharpness: 8,
  },
  validation: { minLandShare: 0.2, maxLandShare: 0.65, minReachableShare: 0.3 },
};
