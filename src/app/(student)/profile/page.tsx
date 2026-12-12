'use client';

import { useState } from 'react';
import Link from 'next/link';
import { colleges as demoColleges, skills as demoSkills } from '@/lib/data';
import {
  getColleges,
  getMyClubIds,
  getSkills,
  saveLocalProfile,
  updateUserProfile,
  useQuery,
  useUser,
  useWorkspace,
} from '@/lib/db';
import { computeStudentPrn, getInitials, resolveLinkedWard } from '@/lib/helpers';
import { calculateCgpa } from '@/lib/capstone-engine';
import { filterNotificationsForRole, generateVerificationHash, useCampusOps } from '@/lib/campus-store';
import { DEFAULT_LOCAL_PROFILE } from '@/lib/local-store';
import { useActiveRole } from '@/lib/role-store';
import { ROLE_META, type UserRole } from '@/lib/roles';
import {
  Activity,
  ArrowRight,
  Bookmark,
  Calendar,
  Check,
  Code,
  Download,
  Edit3,
  GraduationCap,
  Mail,
  MapPin,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react';

export default function ProfilePage() {
  const { user } = useUser();
  const { role } = useActiveRole();
  const workspace = useWorkspace();
  const ops = useCampusOps();
  const { data: skills } = useQuery(getSkills, demoSkills, [
    workspace.customSkills.length,
    workspace.removedSkillIds.length,
  ]);
  const { data: myClubs } = useQuery(getMyClubIds, new Set<string>(), [
    user?.id,
    workspace.joinedClubIds.length,
  ]);
  const { data: colleges } = useQuery(getColleges, demoColleges, [
    workspace.customColleges.length,
  ]);

  const profile = workspace.profile;
  const isProspective = role === 'prospective';
  const isGuardian = role === 'guardian';
  const isStudentLike = role === 'student' || role === 'college_admin' || role === 'super_admin';

  const ROLE_DEFAULT_BIOS: Record<UserRole, string> = {
    prospective:
      'MHT-CET engineering aspirant shortlisting Maharashtra DTE CAP colleges, cutoffs, and placement ROI.',
    student: DEFAULT_LOCAL_PROFILE.bio,
    guardian:
      'Parent / Guardian monitoring ward CGPA, 75% university attendance compliance, and fee status.',
    college_admin:
      'Institution administrator managing student workflow approvals, forms, circulars, and department analytics.',
    super_admin:
      'Platform governance administrator overseeing multi-campus verification, feature flags, and audit compliance.',
  };

  const displayBio =
    !profile.bio || (role !== 'student' && profile.bio === DEFAULT_LOCAL_PROFILE.bio)
      ? ROLE_DEFAULT_BIOS[role]
      : profile.bio;

  // Prioritize explicitly saved profile.name so display name edits take effect immediately for signed-in users too
  const activeName =
    (profile.name && profile.name !== 'Aarav Deshmukh' ? profile.name : undefined) ||
    (user?.user_metadata?.full_name as string | undefined) ||
    profile.name ||
    'Student';
  const initials = getInitials(activeName);
  const cgpaSummary = calculateCgpa(workspace.academicSubjects);
  const passportHash = generateVerificationHash(`${activeName}-${profile.college}-${profile.branch}`);
  const linkedWard = resolveLinkedWard({
    role,
    guardianName: (user?.user_metadata?.full_name as string | undefined) || activeName,
    profileName: profile.name,
    college: profile.college,
    branch: profile.branch,
    metaWardName: user?.user_metadata?.ward_name,
    metaWardPrn: user?.user_metadata?.ward_prn,
  });
  const prnNumber = computeStudentPrn(activeName, profile.college, profile.branch);
  const prospectiveUnreadAlerts = filterNotificationsForRole(ops.notifications, 'prospective').filter(
    (n) => !n.read
  ).length;
  const noDuesClearedCount = ops.noDues.filter((d) => d.status === 'Cleared').length;

  const exportSkillPassport = () => {
    const payload = {
      schema: 'SmartNexus-SkillPassport-v1',
      prn: prnNumber,
      verificationHash: passportHash,
      student: { ...profile, name: activeName },
      cgpa: cgpaSummary.cgpa,
      equivalentPercent: cgpaSummary.equivalentPercent,
      verifiedDocuments: ops.certificates.length,
      skills,
      clubsJoined: myClubs.size,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `skill-passport-${prnNumber}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const [editing, setEditing] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [draftCollege, setDraftCollege] = useState('');
  const [draftBranch, setDraftBranch] = useState('');
  const [draftYear, setDraftYear] = useState('');
  const [draftPercentile, setDraftPercentile] = useState('');
  const [draftBio, setDraftBio] = useState('');
  const [saveBanner, setSaveBanner] = useState<string | null>(null);

  const openEdit = () => {
    setDraftName(activeName);
    setDraftCollege(profile.college);
    setDraftBranch(profile.branch);
    setDraftYear(profile.year);
    setDraftPercentile(profile.percentile);
    setDraftBio(displayBio);
    setShowSettings(false);
    setSaveBanner(null);
    setEditing(true);
  };

  const saveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: draftName.trim() || activeName,
      college: draftCollege.trim() || profile.college,
      branch: draftBranch.trim() || profile.branch,
      year: draftYear.trim() || profile.year,
      percentile: draftPercentile.trim() || profile.percentile,
      bio: draftBio.trim(),
    };
    // Save locally and give instant UI feedback first, then sync with Supabase in background
    saveLocalProfile(payload);
    setEditing(false);
    setSaveBanner('Profile changes saved successfully.');
    try {
      await updateUserProfile(payload);
    } catch {
      // Local workspace save already applied
    }
  };

  const shortlistedColleges = colleges.filter((c) => workspace.shortlistedCollegeIds.includes(c.id));

  const getActivityDot = (type: string) => {
    switch (type) {
      case 'issue':
        return 'bg-amber-500';
      case 'club':
        return 'bg-blue-600';
      case 'skill':
        return 'bg-emerald-600';
      case 'opportunity':
        return 'bg-indigo-600';
      case 'bookmark':
        return 'bg-slate-700';
      case 'review':
        return 'bg-teal-600';
      default:
        return 'bg-blue-500';
    }
  };

  return (
    <div className="flex-1">
      <div className="px-4 py-8 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto space-y-8">
          {/* Profile Header */}
          <section className="bg-white p-6 sm:p-8 rounded-xl border border-slate-200">
            <div className="flex flex-col md:flex-row gap-6 items-start md:items-center justify-between">
              <div className="flex items-start sm:items-center gap-5">
                <div className="w-20 h-20 rounded-xl bg-slate-900 text-white flex items-center justify-center text-2xl font-bold shrink-0">
                  {initials}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                      {activeName}
                    </h1>
                    <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${ROLE_META[role].accentBg} ${ROLE_META[role].accentText} ${ROLE_META[role].accentBorder}`}>
                      {ROLE_META[role].label}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600 mt-1.5">
                    {isGuardian ? (
                      <>
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" /> Ward: {linkedWard.name} ({linkedWard.college})
                        </span>
                        <span className="font-mono text-xs font-semibold text-amber-700">
                          Linked Ward PRN: {linkedWard.prn}
                        </span>
                      </>
                    ) : isProspective ? (
                      <>
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" /> Target Campus: {profile.college}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <GraduationCap className="w-3.5 h-3.5 text-slate-400" /> Preferred: {profile.branch}
                        </span>
                        {profile.percentile && (
                          <span className="font-mono tabular-nums text-xs font-semibold text-blue-700">
                            MHT-CET {profile.percentile}%ile
                          </span>
                        )}
                      </>
                    ) : (
                      <>
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" /> {profile.college}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <GraduationCap className="w-3.5 h-3.5 text-slate-400" /> {profile.branch}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" /> {profile.year}
                        </span>
                        {profile.percentile && (
                          <span className="font-mono tabular-nums text-xs font-semibold text-blue-700">
                            MHT-CET {profile.percentile}%ile
                          </span>
                        )}
                      </>
                    )}
                  </div>
                  {displayBio && <p className="text-sm text-slate-500 mt-2 max-w-xl">{displayBio}</p>}
                  {user?.email && (
                    <p className="text-xs text-slate-400 mt-1.5 inline-flex items-center gap-1">
                      <Mail className="w-3.5 h-3.5" /> {user.email}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex gap-2 w-full md:w-auto shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setEditing(false);
                    setShowSettings((prev) => !prev);
                  }}
                  className="flex-1 md:flex-none inline-flex items-center justify-center gap-2 px-4 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-lg text-sm font-medium transition-colors"
                >
                  <Settings className="w-4 h-4" /> Settings
                </button>
                <button
                  type="button"
                  onClick={openEdit}
                  className="flex-1 md:flex-none inline-flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors"
                >
                  <Edit3 className="w-4 h-4" /> Edit Profile
                </button>
              </div>
            </div>

            {saveBanner && (
              <div
                role="status"
                className="mt-5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800 flex items-center justify-between gap-3"
              >
                <span className="inline-flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" /> {saveBanner}
                </span>
                <button
                  type="button"
                  onClick={() => setSaveBanner(null)}
                  aria-label="Dismiss save confirmation"
                  className="text-emerald-700 hover:text-emerald-900"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {editing && (
              <form
                onSubmit={saveEdit}
                className="mt-6 pt-6 border-t border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-4"
              >
                <div>
                  <label htmlFor="profile-name" className="block text-xs font-medium text-slate-600 mb-1">
                    Display Name
                  </label>
                  <input
                    id="profile-name"
                    type="text"
                    required
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label htmlFor="profile-college" className="block text-xs font-medium text-slate-600 mb-1">
                    {isProspective ? 'Target Maharashtra College' : 'Maharashtra College (Pick or Type Any)'}
                  </label>
                  <input
                    id="profile-college"
                    type="text"
                    list="profile-maharashtra-colleges"
                    required={isStudentLike}
                    value={draftCollege}
                    onChange={(e) => setDraftCollege(e.target.value)}
                    placeholder="Any Maharashtra college or DTE code"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <datalist id="profile-maharashtra-colleges">
                    {colleges.map((c) => (
                      <option
                        key={c.id}
                        value={`${c.name} (${c.district || c.city}${c.dteCode ? `, DTE ${c.dteCode}` : ''})`}
                      />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label htmlFor="profile-branch" className="block text-xs font-medium text-slate-600 mb-1">
                    {isProspective ? 'Preferred Branch' : 'Branch'}
                  </label>
                  <input
                    id="profile-branch"
                    type="text"
                    required={isStudentLike}
                    value={draftBranch}
                    onChange={(e) => setDraftBranch(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                {!isProspective && !isGuardian && (
                  <div>
                    <label htmlFor="profile-year" className="block text-xs font-medium text-slate-600 mb-1">
                      Academic Year
                    </label>
                    <input
                      id="profile-year"
                      type="text"
                      required
                      value={draftYear}
                      onChange={(e) => setDraftYear(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                )}
                {!isGuardian && (
                  <div>
                    <label htmlFor="profile-percentile" className="block text-xs font-medium text-slate-600 mb-1">
                      MHT-CET Percentile
                    </label>
                    <input
                      id="profile-percentile"
                      type="text"
                      value={draftPercentile}
                      onChange={(e) => setDraftPercentile(e.target.value)}
                      placeholder="e.g. 96.4"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                )}
                <div className="md:col-span-3">
                  <label htmlFor="profile-bio" className="block text-xs font-medium text-slate-600 mb-1">
                    Short Bio
                  </label>
                  <input
                    id="profile-bio"
                    type="text"
                    value={draftBio}
                    onChange={(e) => setDraftBio(e.target.value)}
                    placeholder="What are your goals on SmartNexus?"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="md:col-span-3 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50 inline-flex items-center gap-1"
                  >
                    <X className="w-4 h-4" /> Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 inline-flex items-center gap-1"
                  >
                    <Check className="w-4 h-4" /> Save Changes
                  </button>
                </div>
              </form>
            )}

            {showSettings && (
              <div className="mt-6 pt-6 border-t border-slate-200 space-y-3">
                <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Preferences</h2>
                <label className="flex items-center justify-between p-3 rounded-lg bg-slate-50 cursor-pointer">
                  <span className="text-sm text-slate-700 font-medium">
                    Campus event &amp; issue email notifications
                  </span>
                  <input
                    type="checkbox"
                    checked={profile.emailAlerts}
                    onChange={(e) => saveLocalProfile({ emailAlerts: e.target.checked })}
                    className="h-4 w-4 accent-blue-600"
                  />
                </label>
                {isStudentLike && (
                  <label className="flex items-center justify-between p-3 rounded-lg bg-slate-50 cursor-pointer">
                    <span className="text-sm text-slate-700 font-medium">
                      Show my skills to campus opportunity posters
                    </span>
                    <input
                      type="checkbox"
                      checked={profile.publicProfile}
                      onChange={(e) => saveLocalProfile({ publicProfile: e.target.checked })}
                      className="h-4 w-4 accent-blue-600"
                    />
                  </label>
                )}
              </div>
            )}
          </section>

          {/* Role-appropriate Identity Banner */}
          {isStudentLike ? (
            <section className="bg-slate-900 text-white rounded-xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
              <div className="space-y-2 flex-1">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-400">
                  <ShieldCheck className="w-4 h-4" /> Digital Student Identity &amp; Skill Passport
                </div>
                <h2 className="text-xl font-bold tracking-tight">
                  {activeName} · <span className="font-mono text-blue-300">PRN {prnNumber}</span>
                </h2>
                <p className="text-xs text-slate-300">
                  {profile.college} · {profile.branch} · CGPA{' '}
                  <span className="font-mono font-bold text-white">{cgpaSummary.cgpa.toFixed(2)}</span> ·{' '}
                  <span className="font-mono text-white">{ops.certificates.length}</span> sealed credentials
                </p>
                <p className="text-xs font-mono text-slate-400">
                  SmartNexus Verification Seal: <span className="text-emerald-400">{passportHash}</span>
                </p>
                <div className="pt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={exportSkillPassport}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 px-3.5 py-2 text-xs font-semibold text-white transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" /> Export Skill Passport (JSON)
                  </button>
                  <Link
                    href={`/documents?verify=${encodeURIComponent(passportHash)}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 hover:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-200 transition-colors"
                  >
                    Verify Credentials <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>

              {/* Visual Identity Badge */}
              <div className="bg-white p-2.5 rounded-lg shrink-0 text-center" aria-label="Digital ID seal">
                <svg viewBox="0 0 84 84" className="w-20 h-20" role="img" aria-label="Skill Passport visual seal">
                  <rect width="84" height="84" fill="#ffffff" />
                  <rect x="4" y="4" width="22" height="22" fill="#0f172a" />
                  <rect x="8" y="8" width="14" height="14" fill="#ffffff" />
                  <rect x="11" y="11" width="8" height="8" fill="#0f172a" />
                  <rect x="58" y="4" width="22" height="22" fill="#0f172a" />
                  <rect x="62" y="8" width="14" height="14" fill="#ffffff" />
                  <rect x="65" y="11" width="8" height="8" fill="#0f172a" />
                  <rect x="4" y="58" width="22" height="22" fill="#0f172a" />
                  <rect x="8" y="62" width="14" height="14" fill="#ffffff" />
                  <rect x="11" y="65" width="8" height="8" fill="#0f172a" />
                  {Array.from({ length: 25 }).map((_, idx) => {
                    const row = Math.floor(idx / 5);
                    const col = idx % 5;
                    const code = passportHash.charCodeAt(idx % passportHash.length);
                    if ((code + idx) % 2 !== 0) return null;
                    return (
                      <rect
                        key={idx}
                        x={30 + col * 6}
                        y={30 + row * 6}
                        width="5"
                        height="5"
                        fill="#0f172a"
                      />
                    );
                  })}
                </svg>
                <p className="text-[9px] font-mono text-slate-500 mt-1">SEAL PREVIEW</p>
              </div>
            </section>
          ) : isGuardian ? (
            <section className="bg-amber-50 border border-amber-200 rounded-xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-amber-800">
                  Guardian Account · Linked Ward: {linkedWard.name} · PRN {linkedWard.prn}
                </p>
                <h2 className="text-lg font-bold text-slate-900 mt-1">
                  Monitor attendance, tuition installments, and faculty mentor schedules
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Your guardian profile stays separated from student academic editing tools.
                </p>
              </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                <Link
                  href="/guardian"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 px-4 py-2 text-xs font-semibold text-white"
                >
                  Open Guardian Portal <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link
                  href="/documents"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white hover:bg-amber-100/50 px-4 py-2 text-xs font-semibold text-amber-900"
                >
                  Fees &amp; Documents
                </Link>
              </div>
            </section>
          ) : (
            <section className="bg-blue-50 border border-blue-200 rounded-xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
                  MHT-CET Admissions Profile · {profile.percentile || '96.4'}%ile
                </p>
                <h2 className="text-lg font-bold text-slate-900 mt-1">
                  Manage your Maharashtra CAP shortlist and college comparisons
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Enrolled student tools (Skill Passport, Documents, Learn &amp; Earn) unlock once you join a campus.
                </p>
              </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                <Link
                  href="/cap-predictor"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-semibold text-white"
                >
                  CAP Option Builder <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link
                  href="/compare"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-blue-300 bg-white hover:bg-blue-100/40 px-4 py-2 text-xs font-semibold text-blue-800"
                >
                  Compare Campuses
                </Link>
              </div>
            </section>
          )}

          {/* Live Synced Stats (role-appropriate) */}
          <section className="grid grid-cols-2 md:grid-cols-4 gap-4" aria-label="Profile statistics">
            {isStudentLike ? (
              <>
                <div className="bg-white p-5 rounded-xl border border-slate-200">
                  <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Skills</span>
                  <p className="text-3xl font-bold font-mono tabular-nums text-slate-900 mt-2">{skills.length}</p>
                </div>
                <div className="bg-white p-5 rounded-xl border border-slate-200">
                  <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Clubs Joined</span>
                  <p className="text-3xl font-bold font-mono tabular-nums text-slate-900 mt-2">{myClubs.size}</p>
                </div>
                <div className="bg-white p-5 rounded-xl border border-slate-200">
                  <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Shortlisted</span>
                  <p className="text-3xl font-bold font-mono tabular-nums text-slate-900 mt-2">
                    {workspace.shortlistedCollegeIds.length}
                  </p>
                </div>
                <div className="bg-white p-5 rounded-xl border border-slate-200">
                  <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Opps Applied</span>
                  <p className="text-3xl font-bold font-mono tabular-nums text-slate-900 mt-2">
                    {workspace.appliedOpportunityIds.length}
                  </p>
                </div>
              </>
            ) : isGuardian ? (
              <>
                <div className="bg-white p-5 rounded-xl border border-slate-200">
                  <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Ward CGPA</span>
                  <p className="text-3xl font-bold font-mono tabular-nums text-slate-900 mt-2">
                    {cgpaSummary.cgpa.toFixed(2)}
                  </p>
                </div>
                <div className="bg-white p-5 rounded-xl border border-slate-200">
                  <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">No-Dues Cleared</span>
                  <p className="text-3xl font-bold font-mono tabular-nums text-slate-900 mt-2">
                    {noDuesClearedCount}/{ops.noDues.length}
                  </p>
                </div>
                <div className="bg-white p-5 rounded-xl border border-slate-200">
                  <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Mentor Meetings</span>
                  <p className="text-3xl font-bold font-mono tabular-nums text-slate-900 mt-2">
                    {ops.guardianMeetings.length}
                  </p>
                </div>
                <div className="bg-white p-5 rounded-xl border border-slate-200">
                  <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Directory</span>
                  <p className="text-3xl font-bold font-mono tabular-nums text-slate-900 mt-2">
                    {colleges.length}
                  </p>
                </div>
              </>
            ) : (
              <>
                <div className="bg-white p-5 rounded-xl border border-slate-200">
                  <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Shortlisted</span>
                  <p className="text-3xl font-bold font-mono tabular-nums text-slate-900 mt-2">
                    {workspace.shortlistedCollegeIds.length}
                  </p>
                </div>
                <div className="bg-white p-5 rounded-xl border border-slate-200">
                  <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">CAP Options</span>
                  <p className="text-3xl font-bold font-mono tabular-nums text-slate-900 mt-2">
                    {workspace.capOptionForm.length}
                  </p>
                </div>
                <div className="bg-white p-5 rounded-xl border border-slate-200">
                  <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Admission Alerts</span>
                  <p className="text-3xl font-bold font-mono tabular-nums text-slate-900 mt-2">
                    {prospectiveUnreadAlerts}
                  </p>
                </div>
                <div className="bg-white p-5 rounded-xl border border-slate-200">
                  <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Directory</span>
                  <p className="text-3xl font-bold font-mono tabular-nums text-slate-900 mt-2">
                    {colleges.length}
                  </p>
                </div>
              </>
            )}
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="space-y-6">
              {/* Skills (only for enrolled Student / Admin roles) */}
              {isStudentLike && (
                <section className="bg-white p-6 rounded-xl border border-slate-200">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-bold flex items-center gap-2 text-slate-900">
                      <Code className="w-5 h-5 text-blue-600" /> Technical Skills
                    </h2>
                    <Link
                      href="/learn-and-earn"
                      className="text-xs font-medium text-blue-600 hover:underline inline-flex items-center gap-1"
                    >
                      Manage <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {skills.map((skill) => (
                      <div key={skill.id} className="py-2.5 flex items-center justify-between text-sm">
                        <span className="font-medium text-slate-800">{skill.name}</span>
                        <span className="text-xs text-slate-500">
                          {skill.category} · <span className="font-medium text-slate-700">{skill.level}</span>
                        </span>
                      </div>
                    ))}
                    {skills.length === 0 && (
                      <p className="text-sm text-slate-500 py-3">No skills added yet.</p>
                    )}
                  </div>
                </section>
              )}

              {/* Shortlisted Colleges */}
              <section className="bg-white p-6 rounded-xl border border-slate-200">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-bold flex items-center gap-2 text-slate-900">
                    <Bookmark className="w-5 h-5 text-indigo-600" /> Shortlisted Colleges
                  </h2>
                  <Link
                    href="/discover"
                    className="text-xs font-medium text-blue-600 hover:underline inline-flex items-center gap-1"
                  >
                    Discover <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
                {shortlistedColleges.length > 0 ? (
                  <div className="divide-y divide-slate-100">
                    {shortlistedColleges.map((college) => (
                      <div key={college.id} className="py-2.5 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-800 truncate">{college.name}</p>
                          <p className="text-xs text-slate-500">
                            {college.dteCode ? `DTE ${college.dteCode} · ` : ''}
                            {college.district || college.city} · Reality{' '}
                            <span className="font-mono tabular-nums">{college.realityScore}/100</span>
                          </p>
                        </div>
                        <Link
                          href={`/college/${college.id}/reality-check`}
                          className="text-xs font-medium text-blue-600 hover:underline shrink-0"
                        >
                          Reality Check
                        </Link>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-slate-500">No colleges bookmarked yet.</p>
                )}
              </section>
            </div>

            {/* Live Activity Timeline */}
            <section className="bg-white p-6 rounded-xl border border-slate-200">
              <h2 className="text-lg font-bold mb-5 flex items-center gap-2 text-slate-900">
                <Activity className="w-5 h-5 text-emerald-600" /> Recent Activity
              </h2>
              <div className="space-y-5">
                {workspace.activities.map((activity, index) => (
                  <div key={activity.id} className="relative flex gap-3.5 pb-4 last:pb-0">
                    {index !== workspace.activities.length - 1 && (
                      <div className="absolute left-[7px] top-5 bottom-0 w-px bg-slate-200" />
                    )}
                    <div
                      className={`w-4 h-4 rounded-full mt-0.5 shrink-0 ring-4 ring-white ${getActivityDot(
                        activity.type
                      )}`}
                    />
                    <div className="min-w-0">
                      <p className="text-sm text-slate-800 font-medium">{activity.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{activity.date}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
