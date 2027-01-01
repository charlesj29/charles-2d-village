// What comes up on the line, drawn letter by letter (`paintFish` colours them and lays a soft outline
// round each): side on, the head to the left, plump and glossy, each with its own shape.
//   D back, b body, l lit, h sheen, y belly, Y belly shaded, f fin, F fin shaded, m marks, p cheek,
//   k eye, e a red eye, w its glint.
import type { FishId } from '../core/content/fish';

interface CatchPicture {
  readonly rows: readonly string[];
  /** Whiskers (px), thin and dark, over the outline. */
  readonly whiskers?: readonly (readonly [x: number, y: number])[];
  /** Glints in the air round it. */
  readonly sparkles?: readonly (readonly [x: number, y: number])[];
}

// prettier-ignore
export const CATCH_PICTURES: Readonly<Record<FishId, CatchPicture>> = {
  // High-shouldered and striped, a spiky sail on its back.
  perch: {
    rows: [
      '......f.f.f.......',
      '.....ffFfFfF......',
      '....DmDDmDDmD....f',
      '..DllmhhmlbmbD..ff',
      '.lwkbmlbmbbmbbDfF.',
      '.lkkpmbbmbbmbbbfF.',
      '..yyybybbybbbD.fF.',
      '....yyyyyyYY....ff',
      '.....fF...fF......',
    ],
  },
  // Silver and slim, with red fins and red eyes.
  roach: {
    rows: [
      '..................',
      '.......ffF........',
      '.....DDDDDD.....f.',
      '...DlhhhhllbD..ff.',
      '..lwklblblbbbDfF..',
      '..leepblblblbbfF..',
      '...yyyybybybD..ff.',
      '.....yyyyYY.....f.',
      '......fF.fF.......',
    ],
  },
  // Deep and round, big scales all over.
  carp: {
    rows: [
      '......ffFfF.......',
      '....DDDDDDDFfF....',
      '..DllhhhllbbDD...f',
      '.Dlwkllmlmbmbb..ff',
      '.llkkpmlmbmbmbDfF.',
      '.byyblmbmbmbbbbfF.',
      '..FyyybybybbbD..ff',
      '...fFyyyyyYYY....f',
      '......fF..fF......',
    ],
    whiskers: [[1, 8]],
  },
  // Sleek and speckled, a rosy stripe down its side.
  trout: {
    rows: [
      '..................',
      '.......ffF........',
      '....DDDDDDDDD.F..f',
      '..DlmhhmhlmbmbD.ff',
      '.lwklmblbmblbmbfF.',
      '.lkkpppppppppppfF.',
      '..yyybmybbmbbD..ff',
      '....yyyyyyYY.....f',
      '.....fF....F......',
    ],
  },
  // Long, flat-nosed, its back fin far down by the tail.
  pike: {
    rows: [
      '..................',
      '..........ffF.....',
      '.....DDDDDDDfF...f',
      '...DllmhhmllmbD.ff',
      '.DllwkblmbbmbbbfF.',
      'llllkkmbbmbbmbbfF.',
      '.yyyyybmybbmbbD.ff',
      '...yyyyyyyyYY....f',
      '......fF..fF......',
    ],
  },
  // A fat ribbon of an eel, its tail curling up.
  eel: {
    rows: [
      '..................',
      '..DDDD............',
      '.DhhllD....DDD....',
      '.lwkbblD..DlhlDD..',
      '.lkkpbblDDlbbbblD.',
      '..yyybbblbbyYbbblD',
      '....yybbbbyY..yybD',
      '......yyyY......YD',
      '..................',
    ],
  },
  // All head and grin, with long whiskers.
  catfish: {
    rows: [
      '..................',
      '........fF........',
      '...DDDDDDfDDD....f',
      '.DlhhhhllbbbbD.ff.',
      '.lwkblllbbbbbbbfF.',
      'llkkpbblbbbbbbDfF.',
      'byyyybbbbbbbbD.ff.',
      '.yyyyyyyyyYY.....f',
      '....fF....fF......',
    ],
    whiskers: [[1, 9], [0, 10], [4, 9], [3, 10]],
  },
  // Blue-green above, a glowing orange belly and pale-edged fins.
  char: {
    rows: [
      '..................',
      '.......ffF........',
      '....DDDDDDDDD.F..f',
      '..DlhmhhmhlmbbD.ff',
      '.lwkllmblbmbbmbfF.',
      '.lkkpbbmbbbmbbbfF.',
      '..yyyyybybybbD..ff',
      '....yyyyyyYY.....f',
      '.....wf...wf......',
    ],
  },
  // Long and mottled, a fin along its back half and one whisker on its chin.
  burbot: {
    rows: [
      '..................',
      '......F..fFfFf....',
      '...DDDDDDfFfFfF...',
      '.DllhhlmlbmbmbD.ff',
      '.lwkbmmlbbmmbbbfFf',
      '.lkkpbmbbmmbbmDfFf',
      '..yyybbybbybbD..ff',
      '....yyyyyyyFfF....',
      '.....fF...........',
    ],
    whiskers: [[3, 8], [2, 9], [2, 10]],
  },
  // The one they tell stories about.
  goldenCarp: {
    rows: [
      '......ffFfF.......',
      '....DlllllDFfF...f',
      '..DlhhhhhllbDD..ff',
      '.Dlwkhlmlmbmbb.ffF',
      '.hlkkpmlmlmbmbDfF.',
      '.lyyylmlmbmlbbbfFf',
      '..FyyylylybbbD..ff',
      '...fFyyyyyYYY....f',
      '......fF..fF......',
    ],
    whiskers: [[1, 8]],
    sparkles: [[1, 1], [0, 1], [2, 1], [1, 0], [1, 2], [16, 1], [14, 10]],
  },
  // An old boot, its laces undone and weed hanging out of it.
  boot: {
    rows: [
      '.......fDDDDDf....',
      '.......FlhlbbF....',
      '.......flwbwbD....',
      '........lbwbbD....',
      '........lwbwbD....',
      '...DDlllbbwbbD....',
      '..lhhllbwbbbbD....',
      '..llbbbbbbbbbD....',
      '..mmmmmmmmDmmm....',
    ],
  },
};
