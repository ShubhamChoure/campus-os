import Link from 'next/link';
import { Search, ShieldCheck, Users, TrendingUp, ChevronRight, Zap } from 'lucide-react';

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen">
      {/* Hero Section */}
      <section className="pt-20 pb-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full flex flex-col items-center text-center">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-50 text-blue-700 font-medium text-sm mb-8 animate-fade-in">
          <Zap className="h-4 w-4" />
          <span>CampusOS v2.0 is live</span>
        </div>
        
        <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight text-slate-900 mb-6 animate-slide-up">
          Make a Better <br className="hidden sm:block" />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600">
            College Decision.
          </span>
        </h1>
        
        <p className="max-w-2xl text-xl text-slate-600 mb-10 animate-slide-up" style={{ animationDelay: '100ms' }}>
          AI-powered college discovery. Verified reality scores. Your complete campus companion.
        </p>
        
        <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto animate-slide-up" style={{ animationDelay: '200ms' }}>
          <Link 
            href="/discover"
            className="inline-flex justify-center items-center px-8 py-4 text-base font-semibold rounded-lg text-white bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-500/30 transition-all hover:-translate-y-0.5"
          >
            Find My College
            <ChevronRight className="ml-2 h-5 w-5" />
          </Link>
          <Link 
            href="/dashboard"
            className="inline-flex justify-center items-center px-8 py-4 text-base font-semibold rounded-lg text-slate-700 bg-white border-2 border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition-all"
          >
            Student Dashboard
          </Link>
        </div>
      </section>

      {/* Stats Section */}
      <section className="border-y border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-3 text-center divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
            <div className="pt-8 sm:pt-0">
              <p className="text-4xl font-extrabold text-blue-600">500+</p>
              <p className="mt-2 text-base font-medium text-slate-500">Colleges</p>
            </div>
            <div className="pt-8 sm:pt-0">
              <p className="text-4xl font-extrabold text-blue-600">50,000+</p>
              <p className="mt-2 text-base font-medium text-slate-500">Reviews</p>
            </div>
            <div className="pt-8 sm:pt-0">
              <p className="text-4xl font-extrabold text-blue-600">AI-Powered</p>
              <p className="mt-2 text-base font-medium text-slate-500">Matching</p>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Pillars */}
      <section className="py-20 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-slate-900 sm:text-4xl">Everything you need for your college journey</h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="bg-white rounded-xl p-8 shadow-sm border border-slate-200 hover:shadow-md transition-shadow">
              <div className="h-12 w-12 bg-blue-100 rounded-lg flex items-center justify-center mb-6 text-blue-600">
                <Search className="h-6 w-6" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">Discover</h3>
              <p className="text-slate-600 leading-relaxed">
                AI-powered recommendations based on your CET percentile, budget, and priorities
              </p>
            </div>

            <div className="bg-white rounded-xl p-8 shadow-sm border border-slate-200 hover:shadow-md transition-shadow">
              <div className="h-12 w-12 bg-emerald-100 rounded-lg flex items-center justify-center mb-6 text-emerald-600">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">Verify</h3>
              <p className="text-slate-600 leading-relaxed">
                Reality scores that compare college claims with verified ground truth
              </p>
            </div>

            <div className="bg-white rounded-xl p-8 shadow-sm border border-slate-200 hover:shadow-md transition-shadow">
              <div className="h-12 w-12 bg-purple-100 rounded-lg flex items-center justify-center mb-6 text-purple-600">
                <Users className="h-6 w-6" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">Engage</h3>
              <p className="text-slate-600 leading-relaxed">
                Campus clubs, events, student voice — all in one dashboard
              </p>
            </div>

            <div className="bg-white rounded-xl p-8 shadow-sm border border-slate-200 hover:shadow-md transition-shadow">
              <div className="h-12 w-12 bg-orange-100 rounded-lg flex items-center justify-center mb-6 text-orange-600">
                <TrendingUp className="h-6 w-6" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">Grow</h3>
              <p className="text-slate-600 leading-relaxed">
                Skill marketplace connecting students with campus opportunities
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Preview Section */}
      <section className="py-20 bg-slate-900 text-white overflow-hidden relative">
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 brightness-100 contrast-150"></div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="flex flex-col lg:flex-row items-center gap-12">
            <div className="flex-1 text-center lg:text-left">
              <h2 className="text-3xl font-bold sm:text-4xl mb-6 text-white">Experience the CampusOS Dashboard</h2>
              <p className="text-lg text-slate-400 mb-8 max-w-lg mx-auto lg:mx-0">
                Once admitted, your dashboard becomes your central hub for campus life. Manage clubs, track skills, and stay on top of events.
              </p>
              <Link 
                href="/dashboard"
                className="inline-flex items-center text-blue-400 font-semibold hover:text-blue-300 transition-colors text-lg group"
              >
                Preview Dashboard 
                <ChevronRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
            
            <div className="flex-1 w-full relative">
              <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-2xl blur-3xl opacity-30 animate-pulse-slow"></div>
              <div className="relative bg-slate-800 rounded-2xl border border-slate-700 shadow-2xl overflow-hidden flex flex-col h-80 transform rotate-1 hover:rotate-0 transition-transform duration-500">
                <div className="bg-slate-900 border-b border-slate-700 p-4 flex items-center gap-2">
                  <div className="h-3 w-3 rounded-full bg-red-500"></div>
                  <div className="h-3 w-3 rounded-full bg-yellow-500"></div>
                  <div className="h-3 w-3 rounded-full bg-green-500"></div>
                  <div className="ml-4 h-6 w-48 bg-slate-800 rounded flex-1"></div>
                </div>
                <div className="p-6 flex-1 flex flex-col gap-4">
                  <div className="flex justify-between items-end mb-4">
                    <div>
                      <div className="h-4 w-32 bg-slate-700 rounded mb-2"></div>
                      <div className="h-8 w-48 bg-slate-700 rounded"></div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="h-24 bg-slate-700/50 rounded-xl border border-slate-600"></div>
                    <div className="h-24 bg-slate-700/50 rounded-xl border border-slate-600"></div>
                  </div>
                  <div className="h-full bg-slate-700/50 rounded-xl border border-slate-600 mt-2"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
