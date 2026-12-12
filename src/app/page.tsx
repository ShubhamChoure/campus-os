import { colleges, clubs, opportunities } from '@/lib/data';
import HomeQuickExplorer from '@/components/HomeQuickExplorer';
import { HomeCorePillars, HomeFooterLinks, HomeHeroActions } from '@/components/HomeRoleCtas';

export default function Home() {
  const avgReality = Math.round(
    colleges.reduce((acc, c) => acc + c.realityScore, 0) / colleges.length
  );

  return (
    <div className="flex flex-col min-h-screen">
      {/* Hero Section */}
      <section className="pt-16 pb-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
        <div className="max-w-3xl mx-auto text-center">
          <p className="text-sm font-medium text-blue-600 mb-4">
            Maharashtra Engineering Admissions &amp; Campus Life
          </p>
          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-slate-900 leading-[1.08] [text-wrap:balance] mb-6">
            Make a Better College Decision with Ground-Truth Data.
          </h1>
          <p className="text-lg text-slate-600 leading-relaxed max-w-2xl mx-auto mb-9">
            Match your MHT-CET percentile to Dream, Target, and Safe colleges, compare 4-year tuition ROI side by side, and manage academics, campus governance, and student gigs in one workspace.
          </p>

          <HomeHeroActions />
        </div>

        {/* Grounded catalog proof metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-14 pt-10 border-t border-slate-200">
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <p className="font-mono tabular-nums text-2xl font-bold text-slate-900">{colleges.length}+</p>
            <p className="text-sm text-slate-600 mt-1">Maharashtra campuses · All 36 districts</p>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <p className="font-mono tabular-nums text-2xl font-bold text-slate-900">{avgReality}%</p>
            <p className="text-sm text-slate-600 mt-1">Average verified reality score</p>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <p className="font-mono tabular-nums text-2xl font-bold text-slate-900">{clubs.length}</p>
            <p className="text-sm text-slate-600 mt-1">Active student clubs &amp; societies</p>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <p className="font-mono tabular-nums text-2xl font-bold text-slate-900">{opportunities.length}</p>
            <p className="text-sm text-slate-600 mt-1">Open campus gigs &amp; internships</p>
          </div>
        </div>
      </section>

      {/* Interactive College Explorer */}
      <HomeQuickExplorer />

      {/* Four Core Pillars */}
      <section className="py-16 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Built for Admissions Through Graduation
            </h2>
            <p className="text-slate-600 mt-2">
              Tailored portals for MHT-CET aspirants, enrolled students, parents, college admins, and super admins across Maharashtra.
            </p>
          </div>

          <HomeCorePillars />
        </div>
      </section>

      <footer className="bg-white border-t border-slate-200 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-500">
          <p className="font-medium text-slate-700">SmartNexus — College Discovery &amp; Campus Workspace</p>
          <HomeFooterLinks />
        </div>
      </footer>
    </div>
  );
}
