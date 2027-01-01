/**
 * May sound start now? Browsers allow it once the visitor has clicked, tapped or pressed a key, but
 * Escape doesn't count: started on that, the sound would be refused and never come. (Browsers that
 * can't tell: yes, as before.)
 */
export const soundAllowed = (): boolean =>
  (navigator as Partial<Navigator>).userActivation?.hasBeenActive ?? true;
