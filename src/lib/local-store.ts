'use client';

import type { College, Issue, Opportunity, Review, Skill } from './data';
import type { AcademicSubject, ReservationCategory } from './capstone-engine';

const STORAGE_KEY = 'campusos_local_workspace_v2';

export interface ActivityEntry {
  id: string;
  type:
    | 'issue'
    | 'club'
    | 'skill'
    | 'opportunity'
    | 'bookmark'
    | 'event'
    | 'review'
    | 'cap'
    | 'academic'
    | 'placement';
  title: string;
  date: string;
}

export interface LocalProfile {
  name: string;
  college: string;
  branch: string;
  year: string;
  percentile: string;
  bio: string;
  emailAlerts: boolean;
  publicProfile: boolean;
}

export interface CapOptionEntry {
  id: string;
  collegeId: string;
  collegeName: string;
  city: string;
  branch: string;
  category: ReservationCategory;
  effectiveCutoff: number;
  probability: number;
}

export interface PrepTopic {
  id: string;
  domain: 'DSA' | 'Core CS' | 'System & Interviews';
  name: string;
  completed: number;
  total: number;
}

export type DriveStatus = 'Saved' | 'Applied' | 'OA Cleared' | 'Interview' | 'Offer';

export interface PlacementDrive {
  id: string;
  company: string;
  role: string;
  location: string;
  ctcLpa: number;
  minCgpa: number;
  deadline: string;
  status: DriveStatus;
  notes?: string;
}

export interface LocalWorkspaceState {
  joinedClubIds: string[];
  clubMemberDeltas: Record<string, number>;
  votedIssueIds: string[];
  issueUpvoteDeltas: Record<string, number>;
  issueStatusOverrides: Record<string, Issue['status']>;
  customIssues: Issue[];
  customSkills: Skill[];
  removedSkillIds: string[];
  appliedOpportunityIds: string[];
  customOpportunities: Opportunity[];
  enrolledCourseIds: string[];
  rsvpedEventIds: string[];
  shortlistedCollegeIds: string[];
  customColleges: College[];
  customReviews: Record<string, Review[]>;
  capOptionForm: CapOptionEntry[];
  academicSubjects: AcademicSubject[];
  prepTopics: PrepTopic[];
  placementDrives: PlacementDrive[];
  profile: LocalProfile;
  activities: ActivityEntry[];
}

export const DEFAULT_LOCAL_PROFILE: LocalProfile = {
  name: 'Aarav Deshmukh',
  college: 'PICT Pune',
  branch: 'Computer Engineering',
  year: 'BE (Final Year)',
  percentile: '96.4',
  bio: 'Final-year Computer Engineering student building full-stack systems and preparing for product engineering placements.',
  emailAlerts: true,
  publicProfile: true,
};

const DEFAULT_ACTIVITIES: ActivityEntry[] = [
  { id: 'a1', type: 'cap', title: 'Added COEP & PICT to CAP Option Form', date: '1 day ago' },
  { id: 'a2', type: 'issue', title: 'Followed issue: "Wi-Fi in Library is down"', date: '2 days ago' },
  { id: 'a3', type: 'club', title: 'Joined Google Developer Student Club', date: '5 days ago' },
  { id: 'a4', type: 'skill', title: 'Added skill: "React.js" (Intermediate)', date: '1 week ago' },
];

export const DEFAULT_CAP_OPTIONS: CapOptionEntry[] = [
  {
    id: 'cap-coep-cs',
    collegeId: 'coep',
    collegeName: 'COEP Technological University',
    city: 'Pune',
    branch: 'Computer Engineering',
    category: 'OPEN',
    effectiveCutoff: 99.62,
    probability: 6,
  },
  {
    id: 'cap-pict-cs',
    collegeId: 'pict',
    collegeName: 'PICT Pune',
    city: 'Pune',
    branch: 'Computer Engineering',
    category: 'OPEN',
    effectiveCutoff: 95.41,
    probability: 70,
  },
];

