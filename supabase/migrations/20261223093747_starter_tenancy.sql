-- Starter tenancy schema with row level security.
-- Tables: organizations, memberships, notes. Helpers live in the private schema.
-- Policy checks use (select auth.uid()) so Postgres can cache the result per statement.

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  created_by uuid not null default auth.uid() references auth.users (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.memberships (
  organization_id uuid not null references public.organizations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'admin', 'member')),
  created_at timestamptz not null default now(),
  primary key (organization_id, user_id)
);

create table public.notes (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  author_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  body text not null default '' check (char_length(body) <= 10000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Index foreign keys and RLS filter columns. membership lookups by organization_id
-- use the primary key's leading column.
create index organizations_created_by_idx on public.organizations (created_by);
create index memberships_user_id_idx on public.memberships (user_id);
create index notes_organization_id_created_at_idx
  on public.notes (organization_id, created_at desc);
create index notes_author_id_idx on public.notes (author_id);

-- Security definer helpers avoid recursive RLS evaluation on memberships.
-- Empty search_path means every identifier must be schema-qualified.
create or replace function private.is_org_member(org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.memberships as m
    where m.organization_id = org_id
      and m.user_id = (select auth.uid())
  );
$$;

create or replace function private.has_org_role(org_id uuid, allowed_roles text[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.memberships as m
    where m.organization_id = org_id
      and m.user_id = (select auth.uid())
      and m.role = any (allowed_roles)
  );
$$;

create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = pg_catalog.now();
  return new;
end;
$$;

-- Creating an organization adds its creator as owner without letting clients
-- grant themselves arbitrary memberships.
create or replace function private.add_organization_owner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.memberships (organization_id, user_id, role)
  values (new.id, new.created_by, 'owner')
  on conflict (organization_id, user_id) do nothing;
  return new;
end;
$$;

create or replace function private.guard_last_owner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    if old.role = 'owner'
      and exists (
        select 1 from public.organizations as o where o.id = old.organization_id
      )
      and not exists (
        select 1
        from public.memberships as m
        where m.organization_id = old.organization_id
          and m.role = 'owner'
          and m.user_id <> old.user_id
      )
    then
      raise exception 'An organization must keep at least one owner.'
        using errcode = '23514';
    end if;

    return old;
  end if;

  if old.role = 'owner'
    and (
      new.role <> 'owner'
      or new.organization_id <> old.organization_id
      or new.user_id <> old.user_id
    )
    and exists (
      select 1 from public.organizations as o where o.id = old.organization_id
    )
    and not exists (
      select 1
      from public.memberships as m
      where m.organization_id = old.organization_id
        and m.role = 'owner'
        and m.user_id <> old.user_id
    )
  then
    raise exception 'An organization must keep at least one owner as owner.'
      using errcode = '23514';
  end if;

  return new;
end;
$$;

revoke all on function private.is_org_member(uuid) from public, anon;
revoke all on function private.has_org_role(uuid, text[]) from public, anon;
revoke all on function private.set_updated_at() from public, anon, authenticated;
revoke all on function private.add_organization_owner() from public, anon, authenticated;
revoke all on function private.guard_last_owner() from public, anon, authenticated;

grant execute on function private.is_org_member(uuid) to authenticated;
grant execute on function private.has_org_role(uuid, text[]) to authenticated;

create trigger organizations_set_updated_at
  before update on public.organizations
  for each row
  execute function private.set_updated_at();

create trigger notes_set_updated_at
  before update on public.notes
  for each row
  execute function private.set_updated_at();

create trigger organizations_add_owner_membership
  after insert on public.organizations
  for each row
  execute function private.add_organization_owner();

create trigger memberships_guard_last_owner
  before update or delete on public.memberships
  for each row
  execute function private.guard_last_owner();

alter table public.organizations enable row level security;
alter table public.memberships enable row level security;
alter table public.notes enable row level security;

-- Creators can read the organization they just inserted alongside members.
-- INSERT ... RETURNING checks SELECT policies before the AFTER INSERT trigger
-- adds the owner membership, so membership-only visibility breaks insert().select().
create policy "organizations_select_members_or_creators"
  on public.organizations for select to authenticated
  using (
    private.is_org_member(id)
    or created_by = (select auth.uid())
  );

create policy "organizations_insert_self"
  on public.organizations for insert to authenticated
  with check (created_by = (select auth.uid()));

create policy "organizations_update_admins"
  on public.organizations for update to authenticated
  using (private.has_org_role(id, array['owner', 'admin']))
  with check (private.has_org_role(id, array['owner', 'admin']));

create policy "organizations_delete_owners"
  on public.organizations for delete to authenticated
  using (private.has_org_role(id, array['owner']));

create policy "memberships_select_members"
  on public.memberships for select to authenticated
  using (private.is_org_member(organization_id));

create policy "memberships_insert_owners"
  on public.memberships for insert to authenticated
  with check (private.has_org_role(organization_id, array['owner']));

create policy "memberships_update_owners"
  on public.memberships for update to authenticated
  using (private.has_org_role(organization_id, array['owner']))
  with check (private.has_org_role(organization_id, array['owner']));

create policy "memberships_delete_owners"
  on public.memberships for delete to authenticated
  using (
    private.has_org_role(organization_id, array['owner'])
    and user_id <> (select auth.uid())
  );

create policy "notes_select_members"
  on public.notes for select to authenticated
  using (private.is_org_member(organization_id));

create policy "notes_insert_members"
  on public.notes for insert to authenticated
  with check (
    private.is_org_member(organization_id)
    and author_id = (select auth.uid())
  );

create policy "notes_update_authors"
  on public.notes for update to authenticated
  using (private.is_org_member(organization_id) and author_id = (select auth.uid()))
  with check (
    private.is_org_member(organization_id)
    and author_id = (select auth.uid())
  );

create policy "notes_delete_authors"
  on public.notes for delete to authenticated
  using (private.is_org_member(organization_id) and author_id = (select auth.uid()));

revoke all on table public.organizations, public.memberships, public.notes
  from public, anon, authenticated;
grant select, insert, update, delete
  on table public.organizations, public.memberships, public.notes
  to authenticated;
grant all
  on table public.organizations, public.memberships, public.notes
  to service_role;
