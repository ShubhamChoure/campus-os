import test from 'node:test';
import assert from 'node:assert/strict';

import { colleges } from './data';
import {
  MAHARASHTRA_EXPANSION_COLLEGES,
  MAHARASHTRA_UNIVERSITIES,
  mergeCollegesCatalog,
} from './maharashtra-colleges';
import {
  isMhtCetCapEligible,
  predictCapColleges,
  getEffectiveCutoff,
  calculateCgpa,
  calculateAttendanceSafeBuffer,
} from './capstone-engine';
import {
  filterFallbackColleges,
  calculateRoiScore,
  extractFirstName,
  getInitials,
  computeStudentPrn,
  resolveLinkedWard,
} from './helpers';
import { calculateFeeSummary, calculateFeeLinePayable } from './campus-ops';
import { filterNotificationsForRole, type CampusNotification } from './campus-store';
import {
  checkRouteAccess,
  getSidebarGroupsForRole,
  getTopNavLinksForRole,
} from './roles';

const ALL_COLLEGES = mergeCollegesCatalog(colleges, MAHARASHTRA_EXPANSION_COLLEGES);

test('Maharashtra catalog has zero duplicate IDs or DTE codes and includes Gondwana University', () => {
  const seenIds = new Set<string>();
  const seenDteCodes = new Set<string>();

  assert.ok(ALL_COLLEGES.length > 50, 'Catalog should include full Maharashtra college list');

  for (const college of ALL_COLLEGES) {
    assert.ok(!seenIds.has(college.id), `Duplicate college ID found: ${college.id}`);
    seenIds.add(college.id);

    if (college.dteCode) {
      assert.ok(
        !seenDteCodes.has(college.dteCode),
        `Duplicate DTE code found: ${college.dteCode} on ${college.id}`
      );
      seenDteCodes.add(college.dteCode);
    }
  }

  assert.ok(
    MAHARASHTRA_UNIVERSITIES.includes('Gondwana University, Gadchiroli'),
    'Gondwana University, Gadchiroli must be listed in MAHARASHTRA_UNIVERSITIES'
  );
});

test('CAP Predictor and Discover exclude JoSAA-only IIT/VNIT/IIIT campuses and align cutoffs by category', () => {
  const iit = ALL_COLLEGES.find((c) => /indian institute of technology.*bombay/i.test(c.name));
  const vnit = ALL_COLLEGES.find((c) => /vnit/i.test(c.name));
  const iiit = ALL_COLLEGES.find((c) => /\biiit\b/i.test(c.name));
  const viit = ALL_COLLEGES.find((c) => /\bviit\b/i.test(c.name));
  const coep = ALL_COLLEGES.find((c) => c.id === 'coep' || /coep/i.test(c.name));

  assert.ok(iit, 'IIT Bombay should exist in the statewide catalog');
  assert.ok(vnit, 'VNIT Nagpur should exist in the statewide catalog');
  assert.ok(iiit, 'IIIT should exist in the statewide catalog');
  assert.ok(viit, 'VIIT Pune should exist in the statewide catalog');
  assert.ok(coep, 'COEP should exist in the statewide catalog');

  assert.equal(isMhtCetCapEligible(iit), false);
  assert.equal(isMhtCetCapEligible(vnit), false);
  assert.equal(isMhtCetCapEligible(iiit), false);
  assert.equal(isMhtCetCapEligible(viit), true, 'VIIT Pune participates in MHT-CET CAP');
  assert.equal(isMhtCetCapEligible(coep), true);

  const capResults = predictCapColleges(ALL_COLLEGES, {
    percentile: 99.5,
    category: 'OPEN',
    quota: 'State Level',
  });
  assert.ok(capResults.length > 0);
  for (const r of capResults) {
    assert.equal(
      isMhtCetCapEligible(r.college),
      true,
      `JoSAA institute leaked into CAP predictor: ${r.college.name}`
    );
  }

  const openCutoff = getEffectiveCutoff(coep, 'Computer Engineering', 'OPEN', 'State Level');
  const scCutoff = getEffectiveCutoff(coep, 'Computer Engineering', 'SC', 'State Level');
  assert.ok(scCutoff < openCutoff, 'SC category cutoff should be lower than OPEN cutoff');

  const discoverResults = filterFallbackColleges(ALL_COLLEGES, {
    percentile: '99.5',
    location: '',
    branch: 'Computer Engineering',
    budget: '',
    category: 'OPEN',
  });
  const allDiscover = [...discoverResults.dream, ...discoverResults.target, ...discoverResults.safe];
  assert.ok(allDiscover.length > 0);
  for (const item of allDiscover) {
    assert.equal(
      isMhtCetCapEligible({ id: item.id ?? '', name: item.name }),
      true,
      `JoSAA institute leaked into Discover fallback: ${item.name}`
    );
  }
});

