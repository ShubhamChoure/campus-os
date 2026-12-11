import type { College, Opportunity, Skill } from './data';
import type { CollegeRecommendation } from './ai';

export interface DisplayRecommendation {
  id?: string;
  name: string;
  city: string;
  fees: number | string;
  avgPackage: number | string;
  placementRate?: number;
  realityScore?: number;
  tier: 'Dream' | 'Target' | 'Safe';
  match: number;
  reason: string;
}

export interface GroupedRecommendations {
  dream: DisplayRecommendation[];
  target: DisplayRecommendation[];
  safe: DisplayRecommendation[];
}

export function getErrorMessage(error: unknown, fallback = 'Something went wrong.'): string {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === 'object' && error !== null && 'message' in error) {
    const msg = (error as { message?: unknown }).message;
    if (typeof msg === 'string' && msg.trim()) return msg;
  }
  return fallback;
}

export function getGreetingForHour(hour: number): string {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

const HONORIFIC_PREFIXES = new Set([
  'dr',
  'prof',
  'mr',
  'mrs',
  'ms',
  'mx',
  'er',
  'shri',
  'smt',
]);

/** Extracts a friendly short display name without truncating on honorific titles like "Dr." or "Prof.". */
export function extractFirstName(fullName?: string | null, fallback = 'Student'): string {
  const tokens = (fullName ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (tokens.length === 0) return fallback;
  const firstNormalized = tokens[0].replace(/\.+$/, '').toLowerCase();
  if (HONORIFIC_PREFIXES.has(firstNormalized) && tokens.length >= 2) {
    return `${tokens[0]} ${tokens[1]}`;
  }
  return tokens[0];
}

export const DEFAULT_WARD_PROFILE = {
  name: 'Aarav Deshmukh',
  college: 'PICT Pune',
  branch: 'Computer Engineering',
} as const;

/** Canonical deterministic Maharashtra University PRN generator shared across Student & Guardian views. */
export function computeStudentPrn(name: string, college: string, branch: string): string {
  const seed = `${name.trim()}|${college.trim()}|${branch.trim()}`;
  let hash = 72340000;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) % 99999999;
  }
  return `${String(Math.max(70000000, hash)).slice(0, 8)}M`;
}

/** Resolves the Linked Ward name, campus, branch, and PRN consistently across /guardian and /profile. */
export function resolveLinkedWard(params: {
  role: string;
  guardianName?: string | null;
  profileName?: string | null;
  college?: string | null;
  branch?: string | null;
  metaWardName?: unknown;
  metaWardPrn?: unknown;
}): { name: string; college: string; branch: string; prn: string } {
  const college = params.college?.trim() || DEFAULT_WARD_PROFILE.college;
  const branch = params.branch?.trim() || DEFAULT_WARD_PROFILE.branch;

  const isGuardianRole = params.role === 'guardian';
  const guardianFull = (params.guardianName ?? '').trim().toLowerCase();
  const rawExplicitWardName =
    typeof params.metaWardName === 'string' && params.metaWardName.trim()
      ? params.metaWardName.trim()
      : null;
  const explicitWardName =
    rawExplicitWardName &&
    !(isGuardianRole && guardianFull && rawExplicitWardName.toLowerCase() === guardianFull)
      ? rawExplicitWardName
      : null;

  const candidateProfileName = (params.profileName ?? '').trim();

  const wardName =
    explicitWardName ??
    (isGuardianRole
      ? candidateProfileName &&
        guardianFull &&
        candidateProfileName.toLowerCase() !== guardianFull
        ? candidateProfileName
        : DEFAULT_WARD_PROFILE.name
      : candidateProfileName || DEFAULT_WARD_PROFILE.name);

  const canonicalPrn = computeStudentPrn(wardName, college, branch);
  const rawMetaPrn =
    typeof params.metaWardPrn === 'string' ? params.metaWardPrn.trim() : '';
  // Honor explicit custom PRN entered by a user, while normalizing the legacy demo placeholder '2023CS0412'
  // to the canonical student PRN so Student and Guardian portals always agree.
  const prn = rawMetaPrn && rawMetaPrn !== '2023CS0412' ? rawMetaPrn : canonicalPrn;

  return { name: wardName, college, branch, prn };
}

