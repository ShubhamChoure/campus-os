'use client';

import { Suspense, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { colleges as demoColleges, type College } from '@/lib/data';
import { getColleges, useQuery, useWorkspace } from '@/lib/db';
import {
  calculateRoiScore,
  calculateStudentFacultyRatio,
  parseCampusAcres,
  sanitizeCsvCell,
} from '@/lib/helpers';
import {
  DEFAULT_DECISION_WEIGHTS,
  scoreCollegesWeighted,
  type DecisionWeights,
} from '@/lib/capstone-engine';
import { MAHARASHTRA_REGIONS } from '@/lib/maharashtra-colleges';
import { CollegeRadarChart } from '@/components/AnalyticsCharts';
import {
  IndianRupee,
  Star,
  ShieldAlert,
  MapPin,
  Briefcase,
  Award,
  Plus,
  X,
  TrendingUp,
  Users,
  Calendar,
  Loader2,
  ArrowRight,
  Download,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';

function buildUniqueInitialIds(
  c1: string | null,
  c2: string | null,
  c3: string | null,
  colleges: College[]
): string[] {
  const raw = [c1 || colleges[0]?.id || 'coep', c2 || colleges[1]?.id || 'vjti'];
  if (c3) raw.push(c3);
  const unique: string[] = [];
  for (const id of raw) {
    if (id && !unique.includes(id)) unique.push(id);
  }
  for (const col of colleges) {
    if (unique.length >= 2) break;
    if (!unique.includes(col.id)) unique.push(col.id);
  }
  return unique;
}

function CompareContent() {
  const searchParams = useSearchParams();
  const workspace = useWorkspace();
  const { data: colleges } = useQuery(getColleges, demoColleges, [workspace.customColleges.length]);
  const [regionFilter, setRegionFilter] = useState<string>('All');

  const paramC1 = searchParams.get('c1');
  const paramC2 = searchParams.get('c2');
  const paramC3 = searchParams.get('c3');
  const paramsKey = `${paramC1 ?? ''}|${paramC2 ?? ''}|${paramC3 ?? ''}`;

  const [selectionState, setSelectionState] = useState<{ key: string; ids: string[] } | null>(null);
  const selectedIds = useMemo(
    () =>
      selectionState?.key === paramsKey
        ? selectionState.ids
        : buildUniqueInitialIds(paramC1, paramC2, paramC3, colleges),
    [selectionState, paramsKey, paramC1, paramC2, paramC3, colleges]
  );
  const setSelectedIds = (updater: string[] | ((prev: string[]) => string[])) => {
    setSelectionState((prev) => {
      const current =
        prev?.key === paramsKey
          ? prev.ids
          : buildUniqueInitialIds(paramC1, paramC2, paramC3, colleges);
      const next = typeof updater === 'function' ? updater(current) : updater;
      return { key: paramsKey, ids: next };
    });
  };
  const [weights, setWeights] = useState<DecisionWeights>(DEFAULT_DECISION_WEIGHTS);

  const selectedColleges = useMemo(
    () =>
      selectedIds.map(
        (id, idx) => colleges.find((c) => c.id === id) ?? colleges[idx] ?? colleges[0]
      ),
    [selectedIds, colleges]
  );

  const filteredOptions = useMemo(() => {
    if (regionFilter === 'All') return colleges;
    return colleges.filter((c) => c.region === regionFilter || selectedIds.includes(c.id));
  }, [colleges, regionFilter, selectedIds]);

  const rankedScores = useMemo(
    () => scoreCollegesWeighted(selectedColleges, weights),
    [selectedColleges, weights]
  );

  const totalWeight =
    weights.placements + weights.roi + weights.reality + weights.faculty + weights.campus || 1;

  const exportComparisonCsv = () => {
    const headers = ['Metric', ...selectedColleges.map((c) => c.name)].map(sanitizeCsvCell);
    const scoreById = new Map(rankedScores.map((s) => [s.collegeId, s.composite]));
    const rows = [
      ['Weighted Decision Score (/100)', ...selectedColleges.map((c) => scoreById.get(c.id) ?? 0)],
      ['Reality Score (%)', ...selectedColleges.map((c) => c.realityScore)],
      ['Annual Fees (INR)', ...selectedColleges.map((c) => c.fees)],
      ['4-Year Tuition (INR)', ...selectedColleges.map((c) => c.fees * 4)],
      ['Placement Rate (%)', ...selectedColleges.map((c) => c.placementRate)],
      ['Average Package (LPA)', ...selectedColleges.map((c) => c.avgPackage)],
      ['Highest Package (LPA)', ...selectedColleges.map((c) => c.highestPackage)],
      ['4-Year Tuition ROI (x)', ...selectedColleges.map((c) => calculateRoiScore(c.fees, c.avgPackage))],
      ['Student:Faculty Ratio', ...selectedColleges.map((c) => `${calculateStudentFacultyRatio(c.studentCount, c.facultyCount)}:1`)],
      ['NAAC Grade', ...selectedColleges.map((c) => c.naacGrade)],
    ];
    const csv = [headers.join(','), ...rows.map((r) => r.map(sanitizeCsvCell).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `campusos-comparison-${selectedColleges.map((c) => c.id).join('-vs-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const updateSlot = (index: number, newId: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(newId)) return prev;
      return prev.map((id, i) => (i === index ? newId : id));
    });
  };

  const addThirdCollege = () => {
    if (selectedIds.length >= 3) return;
    const candidate = colleges.find((c) => !selectedIds.includes(c.id)) ?? colleges[2] ?? colleges[0];
    setSelectedIds((prev) => [...prev, candidate.id]);
  };

  const removeThirdCollege = () => {
    if (selectedIds.length <= 2) return;
    setSelectedIds((prev) => prev.slice(0, 2));
  };

  const getBestIndices = (values: number[], higherIsBetter = true): Set<number> => {
    const target = higherIsBetter ? Math.max(...values) : Math.min(...values);
    const allEqual = values.every((v) => v === values[0]);
    if (allEqual) return new Set();
    return new Set(values.map((v, i) => (v === target ? i : -1)).filter((i) => i >= 0));
  };

  const renderMetricRow = (
    label: string,
    icon: React.ReactNode,
    values: number[],
    format: (college: College, value: number) => React.ReactNode,
    higherIsBetter = true
  ) => {
    const winners = getBestIndices(values, higherIsBetter);
    return (
      <div
        className={`grid ${selectedColleges.length === 3 ? 'grid-cols-4' : 'grid-cols-3'} border-b border-slate-100 last:border-b-0`}
      >
        <div className="p-4 bg-slate-50 border-r border-slate-200 flex items-center gap-2 text-sm font-medium text-slate-700">
          {icon}
          <span>{label}</span>
        </div>
        {selectedColleges.map((college, idx) => {
          const isBest = winners.has(idx);
          return (
            <div
              key={`${label}-${idx}`}
              className={`p-4 border-r last:border-r-0 border-slate-200 flex flex-col items-center justify-center text-center text-sm font-mono tabular-nums ${
                isBest ? 'bg-emerald-50/70 text-emerald-800 font-semibold' : 'text-slate-700'
              }`}
            >
              {format(college, values[idx])}
              {isBest && <span className="text-[11px] font-sans font-medium text-emerald-700 mt-0.5">Best</span>}
            </div>
          );
        })}
      </div>
    );
  };

  const weightFields: Array<{ key: keyof DecisionWeights; label: string }> = [
    { key: 'placements', label: 'Placements & Package' },
    { key: 'roi', label: '4-Year Tuition ROI' },
    { key: 'reality', label: 'Verified Reality Score' },
    { key: 'faculty', label: 'Student : Faculty Ratio' },
    { key: 'campus', label: 'Campus Footprint' },
  ];

  return (
    <div className="flex-1">
      <div className="px-4 py-8 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Compare Colleges</h1>
              <p className="text-slate-600 mt-1">
                Evaluate placements, 4-year tuition ROI, weighted multi-criteria scores, and campus reality side by side.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={exportComparisonCsv}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                <Download className="h-4 w-4" /> Export CSV
              </button>
              {selectedColleges.length < 3 ? (
                <button
                  type="button"
                  onClick={addThirdCollege}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                >
                  <Plus className="h-4 w-4" /> Add 3rd College
                </button>
              ) : (
                <button
                  type="button"
                  onClick={removeThirdCollege}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                >
                  <X className="h-4 w-4" /> Compare 2 Only
                </button>
              )}
            </div>
          </div>

          {/* Weighted Decision Matrix & Radar Chart */}
          <section className="bg-white rounded-xl border border-slate-200 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-slate-100">
              <div>
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-blue-600" /> Weighted Multi-Criteria Decision Matrix
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Adjust priority weights to compute a normalized composite score (0–100) across five campus dimensions.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setWeights(DEFAULT_DECISION_WEIGHTS)}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset weights
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-5">
                <CollegeRadarChart items={rankedScores} />
              </div>

              <div className="lg:col-span-7 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {weightFields.map(({ key, label }) => {
                    const pct = Math.round((weights[key] / totalWeight) * 100);
                    return (
                      <div key={key} className="space-y-1.5">
                        <div className="flex justify-between text-xs">
                          <label htmlFor={`weight-${key}`} className="font-medium text-slate-700">
                            {label}
                          </label>
                          <span className="font-mono tabular-nums font-semibold text-blue-700">{pct}%</span>
                        </div>
                        <input
                          id={`weight-${key}`}
                          type="range"
                          min={0}
                          max={60}
                          step={5}
                          value={weights[key]}
                          onChange={(e) =>
                            setWeights((prev) => ({ ...prev, [key]: Number(e.target.value) }))
                          }
                          className="w-full accent-blue-600 cursor-pointer"
                        />
                      </div>
                    );
                  })}
                </div>

                {/* Ranked Verdict */}
                <div className="pt-4 border-t border-slate-100 space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Weighted Composite Verdict
                  </p>
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                    {rankedScores.map((item, rankIdx) => (
                      <div
                        key={`${item.collegeId}-${rankIdx}`}
                        className={`px-4 py-2.5 flex items-center justify-between gap-3 text-sm ${
                          rankIdx === 0 ? 'bg-emerald-50/60' : 'bg-white'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="font-mono tabular-nums text-xs font-bold text-slate-500 w-5">
                            #{rankIdx + 1}
                          </span>
                          <span className="font-semibold text-slate-900 truncate">{item.collegeName}</span>
                          {rankIdx === 0 && (
                            <span className="text-xs font-medium text-emerald-700 shrink-0">Recommended Fit</span>
                          )}
                        </div>
                        <span className="font-mono tabular-nums font-bold text-slate-900 shrink-0">
                          {item.composite.toFixed(1)} / 100
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-medium text-slate-600">
              Filter college pickers by DTE Maharashtra Region ({colleges.length} total campuses):
            </p>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto max-w-full">
              {(['All', ...MAHARASHTRA_REGIONS] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRegionFilter(r)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                    regionFilter === r ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {r === 'All'
                    ? 'All 6 Regions'
                    : r === 'Chhatrapati Sambhajinagar'
                      ? 'Sambhajinagar'
                      : r}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
            <div className="min-w-[640px]">
              {/* Selector Header */}
              <div
                className={`grid ${selectedColleges.length === 3 ? 'grid-cols-4' : 'grid-cols-3'} border-b border-slate-200`}
              >
                <div className="p-5 bg-slate-50 border-r border-slate-200 flex items-center text-sm font-semibold text-slate-600">
                  Comparison Metrics
                </div>
                {selectedColleges.map((college, idx) => (
                  <div key={`select-${idx}`} className="p-4 border-r last:border-r-0 border-slate-200 space-y-2">
                    <select
                      aria-label={
                        idx === 0
                          ? 'Select first college'
                          : idx === 1
                            ? 'Select second college'
                            : 'Select third college'
                      }
                      className="w-full p-2.5 text-sm font-medium border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      value={college.id}
                      onChange={(e) => updateSlot(idx, e.target.value)}
                    >
                      {filteredOptions.map((c) => {
                        const usedInOtherSlot = selectedIds.includes(c.id) && c.id !== college.id;
                        return (
                          <option key={c.id} value={c.id} disabled={usedInOtherSlot}>
                            {c.dteCode ? `[${c.dteCode}] ` : ''}
                            {c.name} ({c.district || c.city})
                            {usedInOtherSlot ? ' — Already selected' : ''}
                          </option>
                        );
                      })}
                    </select>
                    <div className="flex items-center justify-between text-xs text-slate-500 px-0.5">
                      <span>
                        {college.dteCode ? `DTE ${college.dteCode} · ` : ''}
                        {college.district || college.city} · {college.type}
                      </span>
                      <Link
                        href={`/college/${college.id}/reality-check`}
                        className="text-blue-600 hover:underline font-medium inline-flex items-center gap-0.5"
                      >
                        Verify <ArrowRight className="h-3 w-3" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>

              {/* Metrics */}
              {renderMetricRow(
                'Reality Score',
                <ShieldAlert className="w-4 h-4 text-slate-400" />,
                selectedColleges.map((c) => c.realityScore),
                (c) => (
                  <div className="w-full max-w-[140px]">
                    <span>{c.realityScore}%</span>
                    <div className="h-1.5 w-full bg-slate-200 rounded-full mt-1.5 overflow-hidden">
                      <div
                        className="h-full bg-blue-600 rounded-full"
                        style={{ width: `${c.realityScore}%` }}
                      />
                    </div>
                  </div>
                ),
                true
              )}

              {renderMetricRow(
                'Student Rating',
                <Star className="w-4 h-4 text-slate-400" />,
                selectedColleges.map((c) => c.rating),
                (c) => `${c.rating} / 5`,
                true
              )}

              {renderMetricRow(
                'Annual Fees',
                <IndianRupee className="w-4 h-4 text-slate-400" />,
                selectedColleges.map((c) => c.fees),
                (c) => `₹${c.fees.toLocaleString('en-IN')}`,
                false
              )}

              {renderMetricRow(
                '4-Year Total Tuition',
                <IndianRupee className="w-4 h-4 text-slate-400" />,
                selectedColleges.map((c) => c.fees * 4),
                (c) => `₹${((c.fees * 4) / 100000).toFixed(2)} L`,
                false
              )}

              {renderMetricRow(
                'Placement Rate',
                <Briefcase className="w-4 h-4 text-slate-400" />,
                selectedColleges.map((c) => c.placementRate),
                (c) => (
                  <div className="w-full max-w-[140px]">
                    <span>{c.placementRate}%</span>
                    <div className="h-1.5 w-full bg-slate-200 rounded-full mt-1.5 overflow-hidden">
                      <div
                        className="h-full bg-emerald-600 rounded-full"
                        style={{ width: `${c.placementRate}%` }}
                      />
                    </div>
                  </div>
                ),
                true
              )}

              {renderMetricRow(
                'Average Package',
                <TrendingUp className="w-4 h-4 text-slate-400" />,
                selectedColleges.map((c) => c.avgPackage),
                (c) => `${c.avgPackage} LPA`,
                true
              )}

              {renderMetricRow(
                'Highest Package',
                <Award className="w-4 h-4 text-slate-400" />,
                selectedColleges.map((c) => c.highestPackage),
                (c) => `${c.highestPackage} LPA`,
                true
              )}

              {renderMetricRow(
                '4-Year Tuition ROI',
                <TrendingUp className="w-4 h-4 text-slate-400" />,
                selectedColleges.map((c) => calculateRoiScore(c.fees, c.avgPackage)),
                (_c, v) => `${v}x`,
                true
              )}

              {renderMetricRow(
                'Student : Faculty',
                <Users className="w-4 h-4 text-slate-400" />,
                selectedColleges.map((c) =>
                  calculateStudentFacultyRatio(c.studentCount, c.facultyCount)
                ),
                (_c, v) => `${v} : 1`,
                false
              )}

              {renderMetricRow(
                'Campus Size',
                <MapPin className="w-4 h-4 text-slate-400" />,
                selectedColleges.map((c) => parseCampusAcres(c.campusSize)),
                (c) => c.campusSize,
                true
              )}

              {renderMetricRow(
                'Established',
                <Calendar className="w-4 h-4 text-slate-400" />,
                selectedColleges.map((c) => c.established),
                (c) => String(c.established),
                false
              )}

              {/* DTE Region, District & University */}
              <div
                className={`grid ${selectedColleges.length === 3 ? 'grid-cols-4' : 'grid-cols-3'} border-b border-slate-100`}
              >
                <div className="p-4 bg-slate-50 border-r border-slate-200 flex items-center gap-2 text-sm font-medium text-slate-700">
                  <MapPin className="w-4 h-4 text-slate-400" /> DTE Region &amp; District
                </div>
                {selectedColleges.map((college, idx) => (
                  <div
                    key={`region-${idx}`}
                    className="p-4 border-r last:border-r-0 border-slate-200 flex flex-col items-center justify-center text-center text-xs text-slate-700"
                  >
                    <span className="font-semibold text-slate-900">
                      {college.district || college.city} ({college.region || 'Maharashtra'})
                    </span>
                    {college.dteCode && (
                      <span className="font-mono text-[11px] text-slate-500 mt-0.5">
                        DTE Code: {college.dteCode}
                      </span>
                    )}
                  </div>
                ))}
              </div>

              <div
                className={`grid ${selectedColleges.length === 3 ? 'grid-cols-4' : 'grid-cols-3'} border-b border-slate-100`}
              >
                <div className="p-4 bg-slate-50 border-r border-slate-200 flex items-center gap-2 text-sm font-medium text-slate-700">
                  <Award className="w-4 h-4 text-slate-400" /> Affiliated University
                </div>
                {selectedColleges.map((college, idx) => (
                  <div
                    key={`univ-${idx}`}
                    className="p-4 border-r last:border-r-0 border-slate-200 flex items-center justify-center text-center text-xs font-medium text-slate-700"
                  >
                    {college.university || 'Maharashtra State University'}
                  </div>
                ))}
              </div>

              {/* NAAC Grade & Branches */}
              <div
                className={`grid ${selectedColleges.length === 3 ? 'grid-cols-4' : 'grid-cols-3'} border-b border-slate-100`}
              >
                <div className="p-4 bg-slate-50 border-r border-slate-200 flex items-center gap-2 text-sm font-medium text-slate-700">
                  <Award className="w-4 h-4 text-slate-400" /> NAAC Grade
                </div>
                {selectedColleges.map((college, idx) => (
                  <div
                    key={`naac-${idx}`}
                    className="p-4 border-r last:border-r-0 border-slate-200 flex items-center justify-center text-sm font-semibold text-slate-800"
                  >
                    {college.naacGrade}
                  </div>
                ))}
              </div>

              <div
                className={`grid ${selectedColleges.length === 3 ? 'grid-cols-4' : 'grid-cols-3'}`}
              >
                <div className="p-4 bg-slate-50 border-r border-slate-200 flex items-start gap-2 text-sm font-medium text-slate-700">
                  Key Branches
                </div>
                {selectedColleges.map((college, idx) => (
                  <div
                    key={`branches-${idx}`}
                    className="p-4 border-r last:border-r-0 border-slate-200 text-xs text-slate-600 leading-relaxed"
                  >
                    {college.branches.join(' · ')}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ComparePage() {
  return (
    <Suspense
      fallback={
        <div className="flex-1 flex items-center justify-center min-h-[50vh]">
          <Loader2 className="w-7 h-7 animate-spin text-blue-600" />
        </div>
      }
    >
      <CompareContent />
    </Suspense>
  );
}
