// miam_admin.otp_codes — one pending code per (purpose, email).
// Every check-and-change is a single SQL statement, so concurrent requests can't race
// (e.g. the same code being accepted twice). Times come from the database clock.

import { db } from "../providers/database.provider.js";

export const otpCodesRepository = {
  // Stores a new code unless one was sent less than `cooldownSeconds` ago and is still valid.
  // Returns { saved: true } or { saved: false, waitSeconds }.
  async upsert({ purpose, email, codeHash, meta, ttlSeconds, cooldownSeconds }) {
    const { rows } = await db.query(
      `insert into miam_admin.otp_codes (purpose, email, code_hash, meta, expires_at)
       values ($1, $2, $3, $4, now() + make_interval(secs => $5))
       on conflict (purpose, email) do update
         set code_hash = excluded.code_hash,
             meta = excluded.meta,
             attempts = 0,
             sent_at = now(),
             expires_at = excluded.expires_at
         where miam_admin.otp_codes.expires_at <= now()
            or miam_admin.otp_codes.sent_at <= now() - make_interval(secs => $6)
       returning 1`,
      [purpose, email, codeHash, meta, ttlSeconds, cooldownSeconds],
    );
    if (rows.length) return { saved: true };

    const wait = await db.query(
      `select greatest(1, ceil(extract(epoch from sent_at + make_interval(secs => $3) - now())))::int as wait
       from miam_admin.otp_codes where purpose = $1 and email = $2`,
      [purpose, email, cooldownSeconds],
    );
    return { saved: false, waitSeconds: wait.rows[0]?.wait ?? cooldownSeconds };
  },

  async findValid(purpose, email) {
    const { rows } = await db.query(
      `select code_hash, meta, attempts from miam_admin.otp_codes
       where purpose = $1 and email = $2 and expires_at > now()`,
      [purpose, email],
    );
    return rows[0] ?? null;
  },

  // Deletes the code only if the hash still matches, and returns its meta — so of two
  // simultaneous correct submissions only one succeeds.
  async consume(purpose, email, codeHash) {
    const { rows } = await db.query(
      `delete from miam_admin.otp_codes
       where purpose = $1 and email = $2 and code_hash = $3 and expires_at > now()
       returning meta`,
      [purpose, email, codeHash],
    );
    return rows[0] ? rows[0].meta : null;
  },

  // Counts a wrong attempt; deletes the code once `maxAttempts` is reached.
  // Returns attempts left (0 means the code is gone).
  async recordFailedAttempt(purpose, email, maxAttempts) {
    const { rows } = await db.query(
      `update miam_admin.otp_codes set attempts = attempts + 1
       where purpose = $1 and email = $2
       returning attempts`,
      [purpose, email],
    );
    const attempts = rows[0]?.attempts ?? maxAttempts;
    if (attempts >= maxAttempts) {
      await this.delete(purpose, email);
      return 0;
    }
    return maxAttempts - attempts;
  },

  async delete(purpose, email) {
    await db.query(`delete from miam_admin.otp_codes where purpose = $1 and email = $2`, [purpose, email]);
  },

  async deleteExpired() {
    const { rowCount } = await db.query(`delete from miam_admin.otp_codes where expires_at <= now()`);
    return rowCount;
  },
};
