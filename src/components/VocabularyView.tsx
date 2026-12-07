import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  EyeOff,
  Heart,
  Layers,
  Loader2,
  Maximize2,
  Search,
  Sparkles,
  Volume2,
  X,
  XCircle,
} from 'lucide-react';
import { CefrLevelId, getCefrMeta } from '../data/cefrLevels';
import { VOCAB_CATEGORIES, VOCABULARY_BANK } from '../data/vocabularyData';
import {
  AnkiSettings,
  DictionaryWord,
  MistakeEntry,
  SPACED_INTERVAL_LABELS,
  VocabProgressRecord,
} from '../types/learning';
import { speakText } from '../utils/speech';

const WORDS_PER_PAGE = 48;

interface VocabularyViewProps {
  initialTab?: 'words' | 'anki' | 'quiz' | 'dictionary';
  activeCefrLevel?: CefrLevelId;
  vocabMap: Record<string, VocabProgressRecord>;
  customDictionary: DictionaryWord[];
  ankiSettings: AnkiSettings;
  onOpenFullAnki: () => void;
  onRecordVocabReview: (
    wordId: string,
    known: boolean,
    mistakeIfForgot?: Omit<MistakeEntry, 'id' | 'createdAt' | 'resolvedCount' | 'resolved'>
  ) => void;
  onToggleFavorite: (wordId: string) => void;
  onToggleSuspend: (wordId: string) => void;
  onAddCustomDictionaryWord: (word: DictionaryWord) => void;
}

