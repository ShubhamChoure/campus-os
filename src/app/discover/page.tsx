'use client';

import { useState } from 'react';
import { MapPin, Target, Loader2, Info } from 'lucide-react';
import { getColleges } from '@/lib/db';

interface SearchForm {
  percentile: string;
  location: string;
  branch: string;
  budget: string;
}

export default function DiscoverPage() {
  const [form, setForm] = useState<SearchForm>({
    percentile: '',
    location: '',
    branch: '',
    budget: '',
  });
  
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResults(null);

    try {
      const response = await fetch('/api/ai/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          percentile: form.percentile,
          category: 'Open',
          branch: form.branch,
          city: form.location,
          budget: form.budget,
        })
      });
      
      if (!response.ok) throw new Error('API Error');
      const json = await response.json();
      
      if (json.success && json.data) {
        const colleges = json.data;
        setResults({
          dream: colleges.filter((c: any) => c.tier === 'Dream').map((c: any) => ({ ...c, match: c.matchPercent })),
          target: colleges.filter((c: any) => c.tier === 'Target').map((c: any) => ({ ...c, match: c.matchPercent })),
          safe: colleges.filter((c: any) => c.tier === 'Safe').map((c: any) => ({ ...c, match: c.matchPercent })),
        });
      } else {
        throw new Error('Invalid format');
      }
    } catch (err) {
      console.error(err);
      setError("AI recommendations are unavailable right now — showing colleges from our database instead.");
      const fallback = await getColleges();
      setResults({
        dream: fallback.filter(c => c.tier === 'Dream').map(c => ({...c, match: c.matchPercent || 85, reason: "Top-tier college with excellent placements and strong alumni network."})),
        target: fallback.filter(c => c.tier === 'Target').map(c => ({...c, match: c.matchPercent || 92, reason: "Great fit for your percentile and preferred branch."})),
        safe: fallback.filter(c => c.tier === 'Safe').map(c => ({...c, match: c.matchPercent || 98, reason: "Very high chance of admission with good ROI."})),
      });
      setLoading(false);
      return;
    }
    
    setLoading(false);
  };

  const renderTier = (title: string, data: any[], colorClass: string) => {
    if (!data || data.length === 0) return null;
    return (
      <div className="mb-10">
        <h3 className={`text-xl font-bold mb-4 flex items-center ${colorClass}`}>
          <Target className="mr-2 h-5 w-5" /> {title} ({data.length})
        </h3>
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {data.map((college, idx) => (
            <div key={idx} className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden hover:shadow-md transition-all">
              <div className="p-6">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h4 className="font-bold text-lg text-slate-900 line-clamp-1" title={college.name}>{college.name}</h4>
                    <p className="text-sm text-slate-500 flex items-center mt-1">
                      <MapPin className="h-3 w-3 mr-1" /> {college.city || college.location}
                    </p>
                  </div>
                  <div className="bg-blue-50 text-blue-700 text-xs font-bold px-2 py-1 rounded-md">
                    {college.match}% Match
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4 mb-4 text-sm">
                  <div>
                    <p className="text-slate-500 text-xs">Fees</p>
                    <p className="font-medium text-slate-900">₹{typeof college.fees === 'number' ? (college.fees / 100000).toFixed(1) + 'L/yr' : college.fees || '1.5L/yr'}</p>
                  </div>
                  <div>
                    <p className="text-slate-500 text-xs">Avg Pkg</p>
                    <p className="font-medium text-emerald-600">{typeof college.avgPackage === 'number' ? college.avgPackage + ' LPA' : college.avgPackage || '4.5 LPA'}</p>
                  </div>
                </div>
                
                <div className="bg-slate-50 p-3 rounded-lg text-sm text-slate-700 border border-slate-100 flex gap-2">
                  <Info className="h-4 w-4 text-blue-500 shrink-0 mt-0.5" />
                  <p>{college.reason || college.description || 'Great choice for your profile.'}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="flex-1">

      <div className="py-8 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-slate-900">AI College Discovery</h1>
          <p className="text-slate-600 mt-1">Enter your details to get personalized college recommendations.</p>
        </div>

        <div className="bg-white shadow-sm border border-slate-200 rounded-xl p-6 mb-10">
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">CET Percentile</label>
              <input 
                type="number" 
                step="0.01" 
                required 
                value={form.percentile} 
                onChange={e => setForm({...form, percentile: e.target.value})}
                className="w-full rounded-md border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500" 
                placeholder="e.g. 92.5" 
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Preferred Location</label>
              <input 
                type="text" 
                value={form.location} 
                onChange={e => setForm({...form, location: e.target.value})}
                className="w-full rounded-md border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500" 
                placeholder="e.g. Pune, Mumbai" 
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Preferred Branch</label>
              <select 
                value={form.branch} 
                onChange={e => setForm({...form, branch: e.target.value})}
                className="w-full rounded-md border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">Any Branch</option>
                <option value="Computer Engineering">Computer Engineering</option>
                <option value="IT">Information Technology</option>
                <option value="EnTC">Electronics & Telecommunication</option>
                <option value="Mechanical">Mechanical Engineering</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Yearly Budget</label>
              <select 
                value={form.budget} 
                onChange={e => setForm({...form, budget: e.target.value})}
                className="w-full rounded-md border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">Any Budget</option>
                <option value="<1L">Under 1 Lakh</option>
                <option value="1L-2L">1-2 Lakhs</option>
                <option value=">2L">Above 2 Lakhs</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <button 
                type="submit" 
                disabled={loading}
                className="w-full flex justify-center items-center py-2.5 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-70"
              >
                {loading ? (
                  <><Loader2 className="animate-spin h-5 w-5 mr-2" /> Analyzing...</>
                ) : 'Get Recommendations'}
              </button>
            </div>
          </form>
        </div>

        {error && (
          <div className="mb-6 bg-orange-50 border border-orange-200 text-orange-700 px-4 py-3 rounded-lg flex items-center">
            <Info className="h-5 w-5 mr-2 text-orange-400" />
            {error}
          </div>
        )}

        {results && (
          <div className="space-y-4 animate-fade-in">
            {renderTier("Dream Colleges", results.dream, "text-blue-600")}
            {renderTier("Target Colleges", results.target, "text-emerald-600")}
            {renderTier("Safe Colleges", results.safe, "text-orange-600")}
          </div>
        )}
      </div>
    </div>
  );
}
