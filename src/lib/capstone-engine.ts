import type { College } from './data';
import { calculateRoiScore, calculateStudentFacultyRatio, matchesBranchQuery, parseCampusAcres } from './helpers';

export type ReservationCategory = 'OPEN' | 'OBC' | 'EWS' | 'SC' | 'ST' | 'TFWS';
export type QuotaType = 'State Level' | 'Home University' | 'Other Than Home Univ';

export interface CapCutoffHistory {
  y2023: number;
  y2024: number;
  y2025: number;
}

export interface CapPredictionResult {
  college: College;
  matchedBranch: string;
  effectiveCutoff: number;
  history: CapCutoffHistory;
  probability: number; // 0 - 100
  chanceBand: 'High Chance' | 'Moderate' | 'Reach';
  delta: number; // userPercentile - effectiveCutoff
  roi: number;
}

const CATEGORY_OFFSET: Record<ReservationCategory, number> = {
  OPEN: 0,
  EWS: -0.6,
  OBC: -1.35,
  SC: -5.2,
  ST: -9.5,
  TFWS: 0.45, // TFWS seats typically have slightly higher cutoffs than OPEN
};

const QUOTA_OFFSET: Record<QuotaType, number> = {
  'State Level': 0,
  'Home University': -0.8,
  'Other Than Home Univ': 0.55,
};

const BRANCH_OFFSET_RULES: Array<{ test: RegExp; offset: number }> = [
  { test: /(computer|cs|ai|data science)/i, offset: 0 },
  { test: /(\bit\b|information tech)/i, offset: -0.65 },
  { test: /(e&tc|electronics|telecommunication)/i, offset: -2.1 },
  { test: /(electrical|instrumentation|robotics)/i, offset: -3.2 },
  { test: /(mechanical|mechatronics|production)/i, offset: -4.1 },
  { test: /(civil|chemical|biotech|textile|polymer|food|environmental)/i, offset: -5.0 },
];

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Returns false for JoSAA-only central institutes (IITs, NITs, IIITs) that do not
 * participate in Maharashtra State CET Cell DTE CAP admissions.
 */
export function isMhtCetCapEligible(college: Pick<College, 'id' | 'name'>): boolean {
  const hay = `${college.id} ${college.name}`;
  return !/\b(iit|vnit|nit|iiit)\b|indian institute of (technology|information technology)|national institute of technology/i.test(
    hay
  );
}

/**
 * Computes a realistic deterministic MHT-CET OPEN CS baseline cutoff from a college's
 * placement profile, reality score, and tier.
 */
export function getBaselineOpenCsCutoff(college: College): number {
  const baseByTier =
    college.tier === 'Dream' ? 98.2 : college.tier === 'Target' ? 94.4 : 86.5;
  const realityAdj = (college.realityScore - 84) * 0.14;
  const pkgAdj = (college.avgPackage - 8) * 0.18;
  return round2(clamp(baseByTier + realityAdj + pkgAdj, 72.0, 99.85));
}

export function getBranchOffset(branchName: string): number {
  for (const rule of BRANCH_OFFSET_RULES) {
    if (rule.test.test(branchName)) return rule.offset;
  }
  return -2.5;
}

export function getEffectiveCutoff(
  college: College,
  branchName: string,
  category: ReservationCategory,
  quota: QuotaType
): number {
  const base = getBaselineOpenCsCutoff(college);
  const raw = base + getBranchOffset(branchName) + CATEGORY_OFFSET[category] + QUOTA_OFFSET[quota];
  return round2(clamp(raw, 55.0, 99.92));
}

export function getCutoffHistory(effectiveCutoff: number, collegeId: string): CapCutoffHistory {
  // Deterministic small year-over-year drift seeded by collegeId
  const seed = collegeId.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const drift1 = ((seed % 7) - 2) * 0.12;
  const drift2 = (((seed * 3) % 7) - 3) * 0.1;
  const y2025 = effectiveCutoff;
  const y2024 = round2(clamp(y2025 - 0.25 + drift1, 50, 99.95));
  const y2023 = round2(clamp(y2024 - 0.3 + drift2, 50, 99.95));
  return { y2023, y2024, y2025 };
}

/**
 * Logistic admission probability curve centered on the effective cutoff.
 * delta = userPercentile - effectiveCutoff.
 */
