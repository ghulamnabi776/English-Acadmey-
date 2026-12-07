import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  EyeOff,
  Heart,
  Layers,
  Moon,
  RotateCcw,
  Settings2,
  Sun,
  Timer,
  Undo2,
  Volume2,
  X,
} from 'lucide-react';
import { getTodayKey } from '../hooks/useLearningStore';
import {
  AnkiDailyCounter,
  AnkiRating,
  AnkiSettings,
  DictionaryWord,
  MistakeEntry,
  VocabProgressRecord,
} from '../types/learning';
import { speakText } from '../utils/speech';

interface AnkiFullPageViewProps {
  open: boolean;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  allWords: DictionaryWord[];
  vocabMap: Record<string, VocabProgressRecord>;
  ankiSettings: AnkiSettings;
  ankiDaily: AnkiDailyCounter;
  canUndo: boolean;
  scopedWordIds?: string[] | null;
  customTitle?: string | null;
  onClose: () => void;
  onRecordAnkiReview: (
    wordId: string,
    rating: AnkiRating,
    mistakeIfAgain?: Omit<MistakeEntry, 'id' | 'createdAt' | 'resolvedCount' | 'resolved'>
  ) => void;
  onUndo: () => string | null;
  onToggleFavorite: (wordId: string) => void;
  onToggleSuspend: (wordId: string) => void;
  onUpdateSettings: (patch: Partial<AnkiSettings>) => void;
}

function previewAnkiIntervals(
  rec: VocabProgressRecord | undefined,
  settings: AnkiSettings
): Record<AnkiRating, string> {
  const ease = rec?.easeFactor ?? settings.startingEase;
  const days = rec?.intervalDays ?? 0;
  const reps = rec?.reps ?? 0;

  const hardDays =
    days === 0
      ? Math.max(1, settings.graduatingIntervalDays)
      : Math.max(1, Math.round(days * 1.2));
  const goodDays =
    reps === 0
      ? Math.max(1, settings.graduatingIntervalDays)
      : reps === 1
      ? Math.max(3, settings.graduatingIntervalDays * 3)
      : Math.min(30, Math.round(Math.max(1, days) * ease));
  const easyDays =
    reps === 0
      ? Math.max(2, settings.easyIntervalDays)
      : Math.min(30, Math.round(Math.max(3, days) * ease * 1.3));

  return {
    again: '<1m',
    hard: `${hardDays}d`,
    good: `${goodDays}d`,
    easy: `${easyDays}d`,
  };
}

