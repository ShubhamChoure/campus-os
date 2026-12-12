'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { colleges as demoColleges } from '@/lib/data';
import {
  addCapOption,
  getColleges,
  moveCapOption,
  recalculateCapOptions,
  removeCapOption,
  useQuery,
  useWorkspace,
} from '@/lib/db';
import {
  predictCapColleges,
  type QuotaType,
  type ReservationCategory,
} from '@/lib/capstone-engine';
import { MAHARASHTRA_DISTRICTS, MAHARASHTRA_REGIONS } from '@/lib/maharashtra-colleges';
import { sanitizeCsvCell } from '@/lib/helpers';
import MaharashtraCollegeLookupBar from '@/components/MaharashtraCollegeLookupBar';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Download,
  ListOrdered,
  Plus,
  Scale,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';

const CATEGORIES: ReservationCategory[] = ['OPEN', 'OBC', 'EWS', 'SC', 'ST', 'TFWS'];
const QUOTAS: QuotaType[] = ['State Level', 'Home University', 'Other Than Home Univ'];
const BRANCH_OPTIONS = [
  'Any',
  'Computer',
  'IT',
  'AI & DS',
  'E&TC',
  'Electrical',
  'Mechanical',
  'Civil',
  'Chemical',
];
const REGION_OPTIONS = ['All', ...MAHARASHTRA_REGIONS];
const DISTRICT_OPTIONS = ['All', ...MAHARASHTRA_DISTRICTS];

