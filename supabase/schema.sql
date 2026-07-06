-- Mation Agile database schema for Supabase (PostgreSQL).
-- Run this in the Supabase SQL editor, or via `supabase db push`.
--
-- Design notes:
--   * Every domain table is scoped to a project.
--   * Row-level security (RLS) restricts access to members of the project.
--   * `profiles` mirrors auth.users so we can join on display names.

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type story_status as enum (
  'new', 'ready', 'in_progress', 'ready_for_test', 'done', 'archived'
);
create type member_role as enum ('owner', 'admin', 'member', 'viewer');
create type issue_type as enum ('bug', 'question', 'enhancement');
create type issue_priority as enum ('low', 'normal', 'high', 'critical');
create type issue_status as enum ('open', 'in_progress', 'closed');

-- ---------------------------------------------------------------------------
-- Profiles (1:1 with auth.users)
-- ---------------------------------------------------------------------------
create table profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text,
  avatar_url text
);

-- Keep profiles in sync with new auth users.
create function handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, new.raw_user_meta_data ->> 'full_name')
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- ---------------------------------------------------------------------------
-- Projects & memberships
-- ---------------------------------------------------------------------------
create table projects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  owner_id uuid not null references profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table memberships (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects (id) on delete cascade,
  user_id uuid not null references profiles (id) on delete cascade,
  role member_role not null default 'member',
  unique (project_id, user_id)
);

-- Helper: is the current user a member of the given project?
create function is_project_member(pid uuid)
returns boolean language sql security definer stable set search_path = public as $$
  select exists (
    select 1 from memberships m
    where m.project_id = pid and m.user_id = auth.uid()
  );
$$;

-- ---------------------------------------------------------------------------
-- Sprints, user stories, tasks
-- ---------------------------------------------------------------------------
create table sprints (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects (id) on delete cascade,
  name text not null,
  start_date date,
  end_date date,
  closed boolean not null default false,
  created_at timestamptz not null default now()
);

create table user_stories (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects (id) on delete cascade,
  sprint_id uuid references sprints (id) on delete set null,
  title text not null,
  description text,
  status story_status not null default 'new',
  points int,
  position int not null default 0,
  assignee_id uuid references profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index user_stories_project_status_idx
  on user_stories (project_id, status, position);

create table tasks (
  id uuid primary key default gen_random_uuid(),
  story_id uuid not null references user_stories (id) on delete cascade,
  title text not null,
  done boolean not null default false,
  position int not null default 0
);

create table issues (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects (id) on delete cascade,
  title text not null,
  description text,
  type issue_type not null default 'bug',
  priority issue_priority not null default 'normal',
  status issue_status not null default 'open',
  assignee_id uuid references profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Row-level security
-- ---------------------------------------------------------------------------
alter table profiles enable row level security;
alter table projects enable row level security;
alter table memberships enable row level security;
alter table sprints enable row level security;
alter table user_stories enable row level security;
alter table tasks enable row level security;
alter table issues enable row level security;

-- Profiles are readable by any authenticated user; you can only edit your own.
create policy "profiles are viewable" on profiles
  for select using (auth.role() = 'authenticated');
create policy "update own profile" on profiles
  for update using (id = auth.uid());

-- Projects: members can read; any authenticated user can create; owner manages.
create policy "members read projects" on projects
  for select using (is_project_member(id) or owner_id = auth.uid());
create policy "create own projects" on projects
  for insert with check (owner_id = auth.uid());
create policy "owner updates project" on projects
  for update using (owner_id = auth.uid());
create policy "owner deletes project" on projects
  for delete using (owner_id = auth.uid());

-- Memberships: visible to members; you can add yourself as owner on create.
create policy "members read memberships" on memberships
  for select using (is_project_member(project_id) or user_id = auth.uid());
create policy "insert own membership" on memberships
  for insert with check (user_id = auth.uid());

-- Project-scoped tables: full access for project members.
create policy "members access sprints" on sprints
  for all using (is_project_member(project_id))
  with check (is_project_member(project_id));
create policy "members access stories" on user_stories
  for all using (is_project_member(project_id))
  with check (is_project_member(project_id));
create policy "members access issues" on issues
  for all using (is_project_member(project_id))
  with check (is_project_member(project_id));
create policy "members access tasks" on tasks
  for all using (
    exists (
      select 1 from user_stories s
      where s.id = tasks.story_id and is_project_member(s.project_id)
    )
  )
  with check (
    exists (
      select 1 from user_stories s
      where s.id = tasks.story_id and is_project_member(s.project_id)
    )
  );
