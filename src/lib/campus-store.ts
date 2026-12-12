'use client';

import { useSyncExternalStore } from 'react';
import type {
  DynamicFormField,
  FeeItem,
  NoDuesDepartment,
  ProjectMilestone,
  ScholarshipRecord,
  WorkflowItem,
  WorkflowStatus,
} from './campus-ops';

const OPS_STORAGE_KEY = 'campusos_ops_workspace_v1';
const GOVERNANCE_FLAGS_KEY = 'campusos_governance_flags_v1';
const GOVERNANCE_AUDIT_KEY = 'campusos_governance_audit_v1';

export interface CertificateRecord {
  id: string;
  type: 'Bonafide' | 'Transcript' | 'Transfer (TC)' | 'Character' | 'Migration' | 'Uploaded Document';
  title: string;
  purpose: string;
  requestedAt: string;
  status: 'Verified' | 'Issued' | 'Under Review' | 'Rejected';
  verificationHash: string;
}

export interface InternshipRecord {
  id: string;
  company: string;
  role: string;
  mentor: string;
  duration: string;
  stipend: string;
  status: 'Applied' | 'Ongoing' | 'Completed' | 'Credits Approved';
}

export interface AlumniMentor {
  id: string;
  name: string;
  batch: string;
  branch: string;
  company: string;
  role: string;
  expertise: string;
  availability: string;
}

export interface MentorshipRequest {
  id: string;
  mentorId: string;
  mentorName: string;
  topic: string;
  slot: string;
  status: 'Requested' | 'Confirmed';
  createdAt: string;
}

export interface ServiceBooking {
  id: string;
  service: string;
  category: 'Library' | 'Lab' | 'Hostel' | 'Transit' | 'Canteen';
  details: string;
  slot: string;
  status: 'Confirmed' | 'Pending';
}

export interface SafetySupportTicket {
  id: string;
  type: 'Counseling' | 'Medical' | 'Anti-Ragging' | 'Campus Safety SOS';
  subject: string;
  details: string;
  anonymous: boolean;
  status: 'Open' | 'Scheduled' | 'Resolved';
  createdAt: string;
}

export interface WellnessEntry {
  id: string;
  date: string;
  mood: 'Balanced' | 'Focused' | 'Stressed' | 'Exhausted';
  sleepHours: number;
  note: string;
}

export interface DynamicFormDefinition {
  id: string;
  title: string;
  department: string;
  description: string;
  fields: DynamicFormField[];
  createdAt: string;
}

export interface DynamicFormSubmission {
  id: string;
  formId: string;
  formTitle: string;
  submittedBy: string;
  submittedAt: string;
  values: Record<string, string | boolean>;
}

export interface CampusNotification {
  id: string;
  category: 'Academic' | 'Approvals' | 'Placements' | 'Events' | 'Safety';
  title: string;
  body: string;
  channels: string[];
  createdAt: string;
  read: boolean;
}

export interface GuardianMeeting {
  id: string;
  faculty: string;
  topic: string;
  preferredDate: string;
  mode: 'In-Person' | 'Video Call';
  status: 'Requested' | 'Scheduled' | 'Cancelled';
}

export interface MarketplaceItem {
  id: string;
  title: string;
  category: 'Textbooks' | 'Lab Kits' | 'Electronics' | 'Notes';
  price: number;
  condition: 'Like New' | 'Good' | 'Used';
  seller: string;
  reserved: boolean;
  reservedBy?: string;
}

export interface HackathonTeam {
  id: string;
  event: string;
  projectIdea: string;
  neededRoles: string;
  membersCount: number;
  maxMembers: number;
  lead: string;
  joined: boolean;
}

export interface InstitutionTenant {
  id: string;
  name: string;
  city: string;
  students: number;
  verified: boolean;
  smartQrEnabled: boolean;
  aiAssistantEnabled: boolean;
  guardianPortalEnabled: boolean;
}

export interface AuditLogEntry {
  id: string;
  actor: string;
  action: string;
  module: string;
  timestamp: string;
}

export interface CampusOpsState {
  certificates: CertificateRecord[];
  noDues: NoDuesDepartment[];
  fees: FeeItem[];
  scholarships: ScholarshipRecord[];
  projectMeta: {
    title: string;
    domain: string;
    guide: string;
    team: string;
    repoUrl: string;
  };
  milestones: ProjectMilestone[];
  internships: InternshipRecord[];
  mentorshipRequests: MentorshipRequest[];
  serviceBookings: ServiceBooking[];
  safetyTickets: SafetySupportTicket[];
  wellnessLogs: WellnessEntry[];
  dynamicForms: DynamicFormDefinition[];
  formSubmissions: DynamicFormSubmission[];
  workflows: WorkflowItem[];
  notifications: CampusNotification[];
  notificationChannels: string[];
  guardianMeetings: GuardianMeeting[];
  marketplaceItems: MarketplaceItem[];
  hackathonTeams: HackathonTeam[];
  institutions: InstitutionTenant[];
  auditLogs: AuditLogEntry[];
}

export const ALUMNI_DIRECTORY: AlumniMentor[] = [
  {
    id: 'al-1',
    name: 'Snehal Joshi',
    batch: '2021',
    branch: 'Computer Engineering',
    company: 'Google India',
    role: 'Software Engineer II',
    expertise: 'Distributed Systems, DSA & Product Interviews',
    availability: 'Sat 5:00 PM IST',
  },
  {
    id: 'al-2',
    name: 'Rohan Kulkarni',
    batch: '2020',
    branch: 'IT',
    company: 'NVIDIA Pune',
    role: 'Senior Systems Engineer',
    expertise: 'C++, OS Internals, GPU & Embedded Systems',
    availability: 'Sun 11:00 AM IST',
  },
  {
    id: 'al-3',
    name: 'Meera Patil',
    batch: '2019',
    branch: 'E&TC',
    company: 'Barclays',
    role: 'AVP Technology',
    expertise: 'FinTech Architecture, Campus-to-Corporate & Resume Review',
    availability: 'Wed 7:30 PM IST',
  },
  {
    id: 'al-4',
    name: 'Aditya Deshpande',
    batch: '2022',
    branch: 'Computer Engineering',
    company: 'Carnegie Mellon Univ (MS)',
    role: 'Graduate Researcher',
    expertise: 'MS/GRE Applications, IEEE Research Papers & AI/ML',
    availability: 'Sat 8:00 PM IST',
  },
];

export function generateVerificationHash(seed: string): string {
  let h1 = 0xdeadbeef ^ seed.length;
  let h2 = 0x41c6ce57 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    const ch = seed.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  const part1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const part2 = (h2 >>> 0).toString(16).padStart(8, '0');
  return `COS-${part1.toUpperCase()}-${part2.toUpperCase()}`;
}

