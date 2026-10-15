// A small JSON-file store used in place of a database.
// Writes are serialised with a mutex and done atomically (write temp file, then rename),
// so a crash mid-write never leaves a half-written file behind.

import fs from "node:fs/promises";
import path from "node:path";
import { Mutex } from "async-mutex";

export function createJsonStore(filePath, defaultValue) {
  const mutex = new Mutex();

  async function readRaw() {
    try {
      return JSON.parse(await fs.readFile(filePath, "utf8"));
    } catch (err) {
      if (err.code === "ENOENT") return structuredClone(defaultValue);
      throw err;
    }
  }

  async function writeRaw(data) {
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    const tmp = `${filePath}.${process.pid}.tmp`;
    await fs.writeFile(tmp, `${JSON.stringify(data, null, 2)}\n`, "utf8");
    await fs.rename(tmp, filePath);
  }

  return {
    read: () => readRaw(),

    // `mutate` receives the current data, may change it in place, and returns a result.
    // Return `{ skipWrite: true, result }` to leave the file untouched.
    update: (mutate) =>
      mutex.runExclusive(async () => {
        const data = await readRaw();
        const outcome = await mutate(data);
        if (outcome?.skipWrite) return outcome.result;
        await writeRaw(data);
        return outcome;
      }),
  };
}