test('Role-based notifications filter out irrelevant alerts for prospective and guardian accounts', () => {
  const sample: CampusNotification[] = [
    {
      id: '1',
      category: 'Placements',
      title: 'Barclays Interview Shortlist Published',
      body: 'Check your T&P slot.',
      channels: ['In-App'],
      createdAt: 'Today',
      read: false,
    },
    {
      id: '2',
      category: 'Academic',
      title: 'Deep Learning below 75% attendance',
      body: 'Attend next 3 lectures.',
      channels: ['In-App'],
      createdAt: 'Today',
      read: false,
    },
    {
      id: '3',
      category: 'Events',
      title: 'Maharashtra Tech Fest Registration',
      body: 'Open to all colleges.',
      channels: ['In-App'],
      createdAt: 'Today',
      read: false,
    },
    {
      id: '4',
      category: 'Safety',
      title: 'Campus Helpline Update',
      body: 'Emergency contacts refreshed.',
      channels: ['In-App'],
      createdAt: 'Today',
      read: false,
    },
    {
      id: '5',
      category: 'Approvals',
      title: 'MahaDBT EBC Scholarship Sanctioned',
      body: '₹35,000 fee concession approved.',
      channels: ['In-App'],
      createdAt: 'Yesterday',
      read: false,
    },
    {
      id: '6',
      category: 'Events',
      title: 'MHT-CET 2026 CAP Round 1 Option Form Window Open',
      body: 'Submit your engineering preferences.',
      channels: ['In-App'],
      createdAt: 'Today',
      read: false,
    },
    {
      id: '7',
      category: 'Events',
      title: 'SIH 2026 Internal Round Nominations Closing',
      body: 'Submit your campus team ID.',
      channels: ['In-App'],
      createdAt: 'Today',
      read: false,
    },
  ];

  const prospective = filterNotificationsForRole(sample, 'prospective');
  assert.deepEqual(
    prospective.map((n) => n.id),
    ['3', '4', '6']
  );

  const guardian = filterNotificationsForRole(sample, 'guardian');
  assert.deepEqual(
    guardian.map((n) => n.id),
    ['2', '3', '4', '5', '7']
  );

  const student = filterNotificationsForRole(sample, 'student');
  assert.equal(student.length, 7);
});

test('Role sidebars stay 100% consistent with ROUTE_ALLOWED_ROLES and top nav uses dynamic college ID', () => {
  const roles = ['prospective', 'student', 'guardian', 'college_admin', 'super_admin'] as const;
  for (const role of roles) {
    const groups = getSidebarGroupsForRole(role);
    for (const group of groups) {
      for (const item of group.items) {
        const access = checkRouteAccess(role, item.href);
        assert.equal(
          access.allowed,
          true,
          `Sidebar link ${item.href} is unreachable for role ${role}`
        );
        assert.ok(
          item.name.length <= 22,
          `Sidebar label "${item.name}" is too long and may truncate`
        );
      }
    }
  }

  const topLinks = getTopNavLinksForRole('student', 'vjti');
  const reality = topLinks.find((l) => l.name === 'Reality Check');
  assert.ok(reality);
  assert.equal(reality.href, '/college/vjti/reality-check');
});

test('Honorific display names and initials preserve titles cleanly', () => {
  assert.equal(extractFirstName('Dr. Meera Joshi'), 'Dr. Meera');
  assert.equal(extractFirstName('Prof. Rajesh Patil'), 'Prof. Rajesh');
  assert.equal(extractFirstName('Riya Kulkarni'), 'Riya');
  assert.equal(extractFirstName(''), 'Student');
  assert.equal(getInitials('Dr. Meera Joshi'), 'MJ');
  assert.equal(getInitials('Aarav Deshmukh'), 'AD');
});

test('Guardian linked ward resolves student name and canonical PRN matching Student profile', () => {
  const canonicalStudentPrn = computeStudentPrn('Aarav Deshmukh', 'PICT Pune', 'Computer Engineering');
  assert.match(canonicalStudentPrn, /^\d{8}M$/);

  // Even if workspace/meta accidentally contains guardian's own name or legacy PRN
  const ward = resolveLinkedWard({
    role: 'guardian',
    guardianName: 'Rajesh Deshmukh',
    metaWardName: 'Rajesh Deshmukh',
    metaWardPrn: '2023CS0412',
    college: 'PICT Pune',
    branch: 'Computer Engineering',
  });
  assert.equal(ward.name, 'Aarav Deshmukh');
  assert.equal(ward.prn, canonicalStudentPrn);
  assert.notEqual(ward.prn, '2023CS0412');
});

test('Academic CGPA, attendance buffer, ROI, and fee payable calculations handle edge cases accurately', () => {
  const lowCgpa = calculateCgpa([
    { id: 's1', code: 'CS101', name: 'Intro CS', credits: 4, grade: 'P', semester: 1, attended: 10, conducted: 20 },
  ]);
  assert.equal(lowCgpa.cgpa, 4);
  assert.equal(lowCgpa.equivalentPercent, 35.6);

  const att = calculateAttendanceSafeBuffer(15, 20, 75);
  assert.equal(att.meetsThreshold, true);
  assert.equal(att.canSkip, 0);

  const roi = calculateRoiScore(100000, 8);
  assert.equal(roi, 2);

  const feeSummary = calculateFeeSummary(
    [{ id: 'f1', label: 'Tuition', term: 'Sem 6', amount: 100000, paid: 40000, dueDate: '2026-08-01' }],
    [{ id: 'sc1', scheme: 'MahaDBT', applicationId: 'A1', amount: 30000, status: 'Sanctioned' }]
  );
  assert.equal(feeSummary.netPayable, 30000);
  assert.equal(
    calculateFeeLinePayable(
      { id: 'f1', label: 'Tuition', term: 'Sem 6', amount: 100000, paid: 40000, dueDate: '2026-08-01' },
      feeSummary.netPayable
    ),
    30000
  );
});
