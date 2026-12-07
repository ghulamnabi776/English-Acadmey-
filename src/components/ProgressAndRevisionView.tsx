import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Bot,
  Calendar,
  CheckCircle2,
  RefreshCw,
  RotateCcw,
  Target,
  TrendingUp,
} from 'lucide-react';
import { GrammarChapter } from '../data/grammarCurriculum';
import {
  ChapterMemoryRecord,
  DictionaryWord,
  SPACED_INTERVAL_LABELS,
  StudentProgressState,
} from '../types/learning';

interface ProgressAndRevisionViewProps {
  initialTab?: 'progress' | 'revision' | 'planner';
  state: StudentProgressState;
  analytics: {
    todayMinutes: number;
    totalHours: number;
    weeklyMinutes: number;
    monthlyMinutes: number;
    streak: number;
    chapterRecords: { chapter: GrammarChapter; record: ChapterMemoryRecord }[];
    completedChaptersCount: number;
    masteredChaptersCount: number;
    grammarAccuracy: number | null;
    learnedVocabCount: number;
    forgottenVocabCount: number;
    favoriteVocabCount: number;
    dueChapters: { chapter: GrammarChapter; record: ChapterMemoryRecord }[];
    dueVocab: DictionaryWord[];
    weakTopics: { topic: string; count: number }[];
    avgExamScore: number | null;
    skillAverages: {
      speaking: number | null;
      listening: number | null;
      reading: number | null;
      writing: number | null;
      translation: number | null;
      pronunciation: number | null;
    };
    currentLevel: string;
    recommendedChapter: GrammarChapter;
  };
  onUpdateProfile: (patch: Partial<StudentProgressState['profile']>) => void;
  onJumpToChapter: (chapterId: string) => void;
  onJumpToVocabFlashcards: () => void;
  onOpenTutor: () => void;
  onResetProgress: () => void;
}

