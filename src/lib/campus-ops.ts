export type WorkflowStatus = 'Pending' | 'Approved' | 'Rejected' | 'Changes Requested';

export interface FeeItem {
  id: string;
  label: string;
  term: string;
  amount: number;
  paid: number;
  dueDate: string;
}

export interface ScholarshipRecord {
  id: string;
  scheme: string;
  applicationId: string;
  amount: number;
  status: 'Applied' | 'Verified' | 'Sanctioned' | 'Disbursed' | 'Rejected';
}

export interface NoDuesDepartment {
  id: string;
  department: string;
  officer: string;
  status: 'Cleared' | 'Pending' | 'Action Required';
  remarks: string;
  updatedAt: string;
}

export interface ProjectMilestone {
  id: string;
  phase: string;
  dueDate: string;
  status: 'Completed' | 'In Progress' | 'Pending';
  deliverable: string;
}

export type DynamicFieldType = 'text' | 'textarea' | 'number' | 'select' | 'date' | 'checkbox';

export interface DynamicFormField {
  id: string;
  label: string;
  type: DynamicFieldType;
  required: boolean;
  options?: string[];
}

export interface WorkflowItem {
  id: string;
  module: 'Certificate' | 'No-Dues' | 'Scholarship' | 'Project' | 'Dynamic Form';
  title: string;
  requester: string;
  department: string;
  submittedAt: string;
  status: WorkflowStatus;
  notes?: string;
  linkedId?: string;
}

export function calculateFeeSummary(fees: FeeItem[], scholarships: ScholarshipRecord[]) {
  const totalBilled = fees.reduce((sum, f) => sum + Math.max(0, f.amount), 0);
  const totalPaid = fees.reduce((sum, f) => sum + Math.max(0, Math.min(f.amount, f.paid)), 0);
  const sanctionedScholarship = scholarships
    .filter((s) => s.status === 'Sanctioned' || s.status === 'Disbursed')
    .reduce((sum, s) => sum + Math.max(0, s.amount), 0);
  const netPayable = Math.max(0, totalBilled - totalPaid - sanctionedScholarship);
  const effectiveCovered = Math.min(totalBilled, totalPaid + sanctionedScholarship);
  const progressPercent = totalBilled > 0 ? Math.round((effectiveCovered / totalBilled) * 100) : 100;

  return {
    totalBilled,
    totalPaid,
    sanctionedScholarship,
    netPayable,
    progressPercent,
  };
}

/**
 * Computes the effective remaining payable amount on a specific fee line,
 * bounded by the student's overall netPayable balance (after sanctioned scholarships).
 */
export function calculateFeeLinePayable(fee: FeeItem, overallNetPayable: number): number {
  const lineRemaining = Math.max(0, fee.amount - fee.paid);
  return Math.max(0, Math.min(lineRemaining, Math.max(0, overallNetPayable)));
}

export function calculateNoDuesProgress(departments: NoDuesDepartment[]) {
  const total = departments.length;
  const cleared = departments.filter((d) => d.status === 'Cleared').length;
  const actionRequired = departments.filter((d) => d.status === 'Action Required').length;
  const pending = total - cleared - actionRequired;
  const percent = total > 0 ? Math.round((cleared / total) * 100) : 0;
  return {
    total,
    cleared,
    pending,
    actionRequired,
    percent,
    eligibleForCertificate: total > 0 && cleared === total,
  };
}

export function calculateProjectCompletion(milestones: ProjectMilestone[]) {
  const total = milestones.length;
  const completed = milestones.filter((m) => m.status === 'Completed').length;
  const inProgress = milestones.filter((m) => m.status === 'In Progress').length;
  const percent = total > 0 ? Math.round(((completed + inProgress * 0.4) / total) * 100) : 0;
  const activePhase =
    milestones.find((m) => m.status === 'In Progress')?.phase ??
    milestones.find((m) => m.status === 'Pending')?.phase ??
    'Completed';
  return { total, completed, inProgress, percent: Math.min(100, percent), activePhase };
}