export const DEFAULT_CAMPUS_OPS: CampusOpsState = {
  certificates: [
    {
      id: 'cert-1',
      type: 'Bonafide',
      title: 'Bonafide Student Certificate (AY 2026-27)',
      purpose: 'Education Loan & MahaDBT Renewal',
      requestedAt: '2026-11-18',
      status: 'Issued',
      verificationHash: 'COS-8F4A92C1-3B71E04D',
    },
    {
      id: 'cert-2',
      type: 'Uploaded Document',
      title: 'MHT-CET 2023 Official Scorecard',
      purpose: 'CAP Admission Verification Vault',
      requestedAt: '2026-08-10',
      status: 'Verified',
      verificationHash: 'COS-4D19A77E-9A22C51B',
    },
    {
      id: 'cert-3',
      type: 'Transcript',
      title: 'Provisional Sem 1–6 Consolidated Transcript',
      purpose: 'Campus Placement & MS Applications',
      requestedAt: '2026-12-02',
      status: 'Under Review',
      verificationHash: 'COS-71C3B902-5E80A11F',
    },
  ],
  noDues: [
    { id: 'nd-1', department: 'Central Library', officer: 'Dr. S. Gokhale', status: 'Cleared', remarks: 'All 4 borrowed books returned.', updatedAt: '2026-12-01' },
    { id: 'nd-2', department: 'Computer Engineering Lab', officer: 'Prof. V. Kulkarni', status: 'Cleared', remarks: 'Lab kit & workstation verified.', updatedAt: '2026-12-02' },
    { id: 'nd-3', department: 'Training & Placement Cell', officer: 'Prof. M. Joshi', status: 'Cleared', remarks: 'Placement exit form completed.', updatedAt: '2026-12-03' },
    { id: 'nd-4', department: 'Accounts & Scholarship Desk', officer: 'R. Shinde', status: 'Action Required', remarks: 'Remaining ₹18,000 tuition balance pending.', updatedAt: '2026-12-04' },
    { id: 'nd-5', department: 'Hostel & Mess Office', officer: 'Warden K. Patil', status: 'Pending', remarks: 'Awaiting room key inspection.', updatedAt: '2026-12-05' },
    { id: 'nd-6', department: 'HOD & Academic Dean', officer: 'Dr. A. Deshmukh', status: 'Pending', remarks: 'Final sign-off after Accounts & Hostel.', updatedAt: '2026-12-05' },
  ],
  fees: [
    { id: 'fee-1', label: 'BE Annual Tuition Fee', term: 'AY 2026-27', amount: 115000, paid: 52000, dueDate: '2027-01-15' },
    { id: 'fee-2', label: 'University Exam & Lab Fee', term: 'Sem 7 & 8', amount: 8500, paid: 8500, dueDate: '2026-11-30' },
    { id: 'fee-3', label: 'Hostel & Mess Charges', term: 'Term 1', amount: 42500, paid: 42500, dueDate: '2026-10-15' },
  ],
  scholarships: [
    {
      id: 'sch-1',
      scheme: 'MahaDBT Rajarshi Shahu EBC (50% Tuition)',
      applicationId: '2627DTE10048921',
      amount: 45000,
      status: 'Sanctioned',
    },
    {
      id: 'sch-2',
      scheme: 'AICTE Pragati / Merit Technical Grant',
      applicationId: 'AICTE-MH-2026-8841',
      amount: 12000,
      status: 'Verified',
    },
  ],
  projectMeta: {
    title: 'SmartNexus: Unified AI College Discovery & Campus Operations Platform',
    domain: 'Full-Stack Web Engineering & Applied AI',
    guide: 'Dr. P. R. Deshpande (Dept. of Computer Engineering)',
    team: 'Aarav Deshmukh, Riya Kulkarni, Siddharth Kale, Tanvi More',
    repoUrl: 'github.com/smartnexus-capstone/platform',
  },
  milestones: [
    { id: 'ms-1', phase: '01. Problem Statement & Synopsis Approval', dueDate: '2026-08-20', status: 'Completed', deliverable: 'Signed Synopsis & Guide Allocation' },
    { id: 'ms-2', phase: '02. Literature Survey & IEEE SRS Document', dueDate: '2026-09-25', status: 'Completed', deliverable: 'SRS v1.0 & Competitive Matrix' },
    { id: 'ms-3', phase: '03. Database Schema & System Architecture', dueDate: '2026-10-30', status: 'Completed', deliverable: 'Supabase ER Diagram & RLS Policies' },
    { id: 'ms-4', phase: '04. Core Platform Implementation & Testing', dueDate: '2026-12-20', status: 'In Progress', deliverable: 'Live Full-Stack Deployment + Unit Tests' },
    { id: 'ms-5', phase: '05. Research Paper & Final External Viva', dueDate: '2027-04-15', status: 'Pending', deliverable: 'IEEE Paper Draft & Blackbook Thesis' },
  ],
  internships: [
    {
      id: 'int-1',
      company: 'Persistent Systems, Pune',
      role: 'Summer Software Engineering Intern',
      mentor: 'Aniket Sawant (Tech Lead)',
      duration: 'May 2026 – Jul 2026 (8 weeks)',
      stipend: '₹25,000 / month',
      status: 'Credits Approved',
    },
    {
      id: 'int-2',
      company: 'SmartNexus Open Innovation Lab',
      role: 'Full-Stack Capstone Researcher',
      mentor: 'Dr. P. R. Deshpande',
      duration: 'Aug 2026 – Present',
      stipend: '4 Academic Credits',
      status: 'Ongoing',
    },
  ],
  mentorshipRequests: [
    {
      id: 'mr-1',
      mentorId: 'al-1',
      mentorName: 'Snehal Joshi',
      topic: 'System Design mock review for product-based placements',
      slot: 'Sat 5:00 PM IST',
      status: 'Confirmed',
      createdAt: '2026-12-03',
    },
  ],
  serviceBookings: [
    {
      id: 'sb-1',
      service: 'Central Library Quiet Pod #4',
      category: 'Library',
      details: 'Group study booking for capstone presentation rehearsal',
      slot: 'Tomorrow · 4:00 PM – 6:00 PM',
      status: 'Confirmed',
    },
    {
      id: 'sb-2',
      service: 'GPU Compute Node #2 (AI Lab)',
      category: 'Lab',
      details: 'Model evaluation & benchmark runs',
      slot: 'Thu · 2:00 PM – 5:00 PM',
      status: 'Confirmed',
    },
  ],
  safetyTickets: [
    {
      id: 'st-1',
      type: 'Counseling',
      subject: 'Final-year placement stress & interview anxiety check-in',
      details: 'Requested 30-min confidential counseling session with campus counselor.',
      anonymous: false,
      status: 'Scheduled',
      createdAt: '2026-12-04',
    },
  ],
  wellnessLogs: [
    { id: 'wl-1', date: '2026-12-06', mood: 'Focused', sleepHours: 7.5, note: 'Completed DBMS mock and capstone milestones.' },
    { id: 'wl-2', date: '2026-12-08', mood: 'Balanced', sleepHours: 7, note: 'Good gym session after lab hours.' },
  ],
  dynamicForms: [
    {
      id: 'df-1',
      title: 'Industrial Visit Consent & Emergency Form',
      department: 'Computer Engineering',
      description: 'Mandatory consent form for the Pune IT Park & Data Center industrial visit.',
      createdAt: '2026-11-28',
      fields: [
        { id: 'f-name', label: 'Student Full Name', type: 'text', required: true },
        { id: 'f-prn', label: 'University PRN Number', type: 'text', required: true },
        { id: 'f-bus', label: 'Pickup Point', type: 'select', required: true, options: ['Main Gate', 'Shivajinagar', 'Swargate', 'Katraj'] },
        { id: 'f-consent', label: 'Parent/Guardian emergency contact verified', type: 'checkbox', required: true },
      ],
    },
    {
      id: 'df-2',
      title: 'Semester 7 Course & Lab Infrastructure Feedback',
      department: 'IQAC Quality Cell',
      description: 'Anonymous academic audit covering lab hardware, syllabus coverage, and faculty mentoring.',
      createdAt: '2026-12-01',
      fields: [
        { id: 'f-course', label: 'Subject Name', type: 'text', required: true },
        { id: 'f-rating', label: 'Overall Rating (1-5)', type: 'number', required: true },
        { id: 'f-notes', label: 'Suggestions for improvement', type: 'textarea', required: false },
      ],
    },
  ],
  formSubmissions: [
    {
      id: 'sub-init-1',
      formId: 'df-1',
      formTitle: 'Industrial Visit Consent & Emergency Form',
      submittedBy: 'Aarav Deshmukh',
      submittedAt: '2026-12-02',
      values: {
        'f-name': 'Aarav Deshmukh',
        'f-prn': '72348192M',
        'f-bus': 'Main Gate',
        'f-consent': true,
      },
    },
  ],
  workflows: [
    {
      id: 'wf-1',
      module: 'Certificate',
      title: 'Provisional Sem 1–6 Consolidated Transcript',
      requester: 'Aarav Deshmukh (BE CS)',
      department: 'Exam Section',
      submittedAt: '2026-12-02',
      status: 'Pending',
      notes: 'Required for campus placement document verification.',
    },
    {
      id: 'wf-2',
      module: 'No-Dues',
      title: 'Hostel & Mess No-Dues Clearance',
      requester: 'Aarav Deshmukh (BE CS)',
      department: 'Hostel Office',
      submittedAt: '2026-12-05',
      status: 'Pending',
      notes: 'Room B-214 inspection requested.',
    },
    {
      id: 'wf-3',
      module: 'Project',
      title: 'Capstone Mid-Sem Architecture Review Sign-Off',
      requester: 'Group #14 (SmartNexus)',
      department: 'Computer Engineering',
      submittedAt: '2026-11-29',
      status: 'Approved',
      notes: 'Schema & RLS architecture approved by guide.',
    },
    {
      id: 'wf-4',
      module: 'Scholarship',
      title: 'MahaDBT EBC 50% Fee Waiver Verification',
      requester: 'Aarav Deshmukh (BE CS)',
      department: 'Accounts Desk',
      submittedAt: '2026-11-15',
      status: 'Approved',
      notes: 'Income certificate & CAP allotment verified.',
    },
  ],
  notifications: [
    {
      id: 'nt-1',
      category: 'Placements',
      title: 'Barclays India Technical Interview Shortlist Published',
      body: 'Shortlisted BE CS/IT candidates must report to Seminar Hall A at 9:30 AM with printed Skill Passport & resume.',
      channels: ['In-App', 'Email'],
      createdAt: '2 hours ago',
      read: false,
    },
    {
      id: 'nt-2',
      category: 'Academic',
      title: '75% Attendance Warning: Deep Learning Elective (69.2%)',
      body: 'Attend the next 6 consecutive lectures to clear the mandatory 75% SPPU exam eligibility threshold.',
      channels: ['In-App', 'SMS'],
      createdAt: '5 hours ago',
      read: false,
    },
    {
      id: 'nt-3',
      category: 'Approvals',
      title: 'MahaDBT EBC Scholarship (₹45,000) Sanctioned',
      body: 'Your tuition waiver has been applied to the AY 2026-27 Fee Ledger by the Accounts Desk.',
      channels: ['In-App', 'Email', 'WhatsApp'],
      createdAt: '1 day ago',
      read: true,
    },
    {
      id: 'nt-4',
      category: 'Events',
      title: 'Smart India Hackathon Internal Round Registration Open',
      body: 'Form a 4–6 member interdisciplinary team in the Campus Marketplace & Hackathon Hub before Friday.',
      channels: ['In-App', 'Push'],
      createdAt: '2 days ago',
      read: true,
    },
    {
      id: 'nt-5',
      category: 'Events',
      title: 'MHT-CET 2026 CAP Round 1 Option Form Window Open',
      body: 'Shortlist your preferred Maharashtra DTE engineering campuses and export your priority-ordered CAP Option Form.',
      channels: ['In-App', 'Email'],
      createdAt: '3 hours ago',
      read: false,
    },
  ],
  guardianMeetings: [
    {
      id: 'gm-1',
      faculty: 'Dr. P. R. Deshpande (Class Mentor)',
      topic: 'Final-year project timeline & placement progress update',
      preferredDate: '2026-12-19',
      mode: 'Video Call',
      status: 'Scheduled',
    },
  ],
  marketplaceItems: [
    {
      id: 'mk-1',
      title: 'CLRS Introduction to Algorithms (4th Ed.)',
      category: 'Textbooks',
      price: 650,
      condition: 'Like New',
      seller: 'Riya K. (BE CS)',
      reserved: false,
    },
    {
      id: 'mk-2',
      title: 'ESP32 + Sensor IoT Capstone Starter Kit',
      category: 'Lab Kits',
      price: 1200,
      condition: 'Good',
      seller: 'Pranav M. (BE E&TC)',
      reserved: false,
    },
    {
      id: 'mk-3',
      title: 'Casio fx-991EX ClassWiz Scientific Calculator',
      category: 'Electronics',
      price: 750,
      condition: 'Like New',
      seller: 'Tanvi S. (TE IT)',
      reserved: false,
    },
    {
      id: 'mk-4',
      title: 'SPPU Sem 7 Distributed Systems + AI Printed Notes',
      category: 'Notes',
      price: 250,
      condition: 'Good',
      seller: 'Siddharth K. (BE CS)',
      reserved: false,
    },
  ],
  hackathonTeams: [
    {
      id: 'ht-1',
      event: 'Smart India Hackathon 2026',
      projectIdea: 'AI-powered Smart Traffic & Ambulance Green Corridor',
      neededRoles: 'Computer Vision / FastAPI Backend',
      membersCount: 4,
      maxMembers: 6,
      lead: 'Ananya Deshmukh',
      joined: false,
    },
    {
      id: 'ht-2',
      event: 'COEP MindSpark FinTech Track',
      projectIdea: 'Zero-Knowledge Student Credential & Scholarship Verifier',
      neededRoles: 'Next.js Frontend / Postgres',
      membersCount: 3,
      maxMembers: 4,
      lead: 'Omkar Jadhav',
      joined: true,
    },
  ],
  institutions: [
    { id: 'coep', name: 'COEP Technological University', city: 'Pune', students: 4500, verified: true, smartQrEnabled: true, aiAssistantEnabled: true, guardianPortalEnabled: true },
    { id: 'vjti', name: 'VJTI Mumbai', city: 'Mumbai', students: 3800, verified: true, smartQrEnabled: true, aiAssistantEnabled: true, guardianPortalEnabled: true },
    { id: 'pict', name: 'PICT Pune', city: 'Pune', students: 3000, verified: true, smartQrEnabled: true, aiAssistantEnabled: true, guardianPortalEnabled: true },
    { id: 'vit', name: 'VIT Pune', city: 'Pune', students: 4200, verified: true, smartQrEnabled: false, aiAssistantEnabled: true, guardianPortalEnabled: true },
    { id: 'spit-mumbai', name: 'SPIT Mumbai', city: 'Mumbai', students: 1800, verified: false, smartQrEnabled: false, aiAssistantEnabled: true, guardianPortalEnabled: false },
  ],
  notificationChannels: ['In-App', 'Email', 'WhatsApp'],
  auditLogs: [
    { id: 'al-init-1', actor: 'Accounts Desk', action: 'Sanctioned MahaDBT EBC ₹45,000 waiver', module: 'Fees & Scholarships', timestamp: '2026-12-06 11:20' },
    { id: 'al-init-2', actor: 'Dr. P. R. Deshpande', action: 'Approved Capstone ER Schema & RLS milestone', module: 'Workflow Engine', timestamp: '2026-12-04 16:05' },
    { id: 'al-init-3', actor: 'Super Admin', action: 'Enabled Smart QR Attendance for PICT Pune', module: 'Platform Config', timestamp: '2026-12-02 09:45' },
  ],
};

