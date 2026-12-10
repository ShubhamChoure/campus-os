'use client';

import { useState } from 'react';
import {
  Users,
  Cpu,
  HeartPulse,
  ShieldAlert,
  Bus,
  BookOpen,
  Zap,
  PhoneCall,
  Plus,
  CheckCircle2,
  Search,
  Lock,
  X,
} from 'lucide-react';
import {
  useCampusOps,
  ALUMNI_DIRECTORY,
  requestMentorship,
  updateMentorshipRequestStatus,
  addServiceBooking,
  cancelServiceBooking,
  submitSafetyTicket,
  updateSafetyTicketStatus,
  logWellnessCheckin,
  type ServiceBooking,
  type SafetySupportTicket,
  type WellnessEntry,
} from '@/lib/campus-store';
import { useWorkspace } from '@/lib/db';
import { useActiveRole } from '@/lib/role-store';
import { canManageWorkflows } from '@/lib/roles';

type ServicesTab = 'alumni' | 'smartcampus' | 'welfare';

export default function CampusServicesAndWelfarePage() {
  const ops = useCampusOps();
  const workspace = useWorkspace();
  const { role } = useActiveRole();
  const isStaff = canManageWorkflows(role);
  const [tab, setTab] = useState<ServicesTab>('alumni');

  // Alumni Search & Mentorship request
  const [mentorSearch, setMentorSearch] = useState('');
  const [selectedMentorId, setSelectedMentorId] = useState(ALUMNI_DIRECTORY[0].id);
  const [mentorTopic, setMentorTopic] = useState('');

  // Smart Campus Service Booking
  const [svcCategory, setSvcCategory] = useState<ServiceBooking['category']>('Library');
  const [svcName, setSvcName] = useState('');
  const [svcSlot, setSvcSlot] = useState('Tomorrow · 3:00 PM – 5:00 PM');
  const [svcDetails, setSvcDetails] = useState('');
  const [bookingFeedback, setBookingFeedback] = useState<{ type: 'ok' | 'warn'; text: string } | null>(null);

  // Welfare & Safety
  const [mood, setMood] = useState<WellnessEntry['mood']>('Focused');
  const [sleepHours, setSleepHours] = useState('7.5');
  const [wellnessNote, setWellnessNote] = useState('');

  const [ticketType, setTicketType] = useState<SafetySupportTicket['type']>('Counseling');
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketDetails, setTicketDetails] = useState('');
  const [anonymous, setAnonymous] = useState(true);

  const TOTAL_LIBRARY_SEATS = 220;
  const BASE_OCCUPIED_SEATS = 141;
  const activeLibraryBookings = ops.serviceBookings.filter((b) => b.category === 'Library').length;
  const occupiedLibrarySeats = Math.min(TOTAL_LIBRARY_SEATS, BASE_OCCUPIED_SEATS + activeLibraryBookings);
  const openLibrarySeats = Math.max(0, TOTAL_LIBRARY_SEATS - occupiedLibrarySeats);

  const filteredMentors = ALUMNI_DIRECTORY.filter((m) => {
    const q = mentorSearch.trim().toLowerCase();
    if (!q) return true;
    return `${m.name} ${m.company} ${m.branch} ${m.expertise}`.toLowerCase().includes(q);
  });

  const handleRequestMentorship = (e: React.FormEvent) => {
    e.preventDefault();
    const mentor = ALUMNI_DIRECTORY.find((m) => m.id === selectedMentorId);
    if (!mentor || !mentorTopic.trim()) return;
    requestMentorship({
      mentorId: mentor.id,
      mentorName: mentor.name,
      topic: mentorTopic.trim(),
      slot: mentor.availability,
    });
    setMentorTopic('');
  };

  const handleBookService = (e: React.FormEvent) => {
    e.preventDefault();
    if (!svcName.trim()) return;
    const res = addServiceBooking({
      category: svcCategory,
      service: svcName.trim(),
      slot: svcSlot.trim() || 'Today · 5:00 PM',
      details: svcDetails.trim() || 'Reserved via Smart Campus portal',
    });
    if (!res.added) {
      setBookingFeedback({ type: 'warn', text: res.reason ?? 'This slot is already reserved.' });
      return;
    }
    setBookingFeedback({ type: 'ok', text: `Confirmed booking for ${svcName.trim()}.` });
    setSvcName('');
    setSvcDetails('');
  };

  const handleQuickSeatReserve = () => {
    if (openLibrarySeats <= 0) {
      setBookingFeedback({ type: 'warn', text: 'All library desks are currently occupied.' });
      return;
    }
    const res = addServiceBooking({
      category: 'Library',
      service: 'Smart Library Reading Desk #B-18 (Sensor Verified)',
      slot: 'Today · Next 2 Hours',
      details: 'One-click IoT occupancy desk hold',
    });
    if (!res.added) {
      setBookingFeedback({
        type: 'warn',
        text: res.reason ?? 'Reading Desk #B-18 is already reserved for this time slot.',
      });
      return;
    }
    setBookingFeedback({
      type: 'ok',
      text: 'Reading Desk #B-18 reserved! Live open seat count updated.',
    });
  };

  const handleLogWellness = (e: React.FormEvent) => {
    e.preventDefault();
    const hours = Number(sleepHours);
    if (Number.isNaN(hours) || hours < 0 || hours > 24) return;
    logWellnessCheckin({
      mood,
      sleepHours: hours,
      note: wellnessNote.trim() || 'Daily self check-in logged.',
    });
    setWellnessNote('');
  };

  const handleSafetySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketSubject.trim() || !ticketDetails.trim()) return;
    submitSafetyTicket({
      type: ticketType,
      subject: ticketSubject.trim(),
      details: ticketDetails.trim(),
      anonymous,
    });
    setTicketSubject('');
    setTicketDetails('');
  };

  return (
    <div className="flex-1 px-4 py-8 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
              Mentorship, Smart Infrastructure &amp; Welfare
            </p>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 mt-1">
              Campus Services, Alumni &amp; Safety
            </h1>
            <p className="text-slate-600 mt-1 text-sm">
              Connect with verified alumni mentors, book IoT-monitored labs &amp; library pods, and access confidential welfare support.
            </p>
          </div>

          <div className="inline-flex flex-wrap max-w-full rounded-lg border border-slate-200 bg-white p-1 self-start">
            {(
              [
                { id: 'alumni', label: 'Alumni & Mentorship' },
                { id: 'smartcampus', label: 'Smart Campus & Services' },
                { id: 'welfare', label: 'Health, Welfare & Safety' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`px-3.5 py-2 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
                  tab === item.id ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </header>

        {/* TAB 1: ALUMNI & MENTORSHIP */}
        {tab === 'alumni' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
              <div className="relative">
                <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  value={mentorSearch}
                  onChange={(e) => setMentorSearch(e.target.value)}
                  placeholder="Search alumni by company, branch, or expertise (e.g. Google, NVIDIA, MS)..."
                  className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {filteredMentors.map((mentor) => (
                  <div key={mentor.id} className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span>Batch of {mentor.batch}</span>
                        <span>{mentor.branch}</span>
                      </div>
                      <h3 className="font-bold text-slate-900 text-base mt-1">{mentor.name}</h3>
                      <p className="text-xs font-semibold text-blue-700">
                        {mentor.role} · {mentor.company}
                      </p>
                      <p className="text-xs text-slate-600 mt-2">{mentor.expertise}</p>
                    </div>
                    <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
                      <span className="font-mono text-slate-500">{mentor.availability}</span>
                      <button
                        type="button"
                        onClick={() => setSelectedMentorId(mentor.id)}
                        className="font-semibold text-blue-600 hover:text-blue-700"
                      >
                        Select Mentor
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* My Mentorship Requests */}
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
                  <h2 className="text-sm font-bold text-slate-900">Your Mentorship Sessions</h2>
                  <span className="text-xs font-mono text-slate-500">{ops.mentorshipRequests.length} booked</span>
                </div>
                <div className="divide-y divide-slate-200">
                  {ops.mentorshipRequests.map((req) => (
                    <div key={req.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{req.mentorName}</p>
                        <p className="text-xs text-slate-600">{req.topic}</p>
                        <p className="text-xs font-mono text-slate-500 mt-0.5">{req.slot}</p>
                      </div>
                      <div className="flex items-center gap-2 self-start sm:self-center">
                        <span
                          className={`text-xs font-semibold ${
                            req.status === 'Confirmed' ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          {req.status}
                        </span>
                        {isStaff && req.status !== 'Confirmed' && (
                          <button
                            type="button"
                            onClick={() => updateMentorshipRequestStatus(req.id, 'Confirmed')}
                            className="px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium"
                          >
                            Confirm
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Book 1:1 Session Form */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 self-start">
              <div className="flex items-center gap-2 mb-4">
                <Users className="h-5 w-5 text-blue-600" />
                <h2 className="text-base font-bold text-slate-900">Request 1:1 Mentorship</h2>
              </div>
              <form onSubmit={handleRequestMentorship} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Select Alumni Mentor</label>
                  <select
                    value={selectedMentorId}
                    onChange={(e) => setSelectedMentorId(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {ALUMNI_DIRECTORY.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.company})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Agenda / Topic</label>
                  <textarea
                    rows={3}
                    required
                    value={mentorTopic}
                    onChange={(e) => setMentorTopic(e.target.value)}
                    placeholder="e.g. Resume review for SDE-1 roles & backend system design prep"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2.5 text-sm font-medium text-white transition-colors"
                >
                  <Plus className="h-4 w-4" /> Book Mentorship Slot
                </button>
              </form>
            </div>
          </div>
        )}

        {/* TAB 2: SMART CAMPUS TECHNOLOGY & SERVICES */}
        {tab === 'smartcampus' && (
          <div className="space-y-6">
            {/* Smart Campus IoT Telemetry Strip */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500">Smart Library Seats</span>
                  <BookOpen className="h-4 w-4 text-blue-600" />
                </div>
                <p className="text-2xl font-bold font-mono tabular-nums text-slate-900">
                  {occupiedLibrarySeats} / {TOTAL_LIBRARY_SEATS}
                </p>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-emerald-700 font-medium">{openLibrarySeats} seats open</span>
                  <button
                    type="button"
                    onClick={handleQuickSeatReserve}
                    className="text-xs font-semibold text-blue-600 hover:underline"
                  >
                    Hold Desk
                  </button>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500">AI Lab GPU Cluster</span>
                  <Cpu className="h-4 w-4 text-blue-600" />
                </div>
                <p className="text-2xl font-bold font-mono tabular-nums text-slate-900">6 / 8 Free</p>
                <p className="text-xs text-slate-500">RTX 4090 nodes · 34% avg load</p>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500">Campus Shuttle GPS</span>
                  <Bus className="h-4 w-4 text-blue-600" />
                </div>
                <p className="text-2xl font-bold font-mono tabular-nums text-slate-900">6 min</p>
                <p className="text-xs text-slate-500">Route A · Main Gate to Hostel B</p>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500">Rooftop Solar Grid</span>
                  <Zap className="h-4 w-4 text-emerald-600" />
                </div>
                <p className="text-2xl font-bold font-mono tabular-nums text-emerald-700">64.2 kW</p>
                <p className="text-xs text-slate-500">41% of live campus power draw</p>
              </div>
            </section>

            {bookingFeedback && (
              <div
                className={`rounded-xl border px-4 py-3 text-xs font-medium flex items-center justify-between gap-2 ${
                  bookingFeedback.type === 'ok'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-amber-50 border-amber-200 text-amber-900'
                }`}
              >
                <span>{bookingFeedback.text}</span>
                <button
                  type="button"
                  onClick={() => setBookingFeedback(null)}
                  className="text-current opacity-70 hover:opacity-100"
                  aria-label="Dismiss booking notice"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                  <h2 className="text-base font-bold text-slate-900">Active Campus Resource Bookings</h2>
                  <span className="text-xs font-mono text-slate-500">{ops.serviceBookings.length} confirmed</span>
                </div>
                <div className="divide-y divide-slate-200">
                  {ops.serviceBookings.map((bk) => (
                    <div key={bk.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold text-blue-700">{bk.category}</p>
                        <h3 className="text-sm font-bold text-slate-900 mt-0.5">{bk.service}</h3>
                        <p className="text-xs text-slate-600 mt-0.5">{bk.details}</p>
                        <p className="text-xs font-mono text-slate-500 mt-1">{bk.slot}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="h-4 w-4" /> {bk.status}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            cancelServiceBooking(bk.id);
                            setBookingFeedback({
                              type: 'ok',
                              text: `Cancelled booking for ${bk.service}.`,
                            });
                          }}
                          className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 transition-colors"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ))}
                  {ops.serviceBookings.length === 0 && (
                    <p className="p-6 text-sm text-slate-500 text-center">No active bookings yet.</p>
                  )}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-5 self-start">
                <h2 className="text-base font-bold text-slate-900 mb-3">Book Campus Service</h2>
                <form onSubmit={handleBookService} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Facility Category</label>
                    <select
                      value={svcCategory}
                      onChange={(e) => setSvcCategory(e.target.value as ServiceBooking['category'])}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="Library">Library Pod / Study Room</option>
                      <option value="Lab">GPU / Hardware Lab</option>
                      <option value="Hostel">Hostel Maintenance</option>
                      <option value="Transit">Campus Shuttle Pass</option>
                      <option value="Canteen">Mess / Canteen Pre-Order</option>
                    </select>
                  </div>
                  <input
                    type="text"
                    required
                    value={svcName}
                    onChange={(e) => setSvcName(e.target.value)}
                    placeholder="Resource Name (e.g. Robotics Lab Bench #3)"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <input
                    type="text"
                    required
                    value={svcSlot}
                    onChange={(e) => setSvcSlot(e.target.value)}
                    placeholder="Time Slot"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <input
                    type="text"
                    value={svcDetails}
                    onChange={(e) => setSvcDetails(e.target.value)}
                    placeholder="Notes / Purpose"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    type="submit"
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 px-4 py-2.5 text-sm font-medium text-white transition-colors"
                  >
                    <Plus className="h-4 w-4" /> Confirm Booking
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: STUDENT SUPPORT, SAFETY & ADVANCED HEALTH/WELFARE */}
        {tab === 'welfare' && (
          <div className="space-y-6">
            {/* 24x7 Helplines */}
            <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                {
                  label: 'Maharashtra Emergency & Campus SOS',
                  phone: '112',
                  note: `${workspace.profile.college} Security & Patrol`,
                },
                {
                  label: 'UGC Anti-Ragging Helpline',
                  phone: '1800-180-5522',
                  note: 'Zero-tolerance 24x7 confidential desk',
                },
                {
                  label: 'Tele-MANAS Mental Health & Care',
                  phone: '14416',
                  note: 'National 24x7 confidential counseling line',
                },
              ].map((line) => (
                <div key={line.label} className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                    <PhoneCall className="h-3.5 w-3.5 text-rose-600" /> {line.label}
                  </div>
                  <p className="text-lg font-bold font-mono text-slate-900 mt-1">{line.phone}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{line.note}</p>
                </div>
              ))}
            </section>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Daily Wellness Check-in (Private to Student) */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
                <div className="flex items-center gap-2">
                  <HeartPulse className="h-5 w-5 text-emerald-600" />
                  <h2 className="text-base font-bold text-slate-900">Proactive Wellness Check-In</h2>
                </div>
                {isStaff ? (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 space-y-2">
                    <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                      <Lock className="h-4 w-4 text-blue-600" /> Private Student Wellness Journal
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Individual student mood and sleep check-ins are strictly private and hidden from faculty and administrative accounts. Only explicit support tickets filed via the Confidential Safety Desk appear for staff action.
                    </p>
                  </div>
                ) : (
                  <>
                    <form onSubmit={handleLogWellness} className="space-y-3.5">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">Current State</label>
                          <select
                            value={mood}
                            onChange={(e) => setMood(e.target.value as WellnessEntry['mood'])}
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                          >
                            <option value="Balanced">Balanced</option>
                            <option value="Focused">Focused</option>
                            <option value="Stressed">Stressed</option>
                            <option value="Exhausted">Exhausted</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">Sleep (Hours)</label>
                          <input
                            type="number"
                            step="0.5"
                            min="0"
                            max="16"
                            value={sleepHours}
                            onChange={(e) => setSleepHours(e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                      </div>
                      <input
                        type="text"
                        value={wellnessNote}
                        onChange={(e) => setWellnessNote(e.target.value)}
                        placeholder="Optional note (workload, exam prep, rest)..."
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                      <button
                        type="submit"
                        className="w-full rounded-lg bg-emerald-700 hover:bg-emerald-800 px-4 py-2 text-sm font-medium text-white transition-colors"
                      >
                        Log Daily Check-In
                      </button>
                    </form>

                    <div className="border-t border-slate-200 pt-4 space-y-2.5">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Recent Wellness Log</p>
                      {ops.wellnessLogs.slice(0, 4).map((w) => (
                        <div key={w.id} className="flex items-start justify-between gap-3 text-xs border-b border-slate-100 pb-2 last:border-0">
                          <div>
                            <span className="font-semibold text-slate-900">{w.mood}</span>
                            <span className="text-slate-500"> · {w.note}</span>
                          </div>
                          <span className="font-mono text-slate-500 shrink-0">{w.sleepHours}h · {w.date}</span>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>

              {/* Confidential Support / Medical / Anti-Ragging Ticket */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="h-5 w-5 text-rose-600" />
                  <h2 className="text-base font-bold text-slate-900">Confidential Support &amp; Safety Desk</h2>
                </div>
                <form onSubmit={handleSafetySubmit} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Request Type</label>
                    <select
                      value={ticketType}
                      onChange={(e) => setTicketType(e.target.value as SafetySupportTicket['type'])}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="Counseling">Mental Health / Counseling</option>
                      <option value="Medical">Campus Infirmary / Telehealth</option>
                      <option value="Anti-Ragging">Anti-Ragging Confidential Report</option>
                      <option value="Campus Safety SOS">Campus Safety Incident</option>
                    </select>
                  </div>
                  <input
                    type="text"
                    required
                    value={ticketSubject}
                    onChange={(e) => setTicketSubject(e.target.value)}
                    placeholder="Subject / Brief Summary"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <textarea
                    rows={3}
                    required
                    value={ticketDetails}
                    onChange={(e) => setTicketDetails(e.target.value)}
                    placeholder="Describe how the Welfare or Safety cell can assist you..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <label className="flex items-center gap-2 text-xs text-slate-700">
                    <input
                      type="checkbox"
                      checked={anonymous}
                      onChange={(e) => setAnonymous(e.target.checked)}
                      className="rounded border-slate-300"
                    />
                    Keep my identity confidential / anonymous
                  </label>
                  <button
                    type="submit"
                    className="w-full rounded-lg bg-slate-900 hover:bg-slate-800 px-4 py-2 text-sm font-medium text-white transition-colors"
                  >
                    Submit Confidential Ticket
                  </button>
                </form>

                <div className="border-t border-slate-200 pt-4 space-y-2.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Logged Tickets</p>
                  {ops.safetyTickets.map((t) => (
                    <div key={t.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs border-b border-slate-100 pb-2.5 last:border-0">
                      <div>
                        <p className="font-semibold text-slate-900">{t.subject}</p>
                        <p className="text-slate-500">{t.type} · {t.anonymous ? 'Anonymous' : 'Named'} · {t.createdAt}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`font-mono font-semibold ${
                            t.status === 'Resolved'
                              ? 'text-emerald-700'
                              : t.status === 'Scheduled'
                                ? 'text-blue-700'
                                : 'text-amber-700'
                          }`}
                        >
                          {t.status}
                        </span>
                        {isStaff && (
                          <select
                            aria-label={`Update status for ${t.subject}`}
                            value={t.status}
                            onChange={(e) =>
                              updateSafetyTicketStatus(t.id, e.target.value as SafetySupportTicket['status'])
                            }
                            className="rounded border border-slate-300 bg-white px-2 py-1 text-[11px] font-medium text-slate-700"
                          >
                            <option value="Open">Open</option>
                            <option value="Scheduled">Scheduled</option>
                            <option value="Resolved">Resolved</option>
                          </select>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
