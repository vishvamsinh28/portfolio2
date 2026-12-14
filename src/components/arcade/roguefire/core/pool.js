/**
 * Fixed-size object pools. Bullets, grenades, pickups and particles are
 * born and die hundreds of times a second; recycling them keeps the
 * garbage collector — and therefore the frame time — quiet. Items carry
 * an `active` flag; iterate with forEach or the raw `items` array.
 */

export function createPool(size, factory, reset) {
  const items = new Array(size);
  for (let i = 0; i < size; i += 1) {
    items[i] = factory();
    items[i].active = false;
    items[i].pi = i;
  }
  let cursor = 0;
  let live = 0;
  return {
    items,
    size,
    get live() {
      return live;
    },
    /** Take a free item, or recycle the oldest live one when full. */
    take() {
      for (let n = 0; n < size; n += 1) {
        const it = items[cursor];
        cursor = (cursor + 1) % size;
        if (!it.active) {
          it.active = true;
          live += 1;
          reset?.(it);
          return it;
        }
      }
      const it = items[cursor];
      cursor = (cursor + 1) % size;
      reset?.(it);
      it.active = true;
      return it;
    },
    release(it) {
      if (it.active) {
        it.active = false;
        live -= 1;
      }
    },
    /** Mark a specific slot live (mirroring a remote pool). */
    activate(it) {
      if (!it.active) {
        it.active = true;
        live += 1;
      }
    },
    clear() {
      for (const it of items) it.active = false;
      live = 0;
      cursor = 0;
    },
    forEach(fn) {
      for (let i = 0; i < size; i += 1) if (items[i].active) fn(items[i]);
    },
  };
}
