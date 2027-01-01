/** Whether this browser can draw with WebGL 2, which Three.js needs (some office computers can't). */
export function canDrawWebGl(): boolean {
  try {
    const context = document.createElement('canvas').getContext('webgl2');
    // (Given back at once: a page may only hold a few.)
    context?.getExtension('WEBGL_lose_context')?.loseContext();
    return context !== null;
  } catch {
    return false;
  }
}
