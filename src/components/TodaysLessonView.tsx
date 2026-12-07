import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  CheckSquare,
  Languages,
  Layers,
  Play,
  RefreshCw,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { ALL_ORDERED_LESSONS, CEFR_LEVELS, CefrLevelId, getCefrMeta } from '../data/cefrLevels';
import { LessonPracticePackItem, LessonTranslationPackItem } from '../data/dailyLessonPacks';
import { LESSON_ROMAN_EXPLANATIONS } from '../data/romanUrduHelpers';
import {
  DictionaryWord,
  MistakeEntry,
  TodaysLessonState,
  VocabProgressRecord,
} from '../types/learning';
import { speakText } from '../utils/speech';

type TodayCategory = 'grammar' | 'vocab' | 'translation' | 'practice';

interface TodaysLessonViewProps {
  todaysLesson: TodaysLessonState;
  focusLevel: CefrLevelId;
  focusLevelPct: number;
  selectedStudyLevel: CefrLevelId | 'auto';
  cefrProgress: { id: CefrLevelId; label: string; percentage: number }[];
  onSelectStudyLevel: (level: CefrLevelId | 'auto') => void;
  todayNewWords: DictionaryWord[];
  pendingDueReviews: DictionaryWord[];
  reviewedDueTodayWords: DictionaryWord[];
  newCompletedTodayCount: number;
  totalTodayReviewsTarget: number;
  vocabMap: Record<string, VocabProgressRecord>;
  todayTranslations: LessonTranslationPackItem[];
  todayPractices: LessonPracticePackItem[];
  onBackHome: () => void;
  onToggleLessonTick: (lessonId: string) => void;
  onToggleTranslationTick: (translationId: string, forceDone?: boolean) => void;
  onTogglePracticeTick: (practiceId: string, forceDone?: boolean) => void;
  onOpenTodaysAnkiDeck: () => void;
  onLogMistake: (
    entries: Omit<MistakeEntry, 'id' | 'createdAt' | 'resolvedCount' | 'resolved'>[]
  ) => void;
}

