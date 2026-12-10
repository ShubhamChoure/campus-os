'use client';

import { useState } from 'react';
import { Bell, CheckCheck, Send, Radio } from 'lucide-react';
import {
  useCampusOps,
  markNotificationRead,
  markAllNotificationsRead,
  broadcastNotification,
  toggleNotificationChannelPref,
  filterNotificationsForRole,
  type CampusNotification,
} from '@/lib/campus-store';
import { saveLocalProfile } from '@/lib/db';
import { ROLE_META, canBroadcastCirculars } from '@/lib/roles';
import { useActiveRole } from '@/lib/role-store';

const CHANNELS = ['In-App', 'Email', 'SMS', 'WhatsApp', 'Push'] as const;

export default function NotificationsAndCommsPage() {
  const ops = useCampusOps();
  const { role } = useActiveRole();
  const canBroadcast = canBroadcastCirculars(role);
  const [categoryFilter, setCategoryFilter] = useState<'All' | CampusNotification['category']>('All');

  // Omnichannel Broadcast Composer
  const [category, setCategory] = useState<CampusNotification['category']>('Academic');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [selectedChannels, setSelectedChannels] = useState<string[]>(['In-App', 'Email', 'WhatsApp']);

  const roleNotifications = filterNotificationsForRole(ops.notifications, role);
  const unreadCount = roleNotifications.filter((n) => !n.read).length;
  const visible =
    categoryFilter === 'All'
      ? roleNotifications
      : roleNotifications.filter((n) => n.category === categoryFilter);

  const toggleChannel = (ch: string) => {
    setSelectedChannels((prev) =>
      prev.includes(ch) ? (prev.length > 1 ? prev.filter((c) => c !== ch) : prev) : [...prev, ch]
    );
  };

  const handleBroadcast = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    broadcastNotification({
      category,
      title: title.trim(),
      body: body.trim(),
      channels: selectedChannels,
    });
    setTitle('');
    setBody('');
  };

  return (
    <div className="flex-1 px-4 py-8 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
              Omnichannel Alerts &amp; Broadcasts
            </p>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 mt-1">
              Notifications &amp; Communication Center
            </h1>
            <p className="text-slate-600 mt-1 text-sm">
              Track academic, placement, approval, and safety alerts across In-App, Email, SMS, WhatsApp, and Push channels.
            </p>
          </div>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={() => markAllNotificationsRead()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 self-start sm:self-auto"
            >
              <CheckCheck className="h-4 w-4 text-blue-600" /> Mark All Read ({unreadCount})
            </button>
          )}
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Feed */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex flex-wrap gap-2">
              {(['All', 'Academic', 'Approvals', 'Placements', 'Events', 'Safety'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    categoryFilter === cat
                      ? 'bg-slate-900 text-white'
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200 overflow-hidden">
              {visible.map((n) => (
                <div
                  key={n.id}
                  className={`p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4 ${
                    n.read ? 'bg-white' : 'bg-blue-50/40'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold text-blue-700">{n.category}</span>
                      <span className="text-slate-300">·</span>
                      <span className="font-mono text-slate-500">{n.createdAt}</span>
                      <span className="text-slate-300">·</span>
                      <span className="text-slate-500">Via {n.channels.join(', ')}</span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900">{n.title}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">{n.body}</p>
                  </div>
                  {!n.read && (
                    <button
                      type="button"
                      onClick={() => markNotificationRead(n.id)}
                      className="text-xs font-semibold text-blue-600 hover:underline shrink-0 self-start"
                    >
                      Mark read
                    </button>
                  )}
                </div>
              ))}
              {visible.length === 0 && (
                <div className="p-8 text-center text-sm text-slate-500 flex flex-col items-center gap-2">
                  <Bell className="h-5 w-5 text-slate-400" />
                  No notifications in this category.
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Broadcast Composer (Admins) or Delivery Status (Student / Guardian / Aspirant) */}
          {canBroadcast ? (
            <div className="bg-white border border-slate-200 rounded-xl p-5 self-start">
              <div className="flex items-center gap-2 mb-1">
                <Radio className="h-5 w-5 text-blue-600" />
                <h2 className="text-base font-bold text-slate-900">Omnichannel Broadcast</h2>
              </div>
              <p className="text-xs text-slate-600 mb-4">
                Dispatch an institutional notice across selected student &amp; guardian delivery channels.
              </p>
              <form onSubmit={handleBroadcast} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as CampusNotification['category'])}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="Academic">Academic</option>
                  <option value="Approvals">Approvals</option>
                  <option value="Placements">Placements</option>
                  <option value="Events">Events</option>
                  <option value="Safety">Safety / Emergency</option>
                </select>
              </div>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Circular / Alert Headline"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <textarea
                rows={3}
                required
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Write announcement details, deadlines, or instructions..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <div>
                <p className="text-xs font-semibold text-slate-700 mb-1.5">Delivery Channels</p>
                <div className="flex flex-wrap gap-2">
                  {CHANNELS.map((ch) => {
                    const active = selectedChannels.includes(ch);
                    return (
                      <button
                        key={ch}
                        type="button"
                        onClick={() => toggleChannel(ch)}
                        className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                          active
                            ? 'bg-blue-50 border-blue-300 text-blue-700'
                            : 'bg-white border-slate-200 text-slate-600'
                        }`}
                      >
                        {ch}
                      </button>
                    );
                  })}
                </div>
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2.5 text-sm font-medium text-white transition-colors"
              >
                <Send className="h-4 w-4" /> Send Broadcast
              </button>
            </form>
          </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl p-5 self-start space-y-4">
              <div className="flex items-center gap-2">
                <Bell className="h-5 w-5 text-blue-600" />
                <h2 className="text-base font-bold text-slate-900">Your Delivery Channels</h2>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Signed in as <span className="font-semibold text-slate-900">{ROLE_META[role].label}</span>. Choose which channels receive instant campus, academic, and safety alerts.
              </p>
              <div className="space-y-2">
                {CHANNELS.map((ch) => {
                  const active = (ops.notificationChannels ?? ['In-App', 'Email', 'WhatsApp']).includes(ch);
                  return (
                    <button
                      key={ch}
                      type="button"
                      onClick={() => {
                        toggleNotificationChannelPref(ch);
                        if (ch === 'Email') {
                          saveLocalProfile({ emailAlerts: !active });
                        }
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium border transition-colors ${
                        active
                          ? 'bg-blue-50/70 border-blue-200 text-blue-800'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <span>{ch} Alerts</span>
                      <span className={active ? 'font-semibold text-blue-700' : 'text-slate-400'}>
                        {active ? 'Enabled' : 'Muted'}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600">
                Institutional circular broadcasts are restricted to College Admin and Super Admin roles.
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
