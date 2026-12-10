import test from 'node:test';
import assert from 'node:assert/strict';
import { colleges, opportunities, skills } from './data';
import {
  calculateRoiScore,
  calculateStudentFacultyRatio,
  compareMetric,
  computeAverageRating,
  filterFallbackColleges,
  getErrorMessage,
  getGreetingForHour,
  getInitials,
  groupRecommendations,
  isSkillMatch,
  normalizePackageLpa,
  parseCampusAcres,
  parseValidPercentile,
  sanitizeCsvCell,
  sortCollegesCatalog,
} from './helpers';

test('getErrorMessage extracts messages safely from unknown values', () => {
  assert.equal(getErrorMessage(new Error('Network down')), 'Network down');
  assert.equal(getErrorMessage({ message: 'RLS denied' }), 'RLS denied');
  assert.equal(getErrorMessage(null, 'Fallback msg'), 'Fallback msg');
});

test('getGreetingForHour returns accurate time-of-day greetings', () => {
  assert.equal(getGreetingForHour(8), 'Good morning');
  assert.equal(getGreetingForHour(13), 'Good afternoon');
  assert.equal(getGreetingForHour(20), 'Good evening');
});

test('getInitials handles single names, full names, and blank values', () => {
  assert.equal(getInitials('Aarav Sharma'), 'AS');
  assert.equal(getInitials('Student'), 'ST');
  assert.equal(getInitials(''), 'ST');
});

test('parseCampusAcres, ROI, faculty ratio, and compareMetric compute cleanly', () => {
  assert.equal(parseCampusAcres('36 acres'), 36);
  assert.equal(parseCampusAcres('unknown'), 0);
  assert.equal(compareMetric(95, 90, true), 'better');
  assert.equal(compareMetric(85000, 120000, false), 'better');
  assert.equal(compareMetric(85, 85, true), 'equal');
  assert.equal(calculateRoiScore(90000, 11.5), 3.19);
  assert.equal(calculateStudentFacultyRatio(4500, 300), 15);
});

test('groupRecommendations buckets AI responses into Dream, Target, and Safe', () => {
  const grouped = groupRecommendations([
    { name: 'COEP', city: 'Pune', fees: 90000, tier: 'Dream', matchPercent: 95, avgPackage: 11.5, reason: 'Top tier' },
    { name: 'PICT', city: 'Pune', fees: 115000, tier: 'Target', matchPercent: 90, avgPackage: 10.5, reason: 'Strong CS' },
    { name: 'RAIT', city: 'Mumbai', fees: 160000, tier: 'Safe', matchPercent: 97, avgPackage: 6.5, reason: 'High admit chance' },
  ]);
  assert.equal(grouped.dream.length, 1);
  assert.equal(grouped.target.length, 1);
  assert.equal(grouped.safe.length, 1);
  assert.equal(grouped.dream[0].match, 95);
});

test('filterFallbackColleges filters by percentile, city, branch, and budget cleanly', () => {
  const puneLowBudget = filterFallbackColleges(colleges, {
    percentile: '95.0',
    location: 'Pune',
    branch: 'Computer Engineering',
    budget: '<1L',
  });
  const totalMatches = puneLowBudget.dream.length + puneLowBudget.target.length + puneLowBudget.safe.length;
  assert.ok(totalMatches >= 1);
  const allNames = [...puneLowBudget.dream, ...puneLowBudget.target, ...puneLowBudget.safe].map((c) => c.name);
  assert.ok(allNames.some((n) => n.includes('COEP')));

  const noMatchFallback = filterFallbackColleges(colleges, {
    percentile: '88',
    location: 'Atlantis',
    branch: '',
    budget: '',
  });
  const fallbackCount = noMatchFallback.dream.length + noMatchFallback.target.length + noMatchFallback.safe.length;
  assert.equal(fallbackCount, colleges.length);
});

test('sortCollegesCatalog sorts by reality, package, fees-asc, and rating', () => {
  const byFees = sortCollegesCatalog(colleges, 'fees-asc');
  assert.ok(byFees[0].fees <= byFees[byFees.length - 1].fees);

  const byPackage = sortCollegesCatalog(colleges, 'package');
  assert.ok(byPackage[0].avgPackage >= byPackage[byPackage.length - 1].avgPackage);
});

test('isSkillMatch and computeAverageRating work accurately', () => {
  assert.equal(isSkillMatch(opportunities[0], skills), true);
  assert.equal(computeAverageRating([5, 4, 4.5]), 4.5);
  assert.equal(computeAverageRating([]), 0);
});

test('normalizePackageLpa converts raw INR figures to LPA and preserves valid LPA values', () => {
  assert.equal(normalizePackageLpa(1450000), 14.5);
  assert.equal(normalizePackageLpa(12.4), 12.4);
  assert.equal(normalizePackageLpa('18,50,000'), 18.5);
  assert.equal(normalizePackageLpa('0'), 0);
  assert.equal(normalizePackageLpa(-5), 0);
});

test('parseValidPercentile accepts [0, 100] and rejects out-of-range or NaN inputs', () => {
  assert.equal(parseValidPercentile('96.45'), 96.45);
  assert.equal(parseValidPercentile(0), 0);
  assert.equal(parseValidPercentile(100), 100);
  assert.equal(parseValidPercentile(9999), null);
  assert.equal(parseValidPercentile(-1), null);
  assert.equal(parseValidPercentile('abc'), null);
  assert.equal(parseValidPercentile(''), null);
});

test('sanitizeCsvCell escapes quotes and neutralizes spreadsheet formula prefixes', () => {
  assert.equal(sanitizeCsvCell('COEP Pune'), '"COEP Pune"');
  assert.equal(sanitizeCsvCell('=CMD("calc")'), `"'=CMD(""calc"")"`);
  assert.equal(sanitizeCsvCell('+SUM(A1:A2)'), `"'${'+SUM(A1:A2)'}"`);
  assert.equal(sanitizeCsvCell('-1+1'), `"'-1+1"`);
  assert.equal(sanitizeCsvCell('@HYPERLINK("http://x")'), `"'@HYPERLINK(""http://x"")"`);
});

