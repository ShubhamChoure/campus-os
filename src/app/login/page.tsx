'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  GraduationCap,
  ArrowRight,
  Mail,
  Lock,
  User,
  Loader2,
  Compass,
  BookOpenCheck,
  ShieldCheck,
  Building2,
  Crown,
  Building,
  Hash,
} from 'lucide-react';
import { supabase, isSupabaseConfigured, getColleges, useQuery, useWorkspace } from '@/lib/db';
import { colleges as demoColleges } from '@/lib/data';
import {
  ALL_ROLES,
  ROLE_META,
  getRoleHomeRoute,
  normalizeRole,
  type UserRole,
} from '@/lib/roles';
import { setPreviewRole } from '@/lib/role-store';

const ROLE_ICONS: Record<UserRole, typeof GraduationCap> = {
  prospective: Compass,
  student: BookOpenCheck,
  guardian: ShieldCheck,
  college_admin: Building2,
  super_admin: Crown,
};

export default function LoginPage() {
  const router = useRouter();
  const workspace = useWorkspace();
  const { data: colleges } = useQuery(getColleges, demoColleges, [
    workspace.customColleges.length,
  ]);
  const [selectedRole, setSelectedRole] = useState<UserRole>('student');
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [fullName, setFullName] = useState('');
  const [contextField, setContextField] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const meta = ROLE_META[selectedRole];
  const isAdminRole = selectedRole === 'college_admin' || selectedRole === 'super_admin';
  const showCollegeDatalist = selectedRole === 'student' || selectedRole === 'college_admin';

  const contextFieldConfig: Record<UserRole, { label: string; placeholder: string; key: string }> = {
    prospective: {
      label: 'MHT-CET Percentile (Optional)',
      placeholder: 'e.g. 96.8',
      key: 'cet_percentile',
    },
    student: {
      label: 'Maharashtra College & Branch',
      placeholder: 'Pick or type any Maharashtra college',
      key: 'institution',
    },
    guardian: {
      label: 'Ward PRN / Roll Number',
      placeholder: 'e.g. 72348192M (Aarav Deshmukh)',
      key: 'ward_prn',
    },
    college_admin: {
      label: 'Maharashtra Institution & Dept',
      placeholder: 'Pick or type your college (DTE code / name)',
      key: 'department',
    },
    super_admin: {
      label: 'Platform Organization',
      placeholder: 'e.g. SmartNexus Governance Network',
      key: 'organization',
    },
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSupabaseConfigured) {
      setMessage({ ok: false, text: 'Authentication is not configured. Use Guest Preview below.' });
      return;
    }
    if (mode === 'signup' && isAdminRole) {
      setMessage({
        ok: false,
        text: `${meta.label} accounts require institutional provisioning by an existing administrator. Sign in with an assigned account or use Guest Preview below.`,
      });
      return;
    }
    setLoading(true);
    setMessage(null);
    const auth = supabase().auth;

    const { data, error } =
      mode === 'signin'
        ? await auth.signInWithPassword({ email, password })
        : await auth.signUp({
            email,
            password,
            options: {
              data: {
                full_name: fullName.trim(),
                role: selectedRole,
                [contextFieldConfig[selectedRole].key]: contextField.trim(),
              },
            },
          });

    if (error) {
      setLoading(false);
      return setMessage({ ok: false, text: error.message });
    }
    if (mode === 'signup' && !data.session) {
      setLoading(false);
      return setMessage({
        ok: true,
        text: `Account created for ${meta.label}! Check your email to verify, then sign in.`,
      });
    }

    // Resolve the user's authoritative role from public.profiles (falling back to non-admin metadata)
    let resolvedRole: UserRole = 'student';
    if (data.user) {
      const { data: prof } = await supabase()
        .from('profiles')
        .select('role')
        .eq('id', data.user.id)
        .maybeSingle();
      if (typeof prof?.role === 'string') {
        resolvedRole = normalizeRole(prof.role, 'student');
      } else {
        const metaCandidate = normalizeRole(data.user.user_metadata?.role, 'student');
        resolvedRole =
          metaCandidate === 'college_admin' || metaCandidate === 'super_admin'
            ? 'student'
            : metaCandidate;
      }
    }
    setPreviewRole(resolvedRole);
    router.replace(getRoleHomeRoute(resolvedRole));
    router.refresh();
  };

  const handleGuestPreview = () => {
    setPreviewRole(selectedRole);
    router.push(getRoleHomeRoute(selectedRole));
  };

  const inputClass =
    'w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-colors';

  return (
    <div className="flex-1 bg-slate-50 flex flex-col items-center justify-center px-4 py-10 sm:px-6">
      <Link href="/" className="flex items-center gap-2 mb-6 hover:opacity-80 transition-opacity">
        <div className="bg-blue-600 p-2 rounded-lg">
          <GraduationCap className="w-7 h-7 text-white" />
        </div>
        <span className="text-2xl font-black tracking-tight text-slate-900">
          Smart<span className="text-blue-600">Nexus</span>
        </span>
      </Link>

      <div className="w-full max-w-4xl bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden grid grid-cols-1 md:grid-cols-12">
        {/* Left Column: 5-Role Selector */}
        <div className="md:col-span-5 bg-slate-900 text-white p-6 flex flex-col justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-400 mb-1.5">
              5 Role-Based Portals
            </p>
            <h1 className="text-xl font-bold tracking-tight text-white mb-1">
              Select Your Role
            </h1>
            <p className="text-xs text-slate-400 mb-5">
              Each role opens a dedicated workspace, navigation menu, and permission scope.
            </p>

            <div className="space-y-2" role="radiogroup" aria-label="Select user role">
              {ALL_ROLES.map((roleId) => {
                const item = ROLE_META[roleId];
                const Icon = ROLE_ICONS[roleId];
                const active = selectedRole === roleId;
                return (
                  <button
                    key={roleId}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => {
                      setSelectedRole(roleId);
                      if (roleId === 'college_admin' || roleId === 'super_admin') {
                        setMode('signin');
                      }
                      setMessage(null);
                    }}
                    className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer flex items-start gap-3 ${
                      active
                        ? 'bg-blue-600 border-blue-500 text-white shadow-sm'
                        : 'bg-slate-800/60 border-slate-800 text-slate-300 hover:bg-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div
                      className={`p-2 rounded-lg shrink-0 ${
                        active ? 'bg-blue-500/40 text-white' : 'bg-slate-900 text-slate-400'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold leading-tight">{item.label}</div>
                      <div
                        className={`text-xs mt-0.5 leading-snug ${
                          active ? 'text-blue-100' : 'text-slate-400'
                        }`}
                      >
                        {item.tagline}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <p className="text-[11px] text-slate-400 mt-6 pt-4 border-t border-slate-800">
            Signed-in accounts are automatically routed to their registered Supabase role on login.
          </p>
        </div>

        {/* Right Column: Auth Form + Guest Preview */}
        <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-center">
          <div className="flex items-center justify-between gap-3 mb-5 pb-4 border-b border-slate-100">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                {meta.portalTitle}
              </p>
              <h2 className="text-2xl font-bold text-slate-900 mt-0.5">
                {mode === 'signin' ? `Sign in as ${meta.shortLabel}` : `Register as ${meta.label}`}
              </h2>
            </div>
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setMessage(null);
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  mode === 'signin' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                disabled={isAdminRole}
                title={isAdminRole ? 'Admin accounts are provisioned by invitation only' : undefined}
                onClick={() => {
                  if (isAdminRole) return;
                  setMode('signup');
                  setMessage(null);
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                  isAdminRole
                    ? 'text-slate-300 cursor-not-allowed'
                    : mode === 'signup'
                      ? 'bg-white text-slate-900 shadow-xs cursor-pointer'
                      : 'text-slate-500 hover:text-slate-700 cursor-pointer'
                }`}
              >
                Sign Up
              </button>
            </div>
          </div>

          <p className="text-sm text-slate-600 mb-5 leading-relaxed">{meta.description}</p>

          {isAdminRole && (
            <div className="mb-4 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-xs text-blue-900">
              <strong>Verified Admin Access:</strong> {meta.label} accounts are provisioned by your institution or platform owner. Sign in with your assigned credentials below, or explore via Guest Preview.
            </div>
          )}

          <form className="space-y-4" onSubmit={handleSubmit}>
            {mode === 'signup' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="login-fullname" className="block text-xs font-semibold text-slate-700 mb-1">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      id="login-fullname"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Your full name"
                      className={inputClass}
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="login-context" className="block text-xs font-semibold text-slate-700 mb-1">
                    {contextFieldConfig[selectedRole].label}
                  </label>
                  <div className="relative">
                    {selectedRole === 'guardian' || selectedRole === 'prospective' ? (
                      <Hash className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    ) : (
                      <Building className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    )}
                    <input
                      id="login-context"
                      list={showCollegeDatalist ? 'maharashtra-colleges-list' : undefined}
                      value={contextField}
                      onChange={(e) => setContextField(e.target.value)}
                      placeholder={contextFieldConfig[selectedRole].placeholder}
                      className={inputClass}
                    />
                    {showCollegeDatalist && (
                      <datalist id="maharashtra-colleges-list">
                        {colleges.map((c) => (
                          <option
                            key={c.id}
                            value={`${c.name} (${c.district || c.city}${c.dteCode ? `, DTE ${c.dteCode}` : ''})`}
                          />
                        ))}
                      </datalist>
                    )}
                  </div>
                </div>
              </div>
            )}

            <div>
              <label htmlFor="login-email" className="block text-xs font-semibold text-slate-700 mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  id="login-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={
                    selectedRole === 'college_admin'
                      ? 'registrar@college.edu.in'
                      : selectedRole === 'super_admin'
                      ? 'platform@campusos.in'
                      : 'name@example.com'
                  }
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label htmlFor="login-password" className="block text-xs font-semibold text-slate-700 mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  id="login-password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className={inputClass}
                />
              </div>
            </div>

            {message && (
              <p
                className={`text-sm rounded-lg px-3 py-2 ${
                  message.ok
                    ? 'bg-emerald-50 border border-emerald-200 text-emerald-700'
                    : 'bg-red-50 border border-red-200 text-red-700'
                }`}
              >
                {message.text}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full cursor-pointer bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold py-2.5 rounded-lg text-sm flex items-center justify-center gap-2 transition-colors"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              {mode === 'signin' ? `Sign In to ${meta.portalTitle}` : `Create ${meta.shortLabel} Account`}
              {!loading && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>

          <div className="relative my-5">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-white px-3 text-slate-500">Or explore without creating an account</span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleGuestPreview}
            className="w-full cursor-pointer bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold py-2.5 px-4 rounded-lg text-sm flex items-center justify-center gap-2 transition-colors"
          >
            Continue in Guest Preview as {meta.label}
            <ArrowRight className="w-4 h-4 text-slate-500" />
          </button>
        </div>
      </div>
    </div>
  );
}
