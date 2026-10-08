'use client';

import { useEffect, useRef, useState } from 'react';
import { Sparkles, X, Send, Loader2 } from 'lucide-react';

type Message = { role: 'user' | 'assistant'; content: string };

const suggestions = [
  'Which colleges suit 92 percentile for Computer Engineering?',
  'Compare COEP and VJTI placements',
  'Which clubs should a first-year join?',
];

export default function CampusAssistant() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: "Hi! I'm Campus AI. Ask me about colleges, cutoffs, placements, clubs or gigs on campus." },
  ]);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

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
        // The greeting is UI-only, so don't send it as history.
        body: JSON.stringify({ messages: next.slice(1) }),
      });
      const json = await res.json();
      setMessages([...next, { role: 'assistant', content: json.data ?? json.error ?? 'Something went wrong.' }]);
    } catch {
      setMessages([...next, { role: 'assistant', content: 'I could not reach the server. Please try again.' }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setOpen(o => !o)}
        aria-label={open ? 'Close Campus AI' : 'Open Campus AI'}
        className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-full bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-3 text-white font-semibold shadow-lg shadow-blue-600/30 hover:scale-105 transition-transform"
      >
        {open ? <X className="h-5 w-5" /> : <Sparkles className="h-5 w-5" />}
        <span className="hidden sm:inline">{open ? 'Close' : 'Ask Campus AI'}</span>
      </button>

      {open && (
        <div className="fixed bottom-20 right-4 left-4 sm:left-auto z-50 sm:w-96 h-[32rem] max-h-[calc(100vh-7rem)] flex flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden">
          <div className="flex items-center gap-3 px-4 py-3 bg-gradient-to-r from-blue-600 to-violet-600 text-white">
            <div className="rounded-lg bg-white/20 p-1.5"><Sparkles className="h-4 w-4" /></div>
            <div>
              <p className="font-bold leading-tight">Campus AI</p>
              <p className="text-xs text-blue-100">Your admissions & campus copilot</p>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2 text-sm ${
                    m.role === 'user' ? 'bg-blue-600 text-white rounded-br-sm' : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm'
                  }`}
                >
                  {m.content.replace(/\*\*(.*?)\*\*/g, '$1')}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex items-center gap-2 text-sm text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin" /> Thinking…
              </div>
            )}
            {messages.length === 1 && (
              <div className="space-y-2 pt-2">
                {suggestions.map(s => (
                  <button key={s} onClick={() => send(s)} className="block w-full text-left text-sm rounded-lg border border-blue-100 bg-white px-3 py-2 text-blue-700 hover:bg-blue-50">
                    {s}
                  </button>
                ))}
              </div>
            )}
            <div ref={endRef} />
          </div>

          <form
            onSubmit={e => {
              e.preventDefault();
              send(input);
            }}
            className="flex gap-2 border-t border-slate-200 p-3"
          >
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="Ask anything about college…"
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button disabled={loading || !input.trim()} className="rounded-lg bg-blue-600 px-3 text-white disabled:opacity-50" aria-label="Send">
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
