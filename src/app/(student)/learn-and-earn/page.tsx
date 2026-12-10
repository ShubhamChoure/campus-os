'use client';

import { useState } from 'react';
import {
  opportunities as demoOpportunities,
  skills as demoSkills,
  type Opportunity,
  type Skill,
} from '@/lib/data';
import {
  addLocalOpportunity,
  addLocalSkill,
  getOpportunities,
  getSkills,
  removeLocalSkill,
  toggleCourseEnrolled,
  toggleOpportunityApplied,
  useQuery,
  useWorkspace,
} from '@/lib/db';
import { isSkillMatch } from '@/lib/helpers';
import {
  Award,
  BookOpen,
  Briefcase,
  Check,
  Clock,
  Code,
  ExternalLink,
  Plus,
  Search,
  Sparkles,
  User,
  X,
} from 'lucide-react';

const CAMPUS_COURSES = [
  { id: 'cr1', title: 'Full-Stack Next.js & TypeScript', provider: 'GDSC Campus Track', duration: '4 weeks' },
  { id: 'cr2', title: 'UI/UX Prototyping with Figma', provider: 'Design Guild', duration: '3 weeks' },
  { id: 'cr3', title: 'Applied Machine Learning Lab', provider: 'AI Club', duration: '6 weeks' },
];

const OPP_TYPES: Array<'All' | Opportunity['type']> = ['All', 'Freelance', 'Internship', 'Project', 'Workshop'];

function getDefaultDeadlineIso(): string {
  const d = new Date();
  d.setDate(d.getDate() + 30);
  return d.toISOString().slice(0, 10);
}

