import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateFeeLinePayable,
  calculateFeeSummary,
  calculateNoDuesProgress,
  calculateProjectCompletion,
  computeWorkflowMetrics,
  FUTURE_SCOPE_ROADMAP,
  validateDynamicFormSubmission,
  type DynamicFormField,
} from './campus-ops';

test('calculateFeeSummary accounts for paid tuition and sanctioned/disbursed scholarships', () => {
  const summary = calculateFeeSummary(
    [
      { id: 'f1', label: 'Tuition', term: '2026-27', amount: 115000, paid: 60000, dueDate: '2026-12-30' },
      { id: 'f2', label: 'Exam Fee', term: 'Sem 7', amount: 5000, paid: 5000, dueDate: '2026-12-20' },
    ],
    [
      { id: 's1', scheme: 'EBC 50%', applicationId: 'MH01', amount: 45000, status: 'Sanctioned' },
      { id: 's2', scheme: 'Pending Grant', applicationId: 'MH02', amount: 10000, status: 'Applied' },
    ]
  );

  assert.equal(summary.totalBilled, 120000);
  assert.equal(summary.totalPaid, 65000);
  assert.equal(summary.sanctionedScholarship, 45000);
  assert.equal(summary.netPayable, 10000);
  assert.equal(summary.progressPercent, 92);
});

test('calculateNoDuesProgress computes clearance count and eligibility accurately', () => {
  const partial = calculateNoDuesProgress([
    { id: 'd1', department: 'Library', officer: 'A', status: 'Cleared', remarks: '', updatedAt: '' },
    { id: 'd2', department: 'Accounts', officer: 'B', status: 'Action Required', remarks: '', updatedAt: '' },
    { id: 'd3', department: 'HOD', officer: 'C', status: 'Pending', remarks: '', updatedAt: '' },
  ]);
  assert.equal(partial.cleared, 1);
  assert.equal(partial.actionRequired, 1);
  assert.equal(partial.pending, 1);
  assert.equal(partial.eligibleForCertificate, false);

  const complete = calculateNoDuesProgress([
    { id: 'd1', department: 'Library', officer: 'A', status: 'Cleared', remarks: '', updatedAt: '' },
    { id: 'd2', department: 'HOD', officer: 'C', status: 'Cleared', remarks: '', updatedAt: '' },
  ]);
  assert.equal(complete.percent, 100);
  assert.equal(complete.eligibleForCertificate, true);
});

test('calculateProjectCompletion computes active phase and completion percent', () => {
  const stats = calculateProjectCompletion([
    { id: 'm1', phase: 'Synopsis', dueDate: '2026-08-15', status: 'Completed', deliverable: 'Doc' },
    { id: 'm2', phase: 'Architecture', dueDate: '2026-09-20', status: 'In Progress', deliverable: 'SRS' },
    { id: 'm3', phase: 'Final Viva', dueDate: '2027-04-10', status: 'Pending', deliverable: 'Demo' },
  ]);
  assert.equal(stats.completed, 1);
  assert.equal(stats.activePhase, 'Architecture');
  assert.equal(stats.percent, 47);
});

test('validateDynamicFormSubmission enforces required text, checkbox, and numeric fields', () => {
  const fields: DynamicFormField[] = [
    { id: 'name', label: 'Full Name', type: 'text', required: true },
    { id: 'cgpa', label: 'CGPA', type: 'number', required: true },
    { id: 'agree', label: 'Declaration', type: 'checkbox', required: true },
  ];

  const bad = validateDynamicFormSubmission(fields, { name: '', cgpa: 'abc', agree: false });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.name);
  assert.ok(bad.errors.cgpa);
  assert.ok(bad.errors.agree);

  const good = validateDynamicFormSubmission(fields, { name: 'Riya', cgpa: '9.1', agree: true });
  assert.equal(good.valid, true);
  assert.deepEqual(good.errors, {});
});

test('computeWorkflowMetrics summarizes approvals and FUTURE_SCOPE_ROADMAP lists all 9 Part B domains', () => {
  const metrics = computeWorkflowMetrics([
    { id: 'w1', module: 'Certificate', title: 'Bonafide', requester: 'A', department: 'Admin', submittedAt: '2026-12-01', status: 'Approved' },
    { id: 'w2', module: 'No-Dues', title: 'Library', requester: 'A', department: 'Library', submittedAt: '2026-12-02', status: 'Pending' },
    { id: 'w3', module: 'Project', title: 'Synopsis', requester: 'A', department: 'CS', submittedAt: '2026-12-03', status: 'Changes Requested' },
  ]);
  assert.equal(metrics.pending, 1);
  assert.equal(metrics.approved, 1);
  assert.equal(metrics.approvalRate, 50);
  assert.equal(FUTURE_SCOPE_ROADMAP.length, 9);
});

test('calculateFeeLinePayable caps line due at netPayable so students are never overcharged past scholarship waivers', () => {
  const tuition = { id: 'f1', label: 'Tuition', term: '2026-27', amount: 118000, paid: 55000, dueDate: '2026-12-30' };
  // Raw due is 63,000, but 45,000 scholarship leaves only 18,000 net payable
  assert.equal(calculateFeeLinePayable(tuition, 18000), 18000);
  // Once that 18,000 is paid, netPayable is 0 -> payable due is 0 (settled via scholarship)
  assert.equal(calculateFeeLinePayable({ ...tuition, paid: 73000 }, 0), 0);
  // If netPayable is higher than raw due, cap at raw due
  assert.equal(calculateFeeLinePayable({ ...tuition, amount: 5000, paid: 0 }, 25000), 5000);
});