function readGovernanceFlagOverrides(): Record<string, InstitutionTenant> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(GOVERNANCE_FLAGS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, InstitutionTenant>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function readGovernanceAuditOverrides(): AuditLogEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(GOVERNANCE_AUDIT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as AuditLogEntry[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function persistGovernanceOverride(tenant: InstitutionTenant, auditEntry: AuditLogEntry): void {
  if (typeof window === 'undefined') return;
  try {
    const flags = readGovernanceFlagOverrides();
    flags[tenant.id] = tenant;
    window.localStorage.setItem(GOVERNANCE_FLAGS_KEY, JSON.stringify(flags));

    const audits = readGovernanceAuditOverrides().filter((a) => a.id !== auditEntry.id);
    window.localStorage.setItem(
      GOVERNANCE_AUDIT_KEY,
      JSON.stringify([auditEntry, ...audits].slice(0, 50))
    );
  } catch {
    // Ignore storage quota errors
  }
}

function mergeGovernanceIntoOps(base: CampusOpsState): CampusOpsState {
  const flagOverrides = readGovernanceFlagOverrides();
  const auditOverrides = readGovernanceAuditOverrides();
  const overrideIds = Object.keys(flagOverrides);
  if (overrideIds.length === 0 && auditOverrides.length === 0) return base;

  const mergedInstitutions = base.institutions.map((inst) => flagOverrides[inst.id] ?? inst);
  const existingIds = new Set(mergedInstitutions.map((i) => i.id));
  const extraInstitutions = overrideIds
    .filter((id) => !existingIds.has(id))
    .map((id) => flagOverrides[id]);

  const existingAuditIds = new Set(base.auditLogs.map((a) => a.id));
  const extraAudits = auditOverrides.filter((a) => !existingAuditIds.has(a.id));

  return {
    ...base,
    institutions: [...extraInstitutions, ...mergedInstitutions],
    auditLogs: [...extraAudits, ...base.auditLogs],
  };
}

let cachedOpsRaw: string | null | undefined = undefined;
let cachedOpsSnapshot: CampusOpsState = DEFAULT_CAMPUS_OPS;

export function readCampusOps(): CampusOpsState {
  if (typeof window === 'undefined') return DEFAULT_CAMPUS_OPS;
  try {
    const opsRaw = window.localStorage.getItem(OPS_STORAGE_KEY);
    const govRaw = window.localStorage.getItem(GOVERNANCE_FLAGS_KEY);
    const govAuditRaw = window.localStorage.getItem(GOVERNANCE_AUDIT_KEY);
    const compositeKey = `${opsRaw ?? ''}||${govRaw ?? ''}||${govAuditRaw ?? ''}`;
    if (compositeKey === cachedOpsRaw) return cachedOpsSnapshot;
    cachedOpsRaw = compositeKey;
    if (!opsRaw) {
      cachedOpsSnapshot = mergeGovernanceIntoOps(DEFAULT_CAMPUS_OPS);
      return cachedOpsSnapshot;
    }
    const parsed = JSON.parse(opsRaw) as Partial<CampusOpsState>;
    const hydrated: CampusOpsState = {
      ...DEFAULT_CAMPUS_OPS,
      ...parsed,
      notificationChannels:
        Array.isArray(parsed.notificationChannels) && parsed.notificationChannels.length > 0
          ? parsed.notificationChannels
          : DEFAULT_CAMPUS_OPS.notificationChannels,
      projectMeta: { ...DEFAULT_CAMPUS_OPS.projectMeta, ...(parsed.projectMeta ?? {}) },
    };
    cachedOpsSnapshot = mergeGovernanceIntoOps(hydrated);
    return cachedOpsSnapshot;
  } catch {
    cachedOpsRaw = null;
    cachedOpsSnapshot = DEFAULT_CAMPUS_OPS;
    return cachedOpsSnapshot;
  }
}

export function subscribeCampusOps(onChange: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = () => {
    cachedOpsRaw = undefined;
    onChange();
  };
  window.addEventListener('campusos:ops-updated', handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener('campusos:ops-updated', handler);
    window.removeEventListener('storage', handler);
  };
}

export function writeCampusOps(updater: (prev: CampusOpsState) => CampusOpsState): CampusOpsState {
  const current = readCampusOps();
  const next = updater(current);
  if (typeof window !== 'undefined') {
    try {
      const serialized = JSON.stringify(next);
      window.localStorage.setItem(OPS_STORAGE_KEY, serialized);
      const govRaw = window.localStorage.getItem(GOVERNANCE_FLAGS_KEY);
      const govAuditRaw = window.localStorage.getItem(GOVERNANCE_AUDIT_KEY);
      cachedOpsRaw = `${serialized}||${govRaw ?? ''}||${govAuditRaw ?? ''}`;
      cachedOpsSnapshot = next;
      window.dispatchEvent(new Event('campusos:ops-updated'));
    } catch {
      // Ignore storage quota errors
    }
  }
  return next;
}

export function replaceCampusOps(next: Partial<CampusOpsState>): CampusOpsState {
  return writeCampusOps(() =>
    mergeGovernanceIntoOps({
      ...DEFAULT_CAMPUS_OPS,
      ...next,
    })
  );
}

export function resetCampusOps(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(OPS_STORAGE_KEY);
    // Keep platform-wide Super Admin governance flags intact across user sign-out/sign-in sessions
    cachedOpsRaw = undefined;
    cachedOpsSnapshot = readCampusOps();
    window.dispatchEvent(new Event('campusos:ops-updated'));
  } catch {
    // ignore storage errors
  }
}

export function useCampusOps(): CampusOpsState {
  return useSyncExternalStore(subscribeCampusOps, readCampusOps, () => DEFAULT_CAMPUS_OPS);
}

/** Filters campus notifications by active user role so Aspirants & Guardians only see relevant alerts. */
export function filterNotificationsForRole(
  notifications: CampusNotification[],
  role: 'prospective' | 'student' | 'guardian' | 'college_admin' | 'super_admin'
): CampusNotification[] {
  if (role === 'student' || role === 'college_admin' || role === 'super_admin') {
    return notifications;
  }
  if (role === 'prospective') {
    return notifications.filter((n) => {
      if (n.category === 'Placements' || n.category === 'Approvals') return false;
      const text = `${n.title} ${n.body}`.toLowerCase();
      if (
        /75% attendance|deep learning|interview shortlist|barclays|semester exam|mahadbt|ebc scholarship|fee ledger|no-dues|bonafide|internal round|campus marketplace|hackathon hub|tuition waiver|accounts desk/i.test(
          text
        )
      ) {
        return false;
      }
      return true;
    });
  }
  // guardian: show Academic (attendance), Approvals (fees/clearances), Safety, and general Events; hide student placement shortlists & CAP admissions alerts
  return notifications.filter((n) => {
    if (n.category === 'Placements') return false;
    const text = `${n.title} ${n.body}`.toLowerCase();
    if (/mht-cet.*cap round/i.test(text)) return false;
    return true;
  });
}

/** Resolves Super Admin institution feature flags for the active campus (defaults to enabled if not explicitly toggled off). */
export function getInstitutionFeatureFlags(
  ops: CampusOpsState,
  collegeNameOrId?: string
): {
  institutionName: string;
  verified: boolean;
  smartQrEnabled: boolean;
  aiAssistantEnabled: boolean;
  guardianPortalEnabled: boolean;
} {
  const needle = (collegeNameOrId ?? '').trim().toLowerCase();
  const matched = needle
    ? ops.institutions.find(
        (i) =>
          i.id.toLowerCase() === needle ||
          needle.includes(i.name.toLowerCase()) ||
          i.name.toLowerCase().includes(needle.split('(')[0].trim())
      )
    : undefined;

  // If the user's specific college has an explicit override in ops.institutions, use it;
  // otherwise also honor if the flagship tenant (or all matching tenants) toggled a feature off.
  const tenant = matched ?? ops.institutions[0];
  if (!tenant) {
    return {
      institutionName: collegeNameOrId || 'SmartNexus Institution',
      verified: true,
      smartQrEnabled: true,
      aiAssistantEnabled: true,
      guardianPortalEnabled: true,
    };
  }
  return {
    institutionName: tenant.name,
    verified: tenant.verified,
    smartQrEnabled: tenant.smartQrEnabled,
    aiAssistantEnabled: tenant.aiAssistantEnabled,
    guardianPortalEnabled: tenant.guardianPortalEnabled,
  };
}

function nowStamp(): string {
  return new Date().toISOString().slice(0, 16).replace('T', ' ');
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

// --- Action Helpers ---

export function requestCertificate(input: {
  type: CertificateRecord['type'];
  title: string;
  purpose: string;
  requester: string;
}) {
  const hash = generateVerificationHash(`${input.title}-${Date.now()}`);
  const cert: CertificateRecord = {
    id: `cert-${Date.now()}`,
    type: input.type,
    title: input.title,
    purpose: input.purpose,
    requestedAt: todayIso(),
    status: input.type === 'Uploaded Document' ? 'Verified' : 'Under Review',
    verificationHash: hash,
  };
  writeCampusOps((prev) => ({
    ...prev,
    certificates: [cert, ...prev.certificates],
    workflows:
      input.type === 'Uploaded Document'
        ? prev.workflows
        : [
            {
              id: `wf-cert-${Date.now()}`,
              module: 'Certificate',
              title: input.title,
              requester: input.requester,
              department: 'Student Section',
              submittedAt: todayIso(),
              status: 'Pending',
              notes: input.purpose,
              linkedId: cert.id,
            },
            ...prev.workflows,
          ],
    notifications: [
      {
        id: `nt-${Date.now()}`,
        category: 'Approvals',
        title: `Document logged: ${input.title}`,
        body: `Verification seal ${hash} generated.`,
        channels: ['In-App'],
        createdAt: 'Just now',
        read: false,
      },
      ...prev.notifications,
    ],
  }));
}

export function updateNoDuesStatus(deptId: string, status: NoDuesDepartment['status'], remarks?: string) {
  writeCampusOps((prev) => {
    const dept = prev.noDues.find((d) => d.id === deptId);
    return {
      ...prev,
      noDues: prev.noDues.map((d) =>
        d.id === deptId ? { ...d, status, remarks: remarks ?? d.remarks, updatedAt: todayIso() } : d
      ),
      auditLogs: dept
        ? [
            {
              id: `al-${Date.now()}`,
              actor: dept.officer,
              action: `Updated ${dept.department} clearance to ${status}`,
              module: 'No-Dues',
              timestamp: nowStamp(),
            },
            ...prev.auditLogs,
          ]
        : prev.auditLogs,
    };
  });
}

export function recordFeePayment(feeId: string, amountToPay: number) {
  writeCampusOps((prev) => {
    const item = prev.fees.find((f) => f.id === feeId);
    if (!item || amountToPay <= 0) return prev;
    const receiptNo = `RCPT-${Date.now().toString().slice(-6)}`;
    const nextFees = prev.fees.map((f) =>
      f.id === feeId ? { ...f, paid: Math.min(f.amount, f.paid + amountToPay) } : f
    );
    const remainingTotal = nextFees.reduce((sum, f) => sum + Math.max(0, f.amount - f.paid), 0);
    const nextNoDues = prev.noDues.map((d) => {
      if (!/accounts|fee|scholarship/i.test(d.department)) return d;
      if (remainingTotal === 0) {
        return {
          ...d,
          status: 'Cleared' as const,
          remarks: `All tuition & fee dues settled (Receipt ${receiptNo}).`,
          updatedAt: todayIso(),
        };
      }
      return {
        ...d,
        remarks: `Remaining ₹${remainingTotal.toLocaleString('en-IN')} balance pending.`,
        updatedAt: todayIso(),
      };
    });

    return {
      ...prev,
      fees: nextFees,
      noDues: nextNoDues,
      notifications: [
        {
          id: `nt-fee-${Date.now()}`,
          category: 'Approvals',
          title: `Fee Payment Confirmed (${receiptNo})`,
          body: `₹${amountToPay.toLocaleString('en-IN')} recorded against ${item.label}.`,
          channels: ['In-App', 'Email'],
          createdAt: 'Just now',
          read: false,
        },
        ...prev.notifications,
      ],
      auditLogs: [
        {
          id: `al-fee-${Date.now()}`,
          actor: 'Fee Gateway',
          action: `Recorded ₹${amountToPay.toLocaleString('en-IN')} payment (${receiptNo})`,
          module: 'Fees & Scholarships',
          timestamp: nowStamp(),
        },
        ...prev.auditLogs,
      ],
    };
  });
}

export function applyScholarship(input: {
  scheme: string;
  applicationId: string;
  amount: number;
  requester?: string;
}) {
  const created: ScholarshipRecord = {
    id: `sch-${Date.now()}`,
    scheme: input.scheme,
    applicationId: input.applicationId,
    amount: input.amount,
    status: 'Applied',
  };
  writeCampusOps((prev) => ({
    ...prev,
    scholarships: [created, ...prev.scholarships],
    workflows: [
      {
        id: `wf-sch-${Date.now()}`,
        module: 'Scholarship',
        title: `${input.scheme} (₹${input.amount.toLocaleString('en-IN')})`,
        requester: input.requester || 'Student Applicant',
        department: 'Accounts Desk',
        submittedAt: todayIso(),
        status: 'Pending',
        notes: `Application ID: ${input.applicationId}`,
        linkedId: created.id,
      },
      ...prev.workflows,
    ],
  }));
}

export function toggleMilestoneStatus(milestoneId: string) {
  const cycle: Record<ProjectMilestone['status'], ProjectMilestone['status']> = {
    Pending: 'In Progress',
    'In Progress': 'Completed',
    Completed: 'Pending',
  };
  writeCampusOps((prev) => ({
    ...prev,
    milestones: prev.milestones.map((m) =>
      m.id === milestoneId ? { ...m, status: cycle[m.status] } : m
    ),
  }));
}

export function addProjectMilestone(input: Omit<ProjectMilestone, 'id'>) {
  writeCampusOps((prev) => ({
    ...prev,
    milestones: [...prev.milestones, { ...input, id: `ms-${Date.now()}` }],
  }));
}

export function addInternship(input: Omit<InternshipRecord, 'id'>) {
  writeCampusOps((prev) => ({
    ...prev,
    internships: [{ ...input, id: `int-${Date.now()}` }, ...prev.internships],
  }));
}

export function updateInternshipStatus(id: string, status: InternshipRecord['status']) {
  writeCampusOps((prev) => ({
    ...prev,
    internships: prev.internships.map((i) => (i.id === id ? { ...i, status } : i)),
  }));
}

export function requestMentorship(input: { mentorId: string; mentorName: string; topic: string; slot: string }) {
  writeCampusOps((prev) => ({
    ...prev,
    mentorshipRequests: [
      {
        id: `mr-${Date.now()}`,
        ...input,
        status: 'Requested',
        createdAt: todayIso(),
      },
      ...prev.mentorshipRequests,
    ],
  }));
}

export function updateMentorshipRequestStatus(id: string, status: MentorshipRequest['status']) {
  writeCampusOps((prev) => ({
    ...prev,
    mentorshipRequests: prev.mentorshipRequests.map((m) => (m.id === id ? { ...m, status } : m)),
    auditLogs: [
      {
        id: `al-mr-${Date.now()}`,
        actor: 'Alumni Cell',
        action: `Marked mentorship request ${id} as ${status}`,
        module: 'Services & Alumni',
        timestamp: nowStamp(),
      },
      ...prev.auditLogs,
    ],
  }));
}

export function addServiceBooking(input: Omit<ServiceBooking, 'id' | 'status'>): {
  added: boolean;
  reason?: string;
} {
  let added = false;
  let reason: string | undefined;
  writeCampusOps((prev) => {
    const duplicate = prev.serviceBookings.some(
      (b) =>
        b.service.toLowerCase() === input.service.toLowerCase() &&
        b.slot.toLowerCase() === input.slot.toLowerCase()
    );
    if (duplicate) {
      reason = 'You already hold an active reservation for this resource and time slot.';
      return prev;
    }
    added = true;
    return {
      ...prev,
      serviceBookings: [
        { ...input, id: `sb-${Date.now()}`, status: 'Confirmed' },
        ...prev.serviceBookings,
      ],
    };
  });
  return { added, reason };
}

export function cancelServiceBooking(bookingId: string) {
  writeCampusOps((prev) => ({
    ...prev,
    serviceBookings: prev.serviceBookings.filter((b) => b.id !== bookingId),
  }));
}

export function submitSafetyTicket(input: Omit<SafetySupportTicket, 'id' | 'status' | 'createdAt'>) {
  const ticketId = `SAFE-${Date.now().toString().slice(-5)}`;
  writeCampusOps((prev) => ({
    ...prev,
    safetyTickets: [
      {
        ...input,
        id: ticketId,
        status: 'Open',
        createdAt: todayIso(),
      },
      ...prev.safetyTickets,
    ],
    notifications: [
      {
        id: `nt-safe-${Date.now()}`,
        category: 'Safety',
        title: `Support Ticket Logged (${ticketId})`,
        body: `${input.type} request received by Campus Welfare & Safety Cell.`,
        channels: ['In-App'],
        createdAt: 'Just now',
        read: false,
      },
      ...prev.notifications,
    ],
  }));
}

export function updateSafetyTicketStatus(
  ticketId: string,
  status: SafetySupportTicket['status'],
  actor = 'Welfare Officer'
) {
  writeCampusOps((prev) => ({
    ...prev,
    safetyTickets: prev.safetyTickets.map((t) => (t.id === ticketId ? { ...t, status } : t)),
    auditLogs: [
      {
        id: `al-safe-${Date.now()}`,
        actor,
        action: `Updated safety ticket ${ticketId} to ${status}`,
        module: 'Campus Safety & Welfare',
        timestamp: nowStamp(),
      },
      ...prev.auditLogs,
    ],
  }));
}

export function logWellnessCheckin(input: Omit<WellnessEntry, 'id' | 'date'>) {
  writeCampusOps((prev) => ({
    ...prev,
    wellnessLogs: [{ ...input, id: `wl-${Date.now()}`, date: todayIso() }, ...prev.wellnessLogs],
  }));
}

export function createDynamicForm(input: Omit<DynamicFormDefinition, 'id' | 'createdAt'>): string {
  const newId = `df-${Date.now()}`;
  writeCampusOps((prev) => ({
    ...prev,
    dynamicForms: [
      { ...input, id: newId, createdAt: todayIso() },
      ...prev.dynamicForms,
    ],
  }));
  return newId;
}

export function deleteDynamicForm(formId: string) {
  writeCampusOps((prev) => ({
    ...prev,
    dynamicForms: prev.dynamicForms.filter((f) => f.id !== formId),
  }));
}

export function submitDynamicFormResponse(input: {
  formId: string;
  formTitle: string;
  submittedBy: string;
  values: Record<string, string | boolean>;
}) {
  writeCampusOps((prev) => ({
    ...prev,
    formSubmissions: [
      {
        id: `fsub-${Date.now()}`,
        ...input,
        submittedAt: todayIso(),
      },
      ...prev.formSubmissions,
    ],
    workflows: [
      {
        id: `wf-form-${Date.now()}`,
        module: 'Dynamic Form',
        title: input.formTitle,
        requester: input.submittedBy,
        department: 'Campus Forms',
        submittedAt: todayIso(),
        status: 'Pending',
        notes: 'Submitted via Dynamic Form Builder.',
      },
      ...prev.workflows,
    ],
  }));
}

export function updateWorkflowStatus(workflowId: string, status: WorkflowStatus, actor = 'College Admin') {
  writeCampusOps((prev) => {
    const target = prev.workflows.find((w) => w.id === workflowId);
    let nextCertificates = prev.certificates;
    let nextScholarships = prev.scholarships;
    let nextNoDues = prev.noDues;

    if (target) {
      if (target.module === 'Certificate') {
        const nextCertStatus: CertificateRecord['status'] =
          status === 'Approved' ? 'Issued' : status === 'Rejected' ? 'Rejected' : 'Under Review';
        nextCertificates = prev.certificates.map((c) => {
          const matches = target.linkedId
            ? c.id === target.linkedId
            : c.title.toLowerCase() === target.title.toLowerCase();
          return matches ? { ...c, status: nextCertStatus } : c;
        });
      } else if (target.module === 'Scholarship') {
        const nextSchStatus: ScholarshipRecord['status'] =
          status === 'Approved' ? 'Sanctioned' : status === 'Rejected' ? 'Rejected' : 'Applied';
        nextScholarships = prev.scholarships.map((s) => {
          const matches = target.linkedId
            ? s.id === target.linkedId
            : Boolean(target.notes && target.notes.includes(s.applicationId)) ||
              target.title.toLowerCase().startsWith(s.scheme.toLowerCase());
          return matches ? { ...s, status: nextSchStatus } : s;
        });
      } else if (target.module === 'No-Dues') {
        const nextNdStatus: NoDuesDepartment['status'] =
          status === 'Approved'
            ? 'Cleared'
            : status === 'Rejected'
              ? 'Action Required'
              : 'Pending';
        nextNoDues = prev.noDues.map((d) => {
          const matches = target.linkedId
            ? d.id === target.linkedId
            : d.department.toLowerCase() === target.department.toLowerCase();
          return matches
            ? {
                ...d,
                status: nextNdStatus,
                remarks:
                  status === 'Approved'
                    ? `Cleared via workflow approval by ${actor}.`
                    : `Updated to ${status} by ${actor}.`,
                updatedAt: todayIso(),
              }
            : d;
        });
      }
    }

    return {
      ...prev,
      certificates: nextCertificates,
      scholarships: nextScholarships,
      noDues: nextNoDues,
      workflows: prev.workflows.map((w) => (w.id === workflowId ? { ...w, status } : w)),
      notifications: target
        ? [
            {
              id: `nt-wf-${Date.now()}`,
              category: 'Approvals',
              title: `Workflow ${status}: ${target.title}`,
              body: `Updated by ${actor} (${target.department}).`,
              channels: ['In-App', 'Email'],
              createdAt: 'Just now',
              read: false,
            },
            ...prev.notifications,
          ]
        : prev.notifications,
      auditLogs: target
        ? [
            {
              id: `al-wf-${Date.now()}`,
              actor,
              action: `${status} "${target.title}"`,
              module: 'Workflow Engine',
              timestamp: nowStamp(),
            },
            ...prev.auditLogs,
          ]
        : prev.auditLogs,
    };
  });
}

export function toggleNotificationChannelPref(channel: string) {
  writeCampusOps((prev) => {
    const current = prev.notificationChannels ?? DEFAULT_CAMPUS_OPS.notificationChannels;
    const next = current.includes(channel)
      ? current.length > 1
        ? current.filter((c) => c !== channel)
        : current
      : [...current, channel];
    return {
      ...prev,
      notificationChannels: next,
    };
  });
}

export function markNotificationRead(id: string) {
  writeCampusOps((prev) => ({
    ...prev,
    notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
  }));
}

export function markAllNotificationsRead() {
  writeCampusOps((prev) => ({
    ...prev,
    notifications: prev.notifications.map((n) => ({ ...n, read: true })),
  }));
}

export function broadcastNotification(input: {
  category: CampusNotification['category'];
  title: string;
  body: string;
  channels: string[];
}) {
  writeCampusOps((prev) => ({
    ...prev,
    notifications: [
      {
        id: `nt-bc-${Date.now()}`,
        ...input,
        createdAt: 'Just now',
        read: false,
      },
      ...prev.notifications,
    ],
    auditLogs: [
      {
        id: `al-bc-${Date.now()}`,
        actor: 'Campus Communications',
        action: `Broadcasted "${input.title}" via ${input.channels.join(', ')}`,
        module: 'Notifications',
        timestamp: nowStamp(),
      },
      ...prev.auditLogs,
    ],
  }));
}

export function scheduleGuardianMeeting(input: Omit<GuardianMeeting, 'id' | 'status'>) {
  writeCampusOps((prev) => ({
    ...prev,
    guardianMeetings: [
      { ...input, id: `gm-${Date.now()}`, status: 'Requested' },
      ...prev.guardianMeetings,
    ],
  }));
}

export function updateGuardianMeetingStatus(
  id: string,
  status: GuardianMeeting['status'],
  actor = 'Faculty Mentor'
) {
  writeCampusOps((prev) => ({
    ...prev,
    guardianMeetings: prev.guardianMeetings.map((m) => (m.id === id ? { ...m, status } : m)),
    auditLogs: [
      {
        id: `al-gm-${Date.now()}`,
        actor,
        action: `Marked parent-mentor meeting ${id} as ${status}`,
        module: 'Guardian Portal',
        timestamp: nowStamp(),
      },
      ...prev.auditLogs,
    ],
  }));
}

export function addMarketplaceItem(input: Omit<MarketplaceItem, 'id' | 'reserved'>) {
  writeCampusOps((prev) => ({
    ...prev,
    marketplaceItems: [{ ...input, id: `mk-${Date.now()}`, reserved: false }, ...prev.marketplaceItems],
  }));
}

export function deleteMarketplaceItem(id: string) {
  writeCampusOps((prev) => ({
    ...prev,
    marketplaceItems: prev.marketplaceItems.filter((m) => m.id !== id),
  }));
}

export function toggleMarketplaceReserved(
  id: string,
  actorName?: string,
  isAdmin = false
): { ok: boolean; reason?: string } {
  let ok = false;
  let reason: string | undefined;
  const actor = (actorName ?? '').trim().toLowerCase();

  writeCampusOps((prev) => ({
    ...prev,
    marketplaceItems: prev.marketplaceItems.map((m) => {
      if (m.id !== id) return m;
      const isSeller = Boolean(actor && m.seller.toLowerCase().includes(actor));
      if (!m.reserved) {
        if (isSeller && !isAdmin) {
          reason = 'You cannot reserve your own listing.';
          return m;
        }
        ok = true;
        return { ...m, reserved: true, reservedBy: actorName || 'Student Buyer' };
      }
      const isReserver = Boolean(actor && m.reservedBy && m.reservedBy.toLowerCase() === actor);
      if (!isReserver && !isSeller && !isAdmin && m.reservedBy) {
        reason = `Reserved by ${m.reservedBy}. Only the buyer, seller, or an admin can release it.`;
        return m;
      }
      ok = true;
      return { ...m, reserved: false, reservedBy: undefined };
    }),
  }));

  return { ok, reason };
}

export function addHackathonTeam(input: Omit<HackathonTeam, 'id' | 'joined'>) {
  writeCampusOps((prev) => ({
    ...prev,
    hackathonTeams: [{ ...input, id: `ht-${Date.now()}`, joined: true }, ...prev.hackathonTeams],
  }));
}

export function deleteHackathonTeam(id: string) {
  writeCampusOps((prev) => ({
    ...prev,
    hackathonTeams: prev.hackathonTeams.filter((t) => t.id !== id),
  }));
}

export function toggleJoinHackathonTeam(id: string): { ok: boolean; reason?: string } {
  let ok = false;
  let reason: string | undefined;
  writeCampusOps((prev) => ({
    ...prev,
    hackathonTeams: prev.hackathonTeams.map((t) => {
      if (t.id !== id) return t;
      if (!t.joined && t.membersCount >= t.maxMembers) {
        reason = 'This squad is already at full capacity.';
        return t;
      }
      if (t.joined && t.membersCount <= 1) {
        reason = 'You are the sole team lead. Disband the squad instead of leaving it empty.';
        return t;
      }
      ok = true;
      return {
        ...t,
        joined: !t.joined,
        membersCount: t.joined
          ? Math.max(1, t.membersCount - 1)
          : Math.min(t.maxMembers, t.membersCount + 1),
      };
    }),
  }));
  return { ok, reason };
}

export function toggleInstitutionFlag(
  id: string,
  field: 'verified' | 'smartQrEnabled' | 'aiAssistantEnabled' | 'guardianPortalEnabled',
  fallbackMeta?: {
    name: string;
    city: string;
    students: number;
    verified?: boolean;
    smartQrEnabled?: boolean;
    aiAssistantEnabled?: boolean;
    guardianPortalEnabled?: boolean;
  }
) {
  let persistedTenant: InstitutionTenant | null = null;
  let persistedAudit: AuditLogEntry | null = null;

  writeCampusOps((prev) => {
    const existing = prev.institutions.find((i) => i.id === id);
    const target: InstitutionTenant = existing ?? {
      id,
      name: fallbackMeta?.name ?? id,
      city: fallbackMeta?.city ?? 'Maharashtra',
      students: fallbackMeta?.students ?? 2000,
      verified: fallbackMeta?.verified ?? true,
      smartQrEnabled: fallbackMeta?.smartQrEnabled ?? false,
      aiAssistantEnabled: fallbackMeta?.aiAssistantEnabled ?? true,
      guardianPortalEnabled: fallbackMeta?.guardianPortalEnabled ?? false,
    };
    const updated: InstitutionTenant = { ...target, [field]: !target[field] };
    const nextInstitutions = existing
      ? prev.institutions.map((i) => (i.id === id ? updated : i))
      : [updated, ...prev.institutions];

    const auditEntry: AuditLogEntry = {
      id: `al-inst-${Date.now()}`,
      actor: 'Super Admin',
      action: `Toggled ${field} to ${updated[field] ? 'ON' : 'OFF'} for ${updated.name}`,
      module: 'Super Admin',
      timestamp: nowStamp(),
    };

    persistedTenant = updated;
    persistedAudit = auditEntry;

    return {
      ...prev,
      institutions: nextInstitutions,
      auditLogs: [auditEntry, ...prev.auditLogs],
    };
  });

  if (persistedTenant && persistedAudit) {
    persistGovernanceOverride(persistedTenant, persistedAudit);
  }
}
