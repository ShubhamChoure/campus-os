'use client';

import { useState } from 'react';
import { ShoppingBag, Users, Plus, CheckCircle2, Tag, Trash2, X } from 'lucide-react';
import {
  useCampusOps,
  addMarketplaceItem,
  deleteMarketplaceItem,
  toggleMarketplaceReserved,
  addHackathonTeam,
  deleteHackathonTeam,
  toggleJoinHackathonTeam,
  type MarketplaceItem,
} from '@/lib/campus-store';
import { useWorkspace } from '@/lib/db';
import { useActiveRole } from '@/lib/role-store';
import { canManageWorkflows } from '@/lib/roles';

type HubTab = 'marketplace' | 'hackathons';

export default function MarketplaceAndCollaborationPage() {
  const ops = useCampusOps();
  const workspace = useWorkspace();
  const { role } = useActiveRole();
  const isStaff = canManageWorkflows(role);
  const [tab, setTab] = useState<HubTab>('marketplace');
  const [categoryFilter, setCategoryFilter] = useState<'All' | MarketplaceItem['category']>('All');
  const [hubNotice, setHubNotice] = useState<{ type: 'ok' | 'warn'; text: string } | null>(null);

  // Post Listing Form
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<MarketplaceItem['category']>('Textbooks');
  const [price, setPrice] = useState('400');
  const [condition, setCondition] = useState<MarketplaceItem['condition']>('Like New');

  // Create Hackathon Team Form
  const [event, setEvent] = useState('');
  const [projectIdea, setProjectIdea] = useState('');
  const [neededRoles, setNeededRoles] = useState('');
  const [maxMembers, setMaxMembers] = useState('4');

  const filteredItems =
    categoryFilter === 'All'
      ? ops.marketplaceItems
      : ops.marketplaceItems.filter((item) => item.category === categoryFilter);

  const handleAddListing = (e: React.FormEvent) => {
    e.preventDefault();
    const numericPrice = Number(price);
    if (!title.trim() || Number.isNaN(numericPrice) || numericPrice < 0) return;
    addMarketplaceItem({
      title: title.trim(),
      category,
      price: numericPrice,
      condition,
      seller: `${workspace.profile.name} (${workspace.profile.year})`,
    });
    setTitle('');
    setPrice('400');
  };

  const handleAddTeam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!event.trim() || !projectIdea.trim()) return;
    addHackathonTeam({
      event: event.trim(),
      projectIdea: projectIdea.trim(),
      neededRoles: neededRoles.trim() || 'Full-Stack / AI',
      membersCount: 1,
      maxMembers: Math.max(2, Math.min(8, Number(maxMembers) || 4)),
      lead: workspace.profile.name,
    });
    setEvent('');
    setProjectIdea('');
    setNeededRoles('');
  };

  return (
    <div className="flex-1 px-4 py-8 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 pb-6">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
              Peer-to-Peer Campus Exchange
            </p>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 mt-1">
              Campus Marketplace &amp; Collaboration
            </h1>
            <p className="text-slate-600 mt-1 text-sm">
              Buy or exchange verified textbooks, lab kits, and notes, or recruit teammates for national hackathons.
            </p>
          </div>

          <div className="inline-flex flex-nowrap shrink-0 max-w-full overflow-x-auto rounded-lg border border-slate-200 bg-white p-1 self-start lg:self-end">
            <button
              type="button"
              onClick={() => setTab('marketplace')}
              className={`px-3.5 py-2 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
                tab === 'marketplace' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Campus Marketplace ({ops.marketplaceItems.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('hackathons')}
              className={`px-3.5 py-2 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
                tab === 'hackathons' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Hackathon Teams ({ops.hackathonTeams.length})
            </button>
          </div>
        </header>

        {hubNotice && (
          <div
            className={`rounded-xl border px-4 py-3 text-xs font-medium flex items-center justify-between gap-2 ${
              hubNotice.type === 'ok'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-amber-50 border-amber-200 text-amber-900'
            }`}
          >
            <span>{hubNotice.text}</span>
            <button
              type="button"
              onClick={() => setHubNotice(null)}
              aria-label="Dismiss marketplace notice"
              className="opacity-70 hover:opacity-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {tab === 'marketplace' ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
              <div className="flex flex-wrap gap-2">
                {(['All', 'Textbooks', 'Lab Kits', 'Electronics', 'Notes'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      categoryFilter === cat
                        ? 'bg-blue-600 text-white'
                        : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {filteredItems.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
                  No listings found in <strong>{categoryFilter}</strong> yet. Post the first item on the right!
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {filteredItems.map((item) => {
                    const isSeller = item.seller
                      .toLowerCase()
                      .includes(workspace.profile.name.trim().toLowerCase());
                    const canDelete = isSeller || isStaff;
                    return (
                      <div
                        key={item.id}
                        className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
                      >
                        <div>
                          <div className="flex items-center justify-between text-xs text-slate-500">
                            <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                              <Tag className="h-3.5 w-3.5 text-blue-600" /> {item.category}
                            </span>
                            <span>{item.condition}</span>
                          </div>
                          <h3 className="font-bold text-slate-900 text-sm mt-2">{item.title}</h3>
                          <p className="text-xs text-slate-500 mt-1">
                            Seller: {item.seller}
                            {item.reserved && item.reservedBy ? ` · Held by ${item.reservedBy}` : ''}
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
                          <span className="font-mono font-bold text-base text-slate-900 tabular-nums">
                            ₹{item.price.toLocaleString('en-IN')}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                const res = toggleMarketplaceReserved(
                                  item.id,
                                  workspace.profile.name,
                                  isStaff
                                );
                                if (!res.ok) {
                                  setHubNotice({
                                    type: 'warn',
                                    text: res.reason ?? 'Action not permitted for this listing.',
                                  });
                                } else {
                                  setHubNotice(null);
                                }
                              }}
                              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                                item.reserved
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                                  : isSeller && !isStaff
                                    ? 'bg-slate-100 text-slate-500 border border-slate-200'
                                    : 'bg-slate-900 text-white hover:bg-slate-800'
                              }`}
                            >
                              {item.reserved
                                ? 'Reserved (Release)'
                                : isSeller && !isStaff
                                  ? 'Your Listing'
                                  : 'Reserve Item'}
                            </button>
                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => {
                                  deleteMarketplaceItem(item.id);
                                  setHubNotice({
                                    type: 'ok',
                                    text: `Removed listing "${item.title}".`,
                                  });
                                }}
                                aria-label={`Delete listing ${item.title}`}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Post Listing Form */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 self-start">
              <div className="flex items-center gap-2 mb-4">
                <ShoppingBag className="h-5 w-5 text-blue-600" />
                <h2 className="text-base font-bold text-slate-900">Post Campus Listing</h2>
              </div>
              <form onSubmit={handleAddListing} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Item Title</label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Raspberry Pi 4 Model B Kit"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value as MarketplaceItem['category'])}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="Textbooks">Textbooks</option>
                      <option value="Lab Kits">Lab Kits</option>
                      <option value="Electronics">Electronics</option>
                      <option value="Notes">Notes</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Condition</label>
                    <select
                      value={condition}
                      onChange={(e) => setCondition(e.target.value as MarketplaceItem['condition'])}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="Like New">Like New</option>
                      <option value="Good">Good</option>
                      <option value="Used">Used</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Price (₹)</label>
                  <input
                    type="number"
                    required
                    min={0}
                    step={50}
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2.5 text-sm font-medium text-white transition-colors"
                >
                  <Plus className="h-4 w-4" /> Publish Listing
                </button>
              </form>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
              {ops.hackathonTeams.map((team) => {
                const isFull = !team.joined && team.membersCount >= team.maxMembers;
                const isLead = team.lead.toLowerCase() === workspace.profile.name.trim().toLowerCase();
                const isSoleMember = team.joined && team.membersCount <= 1;
                return (
                  <div
                    key={team.id}
                    className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className="font-semibold text-blue-700">{team.event}</span>
                        <span>·</span>
                        <span>Lead: {team.lead}</span>
                      </div>
                      <h3 className="font-bold text-slate-900 text-base">{team.projectIdea}</h3>
                      <p className="text-xs text-slate-600">Looking for: {team.neededRoles}</p>
                      <p className="text-xs font-mono text-slate-500 tabular-nums">
                        Squad Size: {team.membersCount}/{team.maxMembers} members
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {isSoleMember ? (
                        <button
                          type="button"
                          onClick={() => {
                            deleteHackathonTeam(team.id);
                            setHubNotice({
                              type: 'ok',
                              text: `Disbanded squad "${team.event}".`,
                            });
                          }}
                          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 transition-colors"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Disband Squad
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={isFull}
                          onClick={() => {
                            const res = toggleJoinHackathonTeam(team.id);
                            if (!res.ok) {
                              setHubNotice({
                                type: 'warn',
                                text: res.reason ?? 'Could not update squad membership.',
                              });
                            } else {
                              setHubNotice(null);
                            }
                          }}
                          className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
                            team.joined
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                              : isFull
                                ? 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                                : 'bg-blue-600 text-white hover:bg-blue-700'
                          }`}
                        >
                          {team.joined ? (
                            <>
                              <CheckCircle2 className="h-4 w-4" /> Joined (Leave)
                            </>
                          ) : isFull ? (
                            'Team Full'
                          ) : (
                            'Join Team'
                          )}
                        </button>
                      )}
                      {(isLead || isStaff) && !isSoleMember && (
                        <button
                          type="button"
                          onClick={() => {
                            deleteHackathonTeam(team.id);
                            setHubNotice({ type: 'ok', text: `Disbanded squad "${team.event}".` });
                          }}
                          aria-label={`Disband ${team.event}`}
                          className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 self-start">
              <div className="flex items-center gap-2 mb-4">
                <Users className="h-5 w-5 text-blue-600" />
                <h2 className="text-base font-bold text-slate-900">Create Hackathon Team</h2>
              </div>
              <form onSubmit={handleAddTeam} className="space-y-3.5">
                <input
                  type="text"
                  required
                  value={event}
                  onChange={(e) => setEvent(e.target.value)}
                  placeholder="Hackathon Name (e.g. SIH 2026)"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <textarea
                  rows={2}
                  required
                  value={projectIdea}
                  onChange={(e) => setProjectIdea(e.target.value)}
                  placeholder="Problem Statement / Idea"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <input
                  type="text"
                  value={neededRoles}
                  onChange={(e) => setNeededRoles(e.target.value)}
                  placeholder="Needed Roles (e.g. ML, UI/UX, Hardware)"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Max Squad Size</label>
                  <input
                    type="number"
                    min={2}
                    max={8}
                    value={maxMembers}
                    onChange={(e) => setMaxMembers(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 px-4 py-2.5 text-sm font-medium text-white transition-colors"
                >
                  <Plus className="h-4 w-4" /> Launch Team
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