export default function LearnEarnPage() {
  const workspace = useWorkspace();
  const { data: skills, setData: setSkills } = useQuery(getSkills, demoSkills);
  const { data: opportunities, setData: setOpportunities } = useQuery(getOpportunities, demoOpportunities);

  const [addingSkill, setAddingSkill] = useState(false);
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillLevel, setNewSkillLevel] = useState<Skill['level']>('Beginner');
  const [newSkillCategory, setNewSkillCategory] = useState('Frontend');
  const [skillError, setSkillError] = useState<string | null>(null);

  const [postingGig, setPostingGig] = useState(false);
  const [gigTitle, setGigTitle] = useState('');
  const [gigDesc, setGigDesc] = useState('');
  const [gigSkill, setGigSkill] = useState('');
  const [gigReward, setGigReward] = useState('');
  const [gigPostedBy, setGigPostedBy] = useState('');
  const [gigDeadline, setGigDeadline] = useState(() => getDefaultDeadlineIso());
  const [gigType, setGigType] = useState<Opportunity['type']>('Freelance');

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'All' | Opportunity['type']>('All');
  const [matchingOnly, setMatchingOnly] = useState(false);

  const appliedSet = new Set(workspace.appliedOpportunityIds);
  const enrolledSet = new Set(workspace.enrolledCourseIds);

  const handleAddSkill = (e: React.FormEvent) => {
    e.preventDefault();
    setSkillError(null);
    const trimmed = newSkillName.trim();
    if (!trimmed) return;
    if (skills.some((s) => s.name.trim().toLowerCase() === trimmed.toLowerCase())) {
      setSkillError(`"${trimmed}" is already in your skill list.`);
      return;
    }
    const created = addLocalSkill({
      name: trimmed,
      level: newSkillLevel,
      category: newSkillCategory.trim() || 'General',
    });
    setSkills([...skills, created]);
    setNewSkillName('');
    setNewSkillLevel('Beginner');
    setAddingSkill(false);
  };

  const handleRemoveSkill = (skillId: string) => {
    removeLocalSkill(skillId);
    setSkills(skills.filter((s) => s.id !== skillId));
  };

  const handlePostOpportunity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!gigTitle.trim() || !gigDesc.trim() || !gigSkill.trim() || !gigReward.trim()) return;
    const created = addLocalOpportunity({
      title: gigTitle.trim(),
      description: gigDesc.trim(),
      skillRequired: gigSkill.trim(),
      reward: gigReward.trim(),
      postedBy: gigPostedBy.trim() || workspace.profile.name,
      deadline: gigDeadline || getDefaultDeadlineIso(),
      type: gigType,
    });
    setOpportunities([created, ...opportunities]);
    setGigTitle('');
    setGigDesc('');
    setGigSkill('');
    setGigReward('');
    setGigPostedBy('');
    setPostingGig(false);
  };

  const query = search.trim().toLowerCase();
  const filteredOpportunities = opportunities.filter((opp) => {
    if (typeFilter !== 'All' && opp.type !== typeFilter) return false;
    if (matchingOnly && !isSkillMatch(opp, skills)) return false;
    if (query) {
      const hay = `${opp.title} ${opp.description} ${opp.skillRequired} ${opp.postedBy} ${opp.type}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  const matchingCount = opportunities.filter((opp) => isSkillMatch(opp, skills)).length;

  const getLevelClass = (level: Skill['level']) => {
    if (level === 'Advanced') return 'text-emerald-700';
    if (level === 'Intermediate') return 'text-blue-700';
    return 'text-slate-500';
  };

  return (
    <div className="flex-1">
      <div className="px-4 py-8 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto space-y-8">
          <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-6">
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-slate-900 flex items-center gap-3">
                <Briefcase className="w-7 h-7 text-blue-600" /> Learn & Earn
              </h1>
              <p className="text-sm text-slate-500 mt-1.5">
                Build verified skills, match with campus projects, and post student gigs.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPostingGig((prev) => !prev)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition-colors self-start sm:self-auto"
            >
              {postingGig ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              {postingGig ? 'Cancel' : 'Post Opportunity'}
            </button>
          </header>

          {postingGig && (
            <form
              onSubmit={handlePostOpportunity}
              className="bg-white p-6 rounded-xl border border-slate-200 space-y-4"
            >
              <h2 className="text-lg font-bold text-slate-900">Post a Campus Opportunity</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="gig-title" className="block text-xs font-medium text-slate-600 mb-1">
                    Role / Project Title
                  </label>
                  <input
                    id="gig-title"
                    type="text"
                    required
                    value={gigTitle}
                    onChange={(e) => setGigTitle(e.target.value)}
                    placeholder="e.g. Next.js Developer for Fest Portal"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label htmlFor="gig-skill" className="block text-xs font-medium text-slate-600 mb-1">
                    Required Skill
                  </label>
                  <input
                    id="gig-skill"
                    type="text"
                    required
                    value={gigSkill}
                    onChange={(e) => setGigSkill(e.target.value)}
                    placeholder="e.g. React.js / TypeScript"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label htmlFor="gig-reward" className="block text-xs font-medium text-slate-600 mb-1">
                    Reward / Stipend
                  </label>
                  <input
                    id="gig-reward"
                    type="text"
                    required
                    value={gigReward}
                    onChange={(e) => setGigReward(e.target.value)}
                    placeholder="e.g. ₹4,000"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="gig-type" className="block text-xs font-medium text-slate-600 mb-1">
                      Type
                    </label>
                    <select
                      id="gig-type"
                      value={gigType}
                      onChange={(e) => setGigType(e.target.value as Opportunity['type'])}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="Freelance">Freelance</option>
                      <option value="Internship">Internship</option>
                      <option value="Project">Project</option>
                      <option value="Workshop">Workshop</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="gig-deadline" className="block text-xs font-medium text-slate-600 mb-1">
                      Deadline
                    </label>
                    <input
                      id="gig-deadline"
                      type="date"
                      value={gigDeadline}
                      onChange={(e) => setGigDeadline(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
                <div className="md:col-span-2">
                  <label htmlFor="gig-desc" className="block text-xs font-medium text-slate-600 mb-1">
                    Description
                  </label>
                  <textarea
                    id="gig-desc"
                    required
                    value={gigDesc}
                    onChange={(e) => setGigDesc(e.target.value)}
                    placeholder="Scope, deliverables, and timeline..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm h-20 resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label htmlFor="gig-posted-by" className="block text-xs font-medium text-slate-600 mb-1">
                    Posted By (Club / Org)
                  </label>
                  <input
                    id="gig-posted-by"
                    type="text"
                    value={gigPostedBy}
                    onChange={(e) => setGigPostedBy(e.target.value)}
                    placeholder={workspace.profile.name}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setPostingGig(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700"
                >
                  Publish Opportunity
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left: My Skills + Courses */}
            <div className="lg:col-span-1 space-y-6">
              <section className="bg-white p-6 rounded-xl border border-slate-200">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                    <Code className="w-5 h-5 text-slate-600" /> My Skills
                  </h2>
                  <button
                    type="button"
                    onClick={() => setAddingSkill((prev) => !prev)}
                    aria-label={addingSkill ? 'Cancel adding skill' : 'Add skill'}
                    className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                  >
                    {addingSkill ? <X className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
                  </button>
                </div>

                {addingSkill && (
                  <form onSubmit={handleAddSkill} className="mb-4 pb-4 border-b border-slate-200 space-y-3">
                    <input
                      type="text"
                      required
                      value={newSkillName}
                      onChange={(e) => setNewSkillName(e.target.value)}
                      placeholder="Skill name (e.g. TypeScript)"
                      aria-label="Skill name"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={newSkillLevel}
                        onChange={(e) => setNewSkillLevel(e.target.value as Skill['level'])}
                        aria-label="Skill level"
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="Beginner">Beginner</option>
                        <option value="Intermediate">Intermediate</option>
                        <option value="Advanced">Advanced</option>
                      </select>
                      <input
                        type="text"
                        value={newSkillCategory}
                        onChange={(e) => setNewSkillCategory(e.target.value)}
                        placeholder="Category"
                        aria-label="Skill category"
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    {skillError && (
                      <p className="text-xs font-medium text-rose-600">{skillError}</p>
                    )}
                    <button
                      type="submit"
                      className="w-full px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700"
                    >
                      Save Skill
                    </button>
                  </form>
                )}

                <div className="divide-y divide-slate-100">
                  {skills.map((skill) => (
                    <div key={skill.id} className="py-2.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-800 truncate">{skill.name}</p>
                        <p className="text-xs text-slate-500">
                          {skill.category} ·{' '}
                          <span className={`font-medium ${getLevelClass(skill.level)}`}>{skill.level}</span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveSkill(skill.id)}
                        aria-label={`Remove ${skill.name}`}
                        className="p-1 text-slate-400 hover:text-red-600 rounded transition-colors shrink-0"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                  {skills.length === 0 && (
                    <p className="text-slate-500 text-sm text-center py-4">No skills added yet.</p>
                  )}
                </div>
              </section>

              <section className="bg-slate-900 rounded-xl p-6 text-white space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold flex items-center gap-2">
                      <Award className="w-5 h-5 text-blue-400" /> Campus Skill Tracks
                    </h3>
                    <p className="text-slate-300 text-xs mt-1">
                      Enroll in peer-led cohorts to qualify for higher-stipend gigs.
                    </p>
                  </div>
                  <span className="font-mono text-xs text-blue-300 shrink-0">
                    {enrolledSet.size}/{CAMPUS_COURSES.length} enrolled
                  </span>
                </div>
                <div className="space-y-3">
                  {CAMPUS_COURSES.map((course) => {
                    const enrolled = enrolledSet.has(course.id);
                    return (
                      <div
                        key={course.id}
                        className="border-t border-slate-800 pt-3 flex items-start justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold flex items-center gap-1.5">
                            <BookOpen className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                            <span className="truncate">{course.title}</span>
                          </p>
                          <p className="text-xs text-slate-400 mt-0.5">
                            {course.provider} · {course.duration}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleCourseEnrolled(course.id)}
                          aria-pressed={enrolled}
                          className={`shrink-0 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                            enrolled
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                              : 'bg-white text-slate-900 hover:bg-slate-100'
                          }`}
                        >
                          {enrolled ? 'Enrolled' : 'Enroll'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>

            {/* Right: Opportunities */}
            <div className="lg:col-span-2 space-y-5">
              <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900">
                  Available Opportunities (
                  <span className="font-mono tabular-nums">{filteredOpportunities.length}</span>)
                </h2>
                <button
                  type="button"
                  onClick={() => setMatchingOnly((prev) => !prev)}
                  aria-pressed={matchingOnly}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors self-start sm:self-auto ${
                    matchingOnly
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" /> Matching My Skills (
                  <span className="font-mono tabular-nums">{matchingCount}</span>)
                </button>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search roles, skills, or clubs..."
                    aria-label="Search opportunities"
                    className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {OPP_TYPES.map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setTypeFilter(type)}
                      className={`px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                        typeFilter === type
                          ? 'bg-slate-900 text-white'
                          : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-4">
                {filteredOpportunities.map((opp) => {
                  const applied = appliedSet.has(opp.id);
                  const matched = isSkillMatch(opp, skills);
                  return (
                    <article
                      key={opp.id}
                      className="bg-white p-6 rounded-xl border border-slate-200 hover:border-slate-300 transition-colors"
                    >
                      <div className="flex flex-wrap justify-between items-start gap-2 mb-2">
                        <div>
                          <h3 className="text-lg font-bold text-slate-900">{opp.title}</h3>
                          <p className="text-xs text-slate-500 mt-0.5">
                            <span className="font-medium text-slate-700">{opp.type}</span>
                            {matched && (
                              <>
                                {' '}
                                · <span className="font-semibold text-emerald-700">Matches your skills</span>
                              </>
                            )}
                          </p>
                        </div>
                        <span className="text-sm font-bold font-mono tabular-nums text-emerald-700">
                          {opp.reward}
                        </span>
                      </div>

                      <p className="text-slate-600 text-sm mb-5">{opp.description}</p>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5 text-xs border-t border-slate-100 pt-4">
                        <div>
                          <p className="text-slate-400 uppercase tracking-wider mb-1">Required Skill</p>
                          <p className="font-medium text-slate-800">{opp.skillRequired}</p>
                        </div>
                        <div>
                          <p className="text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-1">
                            <User className="w-3 h-3" /> Posted By
                          </p>
                          <p className="font-medium text-slate-800">{opp.postedBy}</p>
                        </div>
                        <div>
                          <p className="text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-1">
                            <Clock className="w-3 h-3" /> Deadline
                          </p>
                          <p className="font-medium font-mono tabular-nums text-slate-800">{opp.deadline}</p>
                        </div>
                      </div>

                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => toggleOpportunityApplied(opp.id, opp.title)}
                          aria-pressed={applied}
                          className={`px-5 py-2 rounded-lg text-sm font-medium inline-flex items-center gap-2 transition-colors ${
                            applied
                              ? 'bg-emerald-50 border border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                              : 'bg-blue-600 hover:bg-blue-700 text-white'
                          }`}
                        >
                          {applied ? (
                            <>
                              Applied <Check className="w-4 h-4" />
                            </>
                          ) : (
                            <>
                              Apply Now <ExternalLink className="w-4 h-4" />
                            </>
                          )}
                        </button>
                      </div>
                    </article>
                  );
                })}

                {filteredOpportunities.length === 0 && (
                  <div className="text-center py-12 bg-white rounded-xl border border-slate-200 text-sm text-slate-500">
                    No opportunities match your filters.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
