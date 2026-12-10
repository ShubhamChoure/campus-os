'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Search, ArrowRight, Bookmark, Check } from 'lucide-react';
import { colleges as demoColleges } from '@/lib/data';
import { getColleges, toggleShortlistCollege, useQuery, useWorkspace } from '@/lib/db';
import { calculateRoiScore } from '@/lib/helpers';
import { MAHARASHTRA_REGIONS, searchMaharashtraColleges } from '@/lib/maharashtra-colleges';

export default function HomeQuickExplorer() {
  const [query, setQuery] = useState('');
  const [region, setRegion] = useState('All');
  const workspace = useWorkspace();
  const { data: colleges } = useQuery(getColleges, demoColleges, [workspace.customColleges.length]);
  const shortlisted = new Set(workspace.shortlistedCollegeIds);

  const regionTabs = ['All', ...MAHARASHTRA_REGIONS];

  const featured = useMemo(() => {
    return searchMaharashtraColleges(colleges, { query, region }).slice(0, 6);
  }, [colleges, query, region]);

  return (
    <section className="py-16 bg-white border-y border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Explore Colleges Across All 36 Maharashtra Districts
            </h2>
            <p className="text-slate-600 mt-1">
              Search by college name, 4-digit DTE code, district, university, or branch—or add any campus on demand.
            </p>
          </div>
          <Link
            href="/discover"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700 whitespace-nowrap shrink-0"
          >
            Browse all {colleges.length} colleges <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="flex flex-col lg:flex-row gap-3 mb-8">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search COEP, DTE 6006, Kolhapur, Nashik, DBATU, Ratnagiri…"
              aria-label="Search colleges"
              className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
            {regionTabs.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRegion(r)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  region === r ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {r === 'Chhatrapati Sambhajinagar' ? 'Sambhajinagar' : r}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {featured.map((college) => {
            const isSaved = shortlisted.has(college.id);
            const roi = calculateRoiScore(college.fees, college.avgPackage);
            return (
              <div
                key={college.id}
                className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col justify-between hover:border-slate-300 transition-colors"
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
                      <h3 className="text-base font-bold text-slate-900 mt-1 leading-snug">
                        {college.name}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleShortlistCollege(college.id, college.name)}
                      aria-pressed={isSaved}
                      aria-label={isSaved ? `Remove ${college.name} from shortlist` : `Shortlist ${college.name}`}
                      className={`p-2 rounded-lg border transition-colors shrink-0 ${
                        isSaved
                          ? 'bg-blue-50 border-blue-200 text-blue-700'
                          : 'bg-white border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-50'
                      }`}
                    >
                      {isSaved ? <Check className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-3 mt-5 pt-4 border-t border-slate-100 text-sm">
                    <div>
                      <p className="text-xs text-slate-500">Reality</p>
                      <p className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                        {college.realityScore}%
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Avg Pkg</p>
                      <p className="font-mono tabular-nums font-semibold text-emerald-700 mt-0.5">
                        {college.avgPackage} LPA
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">4-Yr ROI</p>
                      <p className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                        {roi}x
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 mt-5 pt-4 border-t border-slate-100 text-sm">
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

        {featured.length === 0 && (
          <div className="text-center py-12 border border-dashed border-slate-200 rounded-xl text-slate-500 text-sm space-y-2">
            <p>No pre-listed colleges matched &ldquo;{query}&rdquo;.</p>
            <Link
              href={`/discover?q=${encodeURIComponent(query)}`}
              className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:underline"
            >
              Look up &amp; add &ldquo;{query}&rdquo; on Discover <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