export function computeAdmissionProbability(userPercentile: number, effectiveCutoff: number): number {
  const delta = userPercentile - effectiveCutoff;
  // Steepness k = 0.85 gives ~50% at delta=0, ~84% at +2.0, ~95% at +3.5, ~16% at -2.0
  const prob = 100 / (1 + Math.exp(-0.85 * delta));
  return Math.round(clamp(prob, 4, 98));
}

export function predictCapColleges(
  colleges: College[],
  input: {
    percentile: number;
    category: ReservationCategory;
    quota: QuotaType;
    branchQuery?: string;
    cityQuery?: string;
    regionQuery?: string;
    districtQuery?: string;
    searchQuery?: string;
    maxAnnualFee?: number;
  }
): CapPredictionResult[] {
  const branchQuery = (input.branchQuery ?? '').trim();
  const cityQuery = (input.cityQuery ?? '').trim().toLowerCase();
  const regionQuery = (input.regionQuery ?? '').trim();
  const districtQuery = (input.districtQuery ?? '').trim().toLowerCase();
  const searchQuery = (input.searchQuery ?? '').trim().toLowerCase();

  return colleges
    .filter((college) => {
      if (!isMhtCetCapEligible(college)) {
        return false;
      }
      if (regionQuery && regionQuery !== 'All' && college.region !== regionQuery) {
        return false;
      }
      if (districtQuery && districtQuery !== 'all') {
        const dist = `${college.district ?? ''} ${college.city}`.toLowerCase();
        if (!dist.includes(districtQuery)) return false;
      }
      if (cityQuery && cityQuery !== 'all') {
        if (!college.city.toLowerCase().includes(cityQuery)) return false;
      }
      if (searchQuery) {
        const hay = `${college.name} ${college.dteCode ?? ''} ${college.city} ${college.district ?? ''} ${college.university ?? ''}`.toLowerCase();
        if (!hay.includes(searchQuery)) return false;
      }
      if (input.maxAnnualFee && input.maxAnnualFee > 0 && college.fees > input.maxAnnualFee) {
        return false;
      }
      if (branchQuery && branchQuery !== 'Any') {
        return matchesBranchQuery(college.branches, branchQuery);
      }
      return true;
    })
    .map((college) => {
      const matchedBranch =
        (branchQuery && branchQuery !== 'Any'
          ? college.branches.find((b) => matchesBranchQuery([b], branchQuery))
          : college.branches[0]) ?? college.branches[0] ?? 'Computer Engineering';

      const effectiveCutoff = getEffectiveCutoff(college, matchedBranch, input.category, input.quota);
      const history = getCutoffHistory(effectiveCutoff, college.id);
      const probability = computeAdmissionProbability(input.percentile, effectiveCutoff);
      const delta = round2(input.percentile - effectiveCutoff);
      const chanceBand: CapPredictionResult['chanceBand'] =
        probability >= 72 ? 'High Chance' : probability >= 40 ? 'Moderate' : 'Reach';

      return {
        college,
        matchedBranch,
        effectiveCutoff,
        history,
        probability,
        chanceBand,
        delta,
        roi: calculateRoiScore(college.fees, college.avgPackage),
      };
    })
    .sort((a, b) => {
      // Prioritize realistic targets near the user's percentile, then higher cutoff prestige
      const aDist = Math.abs(a.delta - 0.5);
      const bDist = Math.abs(b.delta - 0.5);
      if (Math.abs(aDist - bDist) > 1.5) return aDist - bDist;
      return b.effectiveCutoff - a.effectiveCutoff;
    });
}

// ---------------------------------------------------------------------------
// Weighted Multi-Criteria Decision Matrix (Compare & Reality Check Analytics)
// ---------------------------------------------------------------------------

export interface DecisionWeights {
  placements: number;
  roi: number;
  reality: number;
  faculty: number;
  campus: number;
}

export const DEFAULT_DECISION_WEIGHTS: DecisionWeights = {
  placements: 35,
  roi: 25,
  reality: 20,
  faculty: 12,
  campus: 8,
};

export interface CollegeDimensionScores {
  collegeId: string;
  collegeName: string;
  placements: number; // 0-100
  roi: number; // 0-100
  reality: number; // 0-100
  faculty: number; // 0-100
  campus: number; // 0-100
  composite: number; // 0-100 weighted total
}

