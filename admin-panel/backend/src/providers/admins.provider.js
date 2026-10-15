// Admin accounts, stored in storage/admins.json:
// [{ id, name, email, createdAt, lastLoginAt }]
// Emails are stored lowercase; callers pass them already normalised by the validator.

import path from "node:path";
import { randomUUID } from "node:crypto";
import { config } from "../config/env.js";
import { createJsonStore } from "./jsonStore.provider.js";

const store = createJsonStore(path.join(config.paths.storageDir, "admins.json"), []);

export const adminsProvider = {
  async findByEmail(email) {
    const admins = await store.read();
    return admins.find((a) => a.email === email) ?? null;
  },

  async findById(id) {
    const admins = await store.read();
    return admins.find((a) => a.id === id) ?? null;
  },

  // Returns the new admin, or null if the email is already taken.
  // The check happens inside the lock, so two sign-ups for one email can't both succeed.
  create({ name, email }) {
    return store.update((admins) => {
      if (admins.some((a) => a.email === email)) return { skipWrite: true, result: null };
      const now = new Date().toISOString();
      const admin = { id: randomUUID(), name, email, createdAt: now, lastLoginAt: now };
      admins.push(admin);
      return admin;
    });
  },

  // Returns the updated admin, or null if no account has this email.
  recordLogin(email) {
    return store.update((admins) => {
      const admin = admins.find((a) => a.email === email);
      if (!admin) return { skipWrite: true, result: null };
      admin.lastLoginAt = new Date().toISOString();
      return admin;
    });
  },
};
