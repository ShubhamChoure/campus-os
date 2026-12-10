-- CampusOS schema for Supabase Postgres.
-- Run in the Supabase SQL editor (or `supabase db push`), then run seed.sql.

create extension if not exists pgcrypto;

-- Profiles (1:1 with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  role text not null default 'student'
    check (role in ('prospective', 'student', 'guardian', 'college_admin', 'super_admin')),
  college text,
  branch text,
  year text,
  cet_percentile numeric(5,2),
  ward_prn text,
  department text,
  created_at timestamptz not null default now()
);

alter table public.profiles add column if not exists cet_percentile numeric(5,2);
alter table public.profiles add column if not exists ward_prn text;
alter table public.profiles add column if not exists department text;

create or replace function public.is_campus_admin()
returns boolean language sql security definer stable set search_path = public as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role in ('college_admin', 'super_admin')
  );
$$;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  requested_role text := lower(coalesce(new.raw_user_meta_data ->> 'role', 'student'));
  safe_role text := case
    when requested_role in ('prospective', 'student', 'guardian') then requested_role
    else 'student'
  end;
  raw_pct text := new.raw_user_meta_data ->> 'cet_percentile';
  parsed_pct numeric(5,2) := case
    when raw_pct ~ '^[0-9]+(\.[0-9]+)?$' and raw_pct::numeric between 0 and 100 then raw_pct::numeric
    else null
  end;
begin
  insert into public.profiles (id, full_name, role, college, branch, year, cet_percentile, ward_prn, department)
  values (
    new.id,
    new.raw_user_meta_data ->> 'full_name',
    safe_role,
    nullif(new.raw_user_meta_data ->> 'institution', ''),
    nullif(new.raw_user_meta_data ->> 'branch', ''),
    nullif(new.raw_user_meta_data ->> 'year', ''),
    parsed_pct,
    nullif(new.raw_user_meta_data ->> 'ward_prn', ''),
    nullif(new.raw_user_meta_data ->> 'department', '')
  )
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
  image text,
  dte_code text,
  district text,
  region text,
  university text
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
drop policy if exists "read own profile" on public.profiles;
drop policy if exists "insert own profile" on public.profiles;
drop policy if exists "update own profile" on public.profiles;
drop policy if exists "report issue" on public.issues;
drop policy if exists "admin update issue" on public.issues;
drop policy if exists "post review" on public.reviews;
drop policy if exists "add custom college" on public.colleges;
drop policy if exists "admin update college" on public.colleges;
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

-- Signed-in users manage their own rows (role column is immutable for non-super-admins)
create policy "read own profile" on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_campus_admin());
create policy "insert own profile" on public.profiles for insert to authenticated
  with check (id = auth.uid() and role in ('prospective', 'student', 'guardian'));
create policy "update own profile" on public.profiles for update to authenticated
  using (id = auth.uid())
  with check (
    id = auth.uid()
    and role = (select p.role from public.profiles p where p.id = auth.uid())
  );
create policy "post review" on public.reviews for insert to authenticated
  with check (verified = false or public.is_campus_admin());
create policy "add custom college" on public.colleges for insert to authenticated
  with check (char_length(trim(name)) >= 2 and fees >= 0);
create policy "admin update college" on public.colleges for update to authenticated
  using (public.is_campus_admin());
create policy "report issue" on public.issues for insert to authenticated
  with check (created_by = auth.uid());
create policy "admin update issue" on public.issues for update to authenticated
  using (public.is_campus_admin());
create policy "own votes" on public.issue_votes for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own memberships" on public.club_members for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own skills" on public.skills for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Capstone Module Tables: CAP Option Form, Academic Subjects & Attendance, Placement Drives
create table if not exists public.cap_preferences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade default auth.uid(),
  college_id text references public.colleges (id) on delete cascade,
  branch text not null,
  category text not null default 'OPEN' check (category in ('OPEN', 'OBC', 'EWS', 'SC', 'ST', 'TFWS')),
  priority_order integer not null default 1,
  created_at timestamptz not null default now()
);

create table if not exists public.academic_subjects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade default auth.uid(),
  semester integer not null check (semester between 1 and 8),
  code text not null,
  name text not null,
  credits integer not null check (credits between 1 and 6),
  grade text not null check (grade in ('O', 'A+', 'A', 'B+', 'B', 'C', 'P', 'F')),
  attended integer not null default 0,
  conducted integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.placement_drives (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade default auth.uid(),
  company text not null,
  role text not null,
  location text not null default 'Pune',
  ctc_lpa numeric(5,2) not null,
  min_cgpa numeric(3,2) not null default 7.0,
  deadline date,
  status text not null default 'Saved' check (status in ('Saved', 'Applied', 'OA Cleared', 'Interview', 'Offer')),
  notes text,
  created_at timestamptz not null default now()
);

