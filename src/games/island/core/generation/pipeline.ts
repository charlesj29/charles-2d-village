import type { IslandConfig } from '../config';
import { createInitialContext, type GenerationContext, type GenerationStep } from './context';
import { addCampfireSeats } from './steps/addCampfireSeats';
import { assignTerrain } from './steps/assignTerrain';
import { carveLake } from './steps/carveLake';
import { chooseSpawn } from './steps/chooseSpawn';
import { hangLaundry } from './steps/hangLaundry';
import { buildChickenCoop } from './steps/buildChickenCoop';
import { carveStream } from './steps/carveStream';
import { decorateCabin } from './steps/decorateCabin';
import { dressGardens } from './steps/dressGardens';
import { layDoorPaths } from './steps/layDoorPaths';
import { layPaths } from './steps/layPaths';
import { layVillageSquare } from './steps/layVillageSquare';
import { placeCabin } from './steps/placeCabin';
import { placeCampfire } from './steps/placeCampfire';
import { placeDock } from './steps/placeDock';
import { placeFlowerArch } from './steps/placeFlowerArch';
import { placeHotSpring } from './steps/placeHotSpring';
import { placeLighthouse } from './steps/placeLighthouse';
import { placeLedges } from './steps/placeLedges';
import { placeNoticeBoard } from './steps/placeNoticeBoard';
import { placePasture } from './steps/placePasture';
import { placeStargazing } from './steps/placeStargazing';
import { placePostOffice } from './steps/placePostOffice';
import { placeWindmill } from './steps/placeWindmill';
import { placeTeaHouse } from './steps/placeTeaHouse';
import { placeWoodcutter } from './steps/placeWoodcutter';
import { placeCampfireStump } from './steps/placeCampfireStump';
import { placeInn } from './steps/placeInn';
import { placeSignposts } from './steps/placeSignposts';
import { placeStudio } from './steps/placeStudio';
import { placeVillage } from './steps/placeVillage';
import { plantBlossomLane } from './steps/plantBlossomLane';
import { plantOrchard } from './steps/plantOrchard';
import { scatterDeadwood } from './steps/scatterDeadwood';
import { scatterFlowers } from './steps/scatterFlowers';
import { scatterRocks } from './steps/scatterRocks';
import { scatterTrees } from './steps/scatterTrees';
import { shapeIsland } from './steps/shapeIsland';

/**
 * Order matters: each step builds on the previous ones (paths are laid before
 * rocks and trees so those keep trails clear; ledges come after the trees so adding
 * them doesn't reshuffle the forests). Validation runs after the last step.
 */
export const GENERATION_STEPS: readonly GenerationStep[] = [
  shapeIsland,
  assignTerrain,
  carveLake,
  placeCabin,
  placeDock,
  layPaths,
  decorateCabin,
  scatterRocks,
  scatterTrees,
  placeLedges,
  placeVillage,
  placeStudio,
  placeSignposts,
  scatterDeadwood,
  scatterFlowers,
  hangLaundry,
  buildChickenCoop,
  placePasture,
  placeHotSpring,
  placeCampfire,
  placeStargazing,
  placePostOffice,
  placeWoodcutter,
  placeCampfireStump,
  carveStream,
  placeLighthouse,
  placeNoticeBoard,
  placeWindmill,
  placeTeaHouse,
  placeFlowerArch,
  layVillageSquare,
  plantBlossomLane,
  plantOrchard,
  placeInn,
  layDoorPaths,
  dressGardens,
  addCampfireSeats,
  chooseSpawn,
];

export function runGenerationPipeline(seed: number, config: IslandConfig): GenerationContext {
  return GENERATION_STEPS.reduce(
    (context, step) => step(context),
    createInitialContext(seed, config),
  );
}
