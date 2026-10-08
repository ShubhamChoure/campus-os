'use client';

// Supabase Postgres data access. Each reader falls back to the bundled demo
// data in `./data` if Supabase isn't configured or the tables aren't set up yet,
// so the UI keeps working before `supabase/schema.sql` has been run.
import { useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { createClient } from '@/utils/supabase/client';
import * as demo from './data';
import type { College, Club, Issue, Skill, Opportunity, Event, Review } from './data';

export const isSupabaseConfigured = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
);

let client: ReturnType<typeof createClient> | null = null;
export function supabase() {
  if (!isSupabaseConfigured) throw new Error('Supabase env vars are missing (see .env.local).');
  return (client ??= createClient());
}

async function select<Row, T>(
  table: string,
  map: (row: Row) => T,
  fallback: T[],
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  build: (q: any) => any = (q) => q
): Promise<T[]> {
  if (!isSupabaseConfigured) return fallback;
  const { data, error } = await build(supabase().from(table).select('*'));
  if (error) {
    console.warn(`[db] ${table}: ${error.message} — using demo data`);
    return fallback;
  }
  return (data as Row[]).length ? (data as Row[]).map(map) : fallback;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
const toCollege = (r: any): College => ({
  id: r.id, name: r.name, city: r.city, type: r.type, branches: r.branches ?? [],
  fees: r.fees, rating: Number(r.rating), realityScore: r.reality_score,
  matchPercent: r.match_percent ?? undefined, tier: r.tier, placementRate: r.placement_rate,
  avgPackage: Number(r.avg_package), highestPackage: Number(r.highest_package),
  campusSize: r.campus_size, naacGrade: r.naac_grade, established: r.established,
  studentCount: r.student_count, facultyCount: r.faculty_count, image: r.image,
});
const toClub = (r: any): Club => ({
  id: r.id, name: r.name, category: r.category, members: r.members, description: r.description,
  icon: r.icon, nextEvent: r.next_event ?? undefined, nextEventDate: r.next_event_date ?? undefined,
});
const toIssue = (r: any): Issue => ({
  id: r.id, title: r.title, description: r.description, category: r.category, status: r.status,
  upvotes: r.upvotes, date: String(r.created_at).slice(0, 10), assignedTo: r.assigned_to ?? undefined,
});
const toOpportunity = (r: any): Opportunity => ({
  id: r.id, title: r.title, description: r.description, skillRequired: r.skill_required,
  reward: r.reward, postedBy: r.posted_by, deadline: r.deadline, type: r.type,
});
const toSkill = (r: any): Skill => ({ id: r.id, name: r.name, level: r.level, category: r.category });
const toEvent = (r: any): Event => r;
const toReview = (r: any): Review => ({ ...r, rating: Number(r.rating) });
/* eslint-enable @typescript-eslint/no-explicit-any */

export const getColleges = () =>
  select('colleges', toCollege, demo.colleges, (q) => q.order('reality_score', { ascending: false }));
export const getClubs = () =>
  select('clubs', toClub, demo.clubs, (q) => q.order('members', { ascending: false }));
export const getIssues = () =>
  select('issues', toIssue, demo.issues, (q) => q.order('created_at', { ascending: false }));
export const getEvents = () => select('events', toEvent, demo.events);
export const getOpportunities = () =>
  select('opportunities', toOpportunity, demo.opportunities, (q) => q.order('deadline'));
export const getSkills = () => select('skills', toSkill, demo.skills);
export const getReviews = (collegeId: string) =>
  select('reviews', toReview, demo.reviews, (q) =>
    q.or(`college_id.is.null,college_id.eq.${collegeId}`).order('created_at', { ascending: false })
  );

export async function reportIssue(input: {
  title: string;
  description: string;
  category?: string;
  severity?: string;
  assignedTo?: string;
}) {
  const { data, error } = await supabase()
    .from('issues')
    .insert({
      title: input.title,
      description: input.description,
      category: input.category ?? 'Other',
      severity: input.severity ?? null,
      assigned_to: input.assignedTo ?? null,
    })
    .select()
    .single();
  if (error) throw error;
  return toIssue(data);
}

export async function getMyVotes(): Promise<Set<string>> {
  if (!isSupabaseConfigured) return new Set();
  const { data } = await supabase().from('issue_votes').select('issue_id');
  return new Set((data ?? []).map((r) => r.issue_id));
}

export async function toggleVote(issueId: string, voted: boolean) {
  const q = supabase().from('issue_votes');
  const { error } = voted
    ? await q.delete().eq('issue_id', issueId)
    : await q.insert({ issue_id: issueId });
  if (error) throw error;
}

export async function getMyClubIds(): Promise<Set<string>> {
  if (!isSupabaseConfigured) return new Set();
  const { data } = await supabase().from('club_members').select('club_id');
  return new Set((data ?? []).map((r) => r.club_id));
}

export async function toggleClub(clubId: string, joined: boolean) {
  const q = supabase().from('club_members');
  const { error } = joined ? await q.delete().eq('club_id', clubId) : await q.insert({ club_id: clubId });
  if (error) throw error;
}

/** Loads data once on mount; `data` starts as `initial` to avoid empty flashes. */
export function useQuery<T>(fn: () => Promise<T>, initial: T, deps: unknown[] = []) {
  const [data, setData] = useState<T>(initial);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let alive = true;
    fn()
      .then((d) => alive && setData(d))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return { data, setData, loading };
}

/** Current Supabase auth user (null when signed out). */
export function useUser() {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(!isSupabaseConfigured);
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    const sb = supabase();
    sb.auth.getUser().then(({ data }) => {
      setUser(data.user);
      setReady(true);
    });
    const { data: sub } = sb.auth.onAuthStateChange((_e, session) => setUser(session?.user ?? null));
    return () => sub.subscription.unsubscribe();
  }, []);
  return { user, ready };
}

export const displayName = (user: User | null) =>
  (user?.user_metadata?.full_name as string | undefined)?.split(' ')[0] ||
  user?.email?.split('@')[0] ||
  'Student';
