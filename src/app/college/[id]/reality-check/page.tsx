'use client';

import { useState } from 'react';
import { colleges as demoColleges, reviews as demoReviews } from '@/lib/data';
import { getColleges, getReviews, useQuery } from '@/lib/db';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ShieldAlert, Star, CheckCircle, AlertTriangle, MessageSquare, Loader2, BarChart2 } from 'lucide-react';

import { Suspense } from 'react';

function RealityCheckContent() {
  const params = useParams();
  const collegeId = params.id as string;
  const { data: colleges } = useQuery(getColleges, demoColleges);
  const { data: reviews } = useQuery(() => getReviews(collegeId), demoReviews, [collegeId]);
  const college = colleges.find(c => c.id === collegeId) || colleges[0];
  
  const [analyzing, setAnalyzing] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<any>(null);

  const handleAnalyze = async () => {
    setAnalyzing(true);
    try {
      const res = await fetch('/api/ai/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ collegeName: college.name })
      });
      if (res.ok) {
        const data = await res.json();
        setAiAnalysis(data.data ?? data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="flex-1">

      <div className="px-4 py-8 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto space-y-8">
          
          <div className="bg-white p-8 rounded-xl shadow-sm border border-slate-200 text-center flex flex-col items-center">
            <h1 className="text-3xl font-bold text-slate-900 mb-2">{college.name}</h1>
            <p className="text-slate-500 mb-8">Reality Check & Student Reviews</p>
            
            <div className="relative w-48 h-48 flex items-center justify-center bg-orange-50 rounded-full border-8 border-orange-500 mb-6">
              <div className="text-center">
                <span className="text-5xl font-black text-orange-600">{college.realityScore}</span>
                <span className="text-xl text-orange-600 font-bold">%</span>
                <p className="text-sm font-medium text-orange-600 mt-1 uppercase tracking-wider">Reality Score</p>
              </div>
            </div>

            <button 
              onClick={handleAnalyze}
              disabled={analyzing}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium flex items-center gap-2 transition-colors disabled:opacity-70"
            >
              {analyzing ? <Loader2 className="w-5 h-5 animate-spin" /> : <ShieldAlert className="w-5 h-5" />}
              {analyzing ? 'Analyzing thousands of reviews...' : 'Get AI Analysis'}
            </button>
          </div>

          {aiAnalysis && (
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 space-y-6">
              <h2 className="text-2xl font-bold flex items-center gap-2 border-b pb-4">
                <BarChart2 className="w-6 h-6 text-blue-600" /> AI Insights
              </h2>
              
              <div className="p-4 bg-blue-50 text-blue-900 rounded-lg">
                <p className="font-medium">{aiAnalysis.summary || "This college has a strong academic focus but lacks in extracurricular activities based on student sentiment."}</p>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div>
                  <h3 className="font-bold text-emerald-700 flex items-center gap-2 mb-3">
                    <CheckCircle className="w-5 h-5" /> Pros
                  </h3>
                  <ul className="space-y-2">
                    {(aiAnalysis.pros || ['Good faculty', 'Nice campus']).map((pro: string, i: number) => (
                      <li key={i} className="flex items-start gap-2 text-slate-700">
                        <span className="text-emerald-500 mt-1">•</span> {pro}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="font-bold text-red-700 flex items-center gap-2 mb-3">
                    <AlertTriangle className="w-5 h-5" /> Cons
                  </h3>
                  <ul className="space-y-2">
                    {(aiAnalysis.cons || ['High fees', 'Strict attendance']).map((con: string, i: number) => (
                      <li key={i} className="flex items-start gap-2 text-slate-700">
                        <span className="text-red-500 mt-1">•</span> {con}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          <div className="space-y-4">
            <h2 className="text-2xl font-bold flex items-center gap-2">
              <MessageSquare className="w-6 h-6 text-slate-700" /> Student Reviews
            </h2>
            
            <div className="grid gap-4">
              {reviews.map(review => (
                <div key={review.id} className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-slate-900">{review.author}</h4>
                        {review.verified && (
                          <span className="bg-blue-100 text-blue-700 text-xs px-2 py-0.5 rounded-full font-medium flex items-center gap-1">
                            <CheckCircle className="w-3 h-3" /> Verified Student
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-slate-500">{review.year}</p>
                    </div>
                    <div className="flex gap-1 text-yellow-400">
                      {[...Array(5)].map((_, i) => (
                        <Star key={i} className={`w-4 h-4 ${i < review.rating ? 'fill-current' : 'text-slate-200'}`} />
                      ))}
                    </div>
                  </div>
                  <p className="text-slate-700">{review.text}</p>
                </div>
              ))}
              {reviews.length === 0 && (
                <div className="text-center p-8 bg-white rounded-xl border border-slate-200 text-slate-500">
                  No reviews available for this college yet.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function RealityCheckPage() {
  return (
    <Suspense fallback={<div className="flex-1 flex items-center justify-center min-h-[50vh]"><Loader2 className="w-8 h-8 animate-spin text-blue-500" /></div>}>
      <RealityCheckContent />
    </Suspense>
  );
}
