import test from 'node:test';
import assert from 'node:assert/strict';
import { colleges } from './data';
import {
  calculateAttendanceSafeBuffer,
  calculateCgpa,
  calculateSgpa,
  calculateTotalCostAndPayback,
  computeAdmissionProbability,
  DEFAULT_DECISION_WEIGHTS,
  getEffectiveCutoff,
  getPlacementTrendSeries,
  predictCapColleges,
  scoreCollegesWeighted,
  type AcademicSubject,
} from './capstone-engine';

test('getEffectiveCutoff reflects reservation category and quota offsets accurately', () => {
  const coep = colleges.find((c) => c.id === 'coep')!;
  const openCs = getEffectiveCutoff(coep, 'Computer Engineering', 'OPEN', 'State Level');
  const obcCs = getEffectiveCutoff(coep, 'Computer Engineering', 'OBC', 'State Level');
  const tfwsCs = getEffectiveCutoff(coep, 'Computer Engineering', 'TFWS', 'State Level');
  const openMech = getEffectiveCutoff(coep, 'Mechanical', 'OPEN', 'State Level');

  assert.ok(openCs > obcCs, 'OBC cutoff should be lower than OPEN');
  assert.ok(tfwsCs >= openCs, 'TFWS cutoff should be >= OPEN');
  assert.ok(openCs > openMech, 'Computer Engineering cutoff should exceed Mechanical');
});

test('computeAdmissionProbability follows monotonic logistic curve around cutoff', () => {
  const exact = computeAdmissionProbability(96, 96);
  const high = computeAdmissionProbability(99, 96);
  const low = computeAdmissionProbability(92, 96);

  assert.equal(exact, 50);
  assert.ok(high >= 90);
  assert.ok(low <= 15);
});

test('predictCapColleges filters by city, branch, and fee budget and labels chance bands', () => {
  const results = predictCapColleges(colleges, {
    percentile: 96.5,
    category: 'OPEN',
    quota: 'State Level',
    branchQuery: 'Computer',
    cityQuery: 'Pune',
    maxAnnualFee: 200000,
  });

  assert.ok(results.length >= 3);
  for (const r of results) {
    assert.equal(r.college.city, 'Pune');
    assert.ok(r.college.fees <= 200000);
    assert.ok(['High Chance', 'Moderate', 'Reach'].includes(r.chanceBand));
    assert.ok(r.history.y2023 > 0 && r.history.y2024 > 0 && r.history.y2025 > 0);
  }
});

test('scoreCollegesWeighted re-ranks colleges when user weights shift heavily toward ROI vs Campus', () => {
  const coep = colleges.find((c) => c.id === 'coep')!;
  const mit = colleges.find((c) => c.id === 'mit-wpu')!;

  const roiFocused = scoreCollegesWeighted([coep, mit], {
    placements: 10,
    roi: 70,
    reality: 10,
    faculty: 5,
    campus: 5,
  });
  assert.equal(roiFocused[0].collegeId, 'coep');

  const defaultScored = scoreCollegesWeighted([coep, mit], DEFAULT_DECISION_WEIGHTS);
  assert.ok(defaultScored[0].composite > defaultScored[1].composite);
});

test('calculateTotalCostAndPayback accounts for TFWS/EBC waivers and hostel cost', () => {
  const noWaiverHostel = calculateTotalCostAndPayback({
    annualFees: 120000,
    avgPackageLpa: 9.0,
    includeHostel: true,
    feeWaiverPercent: 0,
  });
  const tfwsDayScholar = calculateTotalCostAndPayback({
    annualFees: 120000,
    avgPackageLpa: 9.0,
    includeHostel: false,
    feeWaiverPercent: 100,
  });

  assert.equal(noWaiverHostel.fourYearTuition, 480000);
  assert.equal(tfwsDayScholar.fourYearTuition, 0);
  assert.ok(tfwsDayScholar.paybackMonths < noWaiverHostel.paybackMonths);
  assert.ok(noWaiverHostel.netRoiRatio > 0);
});

test('getPlacementTrendSeries returns 4 chronological years ending with current metrics', () => {
  const pict = colleges.find((c) => c.id === 'pict')!;
  const series = getPlacementTrendSeries(pict);
  assert.equal(series.length, 4);
  assert.equal(series[3].year, '2025');
  assert.equal(series[3].avgPackage, pict.avgPackage);
  assert.equal(series[3].placementRate, pict.placementRate);
});

test('SPPU SGPA and CGPA compute exact credit-weighted grades', () => {
  const subjects: AcademicSubject[] = [
    { id: '1', semester: 1, code: 'CS301', name: 'DBMS', credits: 4, grade: 'O', attended: 30, conducted: 36 },
    { id: '2', semester: 1, code: 'CS302', name: 'OS', credits: 4, grade: 'A+', attended: 28, conducted: 36 },
    { id: '3', semester: 1, code: 'CS303', name: 'Lab', credits: 2, grade: 'A', attended: 18, conducted: 20 },
  ];
  // (4*10 + 4*9 + 2*8) / 10 = (40 + 36 + 16) / 10 = 9.2
  assert.equal(calculateSgpa(subjects), 9.2);
  const summary = calculateCgpa(subjects);
  assert.equal(summary.cgpa, 9.2);
  assert.equal(summary.totalCredits, 10);
  assert.equal(summary.equivalentPercent, 81.88);
});

test('calculateAttendanceSafeBuffer computes exact bunkable or required classes for 75% rule', () => {
  // 30/36 = 83.33% -> can skip 4 classes (30/40 = 75%)
  const safe = calculateAttendanceSafeBuffer(30, 36, 75);
  assert.equal(safe.meetsThreshold, true);
  assert.equal(safe.canSkip, 4);
  assert.equal(safe.mustAttend, 0);

  // 20/30 = 66.67% -> need 10 more consecutive (30/40 = 75%)
  const danger = calculateAttendanceSafeBuffer(20, 30, 75);
  assert.equal(danger.meetsThreshold, false);
  assert.equal(danger.canSkip, 0);
  assert.equal(danger.mustAttend, 10);
});
