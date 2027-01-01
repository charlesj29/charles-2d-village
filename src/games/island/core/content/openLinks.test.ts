import { describe, expect, it } from 'vitest';
import { parseOpenLink } from './openLinks';
import { PORTFOLIO } from './portfolio';

describe('links that open the portfolio at once', () => {
  it('every part of the portfolio, the Résumé and the quick tour', () => {
    for (const id of [...Object.keys(PORTFOLIO), 'resume', 'tour']) {
      expect(parseOpenLink(id), id).toBe(id);
    }
    expect(parseOpenLink(' Projects ')).toBe('projects');
  });

  it('anything else just opens the island', () => {
    for (const text of [null, '', 'nothing', 'toString', '__proto__']) {
      expect(parseOpenLink(text)).toBeNull();
    }
  });
});