export const DEFAULT_ACADEMIC_SUBJECTS: AcademicSubject[] = [
  { id: 'sub-1', semester: 5, code: 'CS301', name: 'Database Management Systems', credits: 4, grade: 'O', attended: 31, conducted: 36 },
  { id: 'sub-2', semester: 5, code: 'CS302', name: 'Computer Networks & Security', credits: 4, grade: 'A+', attended: 28, conducted: 35 },
  { id: 'sub-3', semester: 5, code: 'CS303', name: 'Theory of Computation', credits: 3, grade: 'A', attended: 21, conducted: 30 },
  { id: 'sub-4', semester: 6, code: 'CS351', name: 'Operating Systems', credits: 4, grade: 'O', attended: 34, conducted: 38 },
  { id: 'sub-5', semester: 6, code: 'CS352', name: 'Artificial Intelligence & ML', credits: 4, grade: 'A+', attended: 29, conducted: 36 },
  { id: 'sub-6', semester: 7, code: 'CS401', name: 'Distributed Systems', credits: 4, grade: 'A+', attended: 26, conducted: 32 },
  { id: 'sub-7', semester: 7, code: 'CS402', name: 'Cloud Computing Lab', credits: 2, grade: 'O', attended: 17, conducted: 20 },
  { id: 'sub-8', semester: 7, code: 'CS403', name: 'Deep Learning Elective', credits: 3, grade: 'A', attended: 18, conducted: 26 },
];

export const DEFAULT_PREP_TOPICS: PrepTopic[] = [
  { id: 'pt-1', domain: 'DSA', name: 'Arrays, Hashing & Two Pointers', completed: 26, total: 30 },
  { id: 'pt-2', domain: 'DSA', name: 'Trees, Graphs & Shortest Paths', completed: 19, total: 30 },
  { id: 'pt-3', domain: 'DSA', name: 'Dynamic Programming & Greedy', completed: 14, total: 25 },
  { id: 'pt-4', domain: 'Core CS', name: 'DBMS, Indexing & SQL Queries', completed: 16, total: 20 },
  { id: 'pt-5', domain: 'Core CS', name: 'Operating Systems & Concurrency', completed: 13, total: 18 },
  { id: 'pt-6', domain: 'Core CS', name: 'Computer Networks & HTTP/TCP', completed: 11, total: 16 },
  { id: 'pt-7', domain: 'System & Interviews', name: 'Low-Level & High-Level System Design', completed: 7, total: 12 },
  { id: 'pt-8', domain: 'System & Interviews', name: 'Capstone Project Defense & HR Mock', completed: 5, total: 8 },
];

export const DEFAULT_PLACEMENT_DRIVES: PlacementDrive[] = [
  {
    id: 'drv-1',
    company: 'Barclays India',
    role: 'Graduate Analyst — Technology',
    location: 'Pune',
    ctcLpa: 13.5,
    minCgpa: 7.5,
    deadline: '2026-12-18',
    status: 'Interview',
    notes: 'Cleared HackerEarth OA; focus on Java/SQL & System Design.',
  },
  {
    id: 'drv-2',
    company: 'PhonePe',
    role: 'Software Engineer (Backend)',
    location: 'Pune / Bengaluru',
    ctcLpa: 22.0,
    minCgpa: 8.0,
    deadline: '2026-12-22',
    status: 'OA Cleared',
    notes: 'Machine coding round scheduled next week.',
  },
  {
    id: 'drv-3',
    company: 'Deutsche Bank',
    role: 'Technology Analyst',
    location: 'Pune',
    ctcLpa: 19.6,
    minCgpa: 7.8,
    deadline: '2026-12-26',
    status: 'Applied',
    notes: 'Resume shortlisted via T&P portal.',
  },
  {
    id: 'drv-4',
    company: 'Bajaj Finserv',
    role: 'Full-Stack Developer',
    location: 'Pune',
    ctcLpa: 11.2,
    minCgpa: 7.0,
    deadline: '2026-12-29',
    status: 'Saved',
    notes: 'Strong React/TypeScript & cloud microservices focus.',
  },
  {
    id: 'drv-5',
    company: 'NVIDIA',
    role: 'Systems Software Intern + PPO',
    location: 'Pune',
    ctcLpa: 26.5,
    minCgpa: 8.5,
    deadline: '2027-01-05',
    status: 'Saved',
    notes: 'Requires strong OS, C/C++, and GPU architecture fundamentals.',
  },
];

export const EMPTY_WORKSPACE: LocalWorkspaceState = {
  joinedClubIds: ['c1'],
  clubMemberDeltas: {},
  votedIssueIds: ['i1'],
  issueUpvoteDeltas: {},
  issueStatusOverrides: {},
  customIssues: [],
  customSkills: [],
  removedSkillIds: [],
  appliedOpportunityIds: [],
  customOpportunities: [],
  enrolledCourseIds: [],
  rsvpedEventIds: ['e1'],
  shortlistedCollegeIds: ['coep', 'pict'],
  customColleges: [],
  customReviews: {},
  capOptionForm: DEFAULT_CAP_OPTIONS,
  academicSubjects: DEFAULT_ACADEMIC_SUBJECTS,
  prepTopics: DEFAULT_PREP_TOPICS,
  placementDrives: DEFAULT_PLACEMENT_DRIVES,
  profile: DEFAULT_LOCAL_PROFILE,
  activities: DEFAULT_ACTIVITIES,
};