export function getCollegeDimensions(college: College): Omit<CollegeDimensionScores, 'composite'> {
  const placements = Math.round(
    clamp(college.placementRate * 0.55 + Math.min(college.avgPackage / 14, 1) * 45, 25, 100)
  );
  const roiRatio = calculateRoiScore(college.fees, college.avgPackage);
  const roi = Math.round(clamp((roiRatio / 3.6) * 100, 20, 100));
  const reality = Math.round(clamp(college.realityScore, 30, 100));
  const ratio = calculateStudentFacultyRatio(college.studentCount, college.facultyCount);
  // Lower student-to-faculty ratio is better (12:1 => ~95, 24:1 => ~55)
  const faculty = Math.round(clamp(125 - ratio * 2.8, 35, 98));
  const acres = parseCampusAcres(college.campusSize);
  // Log scale for campus acreage (3 acres => 42, 36 acres => 76, 200 acres => 98)
  const campus = Math.round(clamp(28 + Math.log10(Math.max(acres, 1) + 1) * 30, 30, 98));

  return {
    collegeId: college.id,
    collegeName: college.name,
    placements,
    roi,
    reality,
    faculty,
    campus,
  };
}

export function scoreCollegesWeighted(
  colleges: College[],
  weights: DecisionWeights
): CollegeDimensionScores[] {
  const totalWeight =
    weights.placements + weights.roi + weights.reality + weights.faculty + weights.campus;
  const safeTotal = totalWeight > 0 ? totalWeight : 1;

  return colleges
    .map((college) => {
      const d = getCollegeDimensions(college);
      const composite = round2(
        (d.placements * weights.placements +
          d.roi * weights.roi +
          d.reality * weights.reality +
          d.faculty * weights.faculty +
          d.campus * weights.campus) /
          safeTotal
      );
      return { ...d, composite };
    })
    .sort((a, b) => b.composite - a.composite);
}

// ---------------------------------------------------------------------------
// 4-Year Total Cost of Ownership (TCO) & Break-Even Calculator
// ---------------------------------------------------------------------------

export interface TcoResult {
  annualTuitionAfterWaiver: number;
  fourYearTuition: number;
  fourYearLiving: number;
  fourYearTotalOutflow: number;
  estimatedAnnualTakeHome: number;
  paybackMonths: number;
  netRoiRatio: number;
}

export function calculateTotalCostAndPayback(input: {
  annualFees: number;
  avgPackageLpa: number;
  includeHostel: boolean;
  annualHostelCost?: number;
  feeWaiverPercent: number; // 0, 50, 100
}): TcoResult {
  const waiver = clamp(input.feeWaiverPercent, 0, 100) / 100;
  const annualTuitionAfterWaiver = Math.round(input.annualFees * (1 - waiver));
  // 4-year tuition total based on current annual tuition after applicable fee waiver
  const fourYearTuition = Math.round(annualTuitionAfterWaiver * 4);
  const hostelPerYear = input.includeHostel ? (input.annualHostelCost ?? 85000) : 18000; // transport/books baseline
  const fourYearLiving = hostelPerYear * 4;
  const fourYearTotalOutflow = fourYearTuition + fourYearLiving;

  // Approximate first-year net cash-in-hand (~78% of CTC for entry-level packages)
  const estimatedAnnualTakeHome = Math.round(input.avgPackageLpa * 100000 * 0.78);
  const monthlyTakeHome = Math.max(estimatedAnnualTakeHome / 12, 1);
  // Assuming 55% of take-home can go toward recovering education cost
  const paybackMonths = Math.max(1, Math.round(fourYearTotalOutflow / (monthlyTakeHome * 0.55)));
  const netRoiRatio =
    fourYearTotalOutflow > 0
      ? round2((input.avgPackageLpa * 100000) / fourYearTotalOutflow)
      : 0;

  return {
    annualTuitionAfterWaiver,
    fourYearTuition,
    fourYearLiving,
    fourYearTotalOutflow,
    estimatedAnnualTakeHome,
    paybackMonths,
    netRoiRatio,
  };
}

export interface PlacementTrendPoint {
  year: string;
  avgPackage: number;
  placementRate: number;
}

