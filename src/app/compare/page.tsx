'use client';

import { useState } from 'react';
import { colleges as demoColleges } from '@/lib/data';
import { getColleges, useQuery } from '@/lib/db';
import { Building2, Users, IndianRupee, Star, ShieldAlert, GraduationCap, MapPin, Briefcase, Award } from 'lucide-react';
import Link from 'next/link';

export default function ComparePage() {
  const { data: colleges } = useQuery(getColleges, demoColleges);
  const [college1Id, setCollege1Id] = useState(colleges[0]?.id || '1');
  const [college2Id, setCollege2Id] = useState(colleges[1]?.id || '2');

  const college1 = colleges.find(c => c.id === college1Id);
  const college2 = colleges.find(c => c.id === college2Id);

  const isBetter = (val1: number, val2: number, higherIsBetter = true) => {
    if (val1 === val2) return 'equal';
    if (higherIsBetter) return val1 > val2 ? 'better' : 'worse';
    return val1 < val2 ? 'better' : 'worse';
  };

  const getHighlightClass = (status: string) => {
    if (status === 'better') return 'text-emerald-600 bg-emerald-50 font-medium';
    if (status === 'worse') return 'text-slate-500';
    return 'text-slate-700';
  };

  return (
    <div className="flex-1">
      <div className="px-4 py-8 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto">
          <h1 className="text-3xl font-bold text-slate-900 mb-8">Compare Colleges</h1>

          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="grid grid-cols-3 border-b border-slate-200">
              <div className="p-6 bg-slate-50 border-r border-slate-200 flex items-center justify-center font-medium text-slate-500">
                Metrics
              </div>
              <div className="p-6 border-r border-slate-200">
                <select 
                  className="w-full p-2 border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={college1Id}
                  onChange={(e) => setCollege1Id(e.target.value)}
                >
                  {colleges.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="p-6">
                <select 
                  className="w-full p-2 border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={college2Id}
                  onChange={(e) => setCollege2Id(e.target.value)}
                >
                  {colleges.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
            </div>

            {college1 && college2 && (
              <div className="divide-y divide-slate-100">
                {/* Rating */}
                <div className="grid grid-cols-3">
                  <div className="p-4 bg-slate-50 border-r border-slate-200 flex items-center gap-2 text-slate-700">
                    <Star className="w-4 h-4" /> Rating (out of 5)
                  </div>
                  <div className={`p-4 border-r border-slate-200 flex items-center justify-center ${getHighlightClass(isBetter(college1.rating, college2.rating))}`}>
                    {college1.rating}
                  </div>
                  <div className={`p-4 flex items-center justify-center ${getHighlightClass(isBetter(college2.rating, college1.rating))}`}>
                    {college2.rating}
                  </div>
                </div>

                {/* Reality Score */}
                <div className="grid grid-cols-3">
                  <div className="p-4 bg-slate-50 border-r border-slate-200 flex items-center gap-2 text-slate-700">
                    <ShieldAlert className="w-4 h-4" /> Reality Score
                  </div>
                  <div className={`p-4 border-r border-slate-200 flex items-center justify-center ${getHighlightClass(isBetter(college1.realityScore, college2.realityScore))}`}>
                    {college1.realityScore}%
                  </div>
                  <div className={`p-4 flex items-center justify-center ${getHighlightClass(isBetter(college2.realityScore, college1.realityScore))}`}>
                    {college2.realityScore}%
                  </div>
                </div>

                {/* Fees */}
                <div className="grid grid-cols-3">
                  <div className="p-4 bg-slate-50 border-r border-slate-200 flex items-center gap-2 text-slate-700">
                    <IndianRupee className="w-4 h-4" /> Annual Fees
                  </div>
                  <div className={`p-4 border-r border-slate-200 flex items-center justify-center ${getHighlightClass(isBetter(college1.fees, college2.fees, false))}`}>
                    ₹{college1.fees.toLocaleString()}
                  </div>
                  <div className={`p-4 flex items-center justify-center ${getHighlightClass(isBetter(college2.fees, college1.fees, false))}`}>
                    ₹{college2.fees.toLocaleString()}
                  </div>
                </div>

                {/* Placement Rate */}
                <div className="grid grid-cols-3">
                  <div className="p-4 bg-slate-50 border-r border-slate-200 flex items-center gap-2 text-slate-700">
                    <Briefcase className="w-4 h-4" /> Placement Rate
                  </div>
                  <div className={`p-4 border-r border-slate-200 flex items-center justify-center ${getHighlightClass(isBetter(college1.placementRate, college2.placementRate))}`}>
                    {college1.placementRate}%
                  </div>
                  <div className={`p-4 flex items-center justify-center ${getHighlightClass(isBetter(college2.placementRate, college1.placementRate))}`}>
                    {college2.placementRate}%
                  </div>
                </div>

                {/* Avg Package */}
                <div className="grid grid-cols-3">
                  <div className="p-4 bg-slate-50 border-r border-slate-200 flex items-center gap-2 text-slate-700">
                    <IndianRupee className="w-4 h-4" /> Avg Package (LPA)
                  </div>
                  <div className={`p-4 border-r border-slate-200 flex items-center justify-center ${getHighlightClass(isBetter(college1.avgPackage, college2.avgPackage))}`}>
                    {college1.avgPackage} LPA
                  </div>
                  <div className={`p-4 flex items-center justify-center ${getHighlightClass(isBetter(college2.avgPackage, college1.avgPackage))}`}>
                    {college2.avgPackage} LPA
                  </div>
                </div>
                
                {/* Highest Package */}
                <div className="grid grid-cols-3">
                  <div className="p-4 bg-slate-50 border-r border-slate-200 flex items-center gap-2 text-slate-700">
                    <Award className="w-4 h-4" /> Highest Package (LPA)
                  </div>
                  <div className={`p-4 border-r border-slate-200 flex items-center justify-center ${getHighlightClass(isBetter(college1.highestPackage, college2.highestPackage))}`}>
                    {college1.highestPackage} LPA
                  </div>
                  <div className={`p-4 flex items-center justify-center ${getHighlightClass(isBetter(college2.highestPackage, college1.highestPackage))}`}>
                    {college2.highestPackage} LPA
                  </div>
                </div>

                {/* Campus Size */}
                <div className="grid grid-cols-3">
                  <div className="p-4 bg-slate-50 border-r border-slate-200 flex items-center gap-2 text-slate-700">
                    <MapPin className="w-4 h-4" /> Campus Size (Acres)
                  </div>
                  <div className={`p-4 border-r border-slate-200 flex items-center justify-center ${getHighlightClass(isBetter(parseInt(college1.campusSize), parseInt(college2.campusSize)))}`}>
                    {college1.campusSize}
                  </div>
                  <div className={`p-4 flex items-center justify-center ${getHighlightClass(isBetter(parseInt(college2.campusSize), parseInt(college1.campusSize)))}`}>
                    {college2.campusSize}
                  </div>
                </div>

                {/* NAAC Grade */}
                <div className="grid grid-cols-3">
                  <div className="p-4 bg-slate-50 border-r border-slate-200 flex items-center gap-2 text-slate-700">
                    <Award className="w-4 h-4" /> NAAC Grade
                  </div>
                  <div className="p-4 border-r border-slate-200 flex items-center justify-center text-slate-700">
                    {college1.naacGrade}
                  </div>
                  <div className="p-4 flex items-center justify-center text-slate-700">
                    {college2.naacGrade}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
