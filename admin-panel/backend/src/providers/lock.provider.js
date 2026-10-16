// admin-panel/backend/src/providers/lock.provider.js
// Per-file mutex lock to prevent concurrent save operations on the same component file.

const locks = new Map();

export const fileLock = {
  /**
   * Acquires an exclusive lock on a file path.
   * Returns a release function that MUST be called when done (in a finally block).
   * @param {string} filePath - normalized file path key
   * @param {number} timeoutMs - maximum wait time before rejecting
   * @returns {Promise<() => void>}
   */
  async acquire(filePath, timeoutMs = 10000) {
    const key = filePath.toLowerCase();

    const previousLock = locks.get(key) || Promise.resolve();

    let release;
    const currentLock = new Promise((resolve) => {
      release = resolve;
    });

    // Update map with chain
    const acquirePromise = previousLock.then(() => release);
    locks.set(key, previousLock.then(() => currentLock));

    // Handle timeout so requests don't hang indefinitely
    let timer;
    const timeoutPromise = new Promise((_, reject) => {
      timer = setTimeout(() => {
        reject(new Error(`Timeout waiting for file lock on ${filePath}`));
      }, timeoutMs);
    });

    try {
      const lockRelease = await Promise.race([acquirePromise, timeoutPromise]);
      clearTimeout(timer);

      return () => {
        lockRelease();
        if (locks.get(key) === currentLock) {
          locks.delete(key);
        }
      };
    } catch (err) {
      clearTimeout(timer);
      release();
      throw err;
    }
  },

  /**
   * Executes a function while holding an exclusive lock on the file.
   * Automatically releases the lock when the function finishes or throws.
   */
  async withLock(filePath, fn, timeoutMs = 10000) {
    const release = await this.acquire(filePath, timeoutMs);
    try {
      return await fn();
    } finally {
      release();
    }
  },
};