export function getPlacementTrendSeries(college: College): PlacementTrendPoint[] {
  const seed = college.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const jitter = ((seed % 5) - 2) * 0.15;
  return [
    {
      year: '2022',
      avgPackage: round2(Math.max(3.2, college.avgPackage * 0.82 + jitter)),
      placementRate: Math.round(clamp(college.placementRate - 6, 55, 99)),
    },
    {
      year: '2023',
      avgPackage: round2(Math.max(3.4, college.avgPackage * 0.89 - jitter * 0.5)),
      placementRate: Math.round(clamp(college.placementRate - 3, 58, 99)),
    },
    {
      year: '2024',
      avgPackage: round2(Math.max(3.6, college.avgPackage * 0.95 + jitter * 0.4)),
      placementRate: Math.round(clamp(college.placementRate - 1, 60, 99)),
    },
    {
      year: '2025',
      avgPackage: college.avgPackage,
      placementRate: college.placementRate,
    },
  ];
}

// ---------------------------------------------------------------------------
// SPPU / Engineering Academics Engine (SGPA, CGPA, 75% Attendance Rule)
// ---------------------------------------------------------------------------

export type LetterGrade = 'O' | 'A+' | 'A' | 'B+' | 'B' | 'C' | 'P' | 'F';

export const GRADE_POINTS: Record<LetterGrade, number> = {
  O: 10,
  'A+': 9,
  A: 8,
  'B+': 7,
  B: 6,
  C: 5,
  P: 4,
  F: 0,
};

export interface AcademicSubject {
  id: string;
  semester: number;
  code: string;
  name: string;
  credits: number;
  grade: LetterGrade;
  attended: number;
  conducted: number;
}

export function calculateSgpa(subjects: AcademicSubject[]): number {
  const totalCredits = subjects.reduce((sum, s) => sum + Math.max(0, s.credits), 0);
  if (totalCredits === 0) return 0;
  const weighted = subjects.reduce((sum, s) => sum + s.credits * GRADE_POINTS[s.grade], 0);
  return round2(weighted / totalCredits);
}

export function calculateCgpa(subjects: AcademicSubject[]): {
  cgpa: number;
  equivalentPercent: number;
  totalCredits: number;
} {
  const cgpa = calculateSgpa(subjects);
  const totalCredits = subjects.reduce((sum, s) => sum + Math.max(0, s.credits), 0);
  // SPPU / AICTE standard engineering conversion formula
  const equivalentPercent = cgpa > 0 ? round2(clamp(cgpa * 8.9, 0, 100)) : 0;
  return { cgpa, equivalentPercent, totalCredits };
}

export interface AttendanceStatus {
  percentage: number;
  meetsThreshold: boolean;
  canSkip: number;
  mustAttend: number;
}

/**
 * Exact 75% (or custom threshold) attendance safety buffer calculator.
 * - If percentage >= target: max consecutive misses allowed without falling below target.
 * - If percentage < target: min consecutive attended classes needed to reach target.
 */
export function calculateAttendanceSafeBuffer(
  attended: number,
  conducted: number,
  targetPercent = 75
): AttendanceStatus {
  const safeAttended = Math.max(0, attended);
  const safeConducted = Math.max(safeAttended, conducted);
  if (safeConducted === 0) {
    return { percentage: 100, meetsThreshold: true, canSkip: 0, mustAttend: 0 };
  }
  const ratio = targetPercent / 100;
  const percentage = round2((safeAttended / safeConducted) * 100);
  const meetsThreshold = percentage >= targetPercent;

  if (meetsThreshold) {
    // attended / (conducted + x) >= ratio  =>  x <= attended/ratio - conducted
    const canSkip = Math.max(0, Math.floor(safeAttended / ratio - safeConducted));
    return { percentage, meetsThreshold: true, canSkip, mustAttend: 0 };
  }

  // (attended + y) / (conducted + y) >= ratio  =>  y >= (ratio*conducted - attended) / (1 - ratio)
  const mustAttend = Math.max(
    1,
    Math.ceil((ratio * safeConducted - safeAttended) / Math.max(1 - ratio, 0.01))
  );
  return { percentage, meetsThreshold: false, canSkip: 0, mustAttend };
}
