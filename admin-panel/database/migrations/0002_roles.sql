-- 0002_roles.sql — role-based access for admin panel accounts.
--
--   super_admin   exactly one; approves / revokes everyone else (Access Requests)
--   admin         can edit website content
--   unauthorized  signed up, waiting for the super admin; cannot log in
--
-- New sign-ups start as 'unauthorized'. Accounts that existed before this migration
-- become 'admin' so the current team keeps access. The super admin is set from the
-- server with: npm run user:super-admin -- <email>

alter table miam_admin.admins
  add column role text not null default 'admin'
    check (role in ('super_admin', 'admin', 'unauthorized')),
  add column role_updated_at timestamptz,
  add column role_updated_by uuid references miam_admin.admins (id) on delete set null;

-- Existing accounts got 'admin' above; everyone who signs up from now on starts unauthorized.
alter table miam_admin.admins alter column role set default 'unauthorized';

-- At most one super admin, enforced by the database.
create unique index admins_single_super_admin_idx
  on miam_admin.admins ((true))
  where role = 'super_admin';

create index admins_role_idx on miam_admin.admins (role, created_at desc);

comment on column miam_admin.admins.role is 'super_admin (one), admin (can edit content) or unauthorized (pending approval, cannot log in).';
comment on column miam_admin.admins.role_updated_by is 'The super admin who last changed this account''s role.';