export function validateDynamicFormSubmission(
  fields: DynamicFormField[],
  values: Record<string, string | boolean>
): { valid: boolean; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  for (const field of fields) {
    const raw = values[field.id];
    if (field.required) {
      if (field.type === 'checkbox') {
        if (raw !== true) errors[field.id] = `${field.label} must be confirmed.`;
      } else if (typeof raw !== 'string' || !raw.trim()) {
        errors[field.id] = `${field.label} is required.`;
      }
    }
    if (field.type === 'number' && typeof raw === 'string' && raw.trim() !== '') {
      if (Number.isNaN(Number(raw))) {
        errors[field.id] = `${field.label} must be a valid number.`;
      }
    }
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function computeWorkflowMetrics(items: WorkflowItem[]) {
  const total = items.length;
  const pending = items.filter((i) => i.status === 'Pending').length;
  const approved = items.filter((i) => i.status === 'Approved').length;
  const rejected = items.filter((i) => i.status === 'Rejected' || i.status === 'Changes Requested').length;
  const resolved = approved + rejected;
  const approvalRate = resolved > 0 ? Math.round((approved / resolved) * 100) : 0;
  return { total, pending, approved, rejected, approvalRate };
}

export const FUTURE_SCOPE_ROADMAP = [
  {
    id: 'fs-ai',
    category: 'Advanced AI & Machine Learning',
    phase: 'Phase 2',
    summary: 'Predictive dropout early-warning models, personalized study-path recommenders, and multilingual Marathi/Hindi voice tutoring.',
    capabilities: ['Adaptive CAP rank forecaster', 'Automated viva rubric scoring', 'Personalized placement mock interviewer'],
  },
  {
    id: 'fs-att',
    category: 'Advanced Attendance Technology',
    phase: 'Phase 2',
    summary: 'Frictionless classroom attendance capture with anti-proxy safeguards and real-time timetable synchronization.',
    capabilities: ['BLE beacon & geofenced check-in', 'Dynamic rotating QR codes', 'Biometric & RFID lab gate sync'],
  },
  {
    id: 'fs-ver',
    category: 'Advanced Digital Verification',
    phase: 'Phase 2',
    summary: 'Tamper-proof institutional credentialing aligned with national academic registries and cryptographic signatures.',
    capabilities: ['DigiLocker & NAD/ABC credit sync', 'W3C Verifiable Credentials', 'Cryptographic transcript QR sealing'],
  },
  {
    id: 'fs-comm',
    category: 'Advanced Communication',
    phase: 'Phase 2',
    summary: 'Omnichannel academic alerting and department broadcast channels with delivery receipts.',
    capabilities: ['WhatsApp & SMS emergency alerts', 'Push notification channels', 'Automated faculty office-hours scheduler'],
  },
  {
    id: 'fs-parent',
    category: 'Parent / Guardian Portal',
    phase: 'Phase 3',
    summary: 'Dedicated read-only guardian access for attendance thresholds, semester results, fee receipts, and hostel safety check-ins.',
    capabilities: ['Attendance shortage SMS digest', 'One-click online fee payment', 'Mentor-parent meeting booking'],
  },
  {
    id: 'fs-smart',
    category: 'Smart Campus Technology',
    phase: 'Phase 3',
    summary: 'IoT-connected campus infrastructure dashboards for classroom utilization, energy telemetry, and shuttle GPS tracking.',
    capabilities: ['Live campus bus GPS telemetry', 'Smart library seat occupancy sensors', 'Lab power & equipment health monitoring'],
  },
  {
    id: 'fs-mkt',
    category: 'Campus Marketplace & Collaboration',
    phase: 'Phase 3',
    summary: 'Verified peer-to-peer exchange for textbooks, lab kits, hackathon team matching, and open-source campus project showcases.',
    capabilities: ['Used textbook & hardware exchange', 'Inter-college hackathon team finder', 'Peer code review & notes library'],
  },
  {
    id: 'fs-health',
    category: 'Advanced Health & Welfare',
    phase: 'Phase 3',
    summary: 'Proactive student wellbeing ecosystem integrating medical center scheduling, mental health triage, and accessibility support.',
    capabilities: ['Confidential telehealth triage', 'Campus infirmary e-prescriptions', 'Exam stress & wellness check-ins'],
  },
  {
    id: 'fs-plat',
    category: 'Advanced Platform Technology',
    phase: 'Phase 4',
    summary: 'Enterprise multi-university federation, offline-first PWA support, ERP/LMS connectors, and SOC-2 grade audit compliance.',
    capabilities: ['Offline-first PWA sync engine', 'Moodle/Google Classroom LTI integration', 'Multi-tenant RBAC & audit log exports'],
  },
] as const;