export const VocabularyView: React.FC<VocabularyViewProps> = ({
  initialTab,
  activeCefrLevel,
  vocabMap,
  customDictionary,
  ankiSettings,
  onOpenFullAnki,
  onRecordVocabReview,
  onToggleFavorite,
  onToggleSuspend,
  onAddCustomDictionaryWord,
}) => {
  const [subTab, setSubTab] = useState<'words' | 'anki' | 'quiz' | 'dictionary'>(
    initialTab === 'anki' ? 'words' : initialTab || 'words'
  );
  const [category, setCategory] = useState<string>('all');
  const [levelFilter, setLevelFilter] = useState<'all' | 'Beginner' | 'Intermediate' | 'Advanced'>(
    'all'
  );
  const [statusFilter, setStatusFilter] = useState<'all' | 'favorites' | 'learned' | 'forgotten'>(
    'all'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [selectedWord, setSelectedWord] = useState<DictionaryWord | null>(null);

  const [quizIdx, setQuizIdx] = useState(0);
  const [quizChoice, setQuizChoice] = useState<string | null>(null);

  const [dictQuery, setDictQuery] = useState('');
  const [dictLoading, setDictLoading] = useState(false);
  const [dictError, setDictError] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState<DictionaryWord | null>(null);

  useEffect(() => {
    if (initialTab && initialTab !== 'anki') {
      setSubTab(initialTab);
    }
  }, [initialTab]);

  useEffect(() => {
    setPage(1);
  }, [category, levelFilter, statusFilter, searchQuery]);

  const allWords = useMemo(
    () => [...customDictionary, ...VOCABULARY_BANK],
    [customDictionary]
  );

  const deckCounts = useMemo(() => {
    const nowIso = new Date().toISOString();
    let newCount = 0;
    let dueCount = 0;
    let learnedCount = 0;

    for (const w of allWords) {
      const rec = vocabMap[w.id];
      if (rec?.suspended) continue;
      if (!rec || rec.status === 'new') {
        newCount += 1;
      } else if (
        rec.status === 'forgotten' ||
        rec.status === 'learning' ||
        (rec.nextReviewAt && rec.nextReviewAt <= nowIso)
      ) {
        dueCount += 1;
      } else {
        learnedCount += 1;
      }
    }
    return { newCount, dueCount, learnedCount };
  }, [allWords, vocabMap]);

  const filteredWords = useMemo(() => {
    return allWords.filter((w) => {
      if (category !== 'all' && w.category !== category) return false;
      if (levelFilter !== 'all' && w.level !== levelFilter) return false;
      const rec = vocabMap[w.id];
      if (statusFilter === 'favorites' && !rec?.favorite) return false;
      if (statusFilter === 'learned' && rec?.status !== 'learned') return false;
      if (statusFilter === 'forgotten' && rec?.status !== 'forgotten') return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          w.word.toLowerCase().includes(q) ||
          w.definition.toLowerCase().includes(q) ||
          w.romanUrdu.toLowerCase().includes(q) ||
          (w.romanUrduExplanation || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [allWords, category, levelFilter, statusFilter, searchQuery, vocabMap]);

  const totalPages = Math.max(1, Math.ceil(filteredWords.length / WORDS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const pagedWords = filteredWords.slice(
    (safePage - 1) * WORDS_PER_PAGE,
    safePage * WORDS_PER_PAGE
  );

  const quizPool = useMemo(() => {
    if (levelFilter === 'all') return VOCABULARY_BANK;
    const matched = VOCABULARY_BANK.filter((w) => w.level === levelFilter);
    return matched.length > 0 ? matched : VOCABULARY_BANK;
  }, [levelFilter]);

  const quizWord = quizPool[quizIdx % quizPool.length];
  const quizOptions = useMemo(() => {
    const others = VOCABULARY_BANK.filter((w) => w.id !== quizWord.id)
      .slice(0, 3)
      .map((w) => w.romanUrdu);
    const combined = [quizWord.romanUrdu, ...others];
    return combined.sort((a, b) => ((a.length + quizIdx) % 5) - ((b.length + quizIdx) % 5));
  }, [quizWord, quizIdx]);

  const handleDictionaryLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = dictQuery.trim();
    if (!q) return;
    setDictError(null);

    const localHit = allWords.find(
      (w) => w.word.toLowerCase() === q.toLowerCase() || w.romanUrdu.toLowerCase() === q.toLowerCase()
    );
    if (localHit) {
      setAiResult(localHit);
      return;
    }

    const isFileMode = typeof window !== 'undefined' && window.location.protocol === 'file:';
    if (isFileMode) {
      const partialHit = allWords.find(
        (w) =>
          w.word.toLowerCase().includes(q.toLowerCase()) ||
          w.romanUrdu.toLowerCase().includes(q.toLowerCase())
      );
      if (partialHit) {
        setAiResult(partialHit);
      } else {
        setDictError(
          'Offline single-HTML mode mein sirf 1,500 built-in alfaaz search ho sakte hain. Live AI dictionary server mode mein chalti hai.'
        );
      }
      return;
    }

    setDictLoading(true);
    try {
      const res = await fetch('/api/dictionary/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q }),
      });
      const ctype = res.headers.get('content-type') || '';
      if (!ctype.includes('application/json')) {
        throw new Error('Offline mode: 1,500 built-in words upar list mein search karen.');
      }
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Dictionary lookup failed.');
      }
      const newWord: DictionaryWord = {
        id: `custom-${Date.now()}`,
        word: data.word || q,
        phonetic: data.phonetic || '',
        partOfSpeech: data.partOfSpeech || 'Word',
        category: 'daily',
        level:
          data.level === 'Beginner' || data.level === 'Intermediate' || data.level === 'Advanced'
            ? data.level
            : 'Intermediate',
        romanUrdu: data.romanUrdu || '',
        romanUrduExplanation: data.romanUrduExplanation || '',
        definition: data.definition || '',
        synonyms: Array.isArray(data.synonyms) ? data.synonyms : [],
        antonyms: Array.isArray(data.antonyms) ? data.antonyms : [],
        examples: Array.isArray(data.examples) ? data.examples : [],
      };
      setAiResult(newWord);
      onAddCustomDictionaryWord(newWord);
    } catch (err: unknown) {
      setDictError(err instanceof Error ? err.message : 'Unable to look up word.');
    } finally {
      setDictLoading(false);
    }
  };

  const selectedRec = selectedWord ? vocabMap[selectedWord.id] : undefined;

  return (
    <div className="space-y-6">
      {/* Top Anki SRS Full-Page Launch Banner */}
      <div className="rounded-3xl border border-[#0F294D] bg-gradient-to-r from-[#0B1F3A] via-[#0F294D] to-[#1E3A8A] dark:border-sky-400/35 dark:from-[#122B54] dark:via-[#173668] dark:to-[#1E4482] p-5 flex flex-wrap items-center justify-between gap-4 shadow-md">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-sky-200" />
            <h1 className="text-lg sm:text-xl font-bold text-white">
              Vocabulary ({VOCABULARY_BANK.length.toLocaleString()} Words) & Anki SRS
            </h1>
          </div>
          <p className="text-xs text-blue-100 tabular-nums">
            New: {deckCounts.newCount} · Due: {deckCounts.dueCount} · Learned:{' '}
            {deckCounts.learnedCount} · Daily Limit: {ankiSettings.dailyNewLimit} new /{' '}
            {ankiSettings.dailyReviewLimit} reviews
          </p>
        </div>

        <button
          onClick={onOpenFullAnki}
          className="px-5 py-2.5 rounded-full bg-white hover:bg-blue-50 text-[#0F294D] dark:bg-sky-400 dark:hover:bg-sky-300 dark:text-[#061124] text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors min-h-[42px] shrink-0"
        >
          <Maximize2 className="w-4 h-4" />
          <span>Open Full-Page Anki SRS</span>
        </button>
      </div>

      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center gap-1.5">
        {[
          { id: 'words', label: `Word Stacks (${VOCABULARY_BANK.length})` },
          { id: 'quiz', label: 'Vocab Quiz' },
          { id: 'dictionary', label: 'Roman Urdu Dictionary' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setSubTab(t.id as typeof subTab)}
            className={`px-3.5 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-colors min-h-[38px] ${
              subTab === t.id
                ? 'bg-[#0F294D] text-white dark:bg-white dark:text-[#0B1F3A]'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#102342] dark:text-slate-300 dark:hover:bg-[#173059]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: 1,500 WORD STACKS */}
      {subTab === 'words' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex-1 min-w-[200px] flex items-center gap-2 bg-white dark:bg-[#0A1931] border border-slate-300 dark:border-blue-300/20 rounded-xl px-3.5 py-2">
              <Search className="w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search English ya Roman Urdu mein..."
                className="w-full bg-transparent text-sm text-[#0B1F3A] dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1 bg-slate-100 dark:bg-[#0A1931] border border-slate-200 dark:border-blue-300/20 rounded-xl p-1">
              {[
                { id: 'all', label: 'All' },
                { id: 'favorites', label: 'Favourites' },
                { id: 'learned', label: 'Learned' },
                { id: 'forgotten', label: 'Forgotten' },
              ].map((s) => (
                <button
                  key={s.id}
                  onClick={() => setStatusFilter(s.id as typeof statusFilter)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    statusFilter === s.id
                      ? 'bg-[#0F294D] text-white dark:bg-sky-400 dark:text-[#061124]'
                      : 'text-slate-600 hover:text-[#0B1F3A] dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {([
              { id: 'all', label: 'All CEFR Levels' },
              { id: 'Beginner', label: 'A1–A2 Beginner' },
              { id: 'Intermediate', label: 'B1–B2 Intermediate' },
              { id: 'Advanced', label: 'C1–C2 Advanced' },
            ] as const).map((tier) => {
              const activeTier = activeCefrLevel ? getCefrMeta(activeCefrLevel).vocabTier : null;
              return (
                <button
                  key={tier.id}
                  onClick={() => setLevelFilter(tier.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
                    levelFilter === tier.id
                      ? 'bg-[#0F294D] text-white dark:bg-[#FFB02E] dark:text-[#040C18]'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#102342] dark:text-slate-300 dark:hover:bg-[#173059]'
                  }`}
                >
                  {tier.label}
                  {activeTier === tier.id ? ` (${activeCefrLevel})` : ''}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {VOCAB_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setCategory(cat.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                  category === cat.id
                    ? 'bg-[#0F294D] text-white dark:bg-sky-400 dark:text-[#061124] font-semibold'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#102342] dark:text-slate-300 dark:hover:bg-[#173059]'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {pagedWords.length === 0 ? (
            <div className="text-center py-10 text-sm text-slate-500 dark:text-slate-400">
              No words match this filter yet.
            </div>
          ) : (
            <>
              {/* Clean Word Stacks — ONLY English Word on Each Stack Face */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 pt-1">
                {pagedWords.map((w) => (
                  <button
                    key={w.id}
                    onClick={() => setSelectedWord(w)}
                    className="group relative text-center focus-visible:outline-2 focus-visible:outline-[#1E3A8A] dark:focus-visible:outline-sky-400"
                  >
                    <div
                      aria-hidden="true"
                      className="absolute inset-x-2 -bottom-1.5 h-full rounded-2xl bg-slate-200/75 border border-slate-300/75 dark:bg-[#0D1E3A]/70 dark:border-blue-200/12"
                    />
                    <div className="relative rounded-2xl bg-white hover:bg-blue-50/50 border border-slate-200 hover:border-[#0F294D]/55 dark:bg-[#13294B] dark:hover:bg-[#193561] dark:border-blue-200/20 dark:hover:border-sky-400/55 px-3 py-4 min-h-[72px] flex items-center justify-center shadow-xs transition-all duration-150 group-hover:-translate-y-0.5">
                      <span className="text-sm sm:text-base font-semibold text-[#0B1F3A] group-hover:text-[#1E3A8A] dark:text-white dark:group-hover:text-sky-200 truncate">
                        {w.word}
                      </span>
                    </div>
                  </button>
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-blue-200/15 text-xs">
                  <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                    Showing {(safePage - 1) * WORDS_PER_PAGE + 1}–
                    {Math.min(safePage * WORDS_PER_PAGE, filteredWords.length)} of{' '}
                    {filteredWords.length} words
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      disabled={safePage <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 disabled:opacity-35 text-[#0B1F3A] dark:bg-[#13294B] dark:hover:bg-[#1B3763] dark:text-white inline-flex items-center gap-1"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      <span>Prev</span>
                    </button>
                    <span className="text-[#0B1F3A] dark:text-slate-200 tabular-nums px-1">
                      {safePage} / {totalPages}
                    </span>
                    <button
                      disabled={safePage >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      className="px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 disabled:opacity-35 text-[#0B1F3A] dark:bg-[#13294B] dark:hover:bg-[#1B3763] dark:text-white inline-flex items-center gap-1"
                    >
                      <span>Next</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* TAB 2: VOCABULARY QUIZ */}
      {subTab === 'quiz' && (
        <div className="bg-white dark:bg-[#102342] border border-slate-200 dark:border-blue-200/15 rounded-2xl p-5 sm:p-6 space-y-4 max-w-xl mx-auto shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Vocabulary Quiz (Roman Urdu)</span>
            <button
              onClick={() => speakText(quizWord.word)}
              className="inline-flex items-center gap-1 font-semibold text-[#1E3A8A] hover:text-[#0B1F3A] dark:text-sky-300 dark:hover:text-sky-200"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Speak Word</span>
            </button>
          </div>

          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Is lafz ka sahi Roman Urdu matlab chunen:
            </p>
            <h2 className="text-2xl font-bold text-[#0B1F3A] dark:text-white mt-1">
              {quizWord.word}
            </h2>
          </div>

          <div className="grid gap-2.5">
            {quizOptions.map((opt) => {
              const answered = quizChoice !== null;
              const isCorrect = opt === quizWord.romanUrdu;
              let cls =
                'bg-slate-50 border-slate-200 text-[#0B1F3A] hover:bg-blue-50/70 dark:bg-[#0A1931] dark:border-blue-200/15 dark:text-slate-100 dark:hover:bg-[#162F57]';
              if (answered) {
                if (isCorrect)
                  cls =
                    'bg-emerald-50 border-emerald-400 text-emerald-900 dark:bg-emerald-500/25 dark:border-emerald-400/50 dark:text-emerald-100';
                else if (quizChoice === opt)
                  cls =
                    'bg-rose-50 border-rose-400 text-rose-900 dark:bg-rose-500/25 dark:border-rose-400/50 dark:text-rose-100';
              }

              return (
                <button
                  key={opt}
                  disabled={answered}
                  onClick={() => {
                    setQuizChoice(opt);
                    const ok = opt === quizWord.romanUrdu;
                    onRecordVocabReview(
                      quizWord.id,
                      ok,
                      ok
                        ? undefined
                        : {
                            source: 'vocab',
                            topicId: quizWord.id,
                            topicTitle: `Vocab Quiz: ${quizWord.word}`,
                            question: `Meaning of "${quizWord.word}"`,
                            userAnswer: opt,
                            correctAnswer: quizWord.romanUrdu,
                            explanation: quizWord.definition,
                            explanationUrdu: quizWord.romanUrduExplanation || quizWord.romanUrdu,
                          }
                    );
                  }}
                  className={`w-full text-left px-4 py-3 rounded-xl border text-sm font-medium transition-colors ${cls}`}
                >
                  {opt}
                </button>
              );
            })}
          </div>

          {quizChoice !== null && (
            <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-blue-200/15">
              <div className="flex items-center gap-1.5 text-xs font-medium">
                {quizChoice === quizWord.romanUrdu ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-300" />
                    <span className="text-emerald-700 dark:text-emerald-200">
                      Bilkul sahi! SRS interval update ho gaya.
                    </span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-300" />
                    <span className="text-rose-700 dark:text-rose-200">
                      Ghalat — Sahi matlab: {quizWord.romanUrdu} (Mistake Notebook mein save ho gaya)
                    </span>
                  </>
                )}
              </div>
              {quizWord.romanUrduExplanation && (
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {quizWord.romanUrduExplanation}
                </p>
              )}
              <button
                onClick={() => {
                  setQuizChoice(null);
                  setQuizIdx((i) => i + 1);
                }}
                className="px-4 py-2 rounded-full bg-[#0F294D] text-white dark:bg-white dark:text-[#0B1F3A] text-xs font-semibold"
              >
                Next Question →
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: ROMAN URDU + ENGLISH DICTIONARY */}
      {subTab === 'dictionary' && (
        <div className="space-y-5">
          <form onSubmit={handleDictionaryLookup} className="flex flex-wrap gap-2">
            <input
              type="text"
              value={dictQuery}
              onChange={(e) => setDictQuery(e.target.value)}
              placeholder="Koi bhi English ya Roman Urdu lafz likhen (e.g. consistent, himmat, articulate)..."
              className="flex-1 min-w-[220px] bg-white dark:bg-[#0A1931] border border-slate-300 dark:border-blue-300/20 rounded-2xl px-4 py-3 text-sm text-[#0B1F3A] dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#0F294D] dark:focus:border-sky-400"
            />
            <button
              type="submit"
              disabled={dictLoading}
              className="px-5 py-3 rounded-2xl bg-[#0F294D] hover:bg-[#163868] disabled:opacity-60 text-white dark:bg-sky-400 dark:hover:bg-sky-300 dark:text-[#061124] text-sm font-semibold inline-flex items-center gap-2 min-h-[44px]"
            >
              {dictLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              <span>Search Meaning</span>
            </button>
          </form>

          {dictError && (
            <div className="rounded-xl bg-rose-50 border border-rose-300 text-rose-800 dark:bg-rose-500/15 dark:border-rose-400/30 dark:text-rose-200 p-3.5 text-xs">
              {dictError}
            </div>
          )}

          {aiResult && (
            <div className="bg-white dark:bg-[#102342] border border-slate-200 dark:border-blue-200/15 rounded-2xl p-5 space-y-3 shadow-xs">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-baseline gap-2.5">
                    <h2 className="text-2xl font-bold text-[#0B1F3A] dark:text-white">
                      {aiResult.word}
                    </h2>
                    <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                      {aiResult.phonetic}
                    </span>
                    <span className="text-xs font-semibold text-[#1E3A8A] dark:text-sky-300">
                      {aiResult.partOfSpeech}
                    </span>
                  </div>
                  <p className="text-lg font-semibold text-[#1E3A8A] dark:text-sky-200 mt-1">
                    {aiResult.romanUrdu}
                  </p>
                </div>
                <button
                  onClick={() => speakText(aiResult.word)}
                  className="w-10 h-10 rounded-full bg-blue-50 hover:bg-blue-100 border border-blue-200 dark:bg-blue-500/20 dark:hover:bg-blue-500/30 dark:border-blue-300/25 flex items-center justify-center text-[#0F294D] dark:text-sky-300"
                  aria-label="Speak dictionary word"
                >
                  <Volume2 className="w-5 h-5" />
                </button>
              </div>

              {aiResult.romanUrduExplanation && (
                <p className="text-sm text-[#0B1F3A] dark:text-slate-100 leading-relaxed">
                  {aiResult.romanUrduExplanation}
                </p>
              )}
              <p className="text-xs text-slate-500 dark:text-slate-400">
                English: {aiResult.definition}
              </p>

              {(aiResult.synonyms.length > 0 || aiResult.antonyms.length > 0) && (
                <div className="flex flex-wrap gap-4 text-xs text-slate-600 dark:text-slate-300">
                  {aiResult.synonyms.length > 0 && (
                    <span>Same meaning: {aiResult.synonyms.join(', ')}</span>
                  )}
                  {aiResult.antonyms.length > 0 && (
                    <span>Opposite: {aiResult.antonyms.join(', ')}</span>
                  )}
                </div>
              )}

              {aiResult.examples.length > 0 && (
                <div className="space-y-2 pt-1">
                  {aiResult.examples.map((ex, i) => (
                    <div
                      key={i}
                      className="bg-slate-50 dark:bg-[#0A1931] border border-slate-200 dark:border-blue-200/12 rounded-xl p-3 space-y-1"
                    >
                      <p className="text-xs font-medium text-[#0B1F3A] dark:text-white">{ex.en}</p>
                      <p className="text-xs text-[#1E3A8A] dark:text-sky-200">{ex.urRoman}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {customDictionary.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Saved Searches ({customDictionary.length})
              </h3>
              <div className="divide-y divide-slate-200 dark:divide-blue-200/12 bg-white dark:bg-[#102342] border border-slate-200 dark:border-blue-200/15 rounded-2xl px-4 shadow-xs">
                {customDictionary.map((w) => (
                  <button
                    key={w.id}
                    onClick={() => setAiResult(w)}
                    className="w-full py-2.5 flex items-center justify-between text-left hover:text-[#1E3A8A] dark:hover:text-sky-200 transition-colors"
                  >
                    <span className="text-sm font-medium text-[#0B1F3A] dark:text-white">
                      {w.word}
                    </span>
                    <span className="text-xs font-semibold text-[#1E3A8A] dark:text-sky-300">
                      {w.romanUrdu}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* WORD DETAIL MODAL */}
      {selectedWord && (
        <div
          className="fixed inset-0 z-50 bg-[#0B1F3A]/55 dark:bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Word details for ${selectedWord.word}`}
        >
          <div className="glass-window w-full max-w-lg rounded-[28px] p-6 space-y-4 max-h-[88vh] overflow-y-auto glass-scroll">
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 dark:border-blue-200/15 pb-3">
              <div>
                <div className="flex flex-wrap items-baseline gap-2.5">
                  <h2 className="text-2xl font-bold text-[#0B1F3A] dark:text-white">
                    {selectedWord.word}
                  </h2>
                  {selectedWord.phonetic && (
                    <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                      {selectedWord.phonetic}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {selectedWord.partOfSpeech} · {selectedWord.level} ·{' '}
                  {SPACED_INTERVAL_LABELS[selectedRec?.intervalStage || 0]}
                </p>
              </div>

              <button
                onClick={() => setSelectedWord(null)}
                aria-label="Close word details"
                className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-[#0B1F3A] dark:bg-[#13294B] dark:hover:bg-[#1C3866] dark:text-white flex items-center justify-center shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Audio + Favourite + Suspend Row */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => speakText(selectedWord.word, { rate: 0.95 })}
                className="px-3.5 py-2 rounded-full bg-[#0F294D] hover:bg-[#163868] text-white dark:bg-sky-400/20 dark:hover:bg-sky-400/30 dark:text-white text-xs font-medium inline-flex items-center gap-1.5"
              >
                <Volume2 className="w-4 h-4 text-sky-200 dark:text-sky-300" />
                <span>Speak</span>
              </button>
              <button
                onClick={() => speakText(selectedWord.word, { rate: 0.65 })}
                className="px-3 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-[#0B1F3A] dark:bg-[#13294B] dark:hover:bg-[#1C3866] dark:text-slate-200 text-xs"
              >
                0.7x Slow
              </button>
              <button
                onClick={() => onToggleFavorite(selectedWord.id)}
                className="px-3 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-[#0B1F3A] dark:bg-[#13294B] dark:hover:bg-[#1C3866] dark:text-slate-200 text-xs inline-flex items-center gap-1.5 ml-auto"
              >
                <Heart
                  className={`w-4 h-4 ${
                    selectedRec?.favorite
                      ? 'fill-rose-500 text-rose-500 dark:fill-sky-400 dark:text-sky-400'
                      : 'text-slate-400'
                  }`}
                />
                <span>{selectedRec?.favorite ? 'Saved' : 'Favourite'}</span>
              </button>
            </div>

            {/* Roman Urdu Meaning */}
            <div className="bg-slate-50 dark:bg-[#0A1931] border border-slate-200 dark:border-blue-200/15 rounded-2xl p-4 space-y-2">
              <p className="text-xl font-bold text-[#1E3A8A] dark:text-sky-200">
                {selectedWord.romanUrdu}
              </p>
              {selectedWord.romanUrduExplanation && (
                <p className="text-sm text-[#0B1F3A] dark:text-slate-100 leading-relaxed">
                  {selectedWord.romanUrduExplanation}
                </p>
              )}
              <p className="text-xs text-slate-500 dark:text-slate-400 pt-1">
                English meaning: {selectedWord.definition}
              </p>
            </div>

            {(selectedWord.synonyms.length > 0 || selectedWord.antonyms.length > 0) && (
              <div className="flex flex-wrap gap-3 text-xs text-slate-600 dark:text-slate-300">
                {selectedWord.synonyms.length > 0 && (
                  <span>Synonyms: {selectedWord.synonyms.join(', ')}</span>
                )}
                {selectedWord.antonyms.length > 0 && (
                  <span>Antonyms: {selectedWord.antonyms.join(', ')}</span>
                )}
              </div>
            )}

            {selectedWord.examples[0] && (
              <div className="bg-blue-50/60 dark:bg-[#0D2142] border border-blue-200/80 dark:border-blue-200/15 rounded-2xl p-4 space-y-1">
                <p className="text-xs text-slate-500 dark:text-slate-400">Example Sentence</p>
                <p className="text-sm font-medium text-[#0B1F3A] dark:text-white">
                  {selectedWord.examples[0].en}
                </p>
                <p className="text-xs text-[#1E3A8A] dark:text-sky-200">
                  {selectedWord.examples[0].urRoman}
                </p>
              </div>
            )}

            {/* Status & Actions */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-blue-200/15 text-xs">
              <button
                onClick={() => onToggleSuspend(selectedWord.id)}
                className="px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-[#13294B] dark:hover:bg-[#1C3866] dark:text-slate-300 inline-flex items-center gap-1"
              >
                <EyeOff className="w-3.5 h-3.5" />
                <span>{selectedRec?.suspended ? 'Unsuspend' : 'Suspend in Anki'}</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    onRecordVocabReview(selectedWord.id, false, {
                      source: 'vocab',
                      topicId: selectedWord.id,
                      topicTitle: `Vocabulary: ${selectedWord.word}`,
                      question: `Meaning of "${selectedWord.word}"`,
                      userAnswer: 'Marked forgotten',
                      correctAnswer: selectedWord.romanUrdu,
                      explanation: selectedWord.definition,
                      explanationUrdu:
                        selectedWord.romanUrduExplanation || selectedWord.romanUrdu,
                    });
                    setSelectedWord(null);
                  }}
                  className="px-3.5 py-2 rounded-full bg-rose-50 hover:bg-rose-100 border border-rose-300 text-rose-800 dark:bg-rose-500/20 dark:hover:bg-rose-500/35 dark:border-rose-400/35 dark:text-rose-200 font-semibold"
                >
                  Forgot
                </button>
                <button
                  onClick={() => {
                    onRecordVocabReview(selectedWord.id, true);
                    setSelectedWord(null);
                  }}
                  className="px-4 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white dark:bg-emerald-500/25 dark:hover:bg-emerald-500/40 dark:border dark:border-emerald-400/40 dark:text-emerald-100 font-semibold"
                >
                  Mark Learned
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