export const AnkiFullPageView: React.FC<AnkiFullPageViewProps> = ({
  open,
  theme,
  onToggleTheme,
  allWords,
  vocabMap,
  ankiSettings,
  ankiDaily,
  canUndo,
  scopedWordIds,
  customTitle,
  onClose,
  onRecordAnkiReview,
  onUndo,
  onToggleFavorite,
  onToggleSuspend,
  onUpdateSettings,
}) => {
  const [queueIds, setQueueIds] = useState<string[]>([]);
  const [showBack, setShowBack] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [sessionReviewed, setSessionReviewed] = useState(0);
  const [ignoreDailyLimits, setIgnoreDailyLimits] = useState(false);

  const todayKey = getTodayKey();
  const todayDaily =
    ankiDaily.date === todayKey ? ankiDaily : { date: todayKey, newSeen: 0, reviewsDone: 0 };

  const activeWordsPool = useMemo(() => {
    if (scopedWordIds && scopedWordIds.length > 0) {
      const lookup = new Map(allWords.map((w) => [w.id, w]));
      return scopedWordIds
        .map((id) => lookup.get(id))
        .filter((w): w is DictionaryWord => Boolean(w));
    }
    return allWords;
  }, [allWords, scopedWordIds]);

  const deckPools = useMemo(() => {
    const nowIso = new Date().toISOString();
    const dueIds: string[] = [];
    const newIds: string[] = [];
    let suspendedCount = 0;
    let learnedCount = 0;

    for (const w of activeWordsPool) {
      const rec = vocabMap[w.id];
      if (rec?.suspended) {
        suspendedCount += 1;
        continue;
      }
      if (!rec || rec.status === 'new') {
        newIds.push(w.id);
      } else if (
        rec.status === 'forgotten' ||
        rec.status === 'learning' ||
        (rec.nextReviewAt && rec.nextReviewAt <= nowIso)
      ) {
        dueIds.push(w.id);
      } else {
        learnedCount += 1;
      }
    }

    return { dueIds, newIds, suspendedCount, learnedCount };
  }, [activeWordsPool, vocabMap]);

  const buildQueue = useCallback(
    (bypassLimit = false) => {
      const newAllowance = bypassLimit
        ? 20
        : Math.max(0, ankiSettings.dailyNewLimit - todayDaily.newSeen);
      const revAllowance = bypassLimit
        ? 50
        : Math.max(0, ankiSettings.dailyReviewLimit - todayDaily.reviewsDone);

      const allowedDue = deckPools.dueIds.slice(0, revAllowance);
      const allowedNew = deckPools.newIds.slice(0, newAllowance);

      if (ankiSettings.cardOrder === 'new-first') {
        return [...allowedNew, ...allowedDue];
      }
      if (ankiSettings.cardOrder === 'mixed') {
        const mixed: string[] = [];
        const maxLen = Math.max(allowedDue.length, allowedNew.length);
        for (let i = 0; i < maxLen; i++) {
          if (allowedDue[i]) mixed.push(allowedDue[i]);
          if (allowedNew[i]) mixed.push(allowedNew[i]);
        }
        return mixed;
      }
      return [...allowedDue, ...allowedNew];
    },
    [
      ankiSettings.cardOrder,
      ankiSettings.dailyNewLimit,
      ankiSettings.dailyReviewLimit,
      deckPools.dueIds,
      deckPools.newIds,
      todayDaily.newSeen,
      todayDaily.reviewsDone,
    ]
  );

  useEffect(() => {
    if (!open) return;
    setShowBack(false);
    setSettingsOpen(false);
    setElapsedSec(0);
    setSessionReviewed(0);
    setIgnoreDailyLimits(false);
    setQueueIds(buildQueue(false));
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!open || !ankiSettings.showTimer) return;
    const timer = window.setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [open, ankiSettings.showTimer]);

  const activeWord = allWords.find((w) => w.id === queueIds[0]) || null;
  const activeRec = activeWord ? vocabMap[activeWord.id] : undefined;
  const intervals = previewAnkiIntervals(activeRec, ankiSettings);

  useEffect(() => {
    if (open && activeWord && ankiSettings.autoPlayAudio && !settingsOpen) {
      speakText(activeWord.word, { rate: 0.95 });
    }
  }, [open, activeWord?.id, ankiSettings.autoPlayAudio, settingsOpen]);

  const handleRate = useCallback(
    (rating: AnkiRating) => {
      if (!activeWord) return;
      onRecordAnkiReview(
        activeWord.id,
        rating,
        rating === 'again'
          ? {
              source: 'vocab',
              topicId: activeWord.id,
              topicTitle: `Vocabulary: ${activeWord.word}`,
              question: `Meaning of "${activeWord.word}"`,
              userAnswer: 'Pressed Again in Anki SRS',
              correctAnswer: activeWord.romanUrdu,
              explanation: activeWord.definition,
              explanationUrdu: activeWord.romanUrduExplanation || activeWord.romanUrdu,
            }
          : undefined
      );

      setShowBack(false);
      setSessionReviewed((c) => c + 1);
      setQueueIds((prev) => {
        const rest = prev.slice(1);
        if (rating === 'again') {
          const insertAt = Math.min(3, rest.length);
          const updated = [...rest];
          updated.splice(insertAt, 0, activeWord.id);
          return updated;
        }
        return rest;
      });
    },
    [activeWord, onRecordAnkiReview]
  );

  const handleUndoClick = useCallback(() => {
    const undoneWordId = onUndo();
    if (!undoneWordId) return;
    setShowBack(false);
    setSessionReviewed((c) => Math.max(0, c - 1));
    setQueueIds((prev) => [undoneWordId, ...prev.filter((id) => id !== undoneWordId)]);
  }, [onUndo]);

  const handleSuspendCurrent = () => {
    if (!activeWord) return;
    onToggleSuspend(activeWord.id);
    setShowBack(false);
    setQueueIds((prev) => prev.slice(1));
  };

  useEffect(() => {
    if (!open || settingsOpen || !activeWord) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Space') {
        e.preventDefault();
        if (!showBack) setShowBack(true);
      } else if (showBack) {
        if (e.key === '1') handleRate('again');
        if (e.key === '2') handleRate('hard');
        if (e.key === '3') handleRate('good');
        if (e.key === '4') handleRate('easy');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, settingsOpen, activeWord, showBack, handleRate]);

  if (!open) return null;

  const remainingNewInQueue = queueIds.filter((id) => {
    const r = vocabMap[id];
    return !r || r.status === 'new';
  }).length;
  const remainingDueInQueue = queueIds.length - remainingNewInQueue;

  const formatSec = (s: number) => {
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  return (
    <div
      className="fixed inset-0 z-50 spatial-room-bg flex flex-col overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Anki SRS Full-Page Study"
    >
      <div
        className="spatial-wall-grid pointer-events-none fixed inset-0 opacity-70"
        aria-hidden="true"
      />

      {/* Top AnkiApp Header Bar */}
      <header className="relative z-10 flex items-center justify-between gap-3 px-4 sm:px-7 py-3.5 border-b border-slate-200 dark:border-blue-200/15 bg-white/90 dark:bg-[#091832]/90 backdrop-blur-xl shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onClose}
            className="px-3.5 py-2 rounded-full bg-slate-100 hover:bg-slate-200 border border-slate-200 text-[#0B1F3A] dark:bg-[#13294B] dark:hover:bg-[#1C3866] dark:border-blue-200/20 dark:text-white text-xs font-semibold inline-flex items-center gap-1.5 min-h-[38px]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-bold text-[#0B1F3A] dark:text-white truncate">
              {customTitle || '1,500 Vocab Anki Deck'}
            </h1>
            <p className="text-[11px] text-slate-600 dark:text-slate-300 tabular-nums">
              New limit: {todayDaily.newSeen}/{ankiSettings.dailyNewLimit} · Review:{' '}
              {todayDaily.reviewsDone}/{ankiSettings.dailyReviewLimit}
            </p>
          </div>
        </div>

        {/* Center Anki Remaining Counts */}
        <div className="hidden md:flex items-center gap-4 text-xs font-semibold tabular-nums bg-slate-100 border border-slate-200 dark:bg-[#102342] dark:border-blue-200/20 rounded-full px-4 py-1.5">
          <span className="text-[#1E3A8A] dark:text-sky-300">New: {remainingNewInQueue}</span>
          <span className="text-rose-700 dark:text-rose-300">Due: {remainingDueInQueue}</span>
          <span className="text-emerald-700 dark:text-emerald-300">Done: {sessionReviewed}</span>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div
            role="group"
            aria-label="Theme mode"
            className="inline-flex items-center rounded-full p-0.5 bg-slate-100 border border-slate-200 dark:bg-[#13294B] dark:border-blue-200/20 shrink-0 min-h-[36px]"
          >
            <button
              onClick={() => {
                if (theme === 'dark') onToggleTheme();
              }}
              aria-label="Switch to White Mode"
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
              aria-label="Switch to Dark Mode"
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

          {ankiSettings.showTimer && (
            <span className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-slate-100 text-[#0B1F3A] dark:bg-[#13294B] dark:text-sky-200 text-xs font-medium tabular-nums">
              <Timer className="w-3.5 h-3.5" />
              {formatSec(elapsedSec)}
            </span>
          )}
          <button
            onClick={handleUndoClick}
            disabled={!canUndo}
            title="Undo last rating"
            aria-label="Undo last rating"
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 disabled:opacity-35 text-[#0B1F3A] dark:bg-[#13294B] dark:hover:bg-[#1C3866] dark:text-white flex items-center justify-center"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          {activeWord && (
            <>
              <button
                onClick={handleSuspendCurrent}
                title="Suspend / Hide card"
                aria-label="Suspend card"
                className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-[#0B1F3A] dark:bg-[#13294B] dark:hover:bg-[#1C3866] dark:text-slate-200 flex items-center justify-center"
              >
                <EyeOff className="w-4 h-4" />
              </button>
              <button
                onClick={() => onToggleFavorite(activeWord.id)}
                title="Favourite"
                aria-label="Favourite card"
                className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-[#13294B] dark:hover:bg-[#1C3866] flex items-center justify-center"
              >
                <Heart
                  className={`w-4 h-4 ${
                    activeRec?.favorite
                      ? 'fill-rose-500 text-rose-500 dark:fill-sky-400 dark:text-sky-400'
                      : 'text-slate-500 dark:text-slate-300'
                  }`}
                />
              </button>
            </>
          )}
          <button
            onClick={() => setSettingsOpen(true)}
            title="Anki Deck Settings"
            aria-label="Anki Settings"
            className="px-3 py-2 rounded-full bg-[#0F294D] hover:bg-[#163868] text-white dark:bg-sky-400/20 dark:hover:bg-sky-400/30 dark:border dark:border-sky-400/35 dark:text-sky-200 text-xs font-semibold inline-flex items-center gap-1.5 min-h-[38px]"
          >
            <Settings2 className="w-4 h-4" />
            <span className="hidden sm:inline">Settings</span>
          </button>
        </div>
      </header>

      {/* Main Full-Page Study Canvas */}
      <main className="relative z-10 flex-1 overflow-y-auto glass-scroll flex items-center justify-center p-4 sm:p-8">
        {activeWord ? (
          <div className="w-full max-w-2xl glass-window rounded-[32px] p-6 sm:p-10 space-y-6 shadow-2xl">
            {/* Card Status Strip */}
            <div className="flex items-center justify-between text-xs">
              <span
                className={`px-3 py-1 rounded-full font-semibold ${
                  !activeRec || activeRec.status === 'new'
                    ? 'bg-blue-50 text-[#1E3A8A] border border-blue-200 dark:bg-sky-500/20 dark:text-sky-200 dark:border-sky-400/30'
                    : activeRec.status === 'forgotten'
                    ? 'bg-rose-50 text-rose-800 border border-rose-200 dark:bg-rose-500/20 dark:text-rose-200 dark:border-rose-400/30'
                    : 'bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-200 dark:border-emerald-400/30'
                }`}
              >
                {!activeRec || activeRec.status === 'new'
                  ? 'New Card'
                  : activeRec.status === 'forgotten'
                  ? 'Relearn'
                  : 'Review'}
              </span>
              <span className="text-slate-500 dark:text-slate-400">
                {activeWord.level} · {activeWord.partOfSpeech}
              </span>
            </div>

            {/* Front of Card */}
            <div className="text-center space-y-3 py-4">
              <h2 className="text-4xl sm:text-5xl font-bold text-[#0B1F3A] dark:text-white tracking-tight">
                {activeWord.word}
              </h2>
              <p className="text-sm font-mono text-slate-500 dark:text-slate-400">
                {activeWord.phonetic}
              </p>
              <div className="flex items-center justify-center gap-2 pt-2">
                <button
                  onClick={() => speakText(activeWord.word, { rate: 0.95 })}
                  className="px-4 py-2 rounded-full bg-[#0F294D] hover:bg-[#163868] text-white dark:bg-sky-400/20 dark:hover:bg-sky-400/30 dark:text-white text-xs font-medium inline-flex items-center gap-1.5 min-h-[38px]"
                >
                  <Volume2 className="w-4 h-4 text-sky-200 dark:text-sky-300" />
                  <span>Speak</span>
                </button>
                <button
                  onClick={() => speakText(activeWord.word, { rate: 0.65 })}
                  className="px-3.5 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-[#0B1F3A] dark:bg-[#13294B] dark:hover:bg-[#1C3866] dark:text-slate-200 text-xs min-h-[38px]"
                >
                  0.7x Slow
                </button>
              </div>
            </div>

            {/* Answer Area */}
            {!showBack ? (
              <div className="pt-4 border-t border-slate-200 dark:border-blue-200/15 flex flex-col items-center gap-2">
                <button
                  onClick={() => setShowBack(true)}
                  className="w-full sm:w-auto px-10 py-3.5 rounded-full bg-[#0F294D] hover:bg-[#163868] text-white dark:bg-white dark:text-[#0B1F3A] dark:hover:bg-blue-50 text-sm font-bold transition-colors min-h-[48px]"
                >
                  Show Answer
                </button>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Shortcut: Spacebar
                </span>
              </div>
            ) : (
              <div className="space-y-5 pt-5 border-t border-slate-200 dark:border-blue-200/15">
                <div className="bg-slate-50 dark:bg-[#0A1931] border border-slate-200 dark:border-blue-200/15 rounded-2xl p-5 text-center space-y-2">
                  <p className="text-2xl font-bold text-[#1E3A8A] dark:text-sky-200">
                    {activeWord.romanUrdu}
                  </p>
                  {activeWord.romanUrduExplanation && (
                    <p className="text-sm text-[#0B1F3A] dark:text-slate-100 leading-relaxed">
                      {activeWord.romanUrduExplanation}
                    </p>
                  )}
                  <p className="text-xs text-slate-500 dark:text-slate-400 pt-1">
                    English: {activeWord.definition}
                  </p>
                </div>

                {activeWord.examples[0] && (
                  <div className="bg-blue-50/70 dark:bg-[#0D2142] border border-blue-200/80 dark:border-blue-200/15 rounded-2xl p-4 text-center space-y-1">
                    <p className="text-sm font-medium text-[#0B1F3A] dark:text-white">
                      “{activeWord.examples[0].en}”
                    </p>
                    <p className="text-xs text-[#1E3A8A] dark:text-sky-200">
                      {activeWord.examples[0].urRoman}
                    </p>
                  </div>
                )}

                {/* 4 Anki SM-2 Rating Buttons */}
                <div className="space-y-2">
                  <div className="grid grid-cols-4 gap-2 sm:gap-3">
                    <button
                      onClick={() => handleRate('again')}
                      className="py-3 px-2 rounded-2xl bg-rose-50 hover:bg-rose-100 border border-rose-300 text-rose-900 dark:bg-rose-500/20 dark:hover:bg-rose-500/35 dark:border-rose-400/35 dark:text-rose-100 text-center transition-colors min-h-[60px]"
                    >
                      <span className="block text-xs sm:text-sm font-semibold">Again</span>
                      <span className="block text-[11px] opacity-80 tabular-nums mt-0.5">
                        {intervals.again} (1)
                      </span>
                    </button>
                    <button
                      onClick={() => handleRate('hard')}
                      className="py-3 px-2 rounded-2xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 dark:bg-amber-500/20 dark:hover:bg-amber-500/35 dark:border-amber-400/35 dark:text-amber-100 text-center transition-colors min-h-[60px]"
                    >
                      <span className="block text-xs sm:text-sm font-semibold">Hard</span>
                      <span className="block text-[11px] opacity-80 tabular-nums mt-0.5">
                        {intervals.hard} (2)
                      </span>
                    </button>
                    <button
                      onClick={() => handleRate('good')}
                      className="py-3 px-2 rounded-2xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-emerald-900 dark:bg-emerald-500/20 dark:hover:bg-emerald-500/35 dark:border-emerald-400/35 dark:text-emerald-100 text-center transition-colors min-h-[60px]"
                    >
                      <span className="block text-xs sm:text-sm font-semibold">Good</span>
                      <span className="block text-[11px] opacity-80 tabular-nums mt-0.5">
                        {intervals.good} (3)
                      </span>
                    </button>
                    <button
                      onClick={() => handleRate('easy')}
                      className="py-3 px-2 rounded-2xl bg-blue-50 hover:bg-blue-100 border border-blue-300 text-[#0F294D] dark:bg-sky-500/20 dark:hover:bg-sky-500/35 dark:border-sky-400/35 dark:text-sky-100 text-center transition-colors min-h-[60px]"
                    >
                      <span className="block text-xs sm:text-sm font-semibold">Easy</span>
                      <span className="block text-[11px] opacity-80 tabular-nums mt-0.5">
                        {intervals.easy} (4)
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="w-full max-w-lg glass-window rounded-[32px] p-8 text-center space-y-4">
            <CheckCircle2 className="w-12 h-12 text-emerald-600 dark:text-emerald-300 mx-auto" />
            <h2 className="text-2xl font-bold text-[#0B1F3A] dark:text-white">
              {ignoreDailyLimits
                ? 'Extra Study Batch Complete!'
                : 'Aaj ka Anki Target Mukammal!'}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Aaj aap ne {todayDaily.newSeen} naye alfaaz aur {todayDaily.reviewsDone} reviews
              mukammal kiye hain. Daily limit poori ho gayi hai.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                onClick={() => {
                  setIgnoreDailyLimits(true);
                  setQueueIds(buildQueue(true));
                }}
                className="px-5 py-2.5 rounded-full bg-[#0F294D] hover:bg-[#163868] text-white dark:bg-sky-400 dark:hover:bg-sky-300 dark:text-[#061124] text-xs font-semibold inline-flex items-center gap-1.5 min-h-[42px]"
              >
                <Layers className="w-4 h-4" />
                <span>Study Extra (+20 Cards)</span>
              </button>
              <button
                onClick={() => setSettingsOpen(true)}
                className="px-5 py-2.5 rounded-full bg-slate-100 hover:bg-slate-200 text-[#0B1F3A] dark:bg-[#13294B] dark:hover:bg-[#1C3866] dark:text-white text-xs font-semibold inline-flex items-center gap-1.5 min-h-[42px]"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Change Daily Limit</span>
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Anki Deck Settings Modal */}
      {settingsOpen && (
        <div
          className="fixed inset-0 z-60 bg-[#0B1F3A]/55 dark:bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Anki Settings"
        >
          <div className="glass-window w-full max-w-lg rounded-[28px] p-6 space-y-5 max-h-[88vh] overflow-y-auto glass-scroll">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-blue-200/15 pb-3">
              <div>
                <h2 className="text-base font-bold text-[#0B1F3A] dark:text-white">
                  Anki Deck Options & Limits
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Daily card limits, SM-2 intervals aur audio preferences
                </p>
              </div>
              <button
                onClick={() => setSettingsOpen(false)}
                aria-label="Close settings"
                className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-[#0B1F3A] dark:bg-[#13294B] dark:hover:bg-[#1C3866] dark:text-white flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4 text-sm">
              {/* Daily New Cards Limit */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label className="text-[#0B1F3A] dark:text-slate-200 font-medium">
                    New Cards / Day Limit
                  </label>
                  <span className="text-[#1E3A8A] dark:text-sky-300 font-semibold tabular-nums">
                    {ankiSettings.dailyNewLimit} cards
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {[10, 20, 30, 50, 100].map((val) => (
                    <button
                      key={val}
                      onClick={() => onUpdateSettings({ dailyNewLimit: val })}
                      className={`flex-1 py-2 rounded-xl text-xs font-semibold tabular-nums ${
                        ankiSettings.dailyNewLimit === val
                          ? 'bg-[#0F294D] text-white dark:bg-sky-400 dark:text-[#061124]'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#102342] dark:text-slate-300 dark:hover:bg-[#173059]'
                      }`}
                    >
                      {val}
                    </button>
                  ))}
                </div>
              </div>

              {/* Daily Review Limit */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label className="text-[#0B1F3A] dark:text-slate-200 font-medium">
                    Max Reviews / Day
                  </label>
                  <span className="text-[#1E3A8A] dark:text-sky-300 font-semibold tabular-nums">
                    {ankiSettings.dailyReviewLimit} cards
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {[50, 100, 150, 250, 500].map((val) => (
                    <button
                      key={val}
                      onClick={() => onUpdateSettings({ dailyReviewLimit: val })}
                      className={`flex-1 py-2 rounded-xl text-xs font-semibold tabular-nums ${
                        ankiSettings.dailyReviewLimit === val
                          ? 'bg-[#0F294D] text-white dark:bg-sky-400 dark:text-[#061124]'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#102342] dark:text-slate-300 dark:hover:bg-[#173059]'
                      }`}
                    >
                      {val}
                    </button>
                  ))}
                </div>
              </div>

              {/* Graduating & Easy Intervals */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs text-slate-600 dark:text-slate-300">
                    Graduating Interval (Good)
                  </label>
                  <select
                    value={ankiSettings.graduatingIntervalDays}
                    onChange={(e) =>
                      onUpdateSettings({ graduatingIntervalDays: Number(e.target.value) })
                    }
                    className="w-full bg-slate-50 dark:bg-[#0A1931] border border-slate-300 dark:border-blue-300/20 rounded-xl px-3 py-2 text-xs text-[#0B1F3A] dark:text-white focus:outline-none focus:border-[#0F294D] dark:focus:border-sky-400"
                  >
                    {[1, 2, 3, 5, 7].map((d) => (
                      <option
                        key={d}
                        value={d}
                        className="bg-white text-[#0B1F3A] dark:bg-[#0F213E] dark:text-white"
                      >
                        {d} {d === 1 ? 'day' : 'days'}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs text-slate-600 dark:text-slate-300">
                    Easy Interval
                  </label>
                  <select
                    value={ankiSettings.easyIntervalDays}
                    onChange={(e) =>
                      onUpdateSettings({ easyIntervalDays: Number(e.target.value) })
                    }
                    className="w-full bg-slate-50 dark:bg-[#0A1931] border border-slate-300 dark:border-blue-300/20 rounded-xl px-3 py-2 text-xs text-[#0B1F3A] dark:text-white focus:outline-none focus:border-[#0F294D] dark:focus:border-sky-400"
                  >
                    {[2, 3, 4, 5, 7, 10].map((d) => (
                      <option
                        key={d}
                        value={d}
                        className="bg-white text-[#0B1F3A] dark:bg-[#0F213E] dark:text-white"
                      >
                        {d} days
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Starting Ease & Card Order */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs text-slate-600 dark:text-slate-300">
                    Starting Ease Factor
                  </label>
                  <select
                    value={ankiSettings.startingEase}
                    onChange={(e) => onUpdateSettings({ startingEase: Number(e.target.value) })}
                    className="w-full bg-slate-50 dark:bg-[#0A1931] border border-slate-300 dark:border-blue-300/20 rounded-xl px-3 py-2 text-xs text-[#0B1F3A] dark:text-white focus:outline-none focus:border-[#0F294D] dark:focus:border-sky-400"
                  >
                    {[1.8, 2.0, 2.3, 2.5, 2.8].map((ef) => (
                      <option
                        key={ef}
                        value={ef}
                        className="bg-white text-[#0B1F3A] dark:bg-[#0F213E] dark:text-white"
                      >
                        {Math.round(ef * 100)}% ({ef}x)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs text-slate-600 dark:text-slate-300">
                    Card Order
                  </label>
                  <select
                    value={ankiSettings.cardOrder}
                    onChange={(e) =>
                      onUpdateSettings({
                        cardOrder: e.target.value as AnkiSettings['cardOrder'],
                      })
                    }
                    className="w-full bg-slate-50 dark:bg-[#0A1931] border border-slate-300 dark:border-blue-300/20 rounded-xl px-3 py-2 text-xs text-[#0B1F3A] dark:text-white focus:outline-none focus:border-[#0F294D] dark:focus:border-sky-400"
                  >
                    <option
                      value="due-first"
                      className="bg-white text-[#0B1F3A] dark:bg-[#0F213E] dark:text-white"
                    >
                      Reviews Before New
                    </option>
                    <option
                      value="new-first"
                      className="bg-white text-[#0B1F3A] dark:bg-[#0F213E] dark:text-white"
                    >
                      New Cards First
                    </option>
                    <option
                      value="mixed"
                      className="bg-white text-[#0B1F3A] dark:bg-[#0F213E] dark:text-white"
                    >
                      Mix New & Reviews
                    </option>
                  </select>
                </div>
              </div>

              {/* Toggles */}
              <div className="space-y-2.5 pt-1">
                <label className="flex items-center justify-between bg-slate-50 dark:bg-[#0D2142] border border-slate-200 dark:border-blue-200/15 rounded-xl px-3.5 py-2.5 cursor-pointer">
                  <span className="text-xs text-[#0B1F3A] dark:text-slate-200">
                    Auto-play English audio on new card
                  </span>
                  <input
                    type="checkbox"
                    checked={ankiSettings.autoPlayAudio}
                    onChange={(e) => onUpdateSettings({ autoPlayAudio: e.target.checked })}
                    className="accent-[#0F294D] dark:accent-sky-400 w-4 h-4"
                  />
                </label>

                <label className="flex items-center justify-between bg-slate-50 dark:bg-[#0D2142] border border-slate-200 dark:border-blue-200/15 rounded-xl px-3.5 py-2.5 cursor-pointer">
                  <span className="text-xs text-[#0B1F3A] dark:text-slate-200">
                    Show study session timer
                  </span>
                  <input
                    type="checkbox"
                    checked={ankiSettings.showTimer}
                    onChange={(e) => onUpdateSettings({ showTimer: e.target.checked })}
                    className="accent-[#0F294D] dark:accent-sky-400 w-4 h-4"
                  />
                </label>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-blue-200/15">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Suspended: {deckPools.suspendedCount} · Learned: {deckPools.learnedCount}
              </span>
              <button
                onClick={() => {
                  setQueueIds(buildQueue(ignoreDailyLimits));
                  setSettingsOpen(false);
                }}
                className="px-5 py-2 rounded-full bg-[#0F294D] text-white hover:bg-[#163868] dark:bg-white dark:text-[#0B1F3A] dark:hover:bg-blue-50 text-xs font-semibold"
              >
                Apply & Refresh Queue
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
