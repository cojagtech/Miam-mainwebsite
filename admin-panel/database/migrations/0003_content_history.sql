-- 0003_content_history.sql — version history of edited site files, stored in the database.
--
-- Each save (and each restore) inserts one row holding the file exactly as it was before the
-- change. Keeping the content in Postgres instead of the Storage bucket means no extra API
-- keys, and history moves with a normal database copy when the project is handed over.

-- Rows written by the old single-slot undo have no content and can't be restored.
delete from miam_admin.content_backups;

alter table miam_admin.content_backups
  drop column storage_path,
  add column content text not null,
  add column action text not null default 'update' check (action in ('update', 'restore')),
  add column restored_from uuid references miam_admin.content_backups (id) on delete set null;

comment on table miam_admin.content_backups is
  'Version history of edited site files: one row per save or restore, holding the file as it was before.';
comment on column miam_admin.content_backups.content is 'Full file content before the change (what "Restore" writes back).';
comment on column miam_admin.content_backups.action is 'update = saved through the editor, restore = an older version was restored.';

-- The Storage bucket from 0001 is no longer used. Remove it if it's empty; Supabase may
-- refuse direct deletes from storage tables, in which case it is simply left in place.
do $$
begin
  if exists (select from information_schema.tables where table_schema = 'storage' and table_name = 'buckets') then
    begin
      delete from storage.buckets
      where id = 'content-backups'
        and not exists (select 1 from storage.objects where bucket_id = 'content-backups');
    exception when others then
      raise notice 'content-backups bucket kept: %', sqlerrm;
    end;
  end if;
end $$;