alter table public.cap_preferences enable row level security;
alter table public.academic_subjects enable row level security;
alter table public.placement_drives enable row level security;

drop policy if exists "own cap preferences" on public.cap_preferences;
drop policy if exists "own academic subjects" on public.academic_subjects;
drop policy if exists "own placement drives" on public.placement_drives;

create policy "own cap preferences" on public.cap_preferences for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own academic subjects" on public.academic_subjects for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own placement drives" on public.placement_drives for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Extended CampusOS ERP, Workflows, Marketplace, Support & Administration Tables
create table if not exists public.certificates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade default auth.uid(),
  type text not null,
  title text not null,
  purpose text,
  status text not null default 'Under Review' check (status in ('Verified', 'Issued', 'Under Review')),
  verification_hash text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.no_dues_clearances (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade default auth.uid(),
  department text not null,
  officer text not null,
  status text not null default 'Pending' check (status in ('Cleared', 'Pending', 'Action Required')),
  remarks text,
  updated_at timestamptz not null default now()
);

create table if not exists public.fee_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade default auth.uid(),
  label text not null,
  term text not null,
  amount integer not null,
  paid integer not null default 0,
  due_date date
);

create table if not exists public.scholarships (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade default auth.uid(),
  scheme text not null,
  application_id text not null,
  amount integer not null,
  status text not null default 'Applied' check (status in ('Applied', 'Verified', 'Sanctioned', 'Disbursed')),
  created_at timestamptz not null default now()
);

create table if not exists public.project_milestones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade default auth.uid(),
  phase text not null,
  deliverable text,
  due_date date,
  status text not null default 'Pending' check (status in ('Completed', 'In Progress', 'Pending'))
);

create table if not exists public.internships (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade default auth.uid(),
  company text not null,
  role text not null,
  mentor text,
  duration text,
  stipend text,
  status text not null default 'Applied' check (status in ('Applied', 'Ongoing', 'Completed', 'Credits Approved'))
);

create table if not exists public.dynamic_forms (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  department text not null,
  description text,
  fields jsonb not null default '[]'::jsonb,
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);

create table if not exists public.form_submissions (
  id uuid primary key default gen_random_uuid(),
  form_id uuid references public.dynamic_forms (id) on delete cascade,
  user_id uuid references auth.users (id) on delete cascade default auth.uid(),
  responses jsonb not null default '{}'::jsonb,
  submitted_at timestamptz not null default now()
);

