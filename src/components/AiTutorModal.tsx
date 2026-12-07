import React, { useEffect, useRef, useState } from 'react';
import { Bot, Loader2, Moon, Send, Sun, Trash2, Volume2, X } from 'lucide-react';
import { TutorMessage } from '../types/learning';
import { speakText } from '../utils/speech';

interface AiTutorModalProps {
  open: boolean;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  initialPrompt?: string | null;
  onClose: () => void;
  history: TutorMessage[];
  contextSummary: string;
  onAppendMessages: (msgs: TutorMessage[]) => void;
  onClearHistory: () => void;
}

const TUTOR_MODES = [
  { id: 'general', label: 'General & Roman Urdu' },
  { id: 'grammar', label: 'Grammar Rules' },
  { id: 'conversation', label: 'Conversation' },
  { id: 'correction', label: 'Fix Sentence' },
  { id: 'recommend', label: 'Study Advice' },
];

const STARTER_PROMPTS = [
  'Explain Present Perfect vs Past Simple in easy Roman Urdu with examples.',
  'Let us practice a short English job interview conversation.',
  'Correct this: "Yesterday I did not went to school because I was sick."',
  'Give me a 3-step study plan based on my weak topics.',
];

export const AiTutorModal: React.FC<AiTutorModalProps> = ({
  open,
  theme,
  onToggleTheme,
  initialPrompt,
  onClose,
  history,
  contextSummary,
  onAppendMessages,
  onClearHistory,
}) => {
  const [mode, setMode] = useState('general');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);
  const sentInitialRef = useRef<string | null>(null);

  useEffect(() => {
    if (open && endRef.current) {
      endRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [open, history.length]);

  const buildOfflineTutorReply = (userText: string, activeMode: string) => {
    if (activeMode === 'recommend') {
      return `Offline Single-HTML Study Plan:\n\n1) Apni current progress: ${contextSummary}\n2) Aaj ka step: Today's Lesson mein ja kar apne focus level ke grammar topics aur daily translation sentences complete karen.\n3) Revision: Anki SRS deck khol kar due words revise karen aur Weekly Test mein apna score check karen.\n\nNote: Live AI chat ke liye app ko server mode mein chalayen.`;
    }
    if (activeMode === 'grammar') {
      return `Roman Urdu Grammar Quick Guide ("${userText}"):\n\n1) Basic Rule: Subject + Helping Verb + Main Verb + Object tarteeb yaad rakhen.\n2) Present Simple: I/You/We/They ke saath Verb 1st form, aur He/She/It ke saath Verb + s/es.\n3) Past Simple: Subject + Verb 2nd form (e.g. "I went to school yesterday").\n\nMazeed detail ke liye Grammar Academy mein mutalliqa chapter kholen.`;
    }
    if (activeMode === 'correction') {
      return `Offline Check ("${userText}"):\n\nApna jumla check karne ke liye ye 3 cheezen dekhen:\n• Subject aur Verb match (is/am/are, was/were, has/have)\n• Tense ke mutabiq verb ki sahi form (V1/V2/V3)\n• Sentence ke aakhir mein full stop (.) ya question mark (?)\n\nLive AI correction server mode mein available hoti hai.`;
    }
    return `Main aap ka offline study guide hoon! Aap ka sawal "${userText}" note kar liya hai.\n\nAap ki current summary: ${contextSummary}\n\n• Grammar Academy mein A1 se C1–C2 tak saare 20 chapters Roman Urdu wazahat ke saath mojood hain.\n• Vocabulary Bank mein 1,500 alfaaz aur Anki SRS deck offline poori tarah kaam karte hain.`;
  };

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    setError(null);
    const userMsg: TutorMessage = {
      id: `tm-${Date.now()}-u`,
      role: 'user',
      text: trimmed,
      mode,
      timestamp: new Date().toISOString(),
    };
    onAppendMessages([userMsg]);
    setInput('');
    setLoading(true);

    const isFileMode = typeof window !== 'undefined' && window.location.protocol === 'file:';
    if (isFileMode) {
      const botMsg: TutorMessage = {
        id: `tm-${Date.now()}-a`,
        role: 'assistant',
        text: buildOfflineTutorReply(trimmed, mode),
        mode,
        timestamp: new Date().toISOString(),
      };
      onAppendMessages([botMsg]);
      setLoading(false);
      return;
    }

    try {
      const res = await fetch('/api/tutor/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          mode,
          contextSummary,
          history: history.slice(-6).map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      const ctype = res.headers.get('content-type') || '';
      if (!ctype.includes('application/json')) {
        throw new Error('Offline static mode');
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'AI Tutor request failed.');

      const botMsg: TutorMessage = {
        id: `tm-${Date.now()}-a`,
        role: 'assistant',
        text: data.reply,
        mode,
        timestamp: new Date().toISOString(),
      };
      onAppendMessages([botMsg]);
    } catch {
      const botMsg: TutorMessage = {
        id: `tm-${Date.now()}-a`,
        role: 'assistant',
        text: buildOfflineTutorReply(trimmed, mode),
        mode,
        timestamp: new Date().toISOString(),
      };
      onAppendMessages([botMsg]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open && initialPrompt && sentInitialRef.current !== initialPrompt) {
      sentInitialRef.current = initialPrompt;
      void sendMessage(initialPrompt);
    }
  }, [open, initialPrompt]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0B1F3A]/55 dark:bg-black/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="AI Personal English Tutor"
    >
      <div className="glass-window w-full max-w-2xl h-[84vh] rounded-[28px] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-blue-200/15 bg-white/80 dark:bg-[#091832]/85 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-[#0F294D] text-white dark:bg-sky-400/20 dark:border dark:border-sky-400/35 dark:text-sky-300 flex items-center justify-center">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-semibold text-[#0B1F3A] dark:text-white">
                AI Personal English Tutor
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                English & Roman Urdu · Aware of your real progress
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <div
              role="group"
              aria-label="Theme mode"
              className="inline-flex items-center rounded-full p-0.5 bg-slate-100 border border-slate-200 dark:bg-[#13294B] dark:border-blue-200/20 mr-1"
            >
              <button
                onClick={() => {
                  if (theme === 'dark') onToggleTheme();
                }}
                aria-label="White Mode"
                className={`px-2 py-1 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 transition-colors ${
                  theme === 'light'
                    ? 'bg-[#0F294D] text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Sun className="w-3 h-3" />
                <span className="hidden sm:inline">White</span>
              </button>
              <button
                onClick={() => {
                  if (theme === 'light') onToggleTheme();
                }}
                aria-label="Dark Mode"
                className={`px-2 py-1 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 transition-colors ${
                  theme === 'dark'
                    ? 'bg-[#FFB02E] text-[#040C18]'
                    : 'text-slate-600 hover:text-[#0B1F3A]'
                }`}
              >
                <Moon className="w-3 h-3" />
                <span className="hidden sm:inline">Dark</span>
              </button>
            </div>

            {history.length > 0 && (
              <button
                onClick={onClearHistory}
                title="Clear chat history"
                className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 dark:bg-[#13294B] dark:hover:bg-[#1C3866] dark:text-slate-300 flex items-center justify-center"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={onClose}
              aria-label="Close AI Tutor"
              className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-[#0B1F3A] dark:bg-[#13294B] dark:hover:bg-[#1C3866] dark:text-white flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mode Selector */}
        <div className="flex items-center gap-1.5 px-5 py-2.5 border-b border-slate-200 dark:border-blue-200/15 overflow-x-auto shrink-0 bg-slate-50/70 dark:bg-[#091832]/60">
          {TUTOR_MODES.map((m) => (
            <button
              key={m.id}
              onClick={() => setMode(m.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                mode === m.id
                  ? 'bg-[#0F294D] text-white dark:bg-sky-400 dark:text-[#061124] font-semibold'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 dark:bg-[#102342] dark:border-blue-200/15 dark:text-slate-300 dark:hover:bg-[#173059]'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {/* Chat Stream */}
        <div className="flex-1 overflow-y-auto glass-scroll p-5 space-y-4">
          {history.length === 0 ? (
            <div className="space-y-4 py-4">
              <div className="bg-blue-50/80 border border-blue-200 text-[#0B1F3A] dark:bg-[#102342] dark:border-blue-200/15 dark:text-slate-200 rounded-2xl p-4 text-xs sm:text-sm leading-relaxed">
                Assalam-o-Alaikum! I am your personal Zero-to-Hero English Tutor. Ask me any grammar
                rule in Roman Urdu or English, practice conversation, paste a sentence for
                correction, or ask what to study next.
              </div>
              <div className="space-y-2">
                <p className="text-xs text-slate-500 dark:text-slate-400">Try asking:</p>
                <div className="grid gap-2">
                  {STARTER_PROMPTS.map((sp) => (
                    <button
                      key={sp}
                      onClick={() => void sendMessage(sp)}
                      className="text-left px-3.5 py-2.5 rounded-xl bg-white hover:bg-blue-50/70 border border-slate-200 text-xs text-[#0B1F3A] dark:bg-[#102342] dark:hover:bg-[#173059] dark:border-blue-200/15 dark:text-slate-200 transition-colors"
                    >
                      {sp}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            history.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm whitespace-pre-wrap leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-[#0F294D] border border-[#0F294D] text-white dark:bg-[#1D4ED8] dark:border-sky-400/35'
                      : 'bg-white border border-slate-200 text-[#0B1F3A] dark:bg-[#102342] dark:border-blue-200/15 dark:text-slate-100 shadow-xs'
                  }`}
                >
                  {msg.text}
                  {msg.role === 'assistant' && (
                    <div className="mt-2 pt-2 border-t border-slate-200 dark:border-blue-200/15 flex justify-end">
                      <button
                        onClick={() => speakText(msg.text)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1E3A8A] hover:text-[#0B1F3A] dark:text-sky-300 dark:hover:text-sky-200"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>Listen</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}

          {loading && (
            <div className="flex items-center gap-2 text-xs text-[#1E3A8A] dark:text-sky-200">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Tutor is writing a Roman Urdu explanation...</span>
            </div>
          )}

          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-300 text-rose-800 dark:bg-rose-500/15 dark:border-rose-400/30 dark:text-rose-200 p-3 text-xs">
              {error}
            </div>
          )}

          <div ref={endRef} />
        </div>

        {/* Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage(input);
          }}
          className="p-4 border-t border-slate-200 dark:border-blue-200/15 flex items-center gap-2 shrink-0 bg-slate-50 dark:bg-[#091832]/85"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask in English or Roman Urdu..."
            className="flex-1 bg-white dark:bg-[#061022] border border-slate-300 dark:border-blue-300/20 rounded-full px-4 py-2.5 text-sm text-[#0B1F3A] dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#0F294D] dark:focus:border-sky-400"
          />
          <button
            type="submit"
            disabled={!input.trim() || loading}
            className="w-10 h-10 rounded-full bg-[#0F294D] hover:bg-[#163868] disabled:opacity-40 text-white dark:bg-sky-400 dark:hover:bg-sky-300 dark:text-[#061124] flex items-center justify-center shrink-0"
            aria-label="Send message"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
