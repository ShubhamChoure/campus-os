'use client';

import { Fragment, useEffect, useRef, useState } from 'react';
import { Sparkles, X, Send, Loader2, RotateCcw } from 'lucide-react';
import { useWorkspace } from '@/lib/db';
import { getInstitutionFeatureFlags, useCampusOps } from '@/lib/campus-store';
import { useActiveRole } from '@/lib/role-store';
import { ROLE_META, type UserRole } from '@/lib/roles';

type Message = { role: 'user' | 'assistant'; content: string };

const INITIAL_MESSAGE: Message = {
  role: 'assistant',
  content:
    "Hi! I'm Smart Nexus AI. Ask me about Maharashtra colleges, MHT-CET cutoffs, placements, attendance, documents, or campus workflows.",
};

const ROLE_SUGGESTIONS: Record<UserRole, string[]> = {
  prospective: [
    'Which Maharashtra colleges suit 95 percentile for CS in CAP?',
    'Compare COEP vs VJTI 4-year tuition ROI and placements',
    'How does TFWS / EWS reservation change CAP cutoffs?',
  ],
  student: [
    'How do I maintain a safe 75% attendance buffer across semesters?',
    'How should I plan DSA and Core CS prep for final-year drives?',
    'What are the steps to complete my 6-department No-Dues clearance?',
  ],
  guardian: [
    'How does the 75% university attendance rule affect exam eligibility?',
    'Explain MahaDBT EBC & TFWS tuition waivers for Maharashtra colleges',
    'How can I schedule a mentor review for my ward?',
  ],
  college_admin: [
    'How do departmental No-Dues clearances sync with the fee ledger?',
    'Summarize best practices for managing campus workflows and forms',
    'Compare SPPU vs Mumbai University autonomous placement metrics',
  ],
  super_admin: [
    'How do multi-institution feature flags govern Smart QR & Guardian access?',
    'Summarize coverage across all 6 DTE Maharashtra regions',
    'Compare top Government vs Autonomous engineering colleges in Maharashtra',
  ],
};

function renderInlineMarkdown(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code key={idx} className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[12px] text-slate-900">
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <em key={idx}>{part.slice(1, -1)}</em>;
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}

function FormattedMessage({ content, isUser }: { content: string; isUser: boolean }) {
  if (isUser) return <span className="whitespace-pre-wrap">{content}</span>;
  const lines = content.split('\n');
  return (
    <div className="space-y-1.5">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) return <div key={idx} className="h-1" />;
        if (/^#{1,3}\s+/.test(line)) {
          return (
            <p key={idx} className="font-bold text-slate-900 pt-1">
              {renderInlineMarkdown(line.replace(/^#{1,3}\s+/, ''))}
            </p>
          );
        }
        if (/^[-*•]\s+/.test(line)) {
          return (
            <div key={idx} className="flex items-start gap-1.5 pl-1">
              <span className="text-blue-600 font-bold leading-relaxed">•</span>
              <span className="flex-1">{renderInlineMarkdown(line.replace(/^[-*•]\s+/, ''))}</span>
            </div>
          );
        }
        if (/^\d+\.\s+/.test(line)) {
          const match = line.match(/^(\d+\.)\s+(.*)$/);
          return (
            <div key={idx} className="flex items-start gap-1.5 pl-1">
              <span className="font-mono text-xs font-semibold text-blue-700 pt-0.5 shrink-0">
                {match?.[1]}
              </span>
              <span className="flex-1">{renderInlineMarkdown(match?.[2] ?? line)}</span>
            </div>
          );
        }
        return <p key={idx}>{renderInlineMarkdown(line)}</p>;
      })}
    </div>
  );
}

export default function CampusAssistant() {
  const workspace = useWorkspace();
  const ops = useCampusOps();
  const { role } = useActiveRole();
  const flags = getInstitutionFeatureFlags(ops, workspace.profile.college);
  const aiEnabled = flags.aiAssistantEnabled;

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([INITIAL_MESSAGE]);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const isOpen = aiEnabled && open;

  useEffect(() => {
    if (!aiEnabled) return;
    const onOpen = () => setOpen(true);
    window.addEventListener('campusos:open-assistant', onOpen);
    return () => window.removeEventListener('campusos:open-assistant', onOpen);
  }, [aiEnabled]);

  useEffect(() => {
    if (!isOpen) return;
    inputRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  if (!aiEnabled) {
    return null;
  }

  const suggestions = ROLE_SUGGESTIONS[role] ?? ROLE_SUGGESTIONS.student;

  const send = async (text: string) => {
    const content = text.trim();
    if (!content || loading) return;
    const next = [...messages, { role: 'user' as const, content }];
    setMessages(next);
    setInput('');
    setLoading(true);
    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: next.slice(1),
          role,
          customColleges: workspace.customColleges.slice(0, 10),
        }),
      });
      const json = (await res.json()) as { data?: string; error?: string };
      setMessages([
        ...next,
        { role: 'assistant', content: json.data ?? json.error ?? 'Something went wrong.' },
      ]);
    } catch {
      setMessages([
        ...next,
        { role: 'assistant', content: 'I could not reach the server. Please try again.' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={open ? 'Close Smart Nexus AI' : 'Open Smart Nexus AI'}
        className="fixed bottom-4 right-4 z-[9999] cursor-pointer flex items-center gap-2 rounded-full bg-slate-900 hover:bg-blue-600 px-3.5 py-2.5 text-white text-xs font-semibold shadow-lg transition-colors"
      >
        {open ? <X className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
        <span className="hidden sm:inline whitespace-nowrap">{open ? 'Close' : 'Smart Nexus AI'}</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Smart Nexus AI chat"
          className="fixed bottom-20 right-4 left-4 sm:left-auto z-[9999] sm:w-96 h-[32rem] max-h-[calc(100vh-7rem)] flex flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden"
        >
          <div className="flex items-center justify-between px-4 py-3 bg-slate-900 text-white">
            <div className="flex items-center gap-2.5">
              <div className="rounded-lg bg-blue-600 p-1.5">
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <p className="font-semibold text-sm leading-tight">Smart Nexus AI</p>
                <p className="text-xs text-slate-300">{ROLE_META[role].shortLabel} copilot</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              {messages.length > 1 && (
                <button
                  type="button"
                  onClick={() => setMessages([INITIAL_MESSAGE])}
                  aria-label="Reset chat"
                  title="Reset chat"
                  className="p-1.5 cursor-pointer rounded-md text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close chat"
                className="p-1.5 cursor-pointer rounded-md text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-blue-600 text-white rounded-br-sm'
                      : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm'
                  }`}
                >
                  <FormattedMessage content={m.content} isUser={m.role === 'user'} />
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex items-center gap-2 text-sm text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin text-blue-600" /> Thinking…
              </div>
            )}
            {messages.length === 1 && (
              <div className="space-y-2 pt-2">
                {suggestions.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => send(s)}
                    className="block w-full cursor-pointer text-left text-sm rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-700 hover:border-blue-300 hover:text-blue-700 transition-colors"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
            <div ref={endRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="flex gap-2 border-t border-slate-200 p-3 bg-white"
          >
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about cutoffs, colleges, or workflows…"
              aria-label="Message Smart Nexus AI"
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="cursor-pointer rounded-lg bg-blue-600 hover:bg-blue-700 px-3 text-white disabled:opacity-50 transition-colors"
              aria-label="Send"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
