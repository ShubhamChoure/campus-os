'use client';

import { Suspense, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { colleges as demoColleges, type Review } from '@/lib/data';
import {
  addReview,
  getColleges,
  getReviews,
  toggleShortlistCollege,
  useQuery,
  useUser,
  useWorkspace,
} from '@/lib/db';
import type { CollegeAnalysis } from '@/lib/ai';
import {
  calculateRoiScore,
  calculateStudentFacultyRatio,
  computeAverageRating,
  getErrorMessage,
} from '@/lib/helpers';
import {
  calculateTotalCostAndPayback,
  getCollegeDimensions,
  getPlacementTrendSeries,
} from '@/lib/capstone-engine';
import { PlacementTrendChart } from '@/components/AnalyticsCharts';
import MaharashtraCollegeLookupBar from '@/components/MaharashtraCollegeLookupBar';
import {
  ShieldAlert,
  Star,
  CheckCircle,
  AlertTriangle,
  MessageSquare,
  Loader2,
  BarChart2,
  Bookmark,
  Check,
  PenSquare,
  Scale,
  Calculator,
  TrendingUp,
  Plus,
} from 'lucide-react';

function RealityCheckContent({ collegeId }: { collegeId: string }) {
  const router = useRouter();

  const workspace = useWorkspace();
  const { user } = useUser();
  const {
    data: colleges,
    setData: setColleges,
    loading: collegesLoading,
  } = useQuery(getColleges, demoColleges, [workspace.customColleges.length]);
  const { data: reviews, setData: setReviews } = useQuery<Review[]>(
    () => getReviews(collegeId),
    [],
    [collegeId]
  );

  const matchedCollege = colleges.find((c) => c.id === collegeId);
  const college = matchedCollege || colleges[0];
  const isSaved = matchedCollege ? workspace.shortlistedCollegeIds.includes(matchedCollege.id) : false;

  const [showLookupBar, setShowLookupBar] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<CollegeAnalysis | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  const [ratingFilter, setRatingFilter] = useState<'all' | '5' | '4plus' | '3below'>('all');
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [authorOverride, setAuthorOverride] = useState<string | null>(null);
  const [yearOverride, setYearOverride] = useState<string | null>(null);
  const author = authorOverride ?? (user?.user_metadata?.full_name || workspace.profile.name || '');
  const year = yearOverride ?? `${workspace.profile.year}, ${workspace.profile.branch}`;
  const setAuthor = (val: string) => setAuthorOverride(val);
  const setYear = (val: string) => setYearOverride(val);
  const [rating, setRating] = useState(4);
  const [reviewText, setReviewText] = useState('');
  const [reviewMessage, setReviewMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [includeHostel, setIncludeHostel] = useState(true);
  const [feeWaiverPercent, setFeeWaiverPercent] = useState<0 | 50 | 100>(0);

  const roi = calculateRoiScore(college.fees, college.avgPackage);
  const ratio = calculateStudentFacultyRatio(college.studentCount, college.facultyCount);
  const avgReviewRating = useMemo(
    () => computeAverageRating(reviews.map((r) => r.rating)),
    [reviews]
  );
  const trendSeries = useMemo(() => getPlacementTrendSeries(college), [college]);
  const dimensions = useMemo(() => getCollegeDimensions(college), [college]);
  const tco = useMemo(
    () =>
      calculateTotalCostAndPayback({
        annualFees: college.fees,
        avgPackageLpa: college.avgPackage,
        includeHostel,
        feeWaiverPercent,
      }),
    [college.fees, college.avgPackage, includeHostel, feeWaiverPercent]
  );

  const filteredReviews = useMemo(() => {
    return reviews.filter((r) => {
      if (ratingFilter === '5') return r.rating >= 4.8;
      if (ratingFilter === '4plus') return r.rating >= 4;
      if (ratingFilter === '3below') return r.rating < 4;
      return true;
    });
  }, [reviews, ratingFilter]);

  const handleAnalyze = async () => {
    setAnalyzing(true);
    setAnalysisError(null);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 22000);
    try {
      const res = await fetch('/api/ai/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ collegeName: college.name }),
        signal: controller.signal,
      });
      const json = (await res.json()) as {
        success?: boolean;
        data?: CollegeAnalysis;
        error?: string;
      };
      if (res.ok && json.data) {
        setAiAnalysis(json.data);
      } else {
        setAnalysisError(
          json.error ?? 'AI analysis is temporarily unavailable. Please try again shortly.'
        );
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        setAnalysisError('AI reality analysis took too long. Please click Get AI Analysis to retry.');
      } else {
        setAnalysisError('Could not reach the analysis service. Please try again.');
      }
    } finally {
      clearTimeout(timer);
      setAnalyzing(false);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!author.trim() || !reviewText.trim()) return;
    setSubmittingReview(true);
    setReviewMessage(null);
    try {
      const created = await addReview(college.id, college.name, {
        author: author.trim(),
        year: year.trim() || 'Student',
        rating,
        text: reviewText.trim(),
      });
      setReviews([created, ...reviews]);
      setReviewText('');
      setShowReviewForm(false);
      setReviewMessage({ ok: true, text: 'Your review has been published.' });
    } catch (err: unknown) {
      setReviewMessage({ ok: false, text: getErrorMessage(err, 'Could not submit review.') });
    } finally {
      setSubmittingReview(false);
    }
  };

  if (collegesLoading && !matchedCollege) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-[50vh]">
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <Loader2 className="w-5 h-5 animate-spin text-blue-600" /> Loading campus reality profile…
        </div>
      </div>
    );
  }

  if (!collegesLoading && !matchedCollege) {
    return (
      <div className="flex-1">
        <div className="px-4 py-12 sm:px-6 lg:px-8">
          <div className="max-w-3xl mx-auto space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-8 space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-700 bg-amber-50 border border-amber-200 px-3 py-1 rounded-full">
                <AlertTriangle className="h-3.5 w-3.5" /> College Not Found in Directory
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
                We couldn&apos;t find &ldquo;{collegeId}&rdquo; in our pre-indexed catalog
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed">
                Look up any Maharashtra engineering college or 4-digit DTE code below to generate its live Reality Check profile immediately, or browse all {colleges.length} indexed campuses.
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  href="/discover"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition-colors"
                >
                  Browse Maharashtra Directory
                </Link>
                <Link
                  href="/college/coep/reality-check"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold transition-colors"
                >
                  Inspect COEP Technological University
                </Link>
              </div>
            </div>

            <MaharashtraCollegeLookupBar
              initialQuery={collegeId.replace(/-/g, ' ')}
              onCollegeAdded={(added) => {
                setColleges((prev) => [added, ...prev.filter((c) => c.id !== added.id)]);
                setAiAnalysis(null);
                setAnalysisError(null);
                router.push(`/college/${added.id}/reality-check`);
              }}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1">
      <div className="px-4 py-8 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto space-y-8">
          {/* Switcher & Actions Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3 flex-1 max-w-lg">
              <label htmlFor="college-switcher" className="text-sm font-medium text-slate-600 whitespace-nowrap">
                Inspect campus:
              </label>
              <select
                id="college-switcher"
                value={college.id}
                onChange={(e) => {
                  setAiAnalysis(null);
                  setAnalysisError(null);
                  router.push(`/college/${e.target.value}/reality-check`);
                }}
                className="flex-1 min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {colleges.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.dteCode ? `[DTE ${c.dteCode}] ` : ''}
                    {c.name} ({c.district || c.city})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowLookupBar((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors whitespace-nowrap"
              >
                <Plus className="h-4 w-4" />
                {showLookupBar ? 'Close Lookup' : 'Add Any MH College'}
              </button>
              <button
                type="button"
                onClick={() => toggleShortlistCollege(college.id, college.name)}
                aria-pressed={isSaved}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium border transition-colors whitespace-nowrap ${
                  isSaved
                    ? 'bg-blue-50 border-blue-200 text-blue-700'
                    : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {isSaved ? <Check className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
                {isSaved ? 'Shortlisted' : 'Shortlist'}
              </button>
              <Link
                href={`/compare?c1=${college.id}&c2=${college.id === 'coep' ? 'vjti' : 'coep'}`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                <Scale className="h-4 w-4" /> Compare
              </Link>
            </div>
          </div>

          {(!matchedCollege || showLookupBar) && (
            <div className="space-y-2">
              {!matchedCollege && (
                <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-900">
                  We couldn&apos;t find <strong className="font-semibold">{collegeId}</strong> in the pre-indexed list yet. Look it up below to generate its Maharashtra Reality Check profile immediately, or review {college.name} shown below.
                </p>
              )}
              <MaharashtraCollegeLookupBar
                compact
                initialQuery={!matchedCollege ? collegeId.replace(/-/g, ' ') : ''}
                onCollegeAdded={(added) => {
                  setColleges((prev) => [added, ...prev.filter((c) => c.id !== added.id)]);
                  setShowLookupBar(false);
                  setAiAnalysis(null);
                  setAnalysisError(null);
                  router.push(`/college/${added.id}/reality-check`);
                }}
              />
            </div>
          )}

          {/* Primary Score & Breakdown Card */}
          <div className="bg-white p-6 sm:p-8 rounded-xl border border-slate-200 space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div>
                <p className="text-sm text-slate-500 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                  {college.dteCode && (
                    <>
                      <span className="font-mono font-semibold text-blue-700">DTE {college.dteCode}</span>
                      <span aria-hidden="true">·</span>
                    </>
                  )}
                  <span>
                    {college.district || college.city}
                    {college.region ? ` (${college.region} Region)` : ''}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{college.type}</span>
                  <span aria-hidden="true">·</span>
                  <span>Est. {college.established}</span>
                  <span aria-hidden="true">·</span>
                  <span>NAAC {college.naacGrade}</span>
                </p>
                <h1 className="text-3xl font-bold text-slate-900 mt-1">{college.name}</h1>
                {college.university && (
                  <p className="text-xs font-medium text-blue-700 mt-1">
                    Affiliated University: {college.university}
                  </p>
                )}
                <p className="text-sm text-slate-600 mt-2">
                  Branches: {college.branches.join(' · ')}
                </p>
              </div>

              <div className="flex items-center gap-5 shrink-0">
                <div className="text-right">
                  <p className="text-xs font-medium text-slate-500">Reality Score</p>
                  <p className="font-mono tabular-nums text-4xl font-extrabold text-blue-600">
                    {college.realityScore}%
                  </p>
                  <p className="text-xs text-slate-500 font-mono tabular-nums">
                    {reviews.length > 0
                      ? `${avgReviewRating} / 5 peer avg (${reviews.length})`
                      : `${college.rating} / 5 catalog avg (0 reviews)`}
                  </p>
                </div>
              </div>
            </div>

            {/* Ground-truth Data Breakdown */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-6 border-t border-slate-100">
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-100">
                <p className="text-xs text-slate-500">Placement Rate</p>
                <p className="font-mono tabular-nums text-xl font-bold text-slate-900 mt-1">
                  {college.placementRate}%
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Avg {college.avgPackage} LPA · High {college.highestPackage} LPA
                </p>
              </div>
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-100">
                <p className="text-xs text-slate-500">Fee Value (4-Yr ROI)</p>
                <p className="font-mono tabular-nums text-xl font-bold text-emerald-700 mt-1">
                  {roi}x
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  ₹{(college.fees / 100000).toFixed(2)}L / yr annual fees
                </p>
              </div>
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-100">
                <p className="text-xs text-slate-500">Students per Teacher</p>
                <p className="font-mono tabular-nums text-xl font-bold text-slate-900 mt-1">
                  {ratio} : 1
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {college.studentCount.toLocaleString('en-IN')} students · {college.facultyCount} teachers
                </p>
              </div>
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-100">
                <p className="text-xs text-slate-500">Campus Size</p>
                <p className="font-mono tabular-nums text-xl font-bold text-slate-900 mt-1">
                  {college.campusSize}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">Tier: {college.tier}</p>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <p className="text-sm text-slate-600">
                Run an on-demand AI audit comparing brochure claims with verified student sentiment.
              </p>
              <button
                type="button"
                onClick={handleAnalyze}
                disabled={analyzing}
                className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-70 whitespace-nowrap shrink-0"
              >
                {analyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldAlert className="w-4 h-4" />}
                {analyzing ? 'Analyzing reviews…' : 'Get AI Analysis'}
              </button>
            </div>

            {analysisError && (
              <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                {analysisError}
              </p>
            )}
          </div>

          {aiAnalysis && (
            <div className="bg-white rounded-xl border border-blue-200 p-6 space-y-6 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                <h2 className="text-xl font-bold flex items-center gap-2 text-slate-900">
                  <BarChart2 className="w-5 h-5 text-blue-600" /> AI Insights
                </h2>
                <span className="font-mono text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-md">
                  AI Reality Score: {aiAnalysis.realityScore}%
                </span>
              </div>

              <div className="p-4 bg-blue-50 text-blue-950 rounded-lg text-sm leading-relaxed">
                {aiAnalysis.summary}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="font-bold text-emerald-700 flex items-center gap-2 mb-3 text-sm">
                    <CheckCircle className="w-4 h-4" /> Strengths
                  </h3>
                  <ul className="space-y-2 text-sm text-slate-700">
                    {aiAnalysis.pros.map((pro, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-emerald-600">·</span> {pro}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="font-bold text-red-700 flex items-center gap-2 mb-3 text-sm">
                    <AlertTriangle className="w-4 h-4" /> Watch-outs
                  </h3>
                  <ul className="space-y-2 text-sm text-slate-700">
                    {aiAnalysis.cons.map((con, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-red-600">·</span> {con}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {aiAnalysis.claimsVsReality && aiAnalysis.claimsVsReality.length > 0 && (
                <div className="pt-4 border-t border-slate-100 space-y-3">
                  <h3 className="font-bold text-slate-900 text-sm">College Claims vs. Reality</h3>
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                    {aiAnalysis.claimsVsReality.map((item, idx) => (
                      <div key={idx} className="p-3.5 grid grid-cols-1 md:grid-cols-3 gap-2 text-sm">
                        <p className="font-medium text-slate-900">{item.claim}</p>
                        <p className="text-slate-600">{item.reality}</p>
                        <p className="font-mono tabular-nums font-semibold text-blue-700 md:text-right">
                          {item.score}% verified
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Quantitative Placement Trend & 4-Year Cost Calculator */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="bg-white rounded-xl border border-slate-200 p-6 space-y-5">
              <div>
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-blue-600" /> 4-Year Placement Trend (2022–2025)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Past average salary packages (LPA) and percentage of students placed.
                </p>
              </div>
              <PlacementTrendChart data={trendSeries} collegeName={college.name} />
              <div className="pt-4 border-t border-slate-100 grid grid-cols-5 gap-2 text-center">
                {[
                  { label: 'Placements', val: dimensions.placements },
                  { label: 'ROI', val: dimensions.roi },
                  { label: 'Reality', val: dimensions.reality },
                  { label: 'Faculty', val: dimensions.faculty },
                  { label: 'Campus', val: dimensions.campus },
                ].map((d) => (
                  <div key={d.label}>
                    <p className="font-mono tabular-nums text-sm font-bold text-slate-900">{d.val}</p>
                    <p className="text-[11px] text-slate-500">{d.label}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="bg-white rounded-xl border border-slate-200 p-6 space-y-5">
              <div>
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Calculator className="w-4 h-4 text-emerald-600" /> 4-Year Total Cost &amp; Fee Recovery Calculator
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Include scholarships (EBC/OBC/TFWS) and hostel fees to see how fast you can recover your total college cost.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <p className="text-xs font-medium text-slate-600 mb-1.5">Scholarship / Fee Waiver</p>
                  <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-lg">
                    {[
                      { value: 0 as const, label: 'None (0%)' },
                      { value: 50 as const, label: 'EBC / OBC (50%)' },
                      { value: 100 as const, label: 'TFWS / SC-ST' },
                    ].map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setFeeWaiverPercent(opt.value)}
                        className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                          feeWaiverPercent === opt.value
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-200 cursor-pointer">
                  <span className="text-xs font-medium text-slate-700">
                    Include Hostel &amp; Mess (₹85,000 / year)
                  </span>
                  <input
                    type="checkbox"
                    checked={includeHostel}
                    onChange={(e) => setIncludeHostel(e.target.checked)}
                    className="h-4 w-4 accent-blue-600"
                  />
                </label>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-100">
                    <p className="text-xs text-slate-500">Total 4-Year Cost</p>
                    <p className="font-mono tabular-nums text-lg font-bold text-slate-900 mt-0.5">
                      ₹{(tco.fourYearTotalOutflow / 100000).toFixed(2)} L
                    </p>
                    <p className="text-[11px] text-slate-500 font-mono tabular-nums">
                      Tuition ₹{(tco.fourYearTuition / 100000).toFixed(2)}L + Living ₹
                      {(tco.fourYearLiving / 100000).toFixed(2)}L
                    </p>
                  </div>
                  <div className="p-3.5 rounded-lg bg-emerald-50/70 border border-emerald-100">
                    <p className="text-xs text-emerald-800">Time to Recover Fees</p>
                    <p className="font-mono tabular-nums text-lg font-bold text-emerald-700 mt-0.5">
                      {tco.paybackMonths} months
                    </p>
                    <p className="text-[11px] text-emerald-700 font-mono tabular-nums">
                      Fee Value (ROI): {tco.netRoiRatio}x
                    </p>
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* Student Reviews Section */}
          <section className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-slate-600" /> Student Reviews ({filteredReviews.length})
              </h2>

              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                  {[
                    { id: 'all', label: 'All' },
                    { id: '5', label: '5★' },
                    { id: '4plus', label: '4★+' },
                    { id: '3below', label: '< 4★' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setRatingFilter(opt.id as typeof ratingFilter)}
                      className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                        ratingFilter === opt.id
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setShowReviewForm((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium whitespace-nowrap"
                >
                  <PenSquare className="h-4 w-4" />
                  {showReviewForm ? 'Cancel' : 'Write a Review'}
                </button>
              </div>
            </div>

            {reviewMessage && (
              <p
                className={`text-sm rounded-lg px-4 py-3 border ${
                  reviewMessage.ok
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-red-50 border-red-200 text-red-700'
                }`}
              >
                {reviewMessage.text}
              </p>
            )}

            {showReviewForm && (
              <form
                onSubmit={handleSubmitReview}
                className="bg-white p-6 rounded-xl border border-slate-200 space-y-4"
              >
                <h3 className="font-bold text-slate-900">Share your experience at {college.name}</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label htmlFor="review-author" className="block text-xs font-medium text-slate-600 mb-1">
                      Your Name
                    </label>
                    <input
                      id="review-author"
                      type="text"
                      required
                      value={author}
                      onChange={(e) => setAuthor(e.target.value)}
                      placeholder="e.g. Rohan K."
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label htmlFor="review-year" className="block text-xs font-medium text-slate-600 mb-1">
                      Year &amp; Branch
                    </label>
                    <input
                      id="review-year"
                      type="text"
                      required
                      value={year}
                      onChange={(e) => setYear(e.target.value)}
                      placeholder="e.g. 3rd Year, CS"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label htmlFor="review-rating" className="block text-xs font-medium text-slate-600 mb-1">
                      Rating
                    </label>
                    <select
                      id="review-rating"
                      value={rating}
                      onChange={(e) => setRating(Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value={5}>5 — Excellent</option>
                      <option value={4.5}>4.5 — Very Good</option>
                      <option value={4}>4 — Good</option>
                      <option value={3.5}>3.5 — Above Average</option>
                      <option value={3}>3 — Average</option>
                      <option value={2}>2 — Below Average</option>
                      <option value={1}>1 — Poor</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label htmlFor="review-body" className="block text-xs font-medium text-slate-600 mb-1">
                    Honest Review
                  </label>
                  <textarea
                    id="review-body"
                    required
                    rows={3}
                    value={reviewText}
                    onChange={(e) => setReviewText(e.target.value)}
                    placeholder="Share specifics about placements, faculty, hostel, labs, or campus life…"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={submittingReview}
                    className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold disabled:opacity-60"
                  >
                    {submittingReview ? 'Publishing…' : 'Publish Review'}
                  </button>
                </div>
              </form>
            )}

            <div className="grid gap-4">
              {filteredReviews.map((review) => (
                <div key={review.id} className="bg-white p-6 rounded-xl border border-slate-200">
                  <div className="flex justify-between items-start gap-4 mb-3">
                    <div>
                      <p className="font-bold text-slate-900">{review.author}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {review.year}
                        {review.verified && (
                          <>
                            {' '}
                            <span aria-hidden="true">·</span>{' '}
                            <span className="text-blue-700 font-medium">Verified Student</span>
                          </>
                        )}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 text-amber-500 shrink-0" aria-label={`Rated ${review.rating} out of 5`}>
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          className={`w-4 h-4 ${i < Math.round(review.rating) ? 'fill-current' : 'text-slate-200'}`}
                        />
                      ))}
                      <span className="ml-1 font-mono tabular-nums text-xs font-semibold text-slate-700">
                        {review.rating}
                      </span>
                    </div>
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">{review.text}</p>
                </div>
              ))}
              {filteredReviews.length === 0 && (
                <div className="text-center p-10 bg-white rounded-xl border border-slate-200 text-sm text-slate-500">
                  {reviews.length === 0
                    ? `No verified student reviews yet for ${college.name} — be the first to share your experience!`
                    : 'No reviews match this rating filter yet.'}
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function RealityCheckKeyed() {
  const params = useParams();
  const collegeId = (params.id as string) || 'coep';
  return <RealityCheckContent key={collegeId} collegeId={collegeId} />;
}

export default function RealityCheckPage() {
  return (
    <Suspense
      fallback={
        <div className="flex-1 flex items-center justify-center min-h-[50vh]">
          <Loader2 className="w-7 h-7 animate-spin text-blue-600" />
        </div>
      }
    >
      <RealityCheckKeyed />
    </Suspense>
  );
}
