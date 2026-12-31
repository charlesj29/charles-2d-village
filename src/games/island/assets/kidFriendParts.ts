// The kid's friend, in the kid's own style and frames (`paintKid.ts`): short dark hair standing up a
// little, a striped teal shirt, brown shorts, bare legs and blue shoes. In winter a green coat, long
// trousers, an orange hat and a cream scarf.
//   j/h/H hair light/hair/shade  s/S skin/shade  X/i eyes  p cheeks  d/D shirt  l/L its stripes
//   b/B shorts  g legs  k shoes
import type { KidLook } from './paintKid';

// prettier-ignore
export const FRIEND_LOOK: KidLook = {
  heads: {
    front: [
      '....ohoohoo...',
      '...ohjjhhHo...',
      '..ohjhhhhhHo..',
      '..ohjhhhhhHo..',
      '..ohhshhshHo..',
      '..oHssssssHo..',
      '..ossXssXsso..',
      '..ospissipso..',
      '...osssSSso...',
      '...oooSSooo...',
    ],
    back: [
      '...oohoohoo...',
      '...ohjjhhHo...',
      '..ohjhhhhhHo..',
      '..ohjhhhhhHo..',
      '..ohhhhhhhHo..',
      '..ohhhHhhhHo..',
      '..ohhhhhhhHo..',
      '..oshhhhhHso..',
      '...osHHHHso...',
      '...oooSSooo...',
    ],
    side: [
      '....ohoohoo...',
      '...ohjjhhHo...',
      '..ohhjhhhhHo..',
      '..ohhhhhhhHo..',
      '..osshhhhhHo..',
      '..ossssHhhHo..',
      '..osXssShhHo..',
      '..osipsssHso..',
      '...osSssso....',
      '....ooSSoo....',
    ],
  },
  bodies: {
    front: {
      down: ['....ddddDD....', '...slllllLs...', '...sddddDDs...', '...SlllllLS...', '....bbbbbB....'],
      up: ['....ddddDD....', '....lllllL....', '....ddddDD....', '....lllllL....', '....bbbbbB....'],
    },
    back: {
      down: ['....ddddDD....', '...slllllLs...', '...sddddDDs...', '...SlllllLS...', '....bbbbbB....'],
      up: ['....ddddDD....', '....lllllL....', '....ddddDD....', '....lllllL....', '....bbbbbB....'],
    },
    side: {
      down: ['....ddddDD....', '....llsslL....', '....ddssDD....', '....llSSlL....', '....bbbbbB....'],
      up: ['....ddddDD....', '....lllllL....', '....ddddDD....', '....lllllL....', '....bbbbbB....'],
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
    s: '#eeb48a',
    S: '#c98a62',
    g: '#eeb48a',
    j: '#6e5864',
    h: '#4c3b46',
    H: '#33262f',
    p: '#e98c76',
    d: '#43a69e',
    D: '#2f7f7a',
    l: '#f4f3e4',
    L: '#cfd3c8',
    b: '#93693e',
    B: '#6e4c2a',
    k: '#4468ac',
  },
  winter: {
    d: '#58985a',
    D: '#3a7040',
    l: '#4c8a4c',
    L: '#3a7040',
    b: '#6a5040',
    B: '#4e3a2e',
    g: '#5e4636',
    k: '#6a4028',
    E: '#e89442',
    e: '#b86a2c',
    M: '#e89442',
    m: '#b86a2c',
    u: '#fbfbf4',
    U: '#d0d4dc',
    f: '#f4ead0',
    F: '#c8b890',
  },
};
