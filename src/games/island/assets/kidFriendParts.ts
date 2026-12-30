// The kid's friend, in the kid's own style and frames (`paintKid.ts`): short dark hair standing up a
// little, a striped teal shirt, brown shorts, bare legs and blue shoes. In winter a green coat, long
// trousers, an orange hat and a cream scarf.
//   h/H hair/shade  s/S skin/shade  p cheeks  d/l shirt and its stripes  b shorts  g legs  k shoes
import { PLAYER_PALETTE } from './playerPixels';
import type { KidLook } from './paintKid';

// prettier-ignore
export const FRIEND_LOOK: KidLook = {
  heads: {
    front: [
      '....ohoohoo...',
      '...ohhhhhho...',
      '..ohhHhhhhho..',
      '..ohhhhhhHho..',
      '..ohhshhshho..',
      '..ohssssssho..',
      '..ossossosso..',
      '..ospsssspso..',
      '...osssSsso...',
      '...oooSSooo...',
    ],
    back: [
      '...oohoohoo...',
      '...ohhhhhho...',
      '..ohhHhhhhho..',
      '..ohhhhhhHho..',
      '..ohhhhhhhho..',
      '..ohHhhhhhho..',
      '..ohhhhhhHho..',
      '..oshhhhhhso..',
      '...osHHHHso...',
      '...oooSSooo...',
    ],
    side: [
      '....ohoohoo...',
      '...ohhhhhho...',
      '..ohhhhHhhho..',
      '..ohhhhhhhho..',
      '..osshhhhhho..',
      '..ossssHhhho..',
      '..osossShhho..',
      '..opssssshho..',
      '...osSssso....',
      '....ooSSoo....',
    ],
  },
  bodies: {
    front: {
      down: ['....dddddd....', '...slllllls...', '...sdddddds...', '...slllllls...', '....bbbbbb....'],
      up: ['....dddddd....', '....llllll....', '....dddddd....', '....llllll....', '....bbbbbb....'],
    },
    back: {
      down: ['....dddddd....', '...slllllls...', '...sdddddds...', '...slllllls...', '....bbbbbb....'],
      up: ['....dddddd....', '....llllll....', '....dddddd....', '....llllll....', '....bbbbbb....'],
    },
    side: {
      down: ['....dddddd....', '....llssll....', '....ddssdd....', '....llssll....', '....bbbbbb....'],
      up: ['....dddddd....', '....llllll....', '....dddddd....', '....llllll....', '....bbbbbb....'],
    },
  },
  legs: {
    front: {
      stand: ['....bb..bb....', '....gg..gg....', '....kk..kk....'],
      walk0: ['....bb..bb....', '....kk..gg....', '........kk....'],
      walk1: ['....bb..bb....', '....gg..kk....', '....kk........'],
    },
    side: {
      stand: ['.....bbbb.....', '.....gggg.....', '....kkkkk.....'],
      walk0: ['.....bb.bb....', '....gg...gg...', '...kk....kk...'],
      walk1: ['......bbb.....', '......gg......', '.....kkk......'],
    },
  },
  colours: {
    o: PLAYER_PALETTE.o ?? '#3a2416',
    s: '#eeb48a',
    S: '#c98a62',
    g: '#eeb48a',
    h: '#4a3a44',
    H: '#33262f',
    p: '#ea9080',
    d: '#3f9a94',
    l: '#eef0dc',
    b: '#8a6238',
    k: '#3f5f9c',
  },
  winter: {
    d: '#4c8a4c',
    l: '#417a44',
    b: '#5e4636',
    g: '#5e4636',
    k: '#6a4028',
    E: '#e08a3c',
    e: '#b4662a',
    M: '#e08a3c',
    m: '#b4662a',
    u: '#fbfbf4',
    U: '#d0d4dc',
    f: '#f0e6cc',
    F: '#c8b890',
  },
};
