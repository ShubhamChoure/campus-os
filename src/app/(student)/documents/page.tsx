'use client';

import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  FileText,
  ShieldCheck,
  CheckCircle2,
  Clock,
  AlertTriangle,
  IndianRupee,
  Download,
  Plus,
  Search,
  Award,
  Lock,
} from 'lucide-react';
import {
  useCampusOps,
  requestCertificate,
  updateNoDuesStatus,
  recordFeePayment,
  applyScholarship,
  generateVerificationHash,
  type CertificateRecord,
} from '@/lib/campus-store';
import {
  calculateFeeLinePayable,
  calculateFeeSummary,
  calculateNoDuesProgress,
  type NoDuesDepartment,
} from '@/lib/campus-ops';
import { useUser, useWorkspace } from '@/lib/db';
import { canManageWorkflows } from '@/lib/roles';
import { useActiveRole } from '@/lib/role-store';

type DocTab = 'certificates' | 'nodues' | 'fees';

function downloadJson(filename: string, payload: unknown) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function DocumentsAndFeesContent() {
  const searchParams = useSearchParams();
  const ops = useCampusOps();
  const workspace = useWorkspace();
  const { user } = useUser();
  const { role } = useActiveRole();
  const canClearNoDues = canManageWorkflows(role);
  const isGuardianReadOnly = role === 'guardian';
  const [tab, setTab] = useState<DocTab>('certificates');

  // Certificate Request Form
  const [certType, setCertType] = useState<CertificateRecord['type']>('Bonafide');
  const [certTitle, setCertTitle] = useState('');
  const [certPurpose, setCertPurpose] = useState('');
  const [certToast, setCertToast] = useState<string | null>(null);

  // Digital Credential Verifier (auto-verifies ?verify=<hash> query links)
  const urlVerifyHash = searchParams.get('verify')?.trim() || '';
  const [verifyOverride, setVerifyOverride] = useState<{
    param: string;
    input: string;
    checked: boolean;
  } | null>(null);
  const verifyInput =
    verifyOverride?.param === urlVerifyHash
      ? verifyOverride.input
      : urlVerifyHash || 'COS-8F4A92C1-3B71E04D';
  const verifyChecked =
    verifyOverride?.param === urlVerifyHash ? verifyOverride.checked : Boolean(urlVerifyHash);
  const setVerifyInput = (input: string) =>
    setVerifyOverride((prev) => ({
      param: urlVerifyHash,
      input,
      checked: prev?.param === urlVerifyHash ? prev.checked : Boolean(urlVerifyHash),
    }));
  const setVerifyChecked = (checked: boolean) =>
    setVerifyOverride((prev) => ({
      param: urlVerifyHash,
      input:
        prev?.param === urlVerifyHash ? prev.input : urlVerifyHash || 'COS-8F4A92C1-3B71E04D',
      checked,
    }));

  // Scholarship Form
  const [schScheme, setSchScheme] = useState('');
  const [schAppId, setSchAppId] = useState('');
  const [schAmount, setSchAmount] = useState('25000');

  const noDuesProgress = calculateNoDuesProgress(ops.noDues);
  const feeSummary = calculateFeeSummary(ops.fees, ops.scholarships);

  const activeName = user?.user_metadata?.full_name || workspace.profile.name;
  const passportHashes = [
    generateVerificationHash(`${activeName}-${workspace.profile.college}-${workspace.profile.branch}`),
    generateVerificationHash(`${workspace.profile.name}-${workspace.profile.college}-${workspace.profile.branch}`),
  ].map((h) => h.toLowerCase());

  const normalizedVerify = verifyInput.trim().toLowerCase();
  const matchedCert = ops.certificates.find(
    (c) => c.verificationHash.toLowerCase() === normalizedVerify
  );
  const matchedPassport =
    !matchedCert && normalizedVerify.length > 0 && passportHashes.includes(normalizedVerify);

  const handleRequestCert = (e: React.FormEvent) => {
    e.preventDefault();
    if (!certTitle.trim() || !certPurpose.trim()) return;
    requestCertificate({
      type: certType,
      title: certTitle.trim(),
      purpose: certPurpose.trim(),
      requester: `${workspace.profile.name} (${workspace.profile.branch})`,
    });
    setCertTitle('');
    setCertPurpose('');
    setCertToast('Document request logged with cryptographic verification seal.');
    setTimeout(() => setCertToast(null), 4000);
  };

  const handleApplyScholarship = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(schAmount);
    if (!schScheme.trim() || !schAppId.trim() || Number.isNaN(numeric) || numeric <= 0) return;
    applyScholarship({
      scheme: schScheme.trim(),
      applicationId: schAppId.trim(),
      amount: numeric,
      requester: `${workspace.profile.name} (${workspace.profile.branch})`,
    });
    setSchScheme('');
    setSchAppId('');
    setSchAmount('25000');
  };

  return (
    <div className="flex-1 px-4 py-8 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
              Records, Clearances &amp; Accounts
            </p>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 mt-1">
              Documents, No-Dues &amp; Fees Hub
            </h1>
            <p className="text-slate-600 mt-1 text-sm">
              Manage verified academic certificates, 6-department no-dues clearances, tuition ledger, and MahaDBT scholarships.
            </p>
          </div>

          <div className="inline-flex flex-nowrap shrink-0 max-w-full overflow-x-auto rounded-lg border border-slate-200 bg-white p-1 self-start lg:self-end">
            {(
              [
                { id: 'certificates', label: 'Certificates & Vault' },
                { id: 'nodues', label: 'No-Dues Clearances' },
                { id: 'fees', label: 'Fees & Scholarships' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`px-3.5 py-2 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
                  tab === item.id ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </header>

        {isGuardianReadOnly && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 flex items-center gap-2.5">
            <Lock className="h-4 w-4 text-amber-700 shrink-0" />
            <span>
              <strong>Guardian Read-Only Oversight:</strong> You can verify credentials, download receipts, track No-Dues clearances, and review the fee ledger. Certificate requests, fee payments, and scholarship claims are initiated from the student account or college registrar desk.
            </span>
          </div>
        )}

        {/* Summary KPI Strip */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs font-medium text-slate-500">Vault Documents</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
              {ops.certificates.length}
            </p>
            <p className="text-xs text-slate-500 mt-1">Cryptographically sealed</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs font-medium text-slate-500">No-Dues Cleared</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
              {noDuesProgress.cleared}/{noDuesProgress.total}
            </p>
            <p className="text-xs text-slate-500 mt-1 font-mono tabular-nums">{noDuesProgress.percent}% complete</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs font-medium text-slate-500">Sanctioned Aid</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-emerald-700 mt-1">
              ₹{feeSummary.sanctionedScholarship.toLocaleString('en-IN')}
            </p>
            <p className="text-xs text-slate-500 mt-1">MahaDBT &amp; grants</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs font-medium text-slate-500">Net Fee Balance</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
              ₹{feeSummary.netPayable.toLocaleString('en-IN')}
            </p>
            <p className="text-xs text-slate-500 mt-1 font-mono tabular-nums">{feeSummary.progressPercent}% covered</p>
          </div>
        </section>

        {/* TAB 1: CERTIFICATES & DIGITAL VERIFICATION */}
        {tab === 'certificates' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              {/* Digital Credential Verifier */}
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <div className="flex items-center gap-2 mb-3">
                  <ShieldCheck className="h-5 w-5 text-blue-600" />
                  <h2 className="text-base font-bold text-slate-900">Cryptographic Credential Verifier</h2>
                </div>
                <p className="text-xs text-slate-600 mb-3">
                  Enter any SmartNexus verification hash (W3C/DigiLocker-aligned seal) to validate institutional authenticity.
                </p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={verifyInput}
                    onChange={(e) => {
                      setVerifyInput(e.target.value);
                      setVerifyChecked(false);
                    }}
                    placeholder="e.g. COS-8F4A92C1-3B71E04D"
                    aria-label="Verification hash"
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    type="button"
                    onClick={() => setVerifyChecked(true)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 px-4 py-2 text-sm font-medium text-white transition-colors"
                  >
                    <Search className="h-4 w-4" /> Verify Hash
                  </button>
                </div>

                {verifyChecked && (
                  <div
                    className={`mt-3 rounded-lg border px-4 py-3 text-sm ${
                      matchedCert || matchedPassport
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        : 'bg-rose-50 border-rose-200 text-rose-900'
                    }`}
                  >
                    {matchedCert ? (
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <p className="font-semibold">Authentic Institutional Credential</p>
                          <p className="text-xs mt-0.5">
                            {matchedCert.title} · Status: {matchedCert.status} · Issued/Logged {matchedCert.requestedAt}
                          </p>
                        </div>
                        <span className="font-mono text-xs font-semibold">{matchedCert.verificationHash}</span>
                      </div>
                    ) : matchedPassport ? (
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <p className="font-semibold">Authentic Digital Skill Passport</p>
                          <p className="text-xs mt-0.5">
                            {activeName} · {workspace.profile.college} · {workspace.profile.branch} · {workspace.academicSubjects.length} verified subjects
                          </p>
                        </div>
                        <span className="font-mono text-xs font-semibold">{verifyInput.trim().toUpperCase()}</span>
                      </div>
                    ) : (
                      <p className="font-medium">No matching record found in SmartNexus verification ledger.</p>
                    )}
                  </div>
                )}
              </div>

              {/* Certificate & Document Table */}
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                  <h2 className="text-base font-bold text-slate-900">Document Vault &amp; Requests</h2>
                  <span className="text-xs font-mono text-slate-500">{ops.certificates.length} records</span>
                </div>
                <div className="divide-y divide-slate-200">
                  {ops.certificates.map((cert) => (
                    <div key={cert.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <span className="font-semibold text-slate-700">{cert.type}</span>
                          <span>·</span>
                          <span className="font-mono">{cert.requestedAt}</span>
                          <span>·</span>
                          <span
                            className={`font-semibold ${
                              cert.status === 'Verified' || cert.status === 'Issued'
                                ? 'text-emerald-700'
                                : cert.status === 'Rejected'
                                  ? 'text-rose-700'
                                  : 'text-amber-700'
                            }`}
                          >
                            {cert.status}
                          </span>
                        </div>
                        <h3 className="font-semibold text-slate-900 text-sm">{cert.title}</h3>
                        <p className="text-xs text-slate-600">{cert.purpose}</p>
                        <p className="text-xs font-mono text-slate-500 pt-0.5">Seal: {cert.verificationHash}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setVerifyInput(cert.verificationHash);
                            setVerifyChecked(true);
                          }}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          Verify
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            downloadJson(`${cert.id}-credential.json`, {
                              schema: 'SmartNexus-VerifiableCredential-v1',
                              student: workspace.profile.name,
                              institution: workspace.profile.college,
                              ...cert,
                            })
                          }
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 text-xs font-medium"
                        >
                          <Download className="h-3.5 w-3.5" /> Receipt
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Request Certificate / Upload Document Form (Hidden for Guardian Read-Only) */}
            {isGuardianReadOnly ? (
              <div className="bg-white border border-slate-200 rounded-xl p-5 self-start space-y-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-amber-600" />
                  <h2 className="text-base font-bold text-slate-900">Guardian Verification Access</h2>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Your guardian portal provides read-only transparency into your ward&apos;s verified certificates and digital seals.
                </p>
                <ul className="space-y-2 text-xs text-slate-700 pt-1">
                  <li>· Validate any credential hash using the verifier on the left.</li>
                  <li>· Download signed JSON receipts for scholarship or bank records.</li>
                  <li>· New certificate requests must be submitted by the enrolled student.</li>
                </ul>
              </div>
            ) : (
              <div className="bg-white border border-slate-200 rounded-xl p-5 self-start">
                <div className="flex items-center gap-2 mb-4">
                  <FileText className="h-5 w-5 text-blue-600" />
                  <h2 className="text-base font-bold text-slate-900">Request Certificate / Log Document</h2>
                </div>
                {certToast && (
                  <div className="mb-4 rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-800">
                    {certToast}
                  </div>
                )}
                <form onSubmit={handleRequestCert} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Document Type</label>
                    <select
                      value={certType}
                      onChange={(e) => setCertType(e.target.value as CertificateRecord['type'])}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="Bonafide">Bonafide Certificate</option>
                      <option value="Transcript">Official Transcript</option>
                      <option value="Transfer (TC)">Transfer Certificate (TC)</option>
                      <option value="Character">Character Certificate</option>
                      <option value="Migration">Migration Certificate</option>
                      <option value="Uploaded Document">Upload Vault Document (Marksheet / ID)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Title</label>
                    <input
                      type="text"
                      required
                      value={certTitle}
                      onChange={(e) => setCertTitle(e.target.value)}
                      placeholder="e.g. Bonafide Certificate for Passport"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Purpose / Authority</label>
                    <textarea
                      rows={3}
                      required
                      value={certPurpose}
                      onChange={(e) => setCertPurpose(e.target.value)}
                      placeholder="Reason for issuance or document reference"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2.5 text-sm font-medium text-white transition-colors"
                  >
                    <Plus className="h-4 w-4" /> Submit &amp; Generate Seal
                  </button>
                </form>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: NO-DUES & APPROVAL CLEARANCES */}
        {tab === 'nodues' && (
          <div className="space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Departmental No-Dues Clearance Progress</h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Complete all 6 department sign-offs to unlock your consolidated No-Dues Clearance Certificate.
                  </p>
                </div>
                <span className="font-mono text-lg font-bold text-slate-900 tabular-nums">
                  {noDuesProgress.cleared}/{noDuesProgress.total} ({noDuesProgress.percent}%)
                </span>
              </div>
              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-blue-600 transition-all duration-300"
                  style={{ width: `${noDuesProgress.percent}%` }}
                />
              </div>

              {noDuesProgress.eligibleForCertificate && (
                <div className="mt-4 rounded-lg bg-emerald-50 border border-emerald-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 text-emerald-900">
                    <Award className="h-5 w-5 text-emerald-700 shrink-0" />
                    <div>
                      <p className="text-sm font-semibold">All 6 Departments Cleared — Eligible for No-Dues Certificate</p>
                      <p className="text-xs text-emerald-800">Download your cryptographically signed clearance receipt.</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      downloadJson('no-dues-clearance-certificate.json', {
                        student: workspace.profile.name,
                        college: workspace.profile.college,
                        clearedDepartments: ops.noDues,
                        issuedAt: new Date().toISOString(),
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 px-3.5 py-2 text-xs font-semibold text-white shrink-0"
                  >
                    <Download className="h-3.5 w-3.5" /> Download Clearance
                  </button>
                </div>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      <th className="px-5 py-3">Department</th>
                      <th className="px-5 py-3">Clearing Officer</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3">Remarks</th>
                      <th className="px-5 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-sm">
                    {ops.noDues.map((dept) => {
                      const nextStatus: NoDuesDepartment['status'] =
                        dept.status === 'Cleared' ? 'Pending' : 'Cleared';
                      return (
                        <tr key={dept.id} className="hover:bg-slate-50/70">
                          <td className="px-5 py-4 font-semibold text-slate-900">{dept.department}</td>
                          <td className="px-5 py-4 text-slate-600">{dept.officer}</td>
                          <td className="px-5 py-4">
                            <span
                              className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                                dept.status === 'Cleared'
                                  ? 'text-emerald-700'
                                  : dept.status === 'Action Required'
                                    ? 'text-rose-700'
                                    : 'text-amber-700'
                              }`}
                            >
                              {dept.status === 'Cleared' ? (
                                <CheckCircle2 className="h-4 w-4" />
                              ) : dept.status === 'Action Required' ? (
                                <AlertTriangle className="h-4 w-4" />
                              ) : (
                                <Clock className="h-4 w-4" />
                              )}
                              {dept.status}
                            </span>
                          </td>
                          <td className="px-5 py-4 text-slate-600 text-xs max-w-xs">{dept.remarks}</td>
                          <td className="px-5 py-4 text-right">
                            {canClearNoDues ? (
                              <button
                                type="button"
                                onClick={() =>
                                  updateNoDuesStatus(
                                    dept.id,
                                    nextStatus,
                                    nextStatus === 'Cleared'
                                      ? 'Verified & cleared via digital sign-off.'
                                      : 'Re-opened for department inspection.'
                                  )
                                }
                                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                                  dept.status === 'Cleared'
                                    ? 'border border-slate-200 text-slate-600 hover:bg-slate-100'
                                    : 'bg-blue-600 text-white hover:bg-blue-700'
                                }`}
                              >
                                {dept.status === 'Cleared' ? 'Re-open' : 'Mark Cleared'}
                              </button>
                            ) : (
                              <span className="text-xs text-slate-500">
                                {dept.status === 'Cleared' ? 'Officer Signed' : 'Awaiting Officer'}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: FEES & SCHOLARSHIPS */}
        {tab === 'fees' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              {/* Fee Ledger */}
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <IndianRupee className="h-5 w-5 text-blue-600" />
                    <h2 className="text-base font-bold text-slate-900">Academic Fee Ledger</h2>
                  </div>
                  <span className="text-xs font-mono text-slate-500">
                    Total Billed: ₹{feeSummary.totalBilled.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="divide-y divide-slate-200">
                  {ops.fees.map((fee) => {
                    const lineRemaining = Math.max(0, fee.amount - fee.paid);
                    const payableNow = calculateFeeLinePayable(fee, feeSummary.netPayable);
                    const waiverAppliedOnLine = Math.max(0, lineRemaining - payableNow);
                    const nextInstallment = Math.min(payableNow, 18000);
                    return (
                      <div key={fee.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2 text-xs text-slate-500">
                            <span>{fee.term}</span>
                            <span>·</span>
                            <span className="font-mono">Due {fee.dueDate}</span>
                          </div>
                          <h3 className="font-semibold text-slate-900 text-sm mt-0.5">{fee.label}</h3>
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1.5 text-xs font-mono tabular-nums">
                            <span className="text-slate-600">Billed: ₹{fee.amount.toLocaleString('en-IN')}</span>
                            <span className="text-emerald-700 font-semibold">
                              Paid: ₹{fee.paid.toLocaleString('en-IN')}
                            </span>
                            {waiverAppliedOnLine > 0 && (
                              <span className="text-blue-700 font-semibold">
                                Scholarship Waiver: ₹{waiverAppliedOnLine.toLocaleString('en-IN')}
                              </span>
                            )}
                            {payableNow > 0 && (
                              <span className="text-amber-700 font-semibold">
                                Due: ₹{payableNow.toLocaleString('en-IN')}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {payableNow > 0 ? (
                            isGuardianReadOnly ? (
                              <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold">
                                Due ₹{payableNow.toLocaleString('en-IN')}
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => recordFeePayment(fee.id, nextInstallment)}
                                className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors"
                              >
                                Pay ₹{nextInstallment.toLocaleString('en-IN')}
                              </button>
                            )
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                              <CheckCircle2 className="h-4 w-4" /> Settled
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* MahaDBT Scholarships List */}
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                  <h2 className="text-base font-bold text-slate-900">MahaDBT &amp; Institutional Scholarships</h2>
                  <span className="text-xs font-mono text-slate-500">{ops.scholarships.length} schemes</span>
                </div>
                <div className="divide-y divide-slate-200">
                  {ops.scholarships.map((sch) => (
                    <div key={sch.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <h3 className="font-semibold text-slate-900 text-sm">{sch.scheme}</h3>
                        <p className="text-xs font-mono text-slate-500 mt-0.5">App ID: {sch.applicationId}</p>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="font-mono font-bold text-sm text-emerald-700 tabular-nums">
                          ₹{sch.amount.toLocaleString('en-IN')}
                        </span>
                        <span
                          className={`text-xs font-semibold px-2.5 py-1 rounded-md ${
                            sch.status === 'Disbursed' || sch.status === 'Sanctioned'
                              ? 'bg-emerald-50 text-emerald-700'
                              : sch.status === 'Rejected'
                                ? 'bg-rose-50 text-rose-700'
                                : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {sch.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Apply Scholarship Form (Hidden for Guardian Read-Only) */}
            {isGuardianReadOnly ? (
              <div className="bg-white border border-slate-200 rounded-xl p-5 self-start space-y-3">
                <div className="flex items-center gap-2">
                  <IndianRupee className="h-5 w-5 text-amber-600" />
                  <h2 className="text-base font-bold text-slate-900">Fee &amp; Scholarship Oversight</h2>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Sanctioned MahaDBT waivers and fee installments are updated automatically by the Accounts Desk.
                </p>
                <p className="text-xs text-slate-500">
                  To initiate a new scholarship waiver claim or fee installment, please coordinate with your ward or the institution Accounts Office.
                </p>
              </div>
            ) : (
              <div className="bg-white border border-slate-200 rounded-xl p-5 self-start">
                <h2 className="text-base font-bold text-slate-900 mb-1">Apply for Scholarship</h2>
                <p className="text-xs text-slate-600 mb-4">
                  Link your MahaDBT / AICTE / Institutional waiver ID to route it to the Accounts Approval Queue.
                </p>
                <form onSubmit={handleApplyScholarship} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Scholarship Scheme</label>
                    <input
                      type="text"
                      required
                      value={schScheme}
                      onChange={(e) => setSchScheme(e.target.value)}
                      placeholder="e.g. MahaDBT Panjabrao Deshmukh Hostel"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Application ID</label>
                    <input
                      type="text"
                      required
                      value={schAppId}
                      onChange={(e) => setSchAppId(e.target.value)}
                      placeholder="e.g. 2627DTE10099120"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Claim Amount (₹)</label>
                    <input
                      type="number"
                      required
                      min={1000}
                      step={500}
                      value={schAmount}
                      onChange={(e) => setSchAmount(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 px-4 py-2.5 text-sm font-medium text-white transition-colors"
                  >
                    <Plus className="h-4 w-4" /> Submit Scholarship Claim
                  </button>
                </form>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function DocumentsAndFeesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[40vh] flex items-center justify-center text-sm text-slate-500">
          Loading document vault...
        </div>
      }
    >
      <DocumentsAndFeesContent />
    </Suspense>
  );
}
