// miam_admin.admins — emails arrive already lowercased by the validator.

import { db } from "../providers/database.provider.js";

const COLUMNS = "id, name, email, created_at, last_login_at";

const toAdmin = (row) =>
  row && {
    id: row.id,
    name: row.name,
    email: row.email,
    createdAt: row.created_at,
    lastLoginAt: row.last_login_at,
  };

export const adminsRepository = {
  async findByEmail(email) {
    const { rows } = await db.query(`select ${COLUMNS} from miam_admin.admins where email = $1`, [email]);
    return toAdmin(rows[0]) ?? null;
  },

  async findById(id) {
    const { rows } = await db.query(`select ${COLUMNS} from miam_admin.admins where id = $1`, [id]);
    return toAdmin(rows[0]) ?? null;
  },

  // Returns the new admin, or null if the email is already taken (the unique constraint
  // decides, so two simultaneous sign-ups for one email can't both succeed).
  async create({ name, email }) {
    const { rows } = await db.query(
      `insert into miam_admin.admins (name, email, last_login_at)
       values ($1, $2, now())
       on conflict (email) do nothing
       returning ${COLUMNS}`,
      [name, email],
    );
    return toAdmin(rows[0]) ?? null;
  },

  // Returns the updated admin, or null if no account has this email.
  async recordLogin(email) {
    const { rows } = await db.query(
      `update miam_admin.admins set last_login_at = now() where email = $1 returning ${COLUMNS}`,
      [email],
    );
    return toAdmin(rows[0]) ?? null;
  },
};
