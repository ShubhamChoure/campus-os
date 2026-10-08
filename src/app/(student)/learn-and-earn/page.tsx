'use client';

import { skills as demoSkills, opportunities as demoOpportunities } from '@/lib/data';
import { getSkills, getOpportunities, useQuery } from '@/lib/db';
import { Briefcase, Code, Plus, Clock, User, Award, ExternalLink } from 'lucide-react';
import Link from 'next/link';

export default function LearnEarnPage() {
  const { data: skills } = useQuery(getSkills, demoSkills);
  const { data: opportunities } = useQuery(getOpportunities, demoOpportunities);

  const getSkillColor = (level: string) => {
    switch(level) {
      case 'Beginner': return 'bg-blue-100 text-blue-700';
      case 'Intermediate': return 'bg-orange-100 text-orange-700';
      case 'Advanced': return 'bg-emerald-100 text-emerald-700';
      default: return 'bg-slate-100 text-slate-700';
    }
  };

  const getTypeColor = (type: string) => {
    switch(type) {
      case 'Freelance': return 'border-purple-200 text-purple-700 bg-purple-50';
      case 'Internship': return 'border-blue-200 text-blue-700 bg-blue-50';
      case 'Research': return 'border-emerald-200 text-emerald-700 bg-emerald-50';
      default: return 'border-slate-200 text-slate-700 bg-slate-50';
    }
  };

  return (
    <div className="flex-1">

      <div className="px-4 py-8 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto">
          
          <header className="mb-8 border-b border-slate-200 pb-6">
            <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-3">
              <Briefcase className="w-8 h-8 text-blue-600" /> Learn & Earn
            </h1>
            <p className="text-slate-500 mt-2">Build your skills and find paid opportunities on campus.</p>
          </header>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            {/* Left: My Skills */}
            <div className="lg:col-span-1 space-y-6">
              <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-xl font-bold flex items-center gap-2">
                    <Code className="w-5 h-5 text-slate-700" /> My Skills
                  </h2>
                  <button className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors">
                    <Plus className="w-5 h-5" />
                  </button>
                </div>
                
                <div className="space-y-4">
                  {skills.map(skill => (
                    <div key={skill.id} className="flex items-center justify-between p-3 hover:bg-slate-50 rounded-lg border border-transparent hover:border-slate-100 transition-colors">
                      <span className="font-medium text-slate-700">{skill.name}</span>
                      <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${getSkillColor(skill.level)}`}>
                        {skill.level}
                      </span>
                    </div>
                  ))}
                  {skills.length === 0 && (
                    <p className="text-slate-500 text-center py-4">No skills added yet.</p>
                  )}
                </div>
              </div>
              
              <div className="bg-gradient-to-br from-blue-600 to-indigo-700 rounded-xl shadow-sm p-6 text-white">
                <h3 className="text-lg font-bold mb-2 flex items-center gap-2"><Award className="w-5 h-5" /> Skill Up</h3>
                <p className="text-blue-100 text-sm mb-4">Complete campus courses to unlock more premium earning opportunities.</p>
                <button className="w-full bg-white text-blue-700 py-2 rounded-lg font-bold text-sm hover:bg-blue-50 transition-colors">
                  View Courses
                </button>
              </div>
            </div>

            {/* Right: Opportunities */}
            <div className="lg:col-span-2">
              <h2 className="text-xl font-bold mb-6">Available Opportunities</h2>
              
              <div className="grid gap-4">
                {opportunities.map(opp => (
                  <div key={opp.id} className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 hover:border-blue-300 transition-colors">
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="text-lg font-bold text-slate-900">{opp.title}</h3>
                      <span className={`px-3 py-1 rounded-full text-xs font-bold border ${getTypeColor(opp.type)}`}>
                        {opp.type}
                      </span>
                    </div>
                    
                    <p className="text-slate-600 text-sm mb-4">{opp.description}</p>
                    
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6 text-sm">
                      <div>
                        <p className="text-slate-400 text-xs uppercase tracking-wider mb-1">Required Skill</p>
                        <p className="font-medium text-slate-700">{opp.skillRequired}</p>
                      </div>
                      <div>
                        <p className="text-slate-400 text-xs uppercase tracking-wider mb-1">Reward</p>
                        <p className="font-medium text-emerald-600">{opp.reward}</p>
                      </div>
                      <div>
                        <p className="text-slate-400 text-xs uppercase tracking-wider mb-1 flex items-center gap-1"><User className="w-3 h-3" /> Posted By</p>
                        <p className="font-medium text-slate-700">{opp.postedBy}</p>
                      </div>
                      <div>
                        <p className="text-slate-400 text-xs uppercase tracking-wider mb-1 flex items-center gap-1"><Clock className="w-3 h-3" /> Deadline</p>
                        <p className="font-medium text-slate-700">{opp.deadline}</p>
                      </div>
                    </div>
                    
                    <div className="flex justify-end border-t border-slate-100 pt-4">
                      <button className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg font-medium flex items-center gap-2 transition-colors">
                        Apply Now <ExternalLink className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