create table if not exists public.workflow_approvals (
  id uuid primary key default gen_random_uuid(),
  module text not null,
  title text not null,
  requester_id uuid references auth.users (id) on delete set null default auth.uid(),
  department text not null,
  status text not null default 'Pending' check (status in ('Pending', 'Approved', 'Rejected', 'Changes Requested')),
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade,
  category text not null,
  title text not null,
  body text not null,
  channels text[] not null default '{"In-App"}',
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.marketplace_listings (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid references auth.users (id) on delete cascade default auth.uid(),
  title text not null,
  category text not null,
  price integer not null,
  condition text not null,
  reserved boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.safety_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null default auth.uid(),
  type text not null,
  subject text not null,
  details text not null,
  anonymous boolean not null default false,
  status text not null default 'Open' check (status in ('Open', 'Scheduled', 'Resolved')),
  created_at timestamptz not null default now()
);

alter table public.certificates enable row level security;
alter table public.no_dues_clearances enable row level security;
alter table public.fee_ledger enable row level security;
alter table public.scholarships enable row level security;
alter table public.project_milestones enable row level security;
alter table public.internships enable row level security;
alter table public.dynamic_forms enable row level security;
alter table public.form_submissions enable row level security;
alter table public.workflow_approvals enable row level security;
alter table public.notifications enable row level security;
alter table public.marketplace_listings enable row level security;
alter table public.safety_tickets enable row level security;

drop policy if exists "own certificates" on public.certificates;
drop policy if exists "own no dues" on public.no_dues_clearances;
drop policy if exists "own fee ledger" on public.fee_ledger;
drop policy if exists "own scholarships" on public.scholarships;
drop policy if exists "own milestones" on public.project_milestones;
drop policy if exists "own internships" on public.internships;
drop policy if exists "read dynamic forms" on public.dynamic_forms;
drop policy if exists "create dynamic forms" on public.dynamic_forms;
drop policy if exists "admin manage dynamic forms" on public.dynamic_forms;
drop policy if exists "own form submissions" on public.form_submissions;
drop policy if exists "read workflows" on public.workflow_approvals;
drop policy if exists "create workflows" on public.workflow_approvals;
drop policy if exists "admin update workflows" on public.workflow_approvals;
drop policy if exists "read notifications" on public.notifications;
drop policy if exists "admin create notifications" on public.notifications;
drop policy if exists "update own notifications" on public.notifications;
drop policy if exists "read marketplace" on public.marketplace_listings;
drop policy if exists "own marketplace" on public.marketplace_listings;
drop policy if exists "update marketplace" on public.marketplace_listings;
drop policy if exists "delete marketplace" on public.marketplace_listings;
drop policy if exists "own safety tickets" on public.safety_tickets;

create policy "own certificates" on public.certificates for all to authenticated
  using (user_id = auth.uid() or public.is_campus_admin())
  with check (user_id = auth.uid() or public.is_campus_admin());
create policy "own no dues" on public.no_dues_clearances for all to authenticated
  using (user_id = auth.uid() or public.is_campus_admin())
  with check (user_id = auth.uid() or public.is_campus_admin());
create policy "own fee ledger" on public.fee_ledger for all to authenticated
  using (user_id = auth.uid() or public.is_campus_admin())
  with check (user_id = auth.uid() or public.is_campus_admin());
create policy "own scholarships" on public.scholarships for all to authenticated
  using (user_id = auth.uid() or public.is_campus_admin())
  with check (user_id = auth.uid() or public.is_campus_admin());
create policy "own milestones" on public.project_milestones for all to authenticated
  using (user_id = auth.uid() or public.is_campus_admin())
  with check (user_id = auth.uid() or public.is_campus_admin());
create policy "own internships" on public.internships for all to authenticated
  using (user_id = auth.uid() or public.is_campus_admin())
  with check (user_id = auth.uid() or public.is_campus_admin());
create policy "read dynamic forms" on public.dynamic_forms for select using (true);
create policy "admin manage dynamic forms" on public.dynamic_forms for all to authenticated
  using (public.is_campus_admin()) with check (public.is_campus_admin());
create policy "own form submissions" on public.form_submissions for all to authenticated
  using (user_id = auth.uid() or public.is_campus_admin())
  with check (user_id = auth.uid() or public.is_campus_admin());
create policy "read workflows" on public.workflow_approvals for select to authenticated
  using (requester_id = auth.uid() or public.is_campus_admin());
create policy "create workflows" on public.workflow_approvals for insert to authenticated
  with check (requester_id = auth.uid());
create policy "admin update workflows" on public.workflow_approvals for update to authenticated
  using (public.is_campus_admin()) with check (public.is_campus_admin());
create policy "read notifications" on public.notifications for select to authenticated
  using (user_id is null or user_id = auth.uid() or public.is_campus_admin());
create policy "admin create notifications" on public.notifications for insert to authenticated
  with check (public.is_campus_admin());
create policy "update own notifications" on public.notifications for update to authenticated
  using (user_id = auth.uid() or public.is_campus_admin())
  with check (user_id = auth.uid() or public.is_campus_admin());
create policy "read marketplace" on public.marketplace_listings for select using (true);
create policy "own marketplace" on public.marketplace_listings for insert to authenticated
  with check (seller_id = auth.uid());
create policy "update marketplace" on public.marketplace_listings for update to authenticated
  using (seller_id = auth.uid() or public.is_campus_admin())
  with check (seller_id = auth.uid() or public.is_campus_admin());
create policy "delete marketplace" on public.marketplace_listings for delete to authenticated
  using (seller_id = auth.uid() or public.is_campus_admin());
create policy "own safety tickets" on public.safety_tickets for all to authenticated
  using (user_id = auth.uid() or public.is_campus_admin())
  with check (user_id = auth.uid() or public.is_campus_admin());

-- Cross-device cloud workspace sync (bridges client workspace + ops store with Postgres)
create table if not exists public.workspace_snapshots (
  user_id uuid primary key references auth.users (id) on delete cascade,
  workspace_json jsonb not null default '{}'::jsonb,
  ops_json jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.workspace_snapshots enable row level security;
drop policy if exists "own workspace snapshot" on public.workspace_snapshots;
create policy "own workspace snapshot" on public.workspace_snapshots for all to authenticated
  using (user_id = auth.uid() or public.is_campus_admin())
  with check (user_id = auth.uid() or public.is_campus_admin());



