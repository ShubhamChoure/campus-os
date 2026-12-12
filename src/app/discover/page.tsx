'use client';

import { Suspense, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  MapPin,
  Target,
  Loader2,
  Info,
  Search,
  Bookmark,
  Check,
  ArrowRight,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { colleges as demoColleges, type College } from '@/lib/data';
import { addCustomCollege, getColleges, toggleShortlistCollege, useQuery, useWorkspace } from '@/lib/db';
import type { CollegeRecommendation } from '@/lib/ai';
import type { ReservationCategory } from '@/lib/capstone-engine';
import {
  calculateRoiScore,
  filterFallbackColleges,
  groupRecommendations,
  normalizePackageLpa,
  parseValidPercentile,
  sortCollegesCatalog,
  type DisplayRecommendation,
  type GroupedRecommendations,
} from '@/lib/helpers';
import {
  MAHARASHTRA_DISTRICTS,
  MAHARASHTRA_REGIONS,
  buildFallbackCollegeProfile,
  searchMaharashtraColleges,
} from '@/lib/maharashtra-colleges';
import MaharashtraCollegeLookupBar from '@/components/MaharashtraCollegeLookupBar';

const CATEGORIES: ReservationCategory[] = ['OPEN', 'OBC', 'EWS', 'SC', 'ST', 'TFWS'];

interface SearchForm {
  percentile: string;
  category: ReservationCategory;
  location: string;
  branch: string;
  budget: string;
}

function DiscoverPageContent() {
  const searchParams = useSearchParams();
  const workspace = useWorkspace();
  const { data: catalog, setData: setCatalog } = useQuery(getColleges, demoColleges, [
    workspace.customColleges.length,
  ]);
  const shortlistedIds = useMemo(
    () => new Set(workspace.shortlistedCollegeIds),
    [workspace.shortlistedCollegeIds]
  );

  const [percentileTouched, setPercentileTouched] = useState(false);
  const [form, setForm] = useState<SearchForm>({
    percentile: workspace.profile.percentile || '',
    category: 'OPEN',
    location: '',
    branch: '',
    budget: '',
  });
  const activePercentile = percentileTouched
    ? form.percentile
    : workspace.profile.percentile || form.percentile;

  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<GroupedRecommendations | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Catalog explorer filters
  const [catalogSearch, setCatalogSearch] = useState(() => searchParams.get('q') ?? '');
  const [regionFilter, setRegionFilter] = useState<string>('All');
  const [districtFilter, setDistrictFilter] = useState<string>('All');
  const [typeFilter, setTypeFilter] = useState<'All' | 'Government' | 'Autonomous' | 'Private'>('All');
  const [tierFilter, setTierFilter] = useState<'All' | 'Dream' | 'Target' | 'Safe'>('All');
  const [sortBy, setSortBy] = useState<'reality' | 'package' | 'fees-asc' | 'rating'>('reality');
  const [visibleCount, setVisibleCount] = useState(24);

  const shortlistedColleges = useMemo(
    () => catalog.filter((c) => shortlistedIds.has(c.id)),
    [catalog, shortlistedIds]
  );

  const compareHref = useMemo(() => {
    const ids = shortlistedColleges.slice(0, 3).map((c) => c.id);
    if (ids.length >= 2) {
      const params = new URLSearchParams();
      ids.forEach((id, idx) => params.set(`c${idx + 1}`, id));
      return `/compare?${params.toString()}`;
    }
    return '/compare';
  }, [shortlistedColleges]);

  const filteredCatalog = useMemo(() => {
    const list = searchMaharashtraColleges(catalog, {
      query: catalogSearch,
      region: regionFilter,
      district: districtFilter,
      type: typeFilter,
      tier: tierFilter,
    });
    return sortCollegesCatalog(list, sortBy);
  }, [catalog, catalogSearch, regionFilter, districtFilter, typeFilter, tierFilter, sortBy]);

  const handleCollegeAdded = (college: College) => {
    setCatalog((prev) => [college, ...prev.filter((c) => c.id !== college.id)]);
    setCatalogSearch(college.name);
    setRegionFilter('All');
    setDistrictFilter('All');
    setTypeFilter('All');
    setTierFilter('All');
  };

  const ensureAndSaveRecommendation = async (rec: DisplayRecommendation): Promise<string> => {
    const existing = catalog.find(
      (c) => c.id === rec.id || c.name.toLowerCase() === rec.name.toLowerCase()
    );
    if (existing) return existing.id;

    let profile: College | null = null;
    try {
      const res = await fetch('/api/ai/lookup-college', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: rec.name, district: rec.city || undefined }),
      });
      const json = (await res.json()) as { success?: boolean; data?: College };
      if (res.ok && json.success && json.data) {
        profile = json.data;
      }
    } catch {
      // Fall back to deterministic profile builder
    }

    const base = profile ?? buildFallbackCollegeProfile({ query: rec.name, district: rec.city });
    const created = await addCustomCollege({
      ...base,
      name: rec.name,
      city: rec.city || base.city,
      fees: typeof rec.fees === 'number' ? rec.fees : base.fees,
      avgPackage: typeof rec.avgPackage === 'number' ? rec.avgPackage : base.avgPackage,
      placementRate: rec.placementRate ?? base.placementRate,
      tier: rec.tier,
    });
    setCatalog((prev) => [created, ...prev.filter((c) => c.id !== created.id)]);
    return created.id;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validPct = parseValidPercentile(activePercentile);
    if (validPct === null) {
      setNotice('Please enter a valid MHT-CET percentile between 0 and 100.');
      setResults(null);
      return;
    }

    setLoading(true);
    setNotice(null);
    setResults(null);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 16000);

    try {
      const response = await fetch('/api/ai/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          percentile: validPct,
          category: form.category,
          branch: form.branch,
          city: form.location,
          budget: form.budget,
        }),
        signal: controller.signal,
      });

      if (!response.ok) throw new Error('API Error');
      const json = (await response.json()) as { success?: boolean; data?: CollegeRecommendation[] };

      if (json.success && Array.isArray(json.data) && json.data.length > 0) {
        setResults(groupRecommendations(json.data));
      } else {
        throw new Error('Invalid format');
      }
    } catch {
      setNotice(
        `Showing smart ${form.category} percentile & ROI matches from the Maharashtra DTE CAP catalog.`
      );
      const fallback = catalog.length > 0 ? catalog : demoColleges;
      setResults(
        filterFallbackColleges(fallback, {
          percentile: String(validPct),
          category: form.category,
          location: form.location,
          branch: form.branch,
          budget: form.budget,
        })
      );
    } finally {
      clearTimeout(timer);
      setLoading(false);
    }
  };

  const renderTier = (title: string, data: DisplayRecommendation[], accentClass: string) => {
    if (!data || data.length === 0) return null;
    return (
      <div className="mb-10">
        <h3 className={`text-lg font-bold mb-4 flex items-center gap-2 ${accentClass}`}>
          <Target className="h-5 w-5" /> {title}{' '}
          <span className="font-mono tabular-nums text-sm font-semibold">({data.length})</span>
        </h3>
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {data.map((college, idx) => {
            const matchedCatalog = catalog.find(
              (c) => c.id === college.id || c.name.toLowerCase() === college.name.toLowerCase()
            );
            const collegeId = matchedCatalog?.id;
            const isSaved = collegeId ? shortlistedIds.has(collegeId) : false;

            return (
              <div
                key={`${college.name}-${idx}`}
                className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col justify-between hover:border-slate-300 transition-colors"
              >
                <div>
                  <div className="flex justify-between items-start gap-3 mb-3">
                    <div>
                      <p className="text-xs text-slate-500 flex items-center gap-1">
                        <MapPin className="h-3 w-3" /> {college.city}
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums font-semibold text-blue-700">
                          {college.match}% match
                        </span>
                      </p>
                      <h4 className="font-bold text-base text-slate-900 mt-1 leading-snug">
                        {college.name}
                      </h4>
                    </div>
                    {collegeId && (
                      <button
                        type="button"
                        onClick={() => toggleShortlistCollege(collegeId, college.name)}
                        aria-pressed={isSaved}
                        aria-label={isSaved ? `Remove ${college.name} from shortlist` : `Shortlist ${college.name}`}
                        className={`p-2 rounded-lg border shrink-0 transition-colors ${
                          isSaved
                            ? 'bg-blue-50 border-blue-200 text-blue-700'
                            : 'bg-white border-slate-200 text-slate-500 hover:text-slate-900'
                        }`}
                      >
                        {isSaved ? <Check className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-4 py-3 border-y border-slate-100 text-sm">
                    <div>
                      <p className="text-slate-500 text-xs">Annual Fees</p>
                      <p className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                        ₹{typeof college.fees === 'number' ? (college.fees / 100000).toFixed(2) + 'L/yr' : college.fees}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500 text-xs">Avg Package</p>
                      <p className="font-mono tabular-nums font-semibold text-emerald-700 mt-0.5">
                        {normalizePackageLpa(college.avgPackage)} LPA
                      </p>
                    </div>
                  </div>

                  <p className="mt-3 text-sm text-slate-600 leading-relaxed">{college.reason}</p>
                </div>

                {collegeId ? (
                  <div className="flex items-center justify-between gap-3 mt-4 pt-3 border-t border-slate-100 text-sm">
                    <Link
                      href={`/college/${collegeId}/reality-check`}
                      className="font-medium text-blue-600 hover:text-blue-700"
                    >
                      Reality Check
                    </Link>
                    <Link
                      href={`/compare?c1=${collegeId}&c2=${collegeId === 'coep' ? 'vjti' : 'coep'}`}
                      className="font-medium text-slate-600 hover:text-slate-900"
                    >
                      Compare
                    </Link>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-3 mt-4 pt-3 border-t border-slate-100 text-sm">
                    <button
                      type="button"
                      onClick={() => void ensureAndSaveRecommendation(college)}
                      className="font-medium text-blue-600 hover:text-blue-700"
                    >
                      + Add to Directory to Compare &amp; Verify
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="flex-1">
      <div className="py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-10">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
              College Discovery &amp; CET Matcher
            </h1>
            <p className="text-slate-600 mt-1">
              Covers all 36 Maharashtra districts &amp; 6 DTE regions—browse{' '}
              <span className="font-mono tabular-nums font-semibold text-slate-800">{catalog.length}</span>{' '}
              pre-indexed campuses or look up and add any Maharashtra college on demand.
            </p>
          </div>
          {shortlistedColleges.length > 0 && (
            <Link
              href={compareHref}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 whitespace-nowrap shrink-0 transition-colors"
            >
              Compare Shortlist ({shortlistedColleges.length}) <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </div>

        {/* Shortlist Bar */}
        {shortlistedColleges.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
              <span className="font-semibold text-slate-900 flex items-center gap-1.5">
                <Bookmark className="h-4 w-4 text-blue-600" /> Shortlisted:
              </span>
              {shortlistedColleges.map((c) => (
                <span key={c.id} className="inline-flex items-center gap-1.5 text-slate-700">
                  <Link href={`/college/${c.id}/reality-check`} className="hover:text-blue-600 font-medium">
                    {c.name}
                  </Link>
                  <button
                    type="button"
                    onClick={() => toggleShortlistCollege(c.id, c.name)}
                    aria-label={`Remove ${c.name} from shortlist`}
                    className="text-slate-400 hover:text-slate-700"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </span>
              ))}
            </div>
            <Link
              href={compareHref}
              className="text-sm font-semibold text-blue-600 hover:text-blue-700 whitespace-nowrap shrink-0"
            >
              Open in Compare →
            </Link>
          </div>
        )}

        {/* Matcher Form */}
        <section className="bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Personalized CET Matcher</h2>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <div>
              <label htmlFor="discover-percentile" className="block text-sm font-medium text-slate-700 mb-1">
                CET Percentile
              </label>
              <input
                id="discover-percentile"
                type="number"
                step="0.01"
                min="0"
                max="100"
                required
                value={activePercentile}
                onChange={(e) => {
                  setPercentileTouched(true);
                  setForm({ ...form, percentile: e.target.value });
                }}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="e.g. 94.5"
              />
            </div>
            <div>
              <label htmlFor="discover-category" className="block text-sm font-medium text-slate-700 mb-1">
                Reservation Category
              </label>
              <select
                id="discover-category"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as ReservationCategory })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="discover-location" className="block text-sm font-medium text-slate-700 mb-1">
                Preferred Location
              </label>
              <input
                id="discover-location"
                type="text"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Pune, Mumbai, Nashik, Nagpur…"
              />
            </div>
            <div>
              <label htmlFor="discover-branch" className="block text-sm font-medium text-slate-700 mb-1">
                Preferred Branch
              </label>
              <select
                id="discover-branch"
                value={form.branch}
                onChange={(e) => setForm({ ...form, branch: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Any Branch</option>
                <option value="Computer Engineering">Computer Engineering</option>
                <option value="IT">Information Technology</option>
                <option value="EnTC">Electronics &amp; Telecommunication</option>
                <option value="Mechanical">Mechanical Engineering</option>
              </select>
            </div>
            <div>
              <label htmlFor="discover-budget" className="block text-sm font-medium text-slate-700 mb-1">
                Yearly Budget
              </label>
              <select
                id="discover-budget"
                value={form.budget}
                onChange={(e) => setForm({ ...form, budget: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Any Budget</option>
                <option value="<1L">Under ₹1 Lakh</option>
                <option value="1L-2L">₹1 – 2 Lakhs</option>
                <option value=">2L">Above ₹2 Lakhs</option>
              </select>
            </div>
            <div className="md:col-span-2 lg:col-span-5 flex flex-wrap items-center justify-between gap-3 pt-2">
              <p className="text-xs text-slate-500">
                Matches colleges into Dream, Target, and Safe tiers based on percentile proximity and placement ROI.
              </p>
              <button
                type="submit"
                disabled={loading}
                className="inline-flex justify-center items-center py-2.5 px-6 rounded-lg text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-70 transition-colors whitespace-nowrap"
              >
                {loading ? (
                  <>
                    <Loader2 className="animate-spin h-4 w-4 mr-2" /> Matching…
                  </>
                ) : (
                  'Get Recommendations'
                )}
              </button>
            </div>
          </form>
        </section>

        {notice && (
          <div className="bg-blue-50 border border-blue-200 text-blue-900 px-4 py-3 rounded-lg flex items-start gap-2.5 text-sm">
            <Info className="h-4 w-4 mt-0.5 text-blue-600 shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        {results && (
          <section className="space-y-2">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-slate-900">Your Matched Colleges</h2>
              <button
                type="button"
                onClick={() => {
                  setResults(null);
                  setNotice(null);
                }}
                className="text-sm text-slate-500 hover:text-slate-900"
              >
                Clear results
              </button>
            </div>
            {renderTier('Dream Colleges', results.dream, 'text-blue-700')}
            {renderTier('Target Colleges', results.target, 'text-emerald-700')}
            {renderTier('Safe Colleges', results.safe, 'text-amber-700')}
          </section>
        )}

        {/* Full Catalog Explorer */}
        <section className="space-y-6 pt-4 border-t border-slate-200">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                All Maharashtra Colleges Directory (6 DTE Regions · 36 Districts)
              </h2>
              <p className="text-sm text-slate-500 mt-0.5">
                Showing <span className="font-mono tabular-nums font-medium text-slate-700">{filteredCatalog.length}</span> of{' '}
                <span className="font-mono tabular-nums">{catalog.length}</span> indexed campuses
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="relative">
                <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={catalogSearch}
                  onChange={(e) => {
                    setCatalogSearch(e.target.value);
                    setVisibleCount(24);
                  }}
                  placeholder="Name, DTE code (6006), district, univ…"
                  aria-label="Filter college catalog"
                  className="pl-9 pr-3 py-2 rounded-lg border border-slate-300 bg-white text-sm w-64 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <select
                aria-label="Filter by Maharashtra district"
                value={districtFilter}
                onChange={(e) => {
                  setDistrictFilter(e.target.value);
                  setVisibleCount(24);
                }}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="All">All 36 Districts</option>
                {MAHARASHTRA_DISTRICTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>

              <div className="flex items-center gap-1.5">
                <SlidersHorizontal className="h-4 w-4 text-slate-400" />
                <select
                  aria-label="Sort colleges"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="reality">Highest Reality Score</option>
                  <option value="package">Highest Avg Package</option>
                  <option value="fees-asc">Lowest Annual Fees</option>
                  <option value="rating">Highest Rating</option>
                </select>
              </div>
            </div>
          </div>

          {/* 6 DTE Maharashtra Regions */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto max-w-full">
              {(['All', ...MAHARASHTRA_REGIONS] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => {
                    setRegionFilter(r);
                    setVisibleCount(24);
                  }}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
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

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(['All', 'Government', 'Autonomous', 'Private'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTypeFilter(t)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                    typeFilter === t ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(['All', 'Dream', 'Target', 'Safe'] as const).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setTierFilter(tier)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                    tierFilter === tier ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tier === 'All' ? 'All Tiers' : tier}
                </button>
              ))}
            </div>
          </div>

          <MaharashtraCollegeLookupBar onCollegeAdded={handleCollegeAdded} />

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {filteredCatalog.slice(0, visibleCount).map((college) => {
              const isSaved = shortlistedIds.has(college.id);
              const roi = calculateRoiScore(college.fees, college.avgPackage);
              return (
                <div
                  key={college.id}
                  className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col justify-between hover:border-slate-300 transition-colors"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs text-slate-500">
                          {college.dteCode ? (
                            <>
                              <span className="font-mono font-semibold text-slate-700">DTE {college.dteCode}</span>{' '}
                              <span aria-hidden="true">·</span>{' '}
                            </>
                          ) : null}
                          {college.district || college.city} <span aria-hidden="true">·</span> {college.type}{' '}
                          <span aria-hidden="true">·</span> NAAC {college.naacGrade}
                        </p>
                        <h3 className="font-bold text-base text-slate-900 mt-1 leading-snug">
                          {college.name}
                        </h3>
                        {college.university && (
                          <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">
                            {college.university}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleShortlistCollege(college.id, college.name)}
                        aria-pressed={isSaved}
                        aria-label={isSaved ? `Remove ${college.name} from shortlist` : `Shortlist ${college.name}`}
                        className={`p-2 rounded-lg border shrink-0 transition-colors ${
                          isSaved
                            ? 'bg-blue-50 border-blue-200 text-blue-700'
                            : 'bg-white border-slate-200 text-slate-500 hover:text-slate-900'
                        }`}
                      >
                        {isSaved ? <Check className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
                      </button>
                    </div>

                    <div className="grid grid-cols-4 gap-2 mt-4 pt-4 border-t border-slate-100 text-sm">
                      <div>
                        <p className="text-xs text-slate-500">Reality</p>
                        <p className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                          {college.realityScore}%
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Fees/yr</p>
                        <p className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                          ₹{(college.fees / 100000).toFixed(2)}L
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Avg Pkg</p>
                        <p className="font-mono tabular-nums font-semibold text-emerald-700 mt-0.5">
                          {college.avgPackage}L
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">ROI</p>
                        <p className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">{roi}x</p>
                      </div>
                    </div>

                    <p className="text-xs text-slate-500 mt-3 line-clamp-1">
                      Branches: {college.branches.join(', ')}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-3 mt-4 pt-3 border-t border-slate-100 text-sm">
                    <Link
                      href={`/college/${college.id}/reality-check`}
                      className="font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap"
                    >
                      Reality Check
                    </Link>
                    <Link
                      href={`/compare?c1=${college.id}&c2=${college.id === 'coep' ? 'vjti' : 'coep'}`}
                      className="font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap"
                    >
                      Compare
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>

          {filteredCatalog.length > visibleCount && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + 24)}
                className="px-5 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-800 transition-colors"
              >
                Show more colleges ({filteredCatalog.length - visibleCount} remaining)
              </button>
            </div>
          )}

          {filteredCatalog.length === 0 && (
            <div className="bg-white rounded-xl border border-slate-200 p-8 space-y-5">
              <div className="text-center text-slate-600">
                <p className="font-semibold text-slate-900">
                  No pre-indexed colleges matched &ldquo;{catalogSearch || districtFilter}&rdquo;.
                </p>
                <p className="text-sm text-slate-500 mt-1">
                  Use the instant Maharashtra lookup below to add it directly to SmartNexus, or reset filters.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setCatalogSearch('');
                    setRegionFilter('All');
                    setDistrictFilter('All');
                    setTypeFilter('All');
                    setTierFilter('All');
                  }}
                  className="mt-2 text-sm font-semibold text-blue-600 hover:underline"
                >
                  Reset filters
                </button>
              </div>
              <MaharashtraCollegeLookupBar
                key={catalogSearch}
                initialQuery={catalogSearch}
                compact
                onCollegeAdded={handleCollegeAdded}
              />
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default function DiscoverPage() {
  return (
    <Suspense
      fallback={
        <div className="flex-1 flex items-center justify-center min-h-[50vh]">
          <Loader2 className="w-7 h-7 animate-spin text-blue-600" />
        </div>
      }
    >
      <DiscoverPageContent />
    </Suspense>
  );
}
