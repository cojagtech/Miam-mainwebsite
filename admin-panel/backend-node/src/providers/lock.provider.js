// Per-file lock: saves and restores of the same component file run one after another.
// (Single process only; a multi-process deployment would need a database advisory lock.)

const tails = new Map(); // key -> promise that settles when the last queued task is done

export const fileLock = {
  async withLock(filePath, task) {
    const key = filePath.toLowerCase();
    const previous = tails.get(key) ?? Promise.resolve();

    let release;
    const current = new Promise((resolve) => {
      release = resolve;
    });
    const tail = previous.then(() => current);
    tails.set(key, tail);

    await previous;
    try {
      return await task();
    } finally {
      release();
      // Nobody queued behind us: forget the key so the map doesn't grow.
      if (tails.get(key) === tail) tails.delete(key);
    }
  },
};
