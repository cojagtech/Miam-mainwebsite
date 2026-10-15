// In-memory store for pending one-time codes, keyed by "<purpose>:<email>".
// Codes live only a few minutes, so losing them on restart is fine (the user just requests
// a new one). If the backend ever runs as more than one process, swap this for a shared
// store (file or Redis) behind the same get/set/delete interface.

const entries = new Map();

function isExpired(entry) {
  return entry.expiresAt <= Date.now();
}

export const otpProvider = {
  get(key) {
    const entry = entries.get(key);
    if (!entry) return null;
    if (isExpired(entry)) {
      entries.delete(key);
      return null;
    }
    return entry;
  },

  set(key, entry) {
    entries.set(key, entry);
  },

  delete(key) {
    entries.delete(key);
  },
};

setInterval(() => {
  for (const [key, entry] of entries) if (isExpired(entry)) entries.delete(key);
}, 60_000).unref();
