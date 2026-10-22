// miam_admin.content_backups — version history of edited site files (one row per save/restore).

import { db } from "../providers/database.provider.js";

const SUMMARY_COLUMNS = `id, created_at, admin_email, page_id, section_id, changed_keys, action, restored_from`;

const toSummary = (row) => ({
  id: row.id,
  createdAt: row.created_at,
  adminEmail: row.admin_email,
  pageId: row.page_id,
  sectionId: row.section_id,
  changedKeys: row.changed_keys,
  action: row.action,
  restoredFrom: row.restored_from,
});

export const contentBackupsRepository = {
  async create({ filePath, pageId, sectionId, content, shaBefore, shaAfter, changedKeys = [], admin, action = "update", restoredFrom = null }) {
    const { rows } = await db.query(
      `insert into miam_admin.content_backups
         (file_path, page_id, section_id, content, sha256_before, sha256_after, size_bytes,
          changed_keys, admin_id, admin_email, action, restored_from)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
       returning id`,
      [
        filePath,
        pageId,
        sectionId,
        content,
        shaBefore,
        shaAfter,
        Buffer.byteLength(content, "utf8"),
        changedKeys,
        admin?.id ?? null,
        admin?.email ?? null,
        action,
        restoredFrom,
      ],
    );
    return rows[0].id;
  },

  // Newest first, without the file content.
  async listByFile(filePath, limit = 50) {
    const { rows } = await db.query(
      `select ${SUMMARY_COLUMNS} from miam_admin.content_backups
       where file_path = $1 order by created_at desc limit $2`,
      [filePath, limit],
    );
    return rows.map(toSummary);
  },

  async countByFile(filePath) {
    const { rows } = await db.query(`select count(*)::int as n from miam_admin.content_backups where file_path = $1`, [filePath]);
    return rows[0].n;
  },

  async findWithContent(id) {
    const { rows } = await db.query(
      `select ${SUMMARY_COLUMNS}, file_path, content from miam_admin.content_backups where id = $1`,
      [id],
    );
    return rows[0] ? { ...toSummary(rows[0]), filePath: rows[0].file_path, content: rows[0].content } : null;
  },

  // Keeps the newest `keep` versions of every file; returns how many were removed.
  async pruneAll(keep) {
    const { rowCount } = await db.query(
      `delete from miam_admin.content_backups where id in (
         select id from (
           select id, row_number() over (partition by file_path order by created_at desc) as n
           from miam_admin.content_backups
         ) ranked
         where n > $1
       )`,
      [keep],
    );
    return rowCount;
  },

  // Keeps the newest `keep` versions of a file; returns how many were removed.
  async prune(filePath, keep) {
    const { rowCount } = await db.query(
      `delete from miam_admin.content_backups
       where file_path = $1 and id not in (
         select id from miam_admin.content_backups where file_path = $1 order by created_at desc limit $2
       )`,
      [filePath, keep],
    );
    return rowCount;
  },
};
