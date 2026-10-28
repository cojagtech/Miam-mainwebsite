// miam_admin.admins — emails arrive already lowercased by the validator.

import { ROLES } from "../constants/roles.js";
import { db } from "../providers/database.provider.js";

const COLUMNS = "id, name, email, role, created_at, last_login_at, role_updated_at";

const toAdmin = (row) =>
  row && {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    createdAt: row.created_at,
    lastLoginAt: row.last_login_at,
    roleUpdatedAt: row.role_updated_at,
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

  // New accounts get the table default role (unauthorized). Returns null if the email is
  // already taken (the unique constraint decides, so two simultaneous sign-ups can't both win).
  async create({ name, email }) {
    const { rows } = await db.query(
      `insert into miam_admin.admins (name, email)
       values ($1, $2)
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

  // Everyone except the super admin, newest first; optionally only one role.
  async list({ role } = {}) {
    const { rows } = await db.query(
      `select ${COLUMNS} from miam_admin.admins
       where role <> $1 and ($2::text is null or role = $2)
       order by created_at desc`,
      [ROLES.SUPER_ADMIN, role ?? null],
    );
    return rows.map(toAdmin);
  },

  async countByRole(role) {
    const { rows } = await db.query(`select count(*)::int as n from miam_admin.admins where role = $1`, [role]);
    return rows[0].n;
  },

  // Changes the role of anyone except the super admin. Returns { before, after }, or null
  // if the account doesn't exist or is the super admin.
  async updateRole(id, role, changedById) {
    const { rows } = await db.query(
      `with old as (
         select id, role from miam_admin.admins where id = $1 and role <> $4 for update
       )
       update miam_admin.admins a
         set role = $2, role_updated_at = now(), role_updated_by = $3
       from old
       where a.id = old.id
       returning old.role as previous_role, ${COLUMNS.split(", ").map((c) => `a.${c}`).join(", ")}`,
      [id, role, changedById, ROLES.SUPER_ADMIN],
    );
    if (!rows[0]) return null;
    return { previousRole: rows[0].previous_role, admin: toAdmin(rows[0]) };
  },

  // Makes `email` the only super admin; the previous one (if any) becomes an admin.
  // Returns the new super admin, or null if no account has this email.
  setSuperAdmin(email) {
    return db.transaction(async (client) => {
      const { rows: target } = await client.query(
        `select id from miam_admin.admins where email = $1 for update`,
        [email],
      );
      if (!target[0]) return null;

      await client.query(
        `update miam_admin.admins set role = $1, role_updated_at = now()
         where role = $2 and id <> $3`,
        [ROLES.ADMIN, ROLES.SUPER_ADMIN, target[0].id],
      );
      const { rows } = await client.query(
        `update miam_admin.admins set role = $1, role_updated_at = now(), role_updated_by = null
         where id = $2 returning ${COLUMNS}`,
        [ROLES.SUPER_ADMIN, target[0].id],
      );
      return toAdmin(rows[0]);
    });
  },
};
