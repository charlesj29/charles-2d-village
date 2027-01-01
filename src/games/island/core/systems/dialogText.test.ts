import { describe, expect, it } from 'vitest';
import { arrowToken } from './compass';
import { keyWords, lettersIn, tellTheWay, textPieces } from './dialogText';

describe('message text', () => {
  it('splits into words, key words and arrows', () => {
    expect(textPieces(`${arrowToken('west')} The lake, *over there*.`)).toEqual([
      { kind: 'arrow', heading: 'west' },
      { kind: 'text', text: ' The lake, ', isKey: false },
      { kind: 'text', text: 'over there', isKey: true },
      { kind: 'text', text: '.', isKey: false },
    ]);
  });

  it('counts only the letters you see, and an arrow as one', () => {
    expect(lettersIn(keyWords('ab'))).toBe(2);
    expect(lettersIn(`${arrowToken('north-east')} ab`)).toBe(4);
    expect(lettersIn('')).toBe(0);
  });

  it('colours the way to the workspace with the words round it', () => {
    expect(tellTheWay('It is the log lodge {studio} of here.', 'south')).toBe(
      'It is the *log lodge south of here*.',
    );
    expect(tellTheWay('Head {studio}.', 'north')).toBe('Head *north*.');
  });
});
