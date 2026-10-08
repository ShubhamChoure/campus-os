-- CampusOS schema for Supabase Postgres.
-- Run in the Supabase SQL editor (or `supabase db push`), then run seed.sql.

create extension if not exists pgcrypto;

-- Profiles (1:1 with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  role text not null default 'student' check (role in ('student', 'prospective')),
  college text,
  branch text,
  year text,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, role)
  values (new.id, new.raw_user_meta_data ->> 'full_name', coalesce(new.raw_user_meta_data ->> 'role', 'student'))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create table if not exists public.colleges (
  id text primary key,
  name text not null,
  city text not null,
  type text not null check (type in ('Private', 'Government', 'Autonomous')),
  branches text[] not null default '{}',
  fees integer not null,
  rating numeric(2,1) not null,
  reality_score integer not null,
  match_percent integer,
  tier text not null check (tier in ('Dream', 'Target', 'Safe')),
  placement_rate integer not null,
  avg_package numeric(5,2) not null,
  highest_package numeric(6,2) not null,
  campus_size text,
  naac_grade text,
  established integer,
  student_count integer,
  faculty_count integer,
  image text
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  college_id text references public.colleges (id) on delete cascade,
  author text not null,
  year text not null,
  rating numeric(2,1) not null check (rating between 0 and 5),
  text text not null,
  verified boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.clubs (
  id text primary key,
  name text not null,
  category text not null check (category in ('Technical', 'Cultural', 'Sports', 'Social')),
  members integer not null default 0,
  description text not null,
  icon text,
  next_event text,
  next_event_date text
);

create table if not exists public.club_members (
  club_id text references public.clubs (id) on delete cascade,
  user_id uuid references auth.users (id) on delete cascade default auth.uid(),
  joined_at timestamptz not null default now(),
  primary key (club_id, user_id)
);

create table if not exists public.events (
  id text primary key default gen_random_uuid()::text,
  name text not null,
  time text not null,
  icon text,
  club text not null,
  location text not null
);

create table if not exists public.issues (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  category text not null default 'Other'
    check (category in ('Infrastructure', 'Academic', 'Hostel', 'Canteen', 'Transport', 'Other')),
  severity text check (severity in ('Low', 'Medium', 'High', 'Critical')),
  status text not null default 'Open' check (status in ('Open', 'In Progress', 'Resolved')),
  upvotes integer not null default 0,
  assigned_to text,
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);

create table if not exists public.issue_votes (
  issue_id uuid references public.issues (id) on delete cascade,
  user_id uuid references auth.users (id) on delete cascade default auth.uid(),
  primary key (issue_id, user_id)
);

-- Keep issues.upvotes and clubs.members in sync with the join tables.
create or replace function public.sync_counts()
returns trigger language plpgsql security definer set search_path = public as $$
declare delta int := case when tg_op = 'INSERT' then 1 else -1 end;
begin
  if tg_table_name = 'issue_votes' then
    update issues set upvotes = upvotes + delta
      where id = case when tg_op = 'INSERT' then new.issue_id else old.issue_id end;
  else
    update clubs set members = members + delta
      where id = case when tg_op = 'INSERT' then new.club_id else old.club_id end;
  end if;
  return null;
end $$;

drop trigger if exists issue_votes_count on public.issue_votes;
create trigger issue_votes_count after insert or delete on public.issue_votes
  for each row execute function public.sync_counts();
drop trigger if exists club_members_count on public.club_members;
create trigger club_members_count after insert or delete on public.club_members
  for each row execute function public.sync_counts();

-- Skills with user_id null are demo/default skills shown to everyone.
create table if not exists public.skills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade default auth.uid(),
  name text not null,
  level text not null check (level in ('Beginner', 'Intermediate', 'Advanced')),
  category text not null
);

create table if not exists public.opportunities (
  id text primary key default gen_random_uuid()::text,
  title text not null,
  description text not null,
  skill_required text not null,
  reward text not null,
  posted_by text not null,
  deadline date not null,
  type text not null check (type in ('Freelance', 'Internship', 'Project', 'Workshop'))
);

-- Row Level Security
alter table public.profiles enable row level security;
alter table public.colleges enable row level security;
alter table public.reviews enable row level security;
alter table public.clubs enable row level security;
alter table public.club_members enable row level security;
alter table public.events enable row level security;
alter table public.issues enable row level security;
alter table public.issue_votes enable row level security;
alter table public.skills enable row level security;
alter table public.opportunities enable row level security;

drop policy if exists "public read" on public.colleges;
drop policy if exists "public read" on public.reviews;
drop policy if exists "public read" on public.clubs;
drop policy if exists "public read" on public.events;
drop policy if exists "public read" on public.opportunities;
drop policy if exists "public read" on public.issues;
drop policy if exists "read skills" on public.skills;
drop policy if exists "own profile" on public.profiles;
drop policy if exists "report issue" on public.issues;
drop policy if exists "own votes" on public.issue_votes;
drop policy if exists "own memberships" on public.club_members;
drop policy if exists "own skills" on public.skills;

-- Catalog data: readable by everyone
create policy "public read" on public.colleges for select using (true);
create policy "public read" on public.reviews for select using (true);
create policy "public read" on public.clubs for select using (true);
create policy "public read" on public.events for select using (true);
create policy "public read" on public.opportunities for select using (true);
create policy "public read" on public.issues for select using (true);
create policy "read skills" on public.skills for select using (user_id is null or user_id = auth.uid());

-- Signed-in users manage their own rows
create policy "own profile" on public.profiles for all to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
create policy "report issue" on public.issues for insert to authenticated
  with check (created_by = auth.uid());
create policy "own votes" on public.issue_votes for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own memberships" on public.club_members for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own skills" on public.skills for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
