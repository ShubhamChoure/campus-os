'use client';

// Supabase Postgres data access with automatic local-workspace persistence fallback
// so every feature works end-to-end before Supabase env vars are configured.
import { useEffect, useState, useSyncExternalStore } from 'react';
import type { User } from '@supabase/supabase-js';
import { createClient } from '@/utils/supabase/client';
import * as demo from './data';
import type { College, Club, Issue, Skill, Opportunity, Event, Review } from './data';
import { enrichMaharashtraCollege, mergeCollegesCatalog } from './maharashtra-colleges';
import { extractFirstName } from './helpers';
import {
  EMPTY_WORKSPACE,
  readWorkspace,
  recordActivity,
  replaceLocalWorkspace,
  resetLocalWorkspace,
  subscribeWorkspace,
  writeWorkspace,
  type LocalProfile,
} from './local-store';
import {
  readCampusOps,
  replaceCampusOps,
  resetCampusOps,
} from './campus-store';
import {
  computeAdmissionProbability,
  getEffectiveCutoff,
  type QuotaType,
  type ReservationCategory,
} from './capstone-engine';

export const isSupabaseConfigured = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
);

let client: ReturnType<typeof createClient> | null = null;
export function supabase() {
  if (!isSupabaseConfigured) throw new Error('Supabase env vars are missing (see .env.example).');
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
  dteCode: r.dte_code ?? undefined, district: r.district ?? undefined,
  region: r.region ?? undefined, university: r.university ?? undefined,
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
const toReview = (r: any): Review => ({
  ...r,
  collegeId: r.college_id ?? r.collegeId ?? undefined,
  rating: Number(r.rating),
});
/* eslint-enable @typescript-eslint/no-explicit-any */

export function isValidCollegeId(id: string): boolean {
  return /^[a-z0-9][a-z0-9-]{0,120}$/i.test(id);
}

async function hasAuthenticatedSession(): Promise<boolean> {
  if (!isSupabaseConfigured) return false;
  try {
    const { data } = await supabase().auth.getSession();
    return Boolean(data.session?.user);
  } catch {
    return false;
  }
}

export async function getColleges(): Promise<College[]> {
  const supabaseRows = await select('colleges', toCollege, [], (q) =>
    q.order('reality_score', { ascending: false })
  );
  const ws = readWorkspace();
  return mergeCollegesCatalog(supabaseRows, demo.colleges, ws.customColleges);
}

export async function addCustomCollege(college: College): Promise<College> {
  const enriched = enrichMaharashtraCollege(college);
  writeWorkspace((prev) => {
    const others = prev.customColleges.filter((c) => c.id !== enriched.id);
    return {
      ...prev,
      customColleges: [enriched, ...others],
      activities: recordActivity(prev, {
        type: 'bookmark',
        title: `Added ${enriched.name} (${enriched.district || enriched.city}) to directory`,
      }),
    };
  });

  if (await hasAuthenticatedSession()) {
    try {
      await supabase().from('colleges').upsert({
        id: enriched.id,
        name: enriched.name,
        city: enriched.city,
        type: enriched.type,
        branches: enriched.branches,
        fees: enriched.fees,
        rating: enriched.rating,
        reality_score: enriched.realityScore,
        tier: enriched.tier,
        placement_rate: enriched.placementRate,
        avg_package: enriched.avgPackage,
        highest_package: enriched.highestPackage,
        campus_size: enriched.campusSize,
        naac_grade: enriched.naacGrade,
        established: enriched.established,
        student_count: enriched.studentCount,
        faculty_count: enriched.facultyCount,
        image: enriched.image,
        dte_code: enriched.dteCode ?? null,
        district: enriched.district ?? null,
        region: enriched.region ?? null,
        university: enriched.university ?? null,
      });
    } catch {
      // Local workspace persistence already succeeded
    }
  }
  return enriched;
}

export async function getClubs(): Promise<Club[]> {
  const base = await select('clubs', toClub, demo.clubs, (q) => q.order('members', { ascending: false }));
  if (await hasAuthenticatedSession()) return base;
  const ws = readWorkspace();
  return base.map((c) => ({
    ...c,
    members: Math.max(0, c.members + (ws.clubMemberDeltas[c.id] ?? 0)),
  }));
}

export async function getIssues(): Promise<Issue[]> {
  const base = await select('issues', toIssue, demo.issues, (q) => q.order('created_at', { ascending: false }));
  const ws = readWorkspace();
  const baseIds = new Set(base.map((i) => i.id));
  const localOnly = ws.customIssues.filter((i) => !baseIds.has(i.id));
  const merged = [...localOnly, ...base];
  return merged.map((issue) => ({
    ...issue,
    upvotes: Math.max(0, issue.upvotes + (ws.issueUpvoteDeltas[issue.id] ?? 0)),
    status: ws.issueStatusOverrides[issue.id] ?? issue.status,
  }));
}

export const getEvents = () => select('events', toEvent, demo.events);

export async function getOpportunities(): Promise<Opportunity[]> {
  const base = await select('opportunities', toOpportunity, demo.opportunities, (q) => q.order('deadline'));
  const ws = readWorkspace();
  const existingIds = new Set(base.map((o) => o.id));
  const localOnly = ws.customOpportunities.filter((o) => !existingIds.has(o.id));
  return [...localOnly, ...base];
}

export async function getSkills(): Promise<Skill[]> {
  const base = await select('skills', toSkill, demo.skills);
  const ws = readWorkspace();
  const removed = new Set(ws.removedSkillIds);
  const existingIds = new Set(base.map((s) => s.id));
  const localOnly = ws.customSkills.filter((s) => !existingIds.has(s.id) && !removed.has(s.id));
  return [...base.filter((s) => !removed.has(s.id)), ...localOnly];
}

export async function getReviews(collegeId: string): Promise<Review[]> {
  if (!isValidCollegeId(collegeId)) return [];
  const demoForCollege = demo.reviews.filter((r) => r.collegeId === collegeId);
  let remote: Review[] = [];
  if (isSupabaseConfigured) {
    const { data, error } = await supabase()
      .from('reviews')
      .select('*')
      .eq('college_id', collegeId)
      .order('created_at', { ascending: false });
    if (!error && Array.isArray(data)) {
      remote = data.map(toReview);
    }
  }
  const base = remote.length > 0 ? remote : demoForCollege;
  const ws = readWorkspace();
  const local = ws.customReviews[collegeId] ?? [];
  const seen = new Set(base.map((r) => r.id));
  return [...local.filter((r) => !seen.has(r.id)), ...base];
}

export async function addReview(
  collegeId: string,
  collegeName: string,
  input: { author: string; year: string; rating: number; text: string }
): Promise<Review> {
  if (await hasAuthenticatedSession()) {
    const { data, error } = await supabase()
      .from('reviews')
      .insert({
        college_id: collegeId,
        author: input.author,
        year: input.year,
        rating: input.rating,
        text: input.text,
        verified: false,
      })
      .select()
      .single();
    if (!error && data) return toReview(data);
  }
  const review: Review = {
    id: `rev-${Date.now()}`,
    author: input.author,
    year: input.year,
    rating: input.rating,
    text: input.text,
    verified: false,
  };
  writeWorkspace((prev) => ({
    ...prev,
    customReviews: {
      ...prev.customReviews,
      [collegeId]: [review, ...(prev.customReviews[collegeId] ?? [])],
    },
    activities: recordActivity(prev, {
      type: 'review',
      title: `Reviewed ${collegeName} (${input.rating}/5)`,
    }),
  }));
  return review;
}

export async function reportIssue(input: {
  title: string;
  description: string;
  category?: Issue['category'];
  severity?: string;
  assignedTo?: string;
}): Promise<Issue> {
  if (await hasAuthenticatedSession()) {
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
    if (!error && data) return toIssue(data);
  }
  const issue: Issue = {
    id: `local-issue-${Date.now()}`,
    title: input.title.trim(),
    description: input.description.trim(),
    category: input.category ?? 'Other',
    status: 'Open',
    upvotes: 1,
    date: new Date().toISOString().slice(0, 10),
    assignedTo: input.assignedTo || 'Student Affairs',
  };
  writeWorkspace((prev) => ({
    ...prev,
    customIssues: [issue, ...prev.customIssues],
    votedIssueIds: Array.from(new Set([...prev.votedIssueIds, issue.id])),
    activities: recordActivity(prev, {
      type: 'issue',
      title: `Reported issue: "${issue.title}"`,
    }),
  }));
  return issue;
}

export async function updateIssueStatus(issueId: string, status: Issue['status']): Promise<void> {
  if (await hasAuthenticatedSession()) {
    const { error } = await supabase().from('issues').update({ status }).eq('id', issueId);
    if (!error) return;
  }
  writeWorkspace((prev) => ({
    ...prev,
    issueStatusOverrides: {
      ...prev.issueStatusOverrides,
      [issueId]: status,
    },
  }));
}

export async function getMyVotes(): Promise<Set<string>> {
  if (!(await hasAuthenticatedSession())) return new Set(readWorkspace().votedIssueIds);
  const { data } = await supabase().from('issue_votes').select('issue_id');
  return new Set((data ?? []).map((r) => r.issue_id));
}

export async function toggleVote(issueId: string, voted: boolean) {
  if (await hasAuthenticatedSession()) {
    const q = supabase().from('issue_votes');
    const { error } = voted
      ? await q.delete().eq('issue_id', issueId)
      : await q.insert({ issue_id: issueId });
    if (!error) return;
  }
  writeWorkspace((prev) => {
    const nextVotes = new Set(prev.votedIssueIds);
    if (voted) nextVotes.delete(issueId);
    else nextVotes.add(issueId);
    const currentDelta = prev.issueUpvoteDeltas[issueId] ?? 0;
    return {
      ...prev,
      votedIssueIds: Array.from(nextVotes),
      issueUpvoteDeltas: {
        ...prev.issueUpvoteDeltas,
        [issueId]: currentDelta + (voted ? -1 : 1),
      },
    };
  });
}

export async function getMyClubIds(): Promise<Set<string>> {
  if (!(await hasAuthenticatedSession())) return new Set(readWorkspace().joinedClubIds);
  const { data } = await supabase().from('club_members').select('club_id');
  return new Set((data ?? []).map((r) => r.club_id));
}

export async function toggleClub(clubId: string, joined: boolean, clubName?: string) {
  if (await hasAuthenticatedSession()) {
    const q = supabase().from('club_members');
    const { error } = joined ? await q.delete().eq('club_id', clubId) : await q.insert({ club_id: clubId });
    if (!error) return;
  }
  writeWorkspace((prev) => {
    const nextIds = new Set(prev.joinedClubIds);
    if (joined) nextIds.delete(clubId);
    else nextIds.add(clubId);
    const currentDelta = prev.clubMemberDeltas[clubId] ?? 0;
    return {
      ...prev,
      joinedClubIds: Array.from(nextIds),
      clubMemberDeltas: {
        ...prev.clubMemberDeltas,
        [clubId]: currentDelta + (joined ? -1 : 1),
      },
      activities: clubName
        ? recordActivity(prev, {
            type: 'club',
            title: joined ? `Left ${clubName}` : `Joined ${clubName}`,
          })
        : prev.activities,
    };
  });
}

export function addLocalSkill(skill: Omit<Skill, 'id'>): Skill {
  const created: Skill = {
    id: `local-skill-${Date.now()}`,
    ...skill,
  };
  writeWorkspace((prev) => ({
    ...prev,
    customSkills: [...prev.customSkills, created],
    activities: recordActivity(prev, {
      type: 'skill',
      title: `Added skill: "${created.name}" (${created.level})`,
    }),
  }));
  return created;
}

export function removeLocalSkill(skillId: string): void {
  writeWorkspace((prev) => ({
    ...prev,
    customSkills: prev.customSkills.filter((s) => s.id !== skillId),
    removedSkillIds: Array.from(new Set([...prev.removedSkillIds, skillId])),
  }));
}

export function addLocalOpportunity(input: Omit<Opportunity, 'id'>): Opportunity {
  const created: Opportunity = {
    id: `local-opp-${Date.now()}`,
    ...input,
  };
  writeWorkspace((prev) => ({
    ...prev,
    customOpportunities: [created, ...prev.customOpportunities],
    activities: recordActivity(prev, {
      type: 'opportunity',
      title: `Posted gig: "${created.title}"`,
    }),
  }));
  return created;
}

export function toggleShortlistCollege(collegeId: string, collegeName?: string): Set<string> {
  const nextWs = writeWorkspace((prev) => {
    const set = new Set(prev.shortlistedCollegeIds);
    const existed = set.has(collegeId);
    if (existed) set.delete(collegeId);
    else set.add(collegeId);
    return {
      ...prev,
      shortlistedCollegeIds: Array.from(set),
      activities: collegeName
        ? recordActivity(prev, {
            type: 'bookmark',
            title: existed ? `Removed ${collegeName} from shortlist` : `Shortlisted ${collegeName}`,
          })
        : prev.activities,
    };
  });
  return new Set(nextWs.shortlistedCollegeIds);
}

export function toggleEventRsvp(eventId: string, eventName?: string): Set<string> {
  const nextWs = writeWorkspace((prev) => {
    const set = new Set(prev.rsvpedEventIds);
    const existed = set.has(eventId);
    if (existed) set.delete(eventId);
    else set.add(eventId);
    return {
      ...prev,
      rsvpedEventIds: Array.from(set),
      activities: eventName
        ? recordActivity(prev, {
            type: 'event',
            title: existed ? `Cancelled RSVP for ${eventName}` : `RSVP'd to ${eventName}`,
          })
        : prev.activities,
    };
  });
  return new Set(nextWs.rsvpedEventIds);
}

export function toggleOpportunityApplied(opportunityId: string, title?: string): Set<string> {
  const nextWs = writeWorkspace((prev) => {
    const set = new Set(prev.appliedOpportunityIds);
    const existed = set.has(opportunityId);
    if (existed) set.delete(opportunityId);
    else set.add(opportunityId);
    return {
      ...prev,
      appliedOpportunityIds: Array.from(set),
      activities: title
        ? recordActivity(prev, {
            type: 'opportunity',
            title: existed ? `Withdrew application for "${title}"` : `Applied for "${title}"`,
          })
        : prev.activities,
    };
  });
  return new Set(nextWs.appliedOpportunityIds);
}

export function toggleCourseEnrolled(courseId: string): Set<string> {
  const nextWs = writeWorkspace((prev) => {
    const set = new Set(prev.enrolledCourseIds);
    if (set.has(courseId)) set.delete(courseId);
    else set.add(courseId);
    return {
      ...prev,
      enrolledCourseIds: Array.from(set),
    };
  });
  return new Set(nextWs.enrolledCourseIds);
}

export function saveLocalProfile(profile: Partial<LocalProfile>): LocalProfile {
  const nextWs = writeWorkspace((prev) => ({
    ...prev,
    profile: { ...prev.profile, ...profile },
  }));
  void syncWorkspaceSnapshotToCloud();
  return nextWs.profile;
}

/** Updates local workspace profile AND persists to Supabase profiles + auth metadata when signed in. */
export async function updateUserProfile(profile: Partial<LocalProfile>): Promise<LocalProfile> {
  const saved = saveLocalProfile(profile);
  if (isSupabaseConfigured) {
    try {
      const sb = supabase();
      const { data } = await sb.auth.getUser();
      if (data.user) {
        const parsedPct = Number.parseFloat(saved.percentile);
        await sb
          .from('profiles')
          .update({
            full_name: saved.name,
            college: saved.college,
            branch: saved.branch,
            year: saved.year,
            cet_percentile: Number.isFinite(parsedPct) && parsedPct >= 0 && parsedPct <= 100 ? parsedPct : null,
          })
          .eq('id', data.user.id);
        const currentAuthName = (data.user.user_metadata?.full_name as string | undefined)?.trim() ?? '';
        const nextName = profile.name?.trim() ?? '';
        if (nextName && nextName !== currentAuthName) {
          await sb.auth.updateUser({
            data: {
              full_name: nextName,
              institution: saved.college,
            },
          });
        }
      }
    } catch {
      // Keep local update if offline/demo
    }
  }
  return saved;
}

/** Best-effort cloud sync of workspace + campus ops to public.workspace_snapshots for authenticated users. */
let cloudSyncTimer: ReturnType<typeof setTimeout> | null = null;
export function syncWorkspaceSnapshotToCloud(): void {
  if (!isSupabaseConfigured || typeof window === 'undefined') return;
  if (cloudSyncTimer) clearTimeout(cloudSyncTimer);
  cloudSyncTimer = setTimeout(async () => {
    try {
      const sb = supabase();
      const { data } = await sb.auth.getUser();
      if (!data.user) return;
      await sb.from('workspace_snapshots').upsert(
        {
          user_id: data.user.id,
          workspace_json: readWorkspace(),
          ops_json: readCampusOps(),
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' }
      );
    } catch {
      // Non-fatal: localStorage remains authoritative offline
    }
  }, 600);
}

/** Signs out of Supabase AND clears all local workspace/ops caches to prevent cross-account data leakage. */
export async function signOutAndResetSession(): Promise<void> {
  resetLocalWorkspace();
  resetCampusOps();
  if (isSupabaseConfigured) {
    try {
      await supabase().auth.signOut();
    } catch {
      // ignore sign-out error
    }
  }
}

/** Resolves a user's college name string to a known catalog college ID (defaults to 'coep'). */
export function resolveCollegeIdFromName(collegeName?: string, catalog: College[] = demo.colleges): string {
  const needle = (collegeName ?? '').trim().toLowerCase();
  if (!needle) return 'coep';
  const dteMatch = needle.match(/dte\s*(\d{4})/);
  if (dteMatch) {
    const byCode = catalog.find((c) => c.dteCode === dteMatch[1]);
    if (byCode) return byCode.id;
  }
  const cleanName = needle.split('(')[0].trim();
  const matched = catalog.find(
    (c) =>
      c.id.toLowerCase() === cleanName ||
      c.name.toLowerCase() === cleanName ||
      c.name.toLowerCase().includes(cleanName) ||
      cleanName.includes(c.name.toLowerCase())
  );
  return matched?.id ?? 'coep';
}

// --- CAP Option Form mutations ---
export function addCapOption(entry: Omit<import('./local-store').CapOptionEntry, 'id'>): void {
  const id = `cap-${entry.collegeId}-${entry.branch.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  writeWorkspace((prev) => {
    if (
      prev.capOptionForm.some(
        (item) =>
          item.id === id ||
          (item.collegeId === entry.collegeId &&
            item.branch.toLowerCase() === entry.branch.toLowerCase())
      )
    ) {
      return prev;
    }
    return {
      ...prev,
      capOptionForm: [...prev.capOptionForm, { ...entry, id }],
      activities: recordActivity(prev, {
        type: 'cap',
        title: `Added ${entry.collegeName} (${entry.branch}) to CAP Option Form`,
      }),
    };
  });
  void syncWorkspaceSnapshotToCloud();
}

export function recalculateCapOptions(
  percentile: number,
  category: ReservationCategory,
  quota: QuotaType,
  catalog: College[]
): void {
  const byId = new Map(catalog.map((c) => [c.id, c]));
  writeWorkspace((prev) => ({
    ...prev,
    capOptionForm: prev.capOptionForm.map((opt) => {
      const col = byId.get(opt.collegeId);
      if (!col) return { ...opt, category };
      const effectiveCutoff = getEffectiveCutoff(col, opt.branch, category, quota);
      const probability = computeAdmissionProbability(percentile, effectiveCutoff);
      return {
        ...opt,
        category,
        effectiveCutoff,
        probability,
      };
    }),
  }));
}

export function removeCapOption(optionId: string): void {
  writeWorkspace((prev) => ({
    ...prev,
    capOptionForm: prev.capOptionForm.filter((item) => item.id !== optionId),
  }));
}

export function moveCapOption(optionId: string, direction: 'up' | 'down'): void {
  writeWorkspace((prev) => {
    const idx = prev.capOptionForm.findIndex((item) => item.id === optionId);
    if (idx < 0) return prev;
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= prev.capOptionForm.length) return prev;
    const next = [...prev.capOptionForm];
    const [moved] = next.splice(idx, 1);
    next.splice(swapIdx, 0, moved);
    return { ...prev, capOptionForm: next };
  });
}

// --- Academics (SGPA/CGPA & 75% Attendance) mutations ---
export function addAcademicSubject(subject: Omit<import('./capstone-engine').AcademicSubject, 'id'>): void {
  const created = { ...subject, id: `sub-${Date.now()}` };
  writeWorkspace((prev) => ({
    ...prev,
    academicSubjects: [...prev.academicSubjects, created],
    activities: recordActivity(prev, {
      type: 'academic',
      title: `Added course ${created.code}: ${created.name}`,
    }),
  }));
}

export function updateSubjectAttendance(subjectId: string, deltaAttended: number, deltaConducted: number): void {
  writeWorkspace((prev) => ({
    ...prev,
    academicSubjects: prev.academicSubjects.map((sub) => {
      if (sub.id !== subjectId) return sub;
      const conducted = Math.max(0, sub.conducted + deltaConducted);
      const attended = Math.min(conducted, Math.max(0, sub.attended + deltaAttended));
      return { ...sub, attended, conducted };
    }),
  }));
}

export function updateSubjectGrade(subjectId: string, grade: import('./capstone-engine').LetterGrade): void {
  writeWorkspace((prev) => ({
    ...prev,
    academicSubjects: prev.academicSubjects.map((sub) =>
      sub.id === subjectId ? { ...sub, grade } : sub
    ),
  }));
}

export function removeAcademicSubject(subjectId: string): void {
  writeWorkspace((prev) => ({
    ...prev,
    academicSubjects: prev.academicSubjects.filter((sub) => sub.id !== subjectId),
  }));
}

// --- Placement Prep & Drive Tracker mutations ---
export function updatePrepTopicProgress(topicId: string, completed: number): void {
  writeWorkspace((prev) => ({
    ...prev,
    prepTopics: prev.prepTopics.map((topic) =>
      topic.id === topicId
        ? { ...topic, completed: Math.max(0, Math.min(topic.total, completed)) }
        : topic
    ),
  }));
}

export function addPlacementDrive(drive: Omit<import('./local-store').PlacementDrive, 'id'>): void {
  const created = { ...drive, id: `drv-${Date.now()}` };
  writeWorkspace((prev) => ({
    ...prev,
    placementDrives: [created, ...prev.placementDrives],
    activities: recordActivity(prev, {
      type: 'placement',
      title: `Added drive: ${created.company} (${created.ctcLpa} LPA)`,
    }),
  }));
}

export function updatePlacementDriveStatus(
  driveId: string,
  status: import('./local-store').DriveStatus
): void {
  writeWorkspace((prev) => {
    const target = prev.placementDrives.find((d) => d.id === driveId);
    return {
      ...prev,
      placementDrives: prev.placementDrives.map((d) =>
        d.id === driveId ? { ...d, status } : d
      ),
      activities: target
        ? recordActivity(prev, {
            type: 'placement',
            title: `Updated ${target.company} status to ${status}`,
          })
        : prev.activities,
    };
  });
}

export function removePlacementDrive(driveId: string): void {
  writeWorkspace((prev) => ({
    ...prev,
    placementDrives: prev.placementDrives.filter((d) => d.id !== driveId),
  }));
}

/** Subscribes to local workspace updates so widgets stay in sync across components. */
export function useWorkspace() {
  return useSyncExternalStore(subscribeWorkspace, readWorkspace, () => EMPTY_WORKSPACE);
}

/** Loads data when deps change; resets loading state cleanly and catches rejections. */
export function useQuery<T>(fn: () => Promise<T>, initial: T, deps: unknown[] = []) {
  const [data, setData] = useState<T>(initial);
  const depsKey = JSON.stringify(deps);
  const [settledKey, setSettledKey] = useState<string | null>(null);
  const loading = settledKey !== depsKey;

  useEffect(() => {
    let alive = true;
    fn()
      .then((d) => {
        if (alive) setData(d);
      })
      .catch((err) => {
        console.warn('[useQuery] query failed:', err);
      })
      .finally(() => {
        if (alive) setSettledKey(depsKey);
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [depsKey]);
  return { data, setData, loading };
}

/** Current Supabase auth user (null when signed out) + authoritative DB role from public.profiles. */
export function useUser() {
  const [authState, setAuthState] = useState<{
    user: User | null;
    profileRole: string | null;
    ready: boolean;
  }>({
    user: null,
    profileRole: null,
    ready: !isSupabaseConfigured,
  });

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    const sb = supabase();
    let active = true;

    const resolveUserAndHydrate = async (u: User | null) => {
      if (!u) {
        if (active) setAuthState({ user: null, profileRole: null, ready: true });
        return;
      }

      let resolvedRole: string | null = null;
      try {
        const { data: prof } = await sb
          .from('profiles')
          .select('role, full_name, college, branch, year, cet_percentile, ward_prn')
          .eq('id', u.id)
          .maybeSingle();
        if (typeof prof?.role === 'string') {
          resolvedRole = prof.role;
        }

        // Hydrate cloud workspace snapshot if available
        const { data: snap } = await sb
          .from('workspace_snapshots')
          .select('workspace_json, ops_json')
          .eq('user_id', u.id)
          .maybeSingle();

        if (snap?.workspace_json && Object.keys(snap.workspace_json).length > 0) {
          replaceLocalWorkspace(snap.workspace_json);
        } else if (prof) {
          // Seed initial profile fields from DB/signup metadata on fresh browser
          const current = readWorkspace().profile;
          writeWorkspace((prev) => ({
            ...prev,
            profile: {
              ...prev.profile,
              name: prof.full_name || (u.user_metadata?.full_name as string) || current.name,
              college: prof.college || (u.user_metadata?.institution as string) || current.college,
              branch: prof.branch || current.branch,
              year: prof.year || current.year,
              percentile:
                prof.cet_percentile != null
                  ? String(prof.cet_percentile)
                  : (u.user_metadata?.cet_percentile as string) || current.percentile,
            },
          }));
        }
        if (snap?.ops_json && Object.keys(snap.ops_json).length > 0) {
          replaceCampusOps(snap.ops_json);
        }
      } catch {
        resolvedRole = null;
      }

      if (active) {
        setAuthState({ user: u, profileRole: resolvedRole, ready: true });
      }
    };

    sb.auth.getUser().then(({ data }) => {
      void resolveUserAndHydrate(data.user ?? null);
    });

    const { data: sub } = sb.auth.onAuthStateChange((_e, session) => {
      const nextUser = session?.user ?? null;
      if (active) {
        setAuthState((prev) => ({ ...prev, ready: false }));
      }
      void resolveUserAndHydrate(nextUser);
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  return authState;
}

export const displayName = (user: User | null, fallbackName?: string) => {
  const metaName = user?.user_metadata?.full_name as string | undefined;
  if (metaName && metaName.trim()) return extractFirstName(metaName);
  if (fallbackName && fallbackName.trim()) return extractFirstName(fallbackName);
  return user?.email?.split('@')[0] || 'Student';
};
