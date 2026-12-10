'use client';

import { useState } from 'react';
import Link from 'next/link';
import { clubs as demoClubs } from '@/lib/data';
import {
  getClubs,
  getMyClubIds,
  toggleClub,
  toggleEventRsvp,
  useQuery,
  useUser,
  useWorkspace,
} from '@/lib/db';
import { getErrorMessage } from '@/lib/helpers';
import { ArrowRight, Calendar, Check, Search, Users } from 'lucide-react';

const CATEGORIES = ['All', 'Technical', 'Cultural', 'Sports', 'Social'] as const;

export default function ClubsPage() {
  const [filter, setFilter] = useState<string>('All');
  const [search, setSearch] = useState('');
  const [myClubsOnly, setMyClubsOnly] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { user } = useUser();
  const workspace = useWorkspace();
  const rsvpSet = new Set(workspace.rsvpedEventIds);
  const { data: clubs, setData: setClubs } = useQuery(getClubs, demoClubs, [
    user?.id,
    workspace.joinedClubIds.length,
  ]);
  const { data: myClubs, setData: setMyClubs } = useQuery(getMyClubIds, new Set<string>(), [user?.id]);

  const handleJoin = async (id: string, name: string) => {
    setError(null);
    const joined = myClubs.has(id);
    const next = new Set(myClubs);
    if (joined) next.delete(id);
    else next.add(id);
    setMyClubs(next);
    setClubs(clubs.map((c) => (c.id === id ? { ...c, members: Math.max(0, c.members + (joined ? -1 : 1)) } : c)));
    try {
      await toggleClub(id, joined, name);
    } catch (e: unknown) {
      setMyClubs(myClubs);
      setClubs(clubs);
      setError(getErrorMessage(e));
    }
  };

  const query = search.trim().toLowerCase();
  const filteredClubs = clubs.filter((club) => {
    if (filter !== 'All' && club.category !== filter) return false;
    if (myClubsOnly && !myClubs.has(club.id)) return false;
    if (query) {
      const hay = `${club.name} ${club.description} ${club.category} ${club.nextEvent ?? ''}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  return (
    <div className="flex-1">
      <div className="px-4 py-8 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto space-y-6">
          <header className="flex flex-col lg:flex-row gap-4 justify-between lg:items-end border-b border-slate-200 pb-6">
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-slate-900">Campus Clubs & Activities</h1>
              <p className="text-sm text-slate-500 mt-1.5">
                Discover student communities and RSVP to upcoming sessions. Joined{' '}
                <span className="font-mono tabular-nums font-semibold text-slate-800">{myClubs.size}</span> of{' '}
                <span className="font-mono tabular-nums">{clubs.length}</span> clubs.
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFilter(cat)}
                  className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                    filter === cat
                      ? 'bg-slate-900 text-white'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </header>

          {/* Search & My Clubs Filter */}
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search clubs, events, or topics..."
                aria-label="Search clubs"
                className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <button
              type="button"
              onClick={() => setMyClubsOnly((prev) => !prev)}
              aria-pressed={myClubsOnly}
              className={`px-3.5 py-2 rounded-lg text-sm font-medium border transition-colors ${
                myClubsOnly
                  ? 'bg-blue-50 border-blue-200 text-blue-700'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              My Clubs Only (<span className="font-mono tabular-nums">{myClubs.size}</span>)
            </button>
          </div>

          {error && (
            <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-lg px-4 py-3 text-sm">
              {error === 'signin' ? (
                <>
                  <Link href="/login" className="font-semibold underline">
                    Sign in
                  </Link>{' '}
                  to join clubs.
                </>
              ) : (
                error
              )}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredClubs.map((club) => {
              const joined = myClubs.has(club.id);
              return (
                <article
                  key={club.id}
                  className="bg-white rounded-xl border border-slate-200 hover:border-slate-300 transition-colors overflow-hidden flex flex-col"
                >
                  <div className="p-6 flex-1 flex flex-col">
                    <div className="flex items-center justify-between gap-3 mb-4">
                      <div className="w-11 h-11 bg-slate-100 rounded-lg flex items-center justify-center text-xl">
                        {club.icon || '🚀'}
                      </div>
                      <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
                        {club.category}
                      </span>
                    </div>

                    <h2 className="text-lg font-bold text-slate-900 mb-1.5">{club.name}</h2>
                    <p className="text-slate-600 text-sm mb-5 line-clamp-3 flex-1">{club.description}</p>

                    <div className="space-y-1.5 pt-4 border-t border-slate-100 text-xs text-slate-500">
                      <div className="flex items-center gap-2">
                        <Users className="w-3.5 h-3.5 text-slate-400" />
                        <span>
                          <span className="font-mono tabular-nums font-semibold text-slate-700">
                            {club.members}
                          </span>{' '}
                          members
                        </span>
                      </div>
                      {club.nextEvent && (
                        <div className="flex items-center gap-2">
                          <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                          <span>
                            Next: <span className="font-medium text-slate-700">{club.nextEvent}</span>
                            {club.nextEventDate ? ` · ${club.nextEventDate}` : ''}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="px-6 py-3.5 bg-slate-50/70 border-t border-slate-200 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleJoin(club.id, club.name)}
                      aria-pressed={joined}
                      className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2 ${
                        joined
                          ? 'bg-emerald-50 border border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                          : 'bg-white border border-slate-300 text-slate-800 hover:bg-slate-100'
                      }`}
                    >
                      {joined ? (
                        <>
                          Joined <Check className="w-4 h-4" />
                        </>
                      ) : (
                        <>
                          Join Club <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                    {club.nextEvent && (() => {
                      const eventKey = `club-evt-${club.id}`;
                      const isRsvped = rsvpSet.has(eventKey);
                      return (
                        <button
                          type="button"
                          onClick={() => toggleEventRsvp(eventKey, club.nextEvent)}
                          aria-pressed={isRsvped}
                          className={`px-3 py-2 rounded-lg text-xs font-semibold transition-colors shrink-0 ${
                            isRsvped
                              ? 'bg-blue-600 text-white hover:bg-blue-700'
                              : 'bg-white border border-blue-200 text-blue-700 hover:bg-blue-50'
                          }`}
                        >
                          {isRsvped ? 'RSVP ✓' : 'RSVP'}
                        </button>
                      );
                    })()}
                  </div>
                </article>
              );
            })}
          </div>

          {filteredClubs.length === 0 && (
            <div className="text-center py-16 bg-white rounded-xl border border-slate-200">
              <p className="text-base font-medium text-slate-700">No clubs match your current filters.</p>
              <button
                type="button"
                onClick={() => {
                  setFilter('All');
                  setSearch('');
                  setMyClubsOnly(false);
                }}
                className="mt-3 text-sm font-medium text-blue-600 hover:underline"
              >
                Reset filters
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
