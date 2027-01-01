// Some pictures of the island take a while to work out (the ground's outlines, the brook, the lake's
// depths) and come out the same every time. Going through a door takes the island's scene down and
// puts it up again, so they are kept with the world they belong to.

/** `work`, done once for each world (forgotten with the world). Never change what it returns. */
export function perWorld<W extends object, T>(work: (world: W) => T): (world: W) => T {
  const done = new WeakMap<W, { readonly result: T }>();
  return (world) => {
    const kept = done.get(world);
    if (kept) return kept.result;
    const result = work(world);
    done.set(world, { result });
    return result;
  };
}
