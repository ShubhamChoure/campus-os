'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Building2, CheckCircle2, Loader2, Plus, Sparkles } from 'lucide-react';
import type { College } from '@/lib/data';
import { addCustomCollege } from '@/lib/db';
import { MAHARASHTRA_DISTRICTS } from '@/lib/maharashtra-colleges';

interface MaharashtraCollegeLookupBarProps {
  initialQuery?: string;
  compact?: boolean;
  onCollegeAdded?: (college: College) => void;
}

export default function MaharashtraCollegeLookupBar({
  initialQuery = '',
  compact = false,
  onCollegeAdded,
}: MaharashtraCollegeLookupBarProps) {
  const [queryOverride, setQueryOverride] = useState<{ base: string; value: string } | null>(null);
  const query = queryOverride?.base === initialQuery ? queryOverride.value : initialQuery;
  const setQuery = (value: string) => setQueryOverride({ base: initialQuery, value });
  const [district, setDistrict] = useState('');
  const [dteCode, setDteCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [addedCollege, setAddedCollege] = useState<College | null>(null);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanQuery = query.trim();
    const cleanCode = dteCode.trim();
    if (cleanQuery.length < 2 && cleanCode.length < 4) {
      setError('Enter a Maharashtra college name or a 4-digit DTE Institute Code.');
      return;
    }

    setLoading(true);
    setError(null);
    setAddedCollege(null);

    try {
      const res = await fetch('/api/ai/lookup-college', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: cleanQuery,
          district: district || undefined,
          dteCode: cleanCode || undefined,
        }),
      });
      const json = (await res.json()) as { success?: boolean; data?: College; error?: string };
      if (!res.ok || !json.success || !json.data) {
        throw new Error(json.error || 'Could not look up that college.');
      }

      const saved = await addCustomCollege(json.data);
      setAddedCollege(saved);
      setQuery('');
      setDteCode('');
      onCollegeAdded?.(saved);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lookup failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className={`rounded-xl border border-blue-200 bg-blue-50/50 ${
        compact ? 'p-4' : 'p-5'
      } space-y-3`}
    >
      <div className="flex items-start gap-2.5">
        <Building2 className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
        <div>
          <h3 className="text-sm font-bold text-slate-900">
            Can&apos;t find a specific Maharashtra college? Add any DTE / University campus instantly
          </h3>
          <p className="text-xs text-slate-600 mt-0.5">
            Works for all 36 Maharashtra districts, 6 DTE regions, and every SPPU, Mumbai University, DBATU, RTMNU, SGBAU, Shivaji, BAMU, NMU, SRTMUN, or Autonomous college.
          </p>
        </div>
      </div>

      <form onSubmit={handleLookup} className="space-y-2.5">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="College name (e.g. G.H. Raisoni Jalgaon, MIT ADT Pune…)"
            aria-label="Maharashtra college name to look up"
            className="sm:col-span-6 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <input
            type="text"
            value={dteCode}
            onChange={(e) => setDteCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 4))}
            placeholder="DTE Code (optional)"
            aria-label="Optional 4-digit DTE code"
            className="sm:col-span-3 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <select
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
            aria-label="Maharashtra district"
            className="sm:col-span-3 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Any District</option>
            {MAHARASHTRA_DISTRICTS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-center justify-start">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 px-4 py-2 text-sm font-semibold text-white transition-colors whitespace-nowrap"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Looking up…
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" /> Look Up &amp; Add
              </>
            )}
          </button>
        </div>
      </form>

      {error && <p className="text-xs font-medium text-red-700">{error}</p>}

      {addedCollege && (
        <div className="rounded-lg bg-white border border-emerald-200 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-emerald-900">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>
              Added <strong>{addedCollege.name}</strong> ({addedCollege.district || addedCollege.city}
              {addedCollege.dteCode ? ` · DTE ${addedCollege.dteCode}` : ''}) to your SmartNexus directory.
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href={`/college/${addedCollege.id}/reality-check`}
              className="font-semibold text-blue-600 hover:underline inline-flex items-center gap-1"
            >
              <Sparkles className="h-3.5 w-3.5" /> Reality Check
            </Link>
            <Link
              href={`/compare?c1=${addedCollege.id}&c2=coep`}
              className="font-semibold text-slate-700 hover:underline"
            >
              Compare
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