let cachedRaw: string | null | undefined = undefined;
let cachedSnapshot: LocalWorkspaceState = EMPTY_WORKSPACE;

export function readWorkspace(): LocalWorkspaceState {
  if (typeof window === 'undefined') return EMPTY_WORKSPACE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedSnapshot;
    cachedRaw = raw;
    if (!raw) {
      cachedSnapshot = EMPTY_WORKSPACE;
      return cachedSnapshot;
    }
    const parsed = JSON.parse(raw) as Partial<LocalWorkspaceState>;
    cachedSnapshot = {
      ...EMPTY_WORKSPACE,
      ...parsed,
      profile: {
        ...DEFAULT_LOCAL_PROFILE,
        ...(parsed.profile ?? {}),
      },
      activities: Array.isArray(parsed.activities) ? parsed.activities : DEFAULT_ACTIVITIES,
      customColleges: Array.isArray(parsed.customColleges) ? parsed.customColleges : [],
      capOptionForm: Array.isArray(parsed.capOptionForm) ? parsed.capOptionForm : DEFAULT_CAP_OPTIONS,
      academicSubjects: Array.isArray(parsed.academicSubjects)
        ? parsed.academicSubjects
        : DEFAULT_ACADEMIC_SUBJECTS,
      prepTopics: Array.isArray(parsed.prepTopics) ? parsed.prepTopics : DEFAULT_PREP_TOPICS,
      placementDrives: Array.isArray(parsed.placementDrives)
        ? parsed.placementDrives
        : DEFAULT_PLACEMENT_DRIVES,
    };
    return cachedSnapshot;
  } catch {
    cachedRaw = null;
    cachedSnapshot = EMPTY_WORKSPACE;
    return cachedSnapshot;
  }
}

export function subscribeWorkspace(onStoreChange: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = () => {
    cachedRaw = undefined;
    onStoreChange();
  };
  window.addEventListener('campusos:workspace-updated', handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener('campusos:workspace-updated', handler);
    window.removeEventListener('storage', handler);
  };
}

export function writeWorkspace(
  updater: (prev: LocalWorkspaceState) => LocalWorkspaceState
): LocalWorkspaceState {
  const current = readWorkspace();
  const next = updater(current);
  if (typeof window !== 'undefined') {
    try {
      const serialized = JSON.stringify(next);
      window.localStorage.setItem(STORAGE_KEY, serialized);
      cachedRaw = serialized;
      cachedSnapshot = next;
      window.dispatchEvent(new Event('campusos:workspace-updated'));
    } catch {
      // Ignore quota errors in restricted browsers.
    }
  }
  return next;
}

export function replaceLocalWorkspace(next: Partial<LocalWorkspaceState>): LocalWorkspaceState {
  return writeWorkspace(() => ({
    ...EMPTY_WORKSPACE,
    ...next,
    profile: {
      ...DEFAULT_LOCAL_PROFILE,
      ...(next.profile ?? {}),
    },
    activities: Array.isArray(next.activities) ? next.activities : DEFAULT_ACTIVITIES,
    customColleges: Array.isArray(next.customColleges) ? next.customColleges : [],
    capOptionForm: Array.isArray(next.capOptionForm) ? next.capOptionForm : DEFAULT_CAP_OPTIONS,
    academicSubjects: Array.isArray(next.academicSubjects)
      ? next.academicSubjects
      : DEFAULT_ACADEMIC_SUBJECTS,
    prepTopics: Array.isArray(next.prepTopics) ? next.prepTopics : DEFAULT_PREP_TOPICS,
    placementDrives: Array.isArray(next.placementDrives)
      ? next.placementDrives
      : DEFAULT_PLACEMENT_DRIVES,
  }));
}

export function resetLocalWorkspace(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    cachedRaw = null;
    cachedSnapshot = EMPTY_WORKSPACE;
    window.dispatchEvent(new Event('campusos:workspace-updated'));
  } catch {
    // ignore storage errors
  }
}

export function recordActivity(
  prev: LocalWorkspaceState,
  entry: Omit<ActivityEntry, 'id' | 'date'>
): ActivityEntry[] {
  const newItem: ActivityEntry = {
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    date: 'Just now',
    ...entry,
  };
  return [newItem, ...prev.activities].slice(0, 15);
}
