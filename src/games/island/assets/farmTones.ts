// The colours of Old Tom's kitchen that the other rooms don't have: barn blue, enamel, and his vegetables.
import { hexToRgba } from '@/shared/render/pixelCanvas';
import type { Ramp } from './palette';

const tones = (
  outline: string,
  dark: string,
  base: string,
  light: string,
  highlight: string,
): Ramp => ({
  outline: hexToRgba(outline),
  dark: hexToRgba(dark),
  base: hexToRgba(base),
  light: hexToRgba(light),
  highlight: hexToRgba(highlight),
});

export const FARM = {
  blue: tones('#223a4c', '#34566e', '#4c7690', '#6c98ae', '#9cc2d0'),
  enamel: tones('#5a6a72', '#a9b6b8', '#dfe6e0', '#f4f6ee', '#ffffff'),
  carrot: tones('#7a3410', '#c05a1c', '#e8822c', '#f6a248', '#ffc67a'),
  onion: tones('#6a3a1c', '#a8642c', '#d0924a', '#e6b46c', '#f8dca4'),
  tomato: tones('#5c1a1a', '#96302c', '#c4483c', '#dc6a54', '#f29a80'),
  egg: tones('#8a6a50', '#c8a080', '#e8ccac', '#f6e2c8', '#fff6e8'),
  feather: tones('#4a2412', '#84441e', '#b0652e', '#cc8846', '#e6b070'),
  straw: tones('#7a5a20', '#b08a34', '#d8b450', '#ecd078', '#faecaa'),
} as const;