export default function CapPredictorPage() {
  const workspace = useWorkspace();
  const { data: colleges, setData: setColleges } = useQuery(getColleges, demoColleges, [
    workspace.customColleges.length,
  ]);

  const [customPercentile, setCustomPercentile] = useState<string | null>(null);
  const percentile = customPercentile ?? (workspace.profile.percentile || '96.4');
  const [category, setCategory] = useState<ReservationCategory>('OPEN');
  const [quota, setQuota] = useState<QuotaType>('State Level');
  const [branchQuery, setBranchQuery] = useState('Computer');
  const [regionQuery, setRegionQuery] = useState('All');
  const [districtQuery, setDistrictQuery] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [chanceFilter, setChanceFilter] = useState<'All' | 'High Chance' | 'Moderate' | 'Reach'>('All');

  const numericPercentile = Math.min(100, Math.max(0, Number(percentile) || 0));

  const predictions = useMemo(() => {
    const all = predictCapColleges(colleges, {
      percentile: numericPercentile,
      category,
      quota,
      branchQuery,
      regionQuery,
      districtQuery,
      searchQuery,
    });
    if (chanceFilter === 'All') return all;
    return all.filter((r) => r.chanceBand === chanceFilter);
  }, [colleges, numericPercentile, category, quota, branchQuery, regionQuery, districtQuery, searchQuery, chanceFilter]);

  const optionForm = workspace.capOptionForm;
  const optionKeySet = new Set(optionForm.map((item) => `${item.collegeId}::${item.branch}`));

  useEffect(() => {
    if (optionForm.length === 0) return;
    recalculateCapOptions(numericPercentile, category, quota, colleges);
  }, [numericPercentile, category, quota, colleges, optionForm.length]);

  const compareHref =
    optionForm.length >= 2
      ? `/compare?c1=${optionForm[0].collegeId}&c2=${optionForm[1].collegeId}${
          optionForm[2] ? `&c3=${optionForm[2].collegeId}` : ''
        }`
      : '/compare';

  const exportCsv = () => {
    const headers = ['Priority', 'College', 'City', 'Branch', 'Category', '2025 Cutoff (%ile)', 'Est. Probability (%)'].map(
      sanitizeCsvCell
    );
    const rows = optionForm.map((opt, idx) =>
      [
        idx + 1,
        opt.collegeName,
        opt.city,
        opt.branch,
        opt.category,
        opt.effectiveCutoff.toFixed(2),
        opt.probability,
      ].map(sanitizeCsvCell)
    );
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `smartnexus-cap-option-form-${category.toLowerCase()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const getBandColor = (band: 'High Chance' | 'Moderate' | 'Reach') => {
    if (band === 'High Chance') return 'text-emerald-700';
    if (band === 'Moderate') return 'text-blue-700';
    return 'text-amber-700';
  };

  const getBarColor = (band: 'High Chance' | 'Moderate' | 'Reach') => {
    if (band === 'High Chance') return 'bg-emerald-600';
    if (band === 'Moderate') return 'bg-blue-600';
    return 'bg-amber-500';
  };

  return (
    <div className="flex-1 bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-blue-600">
              DTE Maharashtra Engineering Admissions
            </p>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 mt-1">
              MHT-CET CAP Cutoff Predictor &amp; Option Form Builder
            </h1>
            <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
              Model admission probability across 3-year CAP round trends (2023–2025) by reservation category and quota, then assemble your priority-ordered CAP Option Form.
            </p>
          </div>
          {optionForm.length >= 2 && (
            <Link
              href={compareHref}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium whitespace-nowrap shrink-0 self-start md:self-auto"
            >
              <Scale className="w-4 h-4" /> Compare Top {Math.min(optionForm.length, 3)} Choices
            </Link>
          )}
        </header>

        {/* Parameter Bar */}
        <section
          aria-label="CAP prediction parameters"
          className="bg-white p-6 rounded-xl border border-slate-200 space-y-5"
        >
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-blue-600" /> Candidate Profile &amp; Filters
            </h2>
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              Showing {predictions.length} colleges
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
            <div>
              <label htmlFor="cap-percentile" className="block text-xs font-medium text-slate-600 mb-1">
                MHT-CET Percentile
              </label>
              <input
                id="cap-percentile"
                type="number"
                step="0.01"
                min="0"
                max="100"
                value={percentile}
                onChange={(e) => setCustomPercentile(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label htmlFor="cap-category" className="block text-xs font-medium text-slate-600 mb-1">
                Reservation Category
              </label>
              <select
                id="cap-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ReservationCategory)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="cap-quota" className="block text-xs font-medium text-slate-600 mb-1">
                Seat Quota
              </label>
              <select
                id="cap-quota"
                value={quota}
                onChange={(e) => setQuota(e.target.value as QuotaType)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {QUOTAS.map((q) => (
                  <option key={q} value={q}>
                    {q}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="cap-branch" className="block text-xs font-medium text-slate-600 mb-1">
                Target Branch
              </label>
              <select
                id="cap-branch"
                value={branchQuery}
                onChange={(e) => setBranchQuery(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {BRANCH_OPTIONS.map((b) => (
                  <option key={b} value={b}>
                    {b === 'Any' ? 'Any Branch' : b}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="cap-region" className="block text-xs font-medium text-slate-600 mb-1">
                DTE Region
              </label>
              <select
                id="cap-region"
                value={regionQuery}
                onChange={(e) => setRegionQuery(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {REGION_OPTIONS.map((r) => (
                  <option key={r} value={r}>
                    {r === 'All' ? 'All 6 DTE Regions' : r}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="cap-district" className="block text-xs font-medium text-slate-600 mb-1">
                Maharashtra District
              </label>
              <select
                id="cap-district"
                value={districtQuery}
                onChange={(e) => setDistrictQuery(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {DISTRICT_OPTIONS.map((d) => (
                  <option key={d} value={d}>
                    {d === 'All' ? 'All 36 Districts' : d}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="cap-search" className="sr-only">
              Search by college name or 4-digit DTE code
            </label>
            <input
              id="cap-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter by college name, 4-digit DTE code (e.g. 6006, 3012, 2008), or university…"
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
            <div className="flex flex-wrap gap-1.5">
              {(['All', 'High Chance', 'Moderate', 'Reach'] as const).map((band) => (
                <button
                  key={band}
                  type="button"
                  onClick={() => setChanceFilter(band)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    chanceFilter === band
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {band}
                </button>
              ))}
            </div>
            <p className="text-xs text-slate-500">
              Modeled 2023–2025 DTE MHT-CET CAP estimates ({category} · {quota}). JoSAA-only institutes (IIT, VNIT, IIIT) are excluded from CAP rounds.
            </p>
          </div>
        </section>

        {/* Main 2-column workspace: Predictions + Option Form */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          {/* Predictions List */}
          <section className="lg:col-span-2 bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
              <h2 className="font-bold text-slate-900 text-sm">
                Cutoff Analysis &amp; Admission Probability
              </h2>
              <span className="text-xs text-slate-500">Sorted by fit for {numericPercentile.toFixed(2)}%ile</span>
            </div>

            <div className="divide-y divide-slate-100">
              {predictions.map((row) => {
                const key = `${row.college.id}::${row.matchedBranch}`;
                const inForm = optionKeySet.has(key);
                return (
                  <div
                    key={key}
                    className="p-5 hover:bg-slate-50/70 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-x-2">
                        <Link
                          href={`/college/${row.college.id}/reality-check`}
                          className="font-bold text-slate-900 hover:text-blue-600 transition-colors"
                        >
                          {row.college.name}
                        </Link>
                        <span className="text-xs text-slate-500">
                          {row.college.dteCode ? (
                            <span className="font-mono font-semibold text-slate-700 mr-1.5">
                              DTE {row.college.dteCode}
                            </span>
                          ) : null}
                          {row.college.district || row.college.city} · {row.college.type}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">
                        Branch: <span className="font-medium text-slate-800">{row.matchedBranch}</span> · Annual Fees{' '}
                        <span className="font-mono tabular-nums">
                          ₹{(row.college.fees / 100000).toFixed(2)}L
                        </span>{' '}
                        · 4-Yr ROI <span className="font-mono tabular-nums font-semibold text-emerald-700">{row.roi}x</span>
                      </p>
                      <p className="text-xs text-slate-500 font-mono tabular-nums">
                        CAP Cutoffs: 2023 ({row.history.y2023.toFixed(2)}) → 2024 ({row.history.y2024.toFixed(2)}) → 2025 (
                        <strong className="text-slate-800">{row.history.y2025.toFixed(2)}</strong>)
                        {' · '}
                        <span className={row.delta >= 0 ? 'text-emerald-700' : 'text-amber-700'}>
                          {row.delta >= 0 ? `+${row.delta.toFixed(2)}` : row.delta.toFixed(2)} %ile margin
                        </span>
                      </p>
                    </div>

                    <div className="flex sm:flex-row md:flex-col lg:flex-row items-center gap-4 shrink-0">
                      <div className="w-32">
                        <div className="flex items-baseline justify-between text-xs mb-1">
                          <span className={`font-semibold ${getBandColor(row.chanceBand)}`}>
                            {row.chanceBand}
                          </span>
                          <span className="font-mono tabular-nums font-bold text-slate-900">
                            {row.probability}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${getBarColor(row.chanceBand)}`}
                            style={{ width: `${row.probability}%` }}
                          />
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={inForm}
                        onClick={() =>
                          addCapOption({
                            collegeId: row.college.id,
                            collegeName: row.college.name,
                            city: row.college.city,
                            branch: row.matchedBranch,
                            category,
                            effectiveCutoff: row.effectiveCutoff,
                            probability: row.probability,
                          })
                        }
                        className={`px-3.5 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                          inForm
                            ? 'bg-emerald-50 border border-emerald-200 text-emerald-700 cursor-default'
                            : 'bg-white border border-slate-300 text-slate-800 hover:bg-slate-100'
                        }`}
                      >
                        {inForm ? (
                          <>
                            <Check className="w-3.5 h-3.5" /> Added
                          </>
                        ) : (
                          <>
                            <Plus className="w-3.5 h-3.5" /> Add to Option Form
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}

              {predictions.length === 0 && (
                <div className="p-8 space-y-4">
                  <p className="text-center text-sm text-slate-500">
                    No indexed colleges match this combination of branch, district, and chance band.
                  </p>
                  <MaharashtraCollegeLookupBar
                    compact
                    initialQuery={searchQuery}
                    onCollegeAdded={(college) => {
                      setColleges((prev) => [college, ...prev.filter((c) => c.id !== college.id)]);
                      setBranchQuery('Any');
                      setRegionQuery('All');
                      setDistrictQuery('All');
                      setChanceFilter('All');
                      setSearchQuery(college.name);
                    }}
                  />
                </div>
              )}
            </div>
          </section>

          {/* Sticky CAP Option Form Builder */}
          <aside className="lg:col-span-1 bg-white rounded-xl border border-slate-200 overflow-hidden lg:sticky lg:top-20">
            <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ListOrdered className="w-4 h-4 text-blue-600" />
                <h2 className="font-bold text-slate-900 text-sm">
                  My CAP Option Form (<span className="font-mono tabular-nums">{optionForm.length}</span>)
                </h2>
              </div>
              {optionForm.length > 0 && (
                <button
                  type="button"
                  onClick={exportCsv}
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700"
                >
                  <Download className="w-3.5 h-3.5" /> CSV
                </button>
              )}
            </div>

            {optionForm.length > 0 ? (
              <div className="divide-y divide-slate-100">
                {optionForm.map((opt, idx) => (
                  <div key={opt.id} className="p-4 flex items-start gap-3">
                    <span className="font-mono tabular-nums text-xs font-bold text-slate-500 w-6 pt-0.5 shrink-0">
                      #{idx + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">{opt.collegeName}</p>
                      <p className="text-xs text-slate-500 truncate mt-0.5">
                        {opt.branch} · {opt.city}
                      </p>
                      <p className="text-xs font-mono tabular-nums text-slate-600 mt-1">
                        {opt.category} cutoff {opt.effectiveCutoff.toFixed(2)}%ile · {opt.probability}% chance
                      </p>
                    </div>
                    <div className="flex flex-col gap-1 shrink-0">
                      <div className="flex gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveCapOption(opt.id, 'up')}
                          aria-label={`Move ${opt.collegeName} up`}
                          className="p-1 rounded border border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-50 disabled:opacity-30"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === optionForm.length - 1}
                          onClick={() => moveCapOption(opt.id, 'down')}
                          aria-label={`Move ${opt.collegeName} down`}
                          className="p-1 rounded border border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-50 disabled:opacity-30"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeCapOption(opt.id)}
                          aria-label={`Remove ${opt.collegeName} from option form`}
                          className="p-1 rounded border border-slate-200 text-slate-400 hover:text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-6 text-center text-xs text-slate-500">
                Add colleges from the predictor list to sequence your DTE CAP preference order.
              </div>
            )}

            <div className="p-4 bg-slate-50 border-t border-slate-200 text-xs text-slate-500 space-y-2">
              <p>
                Tip: Order your top 2–3 dream seats first, followed by realistic targets and safe backup options to avoid getting locked out in CAP Round 1.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
