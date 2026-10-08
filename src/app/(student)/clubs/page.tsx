'use client';

import { useState } from 'react';
import { clubs as demoClubs } from '@/lib/data';
import { getClubs, getMyClubIds, toggleClub, useQuery, useUser } from '@/lib/db';
import { Users, Calendar, ArrowRight, Check } from 'lucide-react';
import Link from 'next/link';

export default function ClubsPage() {
  const [filter, setFilter] = useState('All');
  const [error, setError] = useState<string | null>(null);
  const { user } = useUser();
  const { data: clubs, setData: setClubs } = useQuery(getClubs, demoClubs);
  const { data: myClubs, setData: setMyClubs } = useQuery(getMyClubIds, new Set<string>(), [user?.id]);

  const handleJoin = async (id: string) => {
    if (!user) return setError('signin');
    const joined = myClubs.has(id);
    const next = new Set(myClubs);
    if (joined) next.delete(id); else next.add(id);
    setMyClubs(next);
    setClubs(clubs.map(c => (c.id === id ? { ...c, members: c.members + (joined ? -1 : 1) } : c)));
    try {
      await toggleClub(id, joined);
    } catch (e: any) {
      setMyClubs(myClubs);
      setClubs(clubs);
      setError(e.message ?? 'Something went wrong.');
    }
  };
  
  const categories = ['All', 'Technical', 'Cultural', 'Sports', 'Social'];
  
  const filteredClubs = filter === 'All' 
    ? clubs 
    : clubs.filter(club => club.category === filter);

  return (
    <div className="flex-1">

      <div className="px-4 py-8 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto space-y-8">
          
          <header className="flex flex-col lg:flex-row gap-4 justify-between lg:items-end border-b border-slate-200 pb-6">
            <div>
              <h1 className="text-3xl font-bold text-slate-900">Campus Clubs & Activities</h1>
              <p className="text-slate-500 mt-2">Discover and join student communities on campus.</p>
            </div>
            
            <div className="flex flex-wrap gap-2">
              {categories.map(cat => (
                <button 
                  key={cat}
                  onClick={() => setFilter(cat)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${filter === cat ? 'bg-blue-600 text-white' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'}`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </header>

          {error && (
            <div className="bg-orange-50 border border-orange-200 text-orange-800 rounded-lg px-4 py-3 text-sm">
              {error === 'signin' ? <><Link href="/login" className="font-semibold underline">Sign in</Link> to join clubs.</> : error}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredClubs.map(club => (
              <div key={club.id} className="bg-white rounded-xl shadow-sm border border-slate-200 hover:shadow-md transition-shadow overflow-hidden flex flex-col">
                <div className="p-6 flex-1">
                  <div className="flex justify-between items-start mb-4">
                    <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center text-2xl">
                      {club.icon || '🚀'}
                    </div>
                    <span className="bg-slate-100 text-slate-600 text-xs px-2.5 py-1 rounded-full font-medium">
                      {club.category}
                    </span>
                  </div>
                  
                  <h3 className="text-xl font-bold text-slate-900 mb-2">{club.name}</h3>
                  <p className="text-slate-600 text-sm mb-4 line-clamp-3">{club.description}</p>
                  
                  <div className="space-y-2 mt-auto pt-4 border-t border-slate-100">
                    <div className="flex items-center gap-2 text-sm text-slate-500">
                      <Users className="w-4 h-4 text-blue-500" /> {club.members} Members
                    </div>
                    {club.nextEvent && (
                      <div className="flex items-center gap-2 text-sm text-slate-500">
                        <Calendar className="w-4 h-4 text-emerald-500" /> Next: {club.nextEvent}
                      </div>
                    )}
                  </div>
                </div>
                
                <div className="p-4 bg-slate-50 border-t border-slate-200">
                  <button
                    onClick={() => handleJoin(club.id)}
                    className={`w-full py-2 rounded-lg font-medium transition-colors flex items-center justify-center gap-2 ${
                      myClubs.has(club.id)
                        ? 'bg-emerald-50 border border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                        : 'bg-white border border-blue-200 text-blue-600 hover:bg-blue-50'
                    }`}
                  >
                    {myClubs.has(club.id) ? <>Joined <Check className="w-4 h-4" /></> : <>Join Club <ArrowRight className="w-4 h-4" /></>}
                  </button>
                </div>
              </div>
            ))}
          </div>
          
          {filteredClubs.length === 0 && (
            <div className="text-center py-20">
              <p className="text-xl text-slate-500">No clubs found in this category.</p>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