export function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter((p) => !HONORIFIC_PREFIXES.has(p.replace(/\.+$/, '').toLowerCase()));
  if (parts.length === 0) return 'ST';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function parseCampusAcres(campusSize: string): number {
  const parsed = Number.parseFloat(campusSize);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function compareMetric(
  val1: number,
  val2: number,
  higherIsBetter = true
): 'better' | 'worse' | 'equal' {
  if (val1 === val2) return 'equal';
  if (higherIsBetter) return val1 > val2 ? 'better' : 'worse';
  return val1 < val2 ? 'better' : 'worse';
}

/**
 * Computes 4-year tuition payback ratio: (avgPackage in INR) / (annual fees * 4).
 * Higher ratio means faster tuition payback.
 */
export function calculateRoiScore(feesAnnualInr: number, avgPackageLpa: number): number {
  if (feesAnnualInr <= 0 || avgPackageLpa <= 0) return 0;
  const fourYearFees = feesAnnualInr * 4;
  const firstYearSalary = avgPackageLpa * 100000;
  return Number((firstYearSalary / fourYearFees).toFixed(2));
}

export function calculateStudentFacultyRatio(studentCount: number, facultyCount: number): number {
  if (studentCount <= 0 || facultyCount <= 0) return 0;
  return Math.round(studentCount / facultyCount);
}

export function matchesBranchQuery(branches: string[], query: string): boolean {
  const branch = query.trim().toLowerCase();
  if (!branch) return true;
  return branches.some((b) => {
    const lower = b.toLowerCase();
    if (branch === 'it') return lower.includes('it') || lower.includes('information technology');
    if (branch === 'entc') return lower.includes('e&tc') || lower.includes('electronics');
    if (branch === 'computer engineering') {
      return lower.includes('computer') || lower.includes('cs');
    }
    return lower.includes(branch);
  });
}

export function groupRecommendations(items: CollegeRecommendation[]): GroupedRecommendations {
  const toDisplay = (c: CollegeRecommendation): DisplayRecommendation => ({
    name: c.name,
    city: c.city,
    fees: c.fees,
    avgPackage: normalizePackageLpa(c.avgPackage),
    placementRate: c.placementRate,
    tier: c.tier,
    match: c.matchPercent,
    reason: c.reason || 'Strong fit for your MHT-CET profile.',
  });

  return {
    dream: items.filter((c) => c.tier === 'Dream').map(toDisplay),
    target: items.filter((c) => c.tier === 'Target').map(toDisplay),
    safe: items.filter((c) => c.tier === 'Safe').map(toDisplay),
  };
}

/**
 * Deterministic MHT-CET catalog matching when live AI recommendations aren't configured.
 * Uses the same unified cutoff model as CAP Predictor so Discover and CAP results agree.
 */
export function filterFallbackColleges(
  colleges: College[],
  filters: {
    percentile?: string;
    location: string;
    branch: string;
    budget: string;
    category?: 'OPEN' | 'OBC' | 'EWS' | 'SC' | 'ST' | 'TFWS' | string;
  }
): GroupedRecommendations {
  const loc = filters.location.trim().toLowerCase();
  const percentileNum = Number.parseFloat(filters.percentile ?? '');
  const hasPercentile = Number.isFinite(percentileNum) && percentileNum >= 0 && percentileNum <= 100;
  const normalizedCategory = String(filters.category ?? 'OPEN').toUpperCase();
  const categoryOffsetMap: Record<string, number> = {
    OPEN: 0,
    EWS: -0.6,
    OBC: -1.35,
    SC: -5.2,
    ST: -9.5,
    TFWS: 0.45,
  };
  const categoryOffset = categoryOffsetMap[normalizedCategory] ?? 0;

  // Exclude JoSAA-only IIT/NIT/IIIT institutes from MHT-CET recommendations
  const capColleges = colleges.filter(
    (c) =>
      !/\b(iit|vnit|nit|iiit)\b|indian institute of (technology|information technology)|national institute of technology/i.test(
        `${c.id} ${c.name}`
      )
  );

  let matched = capColleges.filter((c) => {
    if (
      loc &&
      !c.city.toLowerCase().includes(loc) &&
      !(c.district ?? '').toLowerCase().includes(loc) &&
      !(c.region ?? '').toLowerCase().includes(loc) &&
      !c.name.toLowerCase().includes(loc)
    ) {
      return false;
    }
    if (!matchesBranchQuery(c.branches, filters.branch)) {
      return false;
    }
    if (filters.budget === '<1L' && c.fees >= 100000) return false;
    if (filters.budget === '1L-2L' && (c.fees < 100000 || c.fees > 200000)) return false;
    if (filters.budget === '>2L' && c.fees <= 200000) return false;
    return true;
  });

  if (matched.length === 0) {
    matched = capColleges;
  }

  const branchOffset = (branchName: string): number => {
    if (/(computer|cs|ai|data science)/i.test(branchName)) return 0;
    if (/(\bit\b|information tech)/i.test(branchName)) return -0.65;
    if (/(e&tc|electronics|telecommunication)/i.test(branchName)) return -2.1;
    if (/(electrical|instrumentation|robotics)/i.test(branchName)) return -3.2;
    if (/(mechanical|mechatronics|production)/i.test(branchName)) return -4.1;
    if (/(civil|chemical|biotech|textile|polymer|food|environmental)/i.test(branchName)) return -5.0;
    return -2.5;
  };

  const scored: DisplayRecommendation[] = matched.map((c) => {
    const baseByTier = c.tier === 'Dream' ? 98.2 : c.tier === 'Target' ? 94.4 : 86.5;
    const baseline = Math.min(
      99.85,
      Math.max(72.0, baseByTier + (c.realityScore - 84) * 0.14 + (c.avgPackage - 8) * 0.18)
    );
    const chosenBranch =
      (filters.branch && c.branches.find((b) => matchesBranchQuery([b], filters.branch))) ||
      c.branches[0] ||
      'Computer Engineering';
    const estimatedCutoff = Number(
      Math.min(99.92, Math.max(55.0, baseline + branchOffset(chosenBranch) + categoryOffset)).toFixed(2)
    );

    let effectiveTier: 'Dream' | 'Target' | 'Safe' = c.tier;
    let match = c.matchPercent ?? 88;
    if (hasPercentile) {
      const delta = percentileNum - estimatedCutoff;
      if (delta >= 2.0) {
        effectiveTier = 'Safe';
        match = Math.min(99, Math.round(92 + Math.min(delta, 7)));
      } else if (delta >= -1.8) {
        effectiveTier = 'Target';
        match = Math.min(96, Math.max(82, Math.round(90 + delta * 2.2)));
      } else {
        effectiveTier = 'Dream';
        match = Math.max(66, Math.min(84, Math.round(82 + delta * 1.5)));
      }
    }

    const roi = calculateRoiScore(c.fees, c.avgPackage);
    const reason =
      effectiveTier === 'Dream'
        ? `Est. ${normalizedCategory} cutoff ~${estimatedCutoff}%ile (${chosenBranch}). ${c.placementRate}% placements & ${c.avgPackage} LPA avg (${roi}x 4-yr ROI).`
        : effectiveTier === 'Target'
          ? `Est. ${normalizedCategory} cutoff ~${estimatedCutoff}%ile (${chosenBranch}) — ${c.realityScore}% reality score, NAAC ${c.naacGrade}, ₹${(c.fees / 100000).toFixed(2)}L/yr.`
          : `Strong ${normalizedCategory} chance (est. cutoff ~${estimatedCutoff}%ile) with ${c.placementRate}% placements and ${c.avgPackage} LPA avg.`;

    return {
      id: c.id,
      name: c.name,
      city: c.city,
      fees: c.fees,
      avgPackage: c.avgPackage,
      placementRate: c.placementRate,
      realityScore: c.realityScore,
      tier: effectiveTier,
      match,
      reason,
    };
  });

  const byMatchDesc = (a: DisplayRecommendation, b: DisplayRecommendation) => b.match - a.match;

  return {
    dream: scored.filter((c) => c.tier === 'Dream').sort(byMatchDesc),
    target: scored.filter((c) => c.tier === 'Target').sort(byMatchDesc),
    safe: scored.filter((c) => c.tier === 'Safe').sort(byMatchDesc),
  };
}

export function sortCollegesCatalog(
  colleges: College[],
  sortBy: 'reality' | 'package' | 'fees-asc' | 'rating'
): College[] {
  const copy = [...colleges];
  switch (sortBy) {
    case 'package':
      return copy.sort((a, b) => b.avgPackage - a.avgPackage);
    case 'fees-asc':
      return copy.sort((a, b) => a.fees - b.fees);
    case 'rating':
      return copy.sort((a, b) => b.rating - a.rating);
    case 'reality':
    default:
      return copy.sort((a, b) => b.realityScore - a.realityScore);
  }
}

export function isSkillMatch(opportunity: Opportunity, userSkills: Skill[]): boolean {
  const req = opportunity.skillRequired.toLowerCase();
  return userSkills.some((s) => {
    const token = s.name.toLowerCase().replace(/\.js$/, '');
    return token.length >= 2 && req.includes(token);
  });
}

export function computeAverageRating(ratings: number[]): number {
  if (ratings.length === 0) return 0;
  const sum = ratings.reduce((acc, r) => acc + r, 0);
  return Number((sum / ratings.length).toFixed(1));
}

/**
 * Normalizes a salary figure to Lakhs Per Annum (LPA).
 * Guards against AI responses returning raw INR (e.g. 1450000 -> 14.5 LPA).
 */
export function normalizePackageLpa(value: number | string): number {
  const num =
    typeof value === 'number'
      ? value
      : Number.parseFloat(String(value).replace(/[^0-9.]/g, ''));
  if (!Number.isFinite(num) || num <= 0) return 0;
  if (num > 1000) {
    // Raw INR value (e.g. 1450000 -> 14.5 LPA)
    return Number((num / 100000).toFixed(2));
  }
  return Number(num.toFixed(2));
}

/** Validates an MHT-CET percentile strictly within [0, 100]. */
export function parseValidPercentile(raw: unknown): number | null {
  const text = String(raw ?? '').trim();
  if (!text) return null;
  const num = Number(text);
  if (!Number.isFinite(num) || num < 0 || num > 100) return null;
  return Number(num.toFixed(2));
}

/**
 * Safely encodes a CSV cell and neutralizes spreadsheet formula prefixes (=, +, -, @, tab, CR).
 */
export function sanitizeCsvCell(value: unknown): string {
  const raw = String(value ?? '');
  const trimmedLeading = raw.replace(/^[\u0000-\u001F]+/, '');
  const needsPrefix = /^[=+\-@\t\r]/.test(trimmedLeading);
  const safe = needsPrefix ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}