export const TodaysLessonView: React.FC<TodaysLessonViewProps> = ({
  todaysLesson,
  focusLevel,
  focusLevelPct,
  selectedStudyLevel,
  cefrProgress,
  onSelectStudyLevel,
  todayNewWords,
  pendingDueReviews,
  reviewedDueTodayWords,
  newCompletedTodayCount,
  totalTodayReviewsTarget,
  vocabMap,
  todayTranslations,
  todayPractices,
  onBackHome,
  onToggleLessonTick,
  onToggleTranslationTick,
  onTogglePracticeTick,
  onOpenTodaysAnkiDeck,
  onLogMistake,
}) => {
  const [activeCategory, setActiveCategory] = useState<TodayCategory | null>(null);
  const [focusedLessonId, setFocusedLessonId] = useState<string | null>(null);
  const [focusedWordId, setFocusedWordId] = useState<string | null>(null);
  const [focusedTranslationId, setFocusedTranslationId] = useState<string | null>(null);
  const [focusedPracticeId, setFocusedPracticeId] = useState<string | null>(null);

  const [translationDraft, setTranslationDraft] = useState('');
  const [translationChecked, setTranslationChecked] = useState(false);

  const [practiceChoice, setPracticeChoice] = useState('');
  const [practiceChecked, setPracticeChecked] = useState(false);

  const assignedLessons = useMemo(() => {
    return todaysLesson.assignedLessonIds
      .map((id) => ALL_ORDERED_LESSONS.find((l) => l.lessonId === id))
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }, [todaysLesson.assignedLessonIds]);

  const tickedLessonSet = useMemo(
    () => new Set(todaysLesson.tickedLessonIds || []),
    [todaysLesson.tickedLessonIds]
  );
  const tickedTransSet = useMemo(
    () => new Set(todaysLesson.tickedTranslationIds || []),
    [todaysLesson.tickedTranslationIds]
  );
  const tickedPracticeSet = useMemo(
    () => new Set(todaysLesson.tickedPracticeIds || []),
    [todaysLesson.tickedPracticeIds]
  );

  const grammarDone = assignedLessons.filter((l) => tickedLessonSet.has(l.lessonId)).length;
  const grammarTotal = assignedLessons.length;

  const vocabDoneCount = newCompletedTodayCount + reviewedDueTodayWords.length;
  const vocabTotalCount = todayNewWords.length + totalTodayReviewsTarget;

  const transDone = todayTranslations.filter((t) => tickedTransSet.has(t.id)).length;
  const transTotal = todayTranslations.length;

  const practiceDone = todayPractices.filter((p) => tickedPracticeSet.has(p.id)).length;
  const practiceTotal = todayPractices.length;

  const allFourComplete =
    grammarDone === grammarTotal &&
    grammarTotal > 0 &&
    vocabDoneCount >= vocabTotalCount &&
    transDone === transTotal &&
    practiceDone === practiceTotal;

  // ========== LEVEL 3A: FOCUSED SINGLE GRAMMAR LESSON ==========
  const focusedLesson = focusedLessonId
    ? ALL_ORDERED_LESSONS.find((l) => l.lessonId === focusedLessonId) || null
    : null;

  if (focusedLesson) {
    const { lesson } = focusedLesson;
    const romanText = LESSON_ROMAN_EXPLANATIONS[lesson.id] || lesson.urduExplanation;

    return (
      <div className="space-y-6">
        <button
          onClick={() => setFocusedLessonId(null)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white hover:bg-slate-100 border border-slate-200 text-xs font-semibold text-[#0B1F3A] dark:bg-[#102342] dark:hover:bg-[#162F57] dark:border-blue-200/20 dark:text-white min-h-[38px]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Today’s Grammar</span>
        </button>

        <div className="space-y-5">
          <div>
            <span className="text-xs font-semibold text-[#1E3A8A] dark:text-sky-300">
              {focusedLesson.cefrLevel} · {focusedLesson.chapterTitle}
            </span>
            <h1 className="text-xl sm:text-2xl font-bold text-[#0B1F3A] dark:text-white mt-1">
              {lesson.title}
            </h1>
            <p className="text-sm text-[#1E3A8A] dark:text-sky-200 mt-1">{lesson.titleUrdu}</p>
          </div>

          <div className="space-y-3 bg-white dark:bg-[#102342] border border-slate-200 dark:border-blue-200/15 rounded-2xl p-5 shadow-xs">
            <div className="space-y-1">
              <span className="text-xs font-semibold text-[#1E3A8A] dark:text-sky-300">
                Aasaan Roman Urdu Samajh
              </span>
              <p className="text-sm text-[#0B1F3A] dark:text-white leading-relaxed">{romanText}</p>
            </div>
            <div className="h-px bg-slate-200 dark:bg-blue-200/15" />
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {lesson.englishExplanation}
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Rules & Formula
            </h2>
            <ul className="space-y-1.5 bg-white dark:bg-[#102342] border border-slate-200 dark:border-blue-200/15 rounded-2xl p-4 shadow-xs">
              {lesson.rules.map((r, idx) => (
                <li
                  key={idx}
                  className="text-sm text-[#0B1F3A] dark:text-slate-200 flex items-start gap-2"
                >
                  <span className="text-[#1E3A8A] dark:text-sky-300 mt-0.5">•</span>
                  <span>{r}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2">
            <h2 className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Examples (Click to Listen)
            </h2>
            <div className="divide-y divide-slate-200 dark:divide-blue-200/12 bg-white dark:bg-[#0D1E3B] rounded-2xl border border-slate-200 dark:border-blue-200/15 px-4 shadow-xs">
              {lesson.examples.map((ex, idx) => (
                <div key={idx} className="py-3 flex items-center justify-between gap-3">
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-[#0B1F3A] dark:text-white">{ex.en}</p>
                    <p className="text-xs sm:text-sm text-[#1E3A8A] dark:text-sky-200">{ex.ur}</p>
                  </div>
                  <button
                    onClick={() => speakText(ex.en)}
                    aria-label={`Listen to ${ex.en}`}
                    className="w-9 h-9 rounded-full bg-blue-50 hover:bg-blue-100 border border-blue-200 dark:bg-blue-500/20 dark:hover:bg-blue-500/30 dark:border-blue-300/25 flex items-center justify-center text-[#0F294D] dark:text-sky-300 shrink-0"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ========== LEVEL 3B: FOCUSED SINGLE VOCABULARY WORD ==========
  const allTodayWords = [...pendingDueReviews, ...reviewedDueTodayWords, ...todayNewWords];
  const focusedWord = focusedWordId
    ? allTodayWords.find((w) => w.id === focusedWordId) || null
    : null;

  if (focusedWord) {
    const vp = vocabMap[focusedWord.id];
    return (
      <div className="space-y-6">
        <button
          onClick={() => setFocusedWordId(null)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white hover:bg-slate-100 border border-slate-200 text-xs font-semibold text-[#0B1F3A] dark:bg-[#102342] dark:hover:bg-[#162F57] dark:border-blue-200/20 dark:text-white min-h-[38px]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Today’s Vocabulary</span>
        </button>

        <div className="bg-white dark:bg-[#102342] border border-slate-200 dark:border-blue-200/15 rounded-3xl p-6 space-y-5 shadow-xs">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="text-xs font-semibold text-[#1E3A8A] dark:text-sky-300">
                {focusedWord.level} · {focusedWord.partOfSpeech}
              </span>
              <h1 className="text-3xl font-bold text-[#0B1F3A] dark:text-white mt-1">
                {focusedWord.word}
              </h1>
              <p className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-1">
                {focusedWord.phonetic}
              </p>
            </div>
            <button
              onClick={() => speakText(focusedWord.word, { rate: 0.9 })}
              aria-label={`Listen to ${focusedWord.word}`}
              className="w-11 h-11 rounded-full bg-[#0F294D] hover:bg-[#163868] text-white dark:bg-sky-400/20 dark:hover:bg-sky-400/30 dark:border dark:border-sky-400/40 dark:text-sky-300 flex items-center justify-center shrink-0"
            >
              <Volume2 className="w-5 h-5" />
            </button>
          </div>

          <div className="bg-slate-50 dark:bg-[#0A1931] border border-slate-200 dark:border-blue-200/15 rounded-2xl p-4 space-y-2">
            <span className="text-xs font-semibold text-[#1E3A8A] dark:text-sky-300">
              Roman Urdu Meaning
            </span>
            <p className="text-xl font-bold text-[#0B1F3A] dark:text-white">
              {focusedWord.romanUrdu}
            </p>
            <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
              {focusedWord.romanUrduExplanation}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 pt-1">
              English: {focusedWord.definition}
            </p>
          </div>

          {focusedWord.examples[0] && (
            <div className="bg-blue-50/60 dark:bg-[#0D2142] border border-blue-200/80 dark:border-blue-200/15 rounded-2xl p-4 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#1E3A8A] dark:text-sky-300">
                  Example Sentence
                </span>
                <button
                  onClick={() => speakText(focusedWord.examples[0].en)}
                  className="text-xs font-semibold text-[#0F294D] dark:text-sky-300 inline-flex items-center gap-1 hover:underline"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  Listen
                </button>
              </div>
              <p className="text-sm font-medium text-[#0B1F3A] dark:text-white">
                “{focusedWord.examples[0].en}”
              </p>
              <p className="text-xs text-[#1E3A8A] dark:text-sky-200">
                {focusedWord.examples[0].urRoman}
              </p>
            </div>
          )}

          {vp && (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Anki Status:{' '}
              <strong className="text-[#0B1F3A] dark:text-slate-200 capitalize">{vp.status}</strong>
              {vp.intervalDays ? ` · Next interval: ${vp.intervalDays}d` : ''}
            </p>
          )}
        </div>
      </div>
    );
  }

  // ========== LEVEL 3C: FOCUSED SINGLE TRANSLATION EXERCISE ==========
  const focusedTranslation = focusedTranslationId
    ? todayTranslations.find((t) => t.id === focusedTranslationId) || null
    : null;

  if (focusedTranslation) {
    const isTicked = tickedTransSet.has(focusedTranslation.id);
    const normalize = (s: string) =>
      s
        .toLowerCase()
        .replace(/['’.,!?]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
    const isExact =
      translationChecked &&
      normalize(translationDraft) === normalize(focusedTranslation.referenceEnglish);

    return (
      <div className="space-y-6">
        <button
          onClick={() => {
            setFocusedTranslationId(null);
            setTranslationDraft('');
            setTranslationChecked(false);
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white hover:bg-slate-100 border border-slate-200 text-xs font-semibold text-[#0B1F3A] dark:bg-[#102342] dark:hover:bg-[#162F57] dark:border-blue-200/20 dark:text-white min-h-[38px]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Today’s Translation</span>
        </button>

        <div className="bg-white dark:bg-[#102342] border border-slate-200 dark:border-blue-200/15 rounded-3xl p-5 sm:p-6 space-y-5 shadow-xs">
          <div>
            <span className="text-xs font-semibold text-[#1E3A8A] dark:text-sky-300">
              {focusLevel} · {focusedTranslation.topicTag}
            </span>
            <h1 className="text-lg sm:text-xl font-bold text-[#0B1F3A] dark:text-white mt-1">
              “{focusedTranslation.romanUrdu}”
            </h1>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-2">
              Hint:{' '}
              <span className="text-[#1E3A8A] dark:text-sky-300 font-medium">
                {focusedTranslation.keyVocabHint}
              </span>
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Rule: {focusedTranslation.ruleTipRoman}
            </p>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Isko English mein likhen:
            </label>
            <textarea
              rows={3}
              value={translationDraft}
              onChange={(e) => {
                setTranslationDraft(e.target.value);
                if (translationChecked) setTranslationChecked(false);
              }}
              placeholder="Yahan apna English jumla type karen..."
              className="w-full rounded-2xl bg-slate-50 dark:bg-[#08152B] border border-slate-300 dark:border-blue-300/20 px-4 py-3 text-sm text-[#0B1F3A] dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#0F294D] dark:focus:border-sky-400"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => {
                setTranslationChecked(true);
                if (!isTicked) onToggleTranslationTick(focusedTranslation.id, true);
              }}
              className="px-5 py-2.5 rounded-full bg-[#0F294D] hover:bg-[#163868] text-white dark:bg-sky-400 dark:hover:bg-sky-300 dark:text-[#061124] text-xs font-bold min-h-[40px]"
            >
              Check Answer & Complete
            </button>
            <button
              onClick={() => speakText(focusedTranslation.referenceEnglish)}
              className="px-4 py-2.5 rounded-full bg-slate-100 hover:bg-slate-200 text-[#0B1F3A] border border-slate-200 dark:bg-[#162F57] dark:hover:bg-[#1E3D70] dark:border-blue-200/20 dark:text-white text-xs font-semibold inline-flex items-center gap-1.5 min-h-[40px]"
            >
              <Volume2 className="w-4 h-4 text-[#1E3A8A] dark:text-sky-300" />
              <span>Listen English</span>
            </button>
          </div>

          {translationChecked && (
            <div
              className={`rounded-2xl border p-4 space-y-2 ${
                isExact
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-950 dark:bg-emerald-500/18 dark:border-emerald-400/45 dark:text-emerald-100'
                  : 'bg-blue-50 border-blue-300 text-[#0B1F3A] dark:bg-sky-500/15 dark:border-sky-400/35 dark:text-white'
              }`}
            >
              <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-200">
                {isExact ? 'Bilkul Durust! Shabash!' : 'Sahi English Jumla:'}
              </p>
              <p className="text-base font-bold text-[#0B1F3A] dark:text-white">
                {focusedTranslation.referenceEnglish}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-200">
                {focusedTranslation.ruleTipRoman}
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ========== LEVEL 3D: FOCUSED SINGLE PRACTICE EXERCISE ==========
  const focusedPractice = focusedPracticeId
    ? todayPractices.find((p) => p.id === focusedPracticeId) || null
    : null;

  if (focusedPractice) {
    const isCorrect =
      practiceChecked &&
      practiceChoice.trim().toLowerCase() === focusedPractice.answer.trim().toLowerCase();

    const submitPractice = () => {
      if (!practiceChoice.trim()) return;
      setPracticeChecked(true);
      const ok =
        practiceChoice.trim().toLowerCase() === focusedPractice.answer.trim().toLowerCase();
      if (ok) {
        onTogglePracticeTick(focusedPractice.id, true);
      } else {
        onLogMistake([
          {
            source: 'practice',
            topicId: focusedPractice.lessonId,
            topicTitle: focusedPractice.topicTag,
            question: focusedPractice.prompt,
            userAnswer: practiceChoice.trim(),
            correctAnswer: focusedPractice.answer,
            explanation: focusedPractice.explanationEnglish,
            explanationUrdu: focusedPractice.explanationRoman,
          },
        ]);
      }
    };

    return (
      <div className="space-y-6">
        <button
          onClick={() => {
            setFocusedPracticeId(null);
            setPracticeChoice('');
            setPracticeChecked(false);
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white hover:bg-slate-100 border border-slate-200 text-xs font-semibold text-[#0B1F3A] dark:bg-[#102342] dark:hover:bg-[#162F57] dark:border-blue-200/20 dark:text-white min-h-[38px]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Today’s Practice</span>
        </button>

        <div className="bg-white dark:bg-[#102342] border border-slate-200 dark:border-blue-200/15 rounded-3xl p-5 sm:p-6 space-y-5 shadow-xs">
          <div>
            <span className="text-xs font-semibold text-[#1E3A8A] dark:text-sky-300">
              {focusLevel} · {focusedPractice.topicTag} (
              {focusedPractice.kind === 'mcq' ? 'MCQ' : 'Fill in the Blank'})
            </span>
            <h1 className="text-lg sm:text-xl font-bold text-[#0B1F3A] dark:text-white mt-1.5">
              {focusedPractice.prompt}
            </h1>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5">
              Hint: {focusedPractice.hintRoman}
            </p>
          </div>

          {focusedPractice.kind === 'mcq' && focusedPractice.options ? (
            <div className="space-y-2.5">
              {focusedPractice.options.map((opt) => {
                const selected = practiceChoice === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      setPracticeChoice(opt);
                      if (practiceChecked) setPracticeChecked(false);
                    }}
                    className={`w-full text-left px-4 py-3 rounded-2xl border text-sm font-medium transition-all ${
                      selected
                        ? 'bg-[#0F294D] border-[#0F294D] text-white dark:bg-sky-400/25 dark:border-sky-400 dark:text-white'
                        : 'bg-slate-50 border-slate-200 text-[#0B1F3A] hover:bg-blue-50/70 dark:bg-[#0A1931] dark:border-blue-200/15 dark:text-slate-200 dark:hover:bg-[#162F57]'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          ) : (
            <input
              type="text"
              value={practiceChoice}
              onChange={(e) => {
                setPracticeChoice(e.target.value);
                if (practiceChecked) setPracticeChecked(false);
              }}
              placeholder="Sahi lafz likhen..."
              className="w-full rounded-2xl bg-slate-50 dark:bg-[#08152B] border border-slate-300 dark:border-blue-300/20 px-4 py-3 text-sm text-[#0B1F3A] dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#0F294D] dark:focus:border-sky-400"
            />
          )}

          <button
            onClick={submitPractice}
            disabled={!practiceChoice.trim()}
            className="px-6 py-2.5 rounded-full bg-[#0F294D] hover:bg-[#163868] disabled:opacity-40 text-white dark:bg-sky-400 dark:hover:bg-sky-300 dark:text-[#061124] text-xs font-bold min-h-[42px]"
          >
            Check Answer
          </button>

          {practiceChecked && (
            <div
              className={`rounded-2xl border p-4 space-y-2 ${
                isCorrect
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-950 dark:bg-emerald-500/20 dark:border-emerald-400/50 dark:text-emerald-100'
                  : 'bg-rose-50 border-rose-300 text-rose-950 dark:bg-rose-500/18 dark:border-rose-400/45 dark:text-rose-100'
              }`}
            >
              <p className="text-xs font-bold text-[#0B1F3A] dark:text-white">
                {isCorrect
                  ? 'Bilkul Sahi! Yeh exercise tick ho gayi hai.'
                  : `Sahi Jawab: ${focusedPractice.answer}`}
              </p>
              <p className="text-sm text-[#1E3A8A] dark:text-sky-100">
                {focusedPractice.explanationRoman}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {focusedPractice.explanationEnglish}
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ========== LEVEL 2: INSIDE ONE OF THE 4 CATEGORY STACK CARDS ==========
  if (activeCategory === 'grammar') {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-blue-200/15 pb-4">
          <div className="space-y-1">
            <button
              onClick={() => setActiveCategory(null)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#0B1F3A] dark:text-slate-300 dark:hover:text-white min-h-[34px]"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Today’s Lesson Stacks</span>
            </button>
            <h1 className="text-xl sm:text-2xl font-bold text-[#0B1F3A] dark:text-white">
              Aaj ki Grammar ({focusLevel} Priority)
            </h1>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Topic par tap kar ke sirf woh lesson parhen, phir wapas aa kar tick lagayen
            </p>
          </div>
          <span className="px-4 py-2 rounded-full bg-blue-50 border border-blue-200 text-xs font-semibold text-[#0F294D] dark:bg-[#13294B] dark:border-blue-200/20 dark:text-sky-200 tabular-nums">
            {grammarDone} / {grammarTotal} Done
          </span>
        </div>

        <div className="space-y-3">
          {assignedLessons.map((item) => {
            const isTicked = tickedLessonSet.has(item.lessonId);
            return (
              <div
                key={item.lessonId}
                className={`rounded-2xl border transition-all flex items-center justify-between gap-3 p-4 sm:p-5 shadow-xs ${
                  isTicked
                    ? 'bg-emerald-50 border-emerald-400 dark:bg-emerald-500/20 dark:border-emerald-400/55'
                    : 'bg-white border-slate-200 hover:border-[#0F294D]/45 dark:bg-[#102342] dark:border-blue-200/15 dark:hover:border-sky-400/50'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setFocusedLessonId(item.lessonId)}
                  className="flex-1 min-w-0 text-left space-y-1"
                >
                  <span
                    className={`inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                      isTicked
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/30 dark:text-emerald-100'
                        : 'bg-blue-50 text-[#1E3A8A] dark:bg-sky-500/20 dark:text-sky-200'
                    }`}
                  >
                    {item.cefrLevel} · {item.chapterTitle}
                  </span>
                  <h2
                    className={`text-base sm:text-lg font-semibold ${
                      isTicked
                        ? 'text-emerald-950 dark:text-emerald-100'
                        : 'text-[#0B1F3A] hover:text-[#1E3A8A] dark:text-white dark:hover:text-sky-200'
                    }`}
                  >
                    {item.lesson.title}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-300">
                    Tap stack to read lesson · Wapas aa kar tick lagayen
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => onToggleLessonTick(item.lessonId)}
                  aria-label={`Tick ${item.lesson.title}`}
                  className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 transition-all ${
                    isTicked
                      ? 'bg-emerald-600 border-emerald-500 text-white dark:bg-emerald-500 dark:border-emerald-300 dark:text-[#061124] scale-105'
                      : 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-400 hover:text-[#0B1F3A] dark:bg-[#162F57] dark:hover:bg-[#1D3C70] dark:border-blue-200/25 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  <Check className="w-5 h-5 stroke-[3]" />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (activeCategory === 'vocab') {
    const todayKey = todaysLesson.date;
    const isWordDoneToday = (wordId: string) => {
      const vp = vocabMap[wordId];
      return Boolean(vp && vp.lastReviewedAt?.slice(0, 10) === todayKey && vp.status !== 'forgotten');
    };

    const dueList = [...pendingDueReviews, ...reviewedDueTodayWords];

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-blue-200/15 pb-4">
          <div className="space-y-1">
            <button
              onClick={() => setActiveCategory(null)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#0B1F3A] dark:text-slate-300 dark:hover:text-white min-h-[34px]"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Today’s Lesson Stacks</span>
            </button>
            <h1 className="text-xl sm:text-2xl font-bold text-[#0B1F3A] dark:text-white">
              Aaj ki Vocabulary ({focusLevel} Anki Deck)
            </h1>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Daily {todayNewWords.length} naye {focusLevel} words + pichle dinon ke due reviews
            </p>
          </div>
          <span className="px-4 py-2 rounded-full bg-blue-50 border border-blue-200 text-xs font-semibold text-[#0F294D] dark:bg-[#13294B] dark:border-blue-200/20 dark:text-sky-200 tabular-nums">
            {vocabDoneCount} / {vocabTotalCount} Practiced
          </span>
        </div>

        {/* Launch Today's Scoped Anki Deck Session */}
        <button
          onClick={onOpenTodaysAnkiDeck}
          className="w-full text-left rounded-3xl border border-[#0F294D] bg-gradient-to-r from-[#0B1F3A] via-[#0F294D] to-[#1E3A8A] hover:to-[#2546A6] dark:border-sky-400/45 dark:from-[#122B54] dark:via-[#173668] dark:to-[#1E4482] p-5 flex flex-wrap items-center justify-between gap-4 shadow-md transition-all"
        >
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-200">
              <Sparkles className="w-3.5 h-3.5" />
              Anki SRS Practice (Daily New {todayNewWords.length} + Due Reviews)
            </span>
            <h2 className="text-lg font-bold text-white">
              Start Today’s Anki Deck ({pendingDueReviews.length} Due ·{' '}
              {Math.max(0, todayNewWords.length - newCompletedTodayCount)} New Left)
            </h2>
            <p className="text-xs text-blue-100">
              Again / Hard / Good / Easy dabayen — kal jo words revise hone hain woh khud agle din
              yahan aayenge
            </p>
          </div>
          <span className="px-5 py-3 rounded-full bg-white text-[#0F294D] dark:bg-sky-400 dark:text-[#061124] text-xs font-bold inline-flex items-center gap-1.5 shrink-0">
            <Play className="w-4 h-4 fill-current" />
            <span>Open Anki Deck</span>
          </span>
        </button>

        {/* Due Reviews from Previous Days */}
        {dueList.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-rose-700 dark:text-rose-200 flex items-center gap-1.5">
                <RefreshCw className="w-4 h-4" />
                <span>Pichle Dinon ke Due Reviews ({dueList.length})</span>
              </h2>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {reviewedDueTodayWords.length}/{dueList.length} done
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
              {dueList.map((w) => {
                const done = isWordDoneToday(w.id);
                return (
                  <button
                    key={w.id}
                    onClick={() => setFocusedWordId(w.id)}
                    className={`rounded-2xl border p-3.5 text-left flex items-center justify-between gap-2 transition-all shadow-xs ${
                      done
                        ? 'bg-emerald-50 border-emerald-400 text-emerald-900 dark:bg-emerald-500/20 dark:border-emerald-400/50 dark:text-emerald-100'
                        : 'bg-rose-50 border-rose-300 hover:border-rose-400 text-rose-950 dark:bg-rose-500/14 dark:border-rose-400/35 dark:hover:border-rose-300 dark:text-white'
                    }`}
                  >
                    <span className="text-sm font-semibold truncate">{w.word}</span>
                    {done && (
                      <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-300 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Today's New Words (Word-Only Clean Stacks) */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#0B1F3A] dark:text-white">
              Aaj ke {todayNewWords.length} Naye {focusLevel} Words
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Tap any word for details
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
            {todayNewWords.map((w) => {
              const done = isWordDoneToday(w.id);
              return (
                <button
                  key={w.id}
                  onClick={() => setFocusedWordId(w.id)}
                  className={`rounded-2xl border p-3.5 text-left flex items-center justify-between gap-2 transition-all shadow-xs ${
                    done
                      ? 'bg-emerald-50 border-emerald-400 text-emerald-900 dark:bg-emerald-500/20 dark:border-emerald-400/50 dark:text-emerald-100'
                      : 'bg-white border-slate-200 hover:border-[#0F294D]/45 text-[#0B1F3A] dark:bg-[#102342] dark:border-blue-200/15 dark:hover:border-sky-400/50 dark:text-white'
                  }`}
                >
                  <span className="text-sm font-semibold truncate">{w.word}</span>
                  {done && (
                    <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-300 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  if (activeCategory === 'translation') {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-blue-200/15 pb-4">
          <div className="space-y-1">
            <button
              onClick={() => setActiveCategory(null)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#0B1F3A] dark:text-slate-300 dark:hover:text-white min-h-[34px]"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Today’s Lesson Stacks</span>
            </button>
            <h1 className="text-xl sm:text-2xl font-bold text-[#0B1F3A] dark:text-white">
              Aaj ki Translation (According to Lesson)
            </h1>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Aaj parhay gaye {focusLevel} Grammar topics ke mutabiq Roman Urdu se English banayen
            </p>
          </div>
          <span className="px-4 py-2 rounded-full bg-blue-50 border border-blue-200 text-xs font-semibold text-[#0F294D] dark:bg-[#13294B] dark:border-blue-200/20 dark:text-sky-200 tabular-nums">
            {transDone} / {transTotal} Done
          </span>
        </div>

        <div className="space-y-3">
          {todayTranslations.map((tr) => {
            const isTicked = tickedTransSet.has(tr.id);
            return (
              <div
                key={tr.id}
                className={`rounded-2xl border transition-all flex items-center justify-between gap-3 p-4 sm:p-5 shadow-xs ${
                  isTicked
                    ? 'bg-emerald-50 border-emerald-400 dark:bg-emerald-500/20 dark:border-emerald-400/55'
                    : 'bg-white border-slate-200 hover:border-[#0F294D]/45 dark:bg-[#102342] dark:border-blue-200/15 dark:hover:border-sky-400/50'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setTranslationDraft('');
                    setTranslationChecked(false);
                    setFocusedTranslationId(tr.id);
                  }}
                  className="flex-1 min-w-0 text-left space-y-1"
                >
                  <span
                    className={`inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                      isTicked
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/30 dark:text-emerald-100'
                        : 'bg-blue-50 text-[#1E3A8A] dark:bg-sky-500/20 dark:text-sky-200'
                    }`}
                  >
                    {focusLevel} · {tr.topicTag}
                  </span>
                  <h2
                    className={`text-base font-semibold ${
                      isTicked
                        ? 'text-emerald-950 dark:text-emerald-100'
                        : 'text-[#0B1F3A] hover:text-[#1E3A8A] dark:text-white dark:hover:text-sky-200'
                    }`}
                  >
                    {tr.romanUrdu}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-300">
                    Tap to translate into English · Tick jab mukammal ho jaye
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => onToggleTranslationTick(tr.id)}
                  aria-label={`Tick translation ${tr.id}`}
                  className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 transition-all ${
                    isTicked
                      ? 'bg-emerald-600 border-emerald-500 text-white dark:bg-emerald-500 dark:border-emerald-300 dark:text-[#061124] scale-105'
                      : 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-400 hover:text-[#0B1F3A] dark:bg-[#162F57] dark:hover:bg-[#1D3C70] dark:border-blue-200/25 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  <Check className="w-5 h-5 stroke-[3]" />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (activeCategory === 'practice') {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-blue-200/15 pb-4">
          <div className="space-y-1">
            <button
              onClick={() => setActiveCategory(null)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#0B1F3A] dark:text-slate-300 dark:hover:text-white min-h-[34px]"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Today’s Lesson Stacks</span>
            </button>
            <h1 className="text-xl sm:text-2xl font-bold text-[#0B1F3A] dark:text-white">
              Aaj ki Practice (According to Lesson)
            </h1>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Aaj ke {focusLevel} Grammar lessons par mabni sawal aur blanks hal karen
            </p>
          </div>
          <span className="px-4 py-2 rounded-full bg-blue-50 border border-blue-200 text-xs font-semibold text-[#0F294D] dark:bg-[#13294B] dark:border-blue-200/20 dark:text-sky-200 tabular-nums">
            {practiceDone} / {practiceTotal} Done
          </span>
        </div>

        <div className="space-y-3">
          {todayPractices.map((pr) => {
            const isTicked = tickedPracticeSet.has(pr.id);
            return (
              <div
                key={pr.id}
                className={`rounded-2xl border transition-all flex items-center justify-between gap-3 p-4 sm:p-5 shadow-xs ${
                  isTicked
                    ? 'bg-emerald-50 border-emerald-400 dark:bg-emerald-500/20 dark:border-emerald-400/55'
                    : 'bg-white border-slate-200 hover:border-[#0F294D]/45 dark:bg-[#102342] dark:border-blue-200/15 dark:hover:border-sky-400/50'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setPracticeChoice('');
                    setPracticeChecked(false);
                    setFocusedPracticeId(pr.id);
                  }}
                  className="flex-1 min-w-0 text-left space-y-1"
                >
                  <span
                    className={`inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                      isTicked
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/30 dark:text-emerald-100'
                        : 'bg-blue-50 text-[#1E3A8A] dark:bg-sky-500/20 dark:text-sky-200'
                    }`}
                  >
                    {pr.topicTag} · {pr.kind === 'mcq' ? 'MCQ' : 'Fill Blank'}
                  </span>
                  <h2
                    className={`text-sm sm:text-base font-semibold ${
                      isTicked
                        ? 'text-emerald-950 dark:text-emerald-100'
                        : 'text-[#0B1F3A] hover:text-[#1E3A8A] dark:text-white dark:hover:text-sky-200'
                    }`}
                  >
                    {pr.prompt}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-300">
                    Tap to solve exercise
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => onTogglePracticeTick(pr.id)}
                  aria-label={`Tick practice ${pr.id}`}
                  className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 transition-all ${
                    isTicked
                      ? 'bg-emerald-600 border-emerald-500 text-white dark:bg-emerald-500 dark:border-emerald-300 dark:text-[#061124] scale-105'
                      : 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-400 hover:text-[#0B1F3A] dark:bg-[#162F57] dark:hover:bg-[#1D3C70] dark:border-blue-200/25 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  <Check className="w-5 h-5 stroke-[3]" />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ========== LEVEL 1: TODAY'S LESSON MAIN 4 BALANCED STACK CARDS ==========
  const stackCards: {
    id: TodayCategory;
    title: string;
    subtitle: string;
    meta: string;
    done: boolean;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      id: 'grammar',
      title: 'Grammar',
      subtitle: `${focusLevel} syllabus se aaj ke ${grammarTotal} grammar lessons`,
      meta: `${grammarDone}/${grammarTotal} Done`,
      done: grammarTotal > 0 && grammarDone === grammarTotal,
      icon: BookOpen,
    },
    {
      id: 'vocab',
      title: 'Vocabulary (Anki Deck)',
      subtitle: `Daily ${todayNewWords.length} ${focusLevel} new words + ${totalTodayReviewsTarget} due reviews`,
      meta: `${vocabDoneCount}/${vocabTotalCount} Done`,
      done: vocabTotalCount > 0 && vocabDoneCount >= vocabTotalCount,
      icon: Layers,
    },
    {
      id: 'translation',
      title: 'Translation',
      subtitle: `Aaj ki grammar ke mutabiq ${transTotal} Roman Urdu → English jumlay`,
      meta: `${transDone}/${transTotal} Done`,
      done: transTotal > 0 && transDone === transTotal,
      icon: Languages,
    },
    {
      id: 'practice',
      title: 'Practice',
      subtitle: `Aaj ke lessons ki ${practiceTotal} Fill-in-the-blank & MCQ mashqen`,
      meta: `${practiceDone}/${practiceTotal} Done`,
      done: practiceTotal > 0 && practiceDone === practiceTotal,
      icon: CheckSquare,
    },
  ];

  const focusMeta = getCefrMeta(focusLevel);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-blue-200/15 pb-4">
        <div className="space-y-1">
          <button
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#0B1F3A] dark:text-slate-300 dark:hover:text-white min-h-[34px]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Home</span>
          </button>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0B1F3A] dark:text-white">
            Today’s Lesson · {focusMeta.label}
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-[#1E3A8A] dark:text-sky-300" />
            <span>
              {todaysLesson.date} · {focusMeta.urduSummary} ({focusLevelPct}% complete)
            </span>
          </p>
        </div>

        <div className="px-4 py-2 rounded-full bg-[#0F294D] text-white dark:bg-sky-400/20 dark:border dark:border-sky-400/35 dark:text-sky-200 text-xs font-semibold">
          {selectedStudyLevel === 'auto'
            ? `Auto Level: ${focusLevel}`
            : `${focusLevel} Syllabus Active`}
        </div>
      </div>

      {/* CEFR Level Syllabus Selector Bar */}
      <div className="bg-white dark:bg-[#102342] border border-slate-200 dark:border-blue-200/15 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-2.5 shadow-xs">
        <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
          Course Level (A1 → C2):
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => onSelectStudyLevel('auto')}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
              selectedStudyLevel === 'auto'
                ? 'bg-[#0F294D] text-white dark:bg-[#FFB02E] dark:text-[#040C18]'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#0A1931] dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            Auto Progression
          </button>
          {CEFR_LEVELS.map((lvl) => {
            const pct = cefrProgress.find((c) => c.id === lvl.id)?.percentage ?? 0;
            const isSelected = selectedStudyLevel === lvl.id || (selectedStudyLevel === 'auto' && focusLevel === lvl.id);
            return (
              <button
                key={lvl.id}
                type="button"
                onClick={() => onSelectStudyLevel(lvl.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors tabular-nums ${
                  isSelected
                    ? 'bg-[#0F294D] text-white dark:bg-sky-400 dark:text-[#061124]'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#0A1931] dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {lvl.id} ({pct}%)
              </button>
            );
          })}
        </div>
      </div>

      {allFourComplete && (
        <div className="rounded-2xl bg-emerald-50 border border-emerald-300 dark:bg-emerald-500/18 dark:border-emerald-400/40 p-4 flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-300 shrink-0" />
          <div className="text-xs sm:text-sm text-emerald-950 dark:text-emerald-100">
            <strong>Shabash!</strong> Aaj ka Grammar, Anki Vocabulary, Translation aur Practice sab
            mukammal ho gaya. Kal aap ke aglay {focusLevel} lessons aur due reviews khud update ho
            jayenge.
          </div>
        </div>
      )}

      {/* 4 Clean Category Stack Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {stackCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => setActiveCategory(card.id)}
              className={`text-left rounded-3xl border p-5 sm:p-6 flex flex-col justify-between gap-5 min-h-[160px] transition-all group shadow-xs ${
                card.done
                  ? 'bg-emerald-50 border-emerald-400 hover:border-emerald-500 dark:bg-emerald-500/18 dark:border-emerald-400/50 dark:hover:border-emerald-300'
                  : 'bg-white border-slate-200 hover:border-[#0F294D]/50 hover:bg-blue-50/40 dark:bg-[#102342] dark:border-blue-200/15 dark:hover:border-sky-400/55 dark:hover:bg-[#152D54]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div
                  className={`w-11 h-11 rounded-2xl border flex items-center justify-center ${
                    card.done
                      ? 'bg-emerald-100 border-emerald-300 text-emerald-700 dark:bg-emerald-500/25 dark:border-emerald-400/45 dark:text-emerald-200'
                      : 'bg-[#0F294D] border-[#0F294D] text-white dark:bg-sky-400/20 dark:border-sky-400/35 dark:text-sky-300'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-semibold tabular-nums inline-flex items-center gap-1 ${
                    card.done
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/30 dark:text-emerald-100'
                      : 'bg-blue-50 text-[#0F294D] border border-blue-200 dark:bg-[#162F57] dark:text-sky-200 dark:border-blue-200/20'
                  }`}
                >
                  {card.done && <CheckCircle2 className="w-3.5 h-3.5" />}
                  <span>{card.meta}</span>
                </span>
              </div>

              <div>
                <h2 className="text-lg font-bold text-[#0B1F3A] group-hover:text-[#1E3A8A] dark:text-white dark:group-hover:text-sky-200 transition-colors">
                  {card.title}
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                  {card.subtitle}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