export const ProgressAndRevisionView: React.FC<ProgressAndRevisionViewProps> = ({
  initialTab,
  state,
  analytics,
  onUpdateProfile,
  onJumpToChapter,
  onJumpToVocabFlashcards,
  onOpenTutor,
  onResetProgress,
}) => {
  const [tab, setTab] = useState<'progress' | 'revision' | 'planner'>(initialTab || 'progress');
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (initialTab) setTab(initialTab);
  }, [initialTab]);

  const dailyPct = Math.min(
    100,
    Math.round(
      (analytics.todayMinutes / Math.max(1, state.profile.dailyTargetMinutes)) * 100
    )
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0B1F3A] dark:text-white">
            Progress, Revision & Study Planner
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-0.5">
            100% real recorded study hours, chapter retention memory, and spaced repetition schedule
          </p>
        </div>

        <button
          onClick={onOpenTutor}
          className="px-4 py-2 rounded-full bg-[#0F294D] hover:bg-[#163868] text-white dark:bg-sky-400 dark:hover:bg-sky-300 dark:text-[#061124] text-xs font-semibold inline-flex items-center gap-1.5 min-h-[38px]"
        >
          <Bot className="w-4 h-4" />
          <span>AI Study Advice</span>
        </button>
      </div>

      {/* Sub-Tabs */}
      <div className="flex flex-wrap items-center gap-1.5">
        {[
          { id: 'progress', label: 'Analytics & Memory Tracker' },
          {
            id: 'revision',
            label: `Smart Revision (${analytics.dueChapters.length + analytics.dueVocab.length})`,
          },
          { id: 'planner', label: 'Personal Study Planner' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as typeof tab)}
            className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-colors min-h-[38px] ${
              tab === t.id
                ? 'bg-[#0F294D] text-white dark:bg-white dark:text-[#0B1F3A]'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#102342] dark:text-slate-300 dark:hover:bg-[#173059]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: ANALYTICS & CHAPTER MEMORY TRACKER */}
      {tab === 'progress' && (
        <div className="space-y-6">
          {/* Core Real Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white dark:bg-[#102342] border border-slate-200 dark:border-blue-200/15 rounded-2xl p-4 shadow-xs">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Today / Weekly / Monthly
              </p>
              <p className="text-lg font-bold text-[#0B1F3A] dark:text-white tabular-nums mt-1">
                {analytics.todayMinutes}m · {analytics.weeklyMinutes}m · {analytics.monthlyMinutes}m
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Total: {analytics.totalHours} hours
              </p>
            </div>
            <div className="bg-white dark:bg-[#102342] border border-slate-200 dark:border-blue-200/15 rounded-2xl p-4 shadow-xs">
              <p className="text-xs text-slate-500 dark:text-slate-400">Chapters Completed</p>
              <p className="text-lg font-bold text-[#0B1F3A] dark:text-white tabular-nums mt-1">
                {analytics.completedChaptersCount} / {analytics.chapterRecords.length}
              </p>
              <p className="text-[11px] text-emerald-700 dark:text-emerald-300 mt-0.5">
                {analytics.masteredChaptersCount} mastered
              </p>
            </div>
            <div className="bg-white dark:bg-[#102342] border border-slate-200 dark:border-blue-200/15 rounded-2xl p-4 shadow-xs">
              <p className="text-xs text-slate-500 dark:text-slate-400">Vocabulary Memory</p>
              <p className="text-lg font-bold text-[#0B1F3A] dark:text-white tabular-nums mt-1">
                {analytics.learnedVocabCount} learned
              </p>
              <p className="text-[11px] text-[#1E3A8A] dark:text-sky-300 mt-0.5">
                {analytics.forgottenVocabCount} forgotten · {analytics.favoriteVocabCount} saved
              </p>
            </div>
            <div className="bg-white dark:bg-[#102342] border border-slate-200 dark:border-blue-200/15 rounded-2xl p-4 shadow-xs">
              <p className="text-xs text-slate-500 dark:text-slate-400">Accuracy & Streak</p>
              <p className="text-lg font-bold text-[#0B1F3A] dark:text-white tabular-nums mt-1">
                {analytics.grammarAccuracy !== null ? `${analytics.grammarAccuracy}%` : '—'}
              </p>
              <p className="text-[11px] text-[#1E3A8A] dark:text-sky-200 mt-0.5">
                {analytics.streak} day streak ·{' '}
                {analytics.avgExamScore !== null
                  ? `Exam avg ${analytics.avgExamScore}%`
                  : 'No exams yet'}
              </p>
            </div>
          </div>

          {/* 4-Skills + Translation Breakdown */}
          <div className="bg-white dark:bg-[#102342] border border-slate-200 dark:border-blue-200/15 rounded-2xl p-5 space-y-3 shadow-xs">
            <h2 className="text-sm font-semibold text-[#0B1F3A] dark:text-white flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#1E3A8A] dark:text-sky-300" />
              <span>Skills Performance (Real Recorded Sessions)</span>
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {(
                [
                  ['Speaking', analytics.skillAverages.speaking],
                  ['Listening', analytics.skillAverages.listening],
                  ['Reading', analytics.skillAverages.reading],
                  ['Writing', analytics.skillAverages.writing],
                  ['Translation', analytics.skillAverages.translation],
                  ['Pronunciation', analytics.skillAverages.pronunciation],
                ] as const
              ).map(([label, val]) => (
                <div
                  key={label}
                  className="bg-slate-50 dark:bg-[#0A1931] border border-slate-200 dark:border-blue-200/12 rounded-xl p-3"
                >
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-600 dark:text-slate-300">{label}</span>
                    <span className="text-[#0B1F3A] dark:text-white font-semibold tabular-nums">
                      {val !== null ? `${val}%` : 'Not practiced'}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-200 dark:bg-blue-200/15 mt-2 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#0F294D] dark:bg-sky-400 transition-all"
                      style={{ width: `${val ?? 0}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Full Chapter Memory Tracker */}
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-[#0B1F3A] dark:text-white">
              Chapter Memory Tracker (All 12 Chapters)
            </h2>
            <div className="divide-y divide-slate-200 dark:divide-blue-200/12 bg-white dark:bg-[#102342] border border-slate-200 dark:border-blue-200/15 rounded-2xl px-4 shadow-xs">
              {analytics.chapterRecords.map(({ chapter, record }) => (
                <div
                  key={chapter.id}
                  className="py-3.5 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <button
                      onClick={() => onJumpToChapter(chapter.id)}
                      className="text-sm font-medium text-[#0B1F3A] hover:text-[#1E3A8A] dark:text-white dark:hover:text-sky-200 text-left"
                    >
                      {chapter.number}. {chapter.title}
                    </button>
                    <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      Status:{' '}
                      <strong className="text-[#0B1F3A] dark:text-slate-200">
                        {record.status}
                      </strong>{' '}
                      · Correct {record.correctCount} / Wrong {record.incorrectCount} · Stage:{' '}
                      {SPACED_INTERVAL_LABELS[record.intervalStage || 0]}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 tabular-nums">
                    <span className="text-sm font-semibold text-[#1E3A8A] dark:text-sky-200">
                      {record.masteryPct}%
                    </span>
                    <button
                      onClick={() => onJumpToChapter(chapter.id)}
                      className="px-3 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-xs font-medium text-[#0B1F3A] dark:bg-[#162F57] dark:hover:bg-[#1E3D70] dark:text-white"
                    >
                      Open
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: SMART REVISION */}
      {tab === 'revision' && (
        <div className="space-y-5">
          <div className="bg-blue-50/75 dark:bg-[#102342] border border-blue-200 dark:border-blue-200/15 rounded-2xl p-5 space-y-2 shadow-xs">
            <div className="flex items-center gap-2 text-[#0F294D] dark:text-sky-300 text-sm font-semibold">
              <RefreshCw className="w-4 h-4" />
              <span>6-Stage Spaced Repetition Engine</span>
            </div>
            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              Every learned chapter and word automatically cycles through:{' '}
              <strong className="text-[#0B1F3A] dark:text-white">
                Same Day → 1 Day → 3 Days → 7 Days → 14 Days → 30 Days
              </strong>
              . Any topic you miss or forget resets to Same Day automatically.
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-[#0B1F3A] dark:text-white">
              Chapters Due for Revision ({analytics.dueChapters.length})
            </h3>
            {analytics.dueChapters.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No chapters are overdue right now. Study a chapter or take a chapter test to
                schedule reviews.
              </p>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-blue-200/12 bg-white dark:bg-[#102342] border border-slate-200 dark:border-blue-200/15 rounded-2xl px-4 shadow-xs">
                {analytics.dueChapters.map(({ chapter, record }) => (
                  <div key={chapter.id} className="py-3.5 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-[#0B1F3A] dark:text-white">
                        Ch {chapter.number}: {chapter.title}
                      </p>
                      <p className="text-xs text-[#1E3A8A] dark:text-sky-300">
                        {record.status === 'Needs Revision'
                          ? 'Needs immediate revision (score < 70%)'
                          : `Scheduled cycle: ${SPACED_INTERVAL_LABELS[record.intervalStage]}`}
                      </p>
                    </div>
                    <button
                      onClick={() => onJumpToChapter(chapter.id)}
                      className="px-4 py-2 rounded-full bg-[#0F294D] hover:bg-[#163868] text-white dark:bg-sky-400 dark:hover:bg-sky-300 dark:text-[#061124] text-xs font-semibold"
                    >
                      Revise Now
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-[#0B1F3A] dark:text-white">
              Forgotten & Due Vocabulary ({analytics.dueVocab.length})
            </h3>
            {analytics.dueVocab.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No forgotten or due vocabulary cards at this moment.
              </p>
            ) : (
              <div className="bg-white dark:bg-[#102342] border border-slate-200 dark:border-blue-200/15 rounded-2xl p-4 space-y-3 shadow-xs">
                <div className="flex flex-wrap gap-2">
                  {analytics.dueVocab.map((w) => (
                    <span
                      key={w.id}
                      className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-[#0B1F3A] dark:bg-[#0A1931] dark:border-blue-200/15 dark:text-slate-200"
                    >
                      {w.word} ·{' '}
                      <span className="text-[#1E3A8A] dark:text-sky-200 font-medium">
                        {w.romanUrdu}
                      </span>
                    </span>
                  ))}
                </div>
                <button
                  onClick={onJumpToVocabFlashcards}
                  className="px-4 py-2 rounded-full bg-[#0F294D] hover:bg-[#163868] text-white dark:bg-white dark:text-[#0B1F3A] dark:hover:bg-blue-50 text-xs font-semibold"
                >
                  Revise Due Flashcards
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: PERSONAL STUDY PLANNER */}
      {tab === 'planner' && (
        <div className="space-y-5">
          <div className="bg-white dark:bg-[#102342] border border-slate-200 dark:border-blue-200/15 rounded-2xl p-5 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Target className="w-5 h-5 text-[#1E3A8A] dark:text-sky-300" />
                <div>
                  <h2 className="text-base font-semibold text-[#0B1F3A] dark:text-white">
                    Personal Study Settings
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Default daily study goal is 30 minutes
                  </p>
                </div>
              </div>
              <span className="text-sm font-bold text-[#1E3A8A] dark:text-sky-200 tabular-nums">
                {analytics.todayMinutes} / {state.profile.dailyTargetMinutes} min today ({dailyPct}
                %)
              </span>
            </div>

            <div className="h-2 rounded-full bg-slate-200 dark:bg-blue-200/15 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#0F294D] dark:bg-sky-400 transition-all"
                style={{ width: `${dailyPct}%` }}
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Student Name
                </label>
                <input
                  type="text"
                  value={state.profile.name}
                  onChange={(e) => onUpdateProfile({ name: e.target.value || 'Learner' })}
                  className="w-full bg-slate-50 dark:bg-[#08152B] border border-slate-300 dark:border-blue-300/20 rounded-xl px-3.5 py-2 text-sm text-[#0B1F3A] dark:text-white focus:outline-none focus:border-[#0F294D] dark:focus:border-sky-400"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Daily Target (Minutes)
                </label>
                <div className="flex gap-1.5">
                  {[15, 30, 45, 60].map((mins) => (
                    <button
                      key={mins}
                      onClick={() => onUpdateProfile({ dailyTargetMinutes: mins })}
                      className={`flex-1 py-2 rounded-xl text-xs font-medium tabular-nums ${
                        state.profile.dailyTargetMinutes === mins
                          ? 'bg-[#0F294D] text-white dark:bg-sky-400 dark:text-[#061124] font-semibold'
                          : 'bg-slate-100 border border-slate-200 text-slate-700 dark:bg-[#0A1931] dark:border-blue-200/15 dark:text-slate-300'
                      }`}
                    >
                      {mins}m
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Auto-Generated Daily Plan */}
          <div className="bg-white dark:bg-[#102342] border border-slate-200 dark:border-blue-200/15 rounded-2xl p-5 space-y-3 shadow-xs">
            <h3 className="text-sm font-semibold text-[#0B1F3A] dark:text-white flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#1E3A8A] dark:text-sky-300" />
              <span>Recommended Plan for Today ({analytics.currentLevel})</span>
            </h3>
            <ul className="space-y-2.5 text-sm text-[#0B1F3A] dark:text-slate-200">
              <li className="flex items-center justify-between gap-3 py-1.5 border-b border-slate-200 dark:border-blue-200/12">
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#1E3A8A] dark:text-sky-300 shrink-0" />
                  <span>
                    10 min — Study{' '}
                    <strong>
                      Ch {analytics.recommendedChapter.number}: {analytics.recommendedChapter.title}
                    </strong>
                  </span>
                </span>
                <button
                  onClick={() => onJumpToChapter(analytics.recommendedChapter.id)}
                  className="text-xs font-semibold text-[#1E3A8A] hover:text-[#0B1F3A] dark:text-sky-300 dark:hover:text-sky-200 shrink-0"
                >
                  Open →
                </button>
              </li>
              <li className="flex items-center justify-between gap-3 py-1.5 border-b border-slate-200 dark:border-blue-200/12">
                <span className="inline-flex items-center gap-2">
                  <Award className="w-4 h-4 text-[#1E3A8A] dark:text-sky-300 shrink-0" />
                  <span>
                    10 min — Review{' '}
                    <strong>{analytics.dueVocab.length || 5} Vocabulary Flashcards</strong>
                  </span>
                </span>
                <button
                  onClick={onJumpToVocabFlashcards}
                  className="text-xs font-semibold text-[#1E3A8A] hover:text-[#0B1F3A] dark:text-sky-300 dark:hover:text-sky-200 shrink-0"
                >
                  Open →
                </button>
              </li>
              {analytics.weakTopics.length > 0 && (
                <li className="flex items-center gap-2 py-1.5 text-rose-700 dark:text-sky-200 text-xs">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>
                    Focus Alert: Prioritize weak topic “{analytics.weakTopics[0].topic}” before
                    advancing.
                  </span>
                </li>
              )}
            </ul>
          </div>

          {/* Safe Reset Progress Option */}
          <div className="flex items-center justify-between pt-2">
            {!confirmReset ? (
              <button
                onClick={() => setConfirmReset(true)}
                className="text-xs text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-300 inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset All Learning Progress</span>
              </button>
            ) : (
              <div className="flex items-center gap-2 text-xs">
                <span className="text-rose-700 dark:text-rose-300">
                  Erase all chapters, vocab, exams & study hours?
                </span>
                <button
                  onClick={() => {
                    onResetProgress();
                    setConfirmReset(false);
                  }}
                  className="px-3 py-1 rounded-full bg-rose-600 text-white font-semibold"
                >
                  Confirm Reset
                </button>
                <button
                  onClick={() => setConfirmReset(false)}
                  className="px-3 py-1 rounded-full bg-slate-200 text-[#0B1F3A] dark:bg-[#13294B] dark:text-slate-200"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
