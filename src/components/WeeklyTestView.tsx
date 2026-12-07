import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  RefreshCw,
} from 'lucide-react';
import { CefrLevelId, getCefrForChapter } from '../data/cefrLevels';
import { GRAMMAR_CHAPTERS } from '../data/grammarCurriculum';
import { MistakeEntry } from '../types/learning';

interface CefrProgressItem {
  id: CefrLevelId;
  label: string;
  subtitle: string;
  completedLessons: number;
  totalLessons: number;
  percentage: number;
  chapterIds: string[];
}

interface WeeklyTestViewProps {
  studiedChapterIds: string[];
  studiedLessonIds: string[];
  daysSinceCycleStart: number;
  daysUntilWeeklyTest: number;
  isWeeklyTestDue: boolean;
  cefrProgress: CefrProgressItem[];
  lastWeeklyTestResult?: {
    date: string;
    score: number;
    total: number;
    percentage: number;
    weakChapterIds: string[];
    weakTopics: string[];
  };
  onBackHome: () => void;
  onJumpToChapter: (chapterId: string) => void;
  onSubmitWeeklyTest: (params: {
    score: number;
    total: number;
    percentage: number;
    durationSeconds: number;
    weakChapterIds: string[];
    weakTopics: string[];
    newMistakes: Omit<MistakeEntry, 'id' | 'createdAt' | 'resolvedCount' | 'resolved'>[];
  }) => void;
}

interface WeeklyQuestion {
  id: string;
  chapterId: string;
  chapterTitle: string;
  topicTag: string;
  question: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  explanationUrdu: string;
}

export const WeeklyTestView: React.FC<WeeklyTestViewProps> = ({
  studiedChapterIds,
  studiedLessonIds,
  daysSinceCycleStart,
  daysUntilWeeklyTest,
  isWeeklyTestDue,
  cefrProgress,
  lastWeeklyTestResult,
  onBackHome,
  onJumpToChapter,
  onSubmitWeeklyTest,
}) => {
  const [testStarted, setTestStarted] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submittedResult, setSubmittedResult] = useState<{
    score: number;
    total: number;
    pct: number;
    weakTopics: string[];
    weakChapterIds: string[];
  } | null>(null);
  const [startedAt, setStartedAt] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    if (!testStarted || submittedResult) return;
    const t = window.setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - startedAt) / 1000));
    }, 1000);
    return () => window.clearInterval(t);
  }, [testStarted, submittedResult, startedAt]);

  const studiedChapters = useMemo(() => {
    const uniqueIds = Array.from(new Set(studiedChapterIds));
    const matched = GRAMMAR_CHAPTERS.filter((ch) => uniqueIds.includes(ch.id));
    return matched.length > 0 ? matched : GRAMMAR_CHAPTERS.slice(0, 2);
  }, [studiedChapterIds]);

  const weeklyQuestions: WeeklyQuestion[] = useMemo(() => {
    return studiedChapters.flatMap((ch) =>
      ch.chapterTest.map((q) => ({
        id: q.id,
        chapterId: ch.id,
        chapterTitle: ch.title,
        topicTag: q.topicTag,
        question: q.question,
        options: q.options,
        correctAnswer: q.correctAnswer,
        explanation: q.explanation,
        explanationUrdu: q.explanationUrdu,
      }))
    );
  }, [studiedChapters]);

  const handleStartTest = () => {
    setAnswers({});
    setSubmittedResult(null);
    setStartedAt(Date.now());
    setElapsedSec(0);
    setTestStarted(true);
  };

  const handleSubmit = () => {
    let score = 0;
    const weakTopicsSet = new Set<string>();
    const weakChapterSet = new Set<string>();
    const newMistakes: Omit<MistakeEntry, 'id' | 'createdAt' | 'resolvedCount' | 'resolved'>[] =
      [];

    for (const q of weeklyQuestions) {
      const sel = answers[q.id] || '';
      if (sel === q.correctAnswer) {
        score += 1;
      } else {
        weakTopicsSet.add(`${q.chapterTitle}: ${q.topicTag}`);
        weakChapterSet.add(q.chapterId);
        newMistakes.push({
          source: 'exam',
          topicId: q.chapterId,
          topicTitle: `${q.chapterTitle} (${q.topicTag})`,
          question: q.question,
          userAnswer: sel || '(No answer)',
          correctAnswer: q.correctAnswer,
          explanation: q.explanation,
          explanationUrdu: q.explanationUrdu,
        });
      }
    }

    const total = weeklyQuestions.length;
    const pct = total > 0 ? Math.round((score / total) * 100) : 0;
    const weakTopics = Array.from(weakTopicsSet);
    const weakChapterIds = Array.from(weakChapterSet);

    onSubmitWeeklyTest({
      score,
      total,
      percentage: pct,
      durationSeconds: elapsedSec,
      weakChapterIds,
      weakTopics,
      newMistakes,
    });

    setSubmittedResult({
      score,
      total,
      pct,
      weakTopics,
      weakChapterIds,
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-blue-200/15 pb-4">
        <div>
          <button
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#0B1F3A] dark:text-slate-300 dark:hover:text-white min-h-[34px]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Home</span>
          </button>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0B1F3A] dark:text-white mt-0.5">
            Weekly Syllabus Test & Progress
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
            Poore haftay parhay gaye topics ka test, real progress aur kamzor topics ka review
          </p>
        </div>

        <span
          className={`px-3.5 py-1.5 rounded-full text-xs font-semibold ${
            isWeeklyTestDue
              ? 'bg-[#0F294D] text-white dark:bg-sky-400 dark:text-[#061124]'
              : 'bg-blue-50 text-[#0F294D] border border-blue-200 dark:bg-[#13294B] dark:text-slate-200 dark:border-blue-200/20'
          }`}
        >
          {isWeeklyTestDue
            ? 'Test Due Today!'
            : `Day ${daysSinceCycleStart + 1} of 7 (${daysUntilWeeklyTest}d left)`}
        </span>
      </div>

      {/* Overview before starting test */}
      {!testStarted && (
        <div className="space-y-5">
          <div className="bg-white dark:bg-[#102342] border border-slate-200 dark:border-blue-200/15 rounded-2xl p-5 space-y-3 shadow-xs">
            <h2 className="text-sm font-semibold text-[#0B1F3A] dark:text-white">
              Is Haftay Ka Syllabus ({studiedLessonIds.length} Lessons · {studiedChapters.length}{' '}
              Patterns)
            </h2>
            {studiedChapterIds.length === 0 ? (
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Is haftay abhi koi naya lesson tick nahi hua. Aap Today’s Lesson parh kar tick
                karen, ya neeche A1 starter weekly test shuru karen.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {studiedChapters.map((ch) => (
                  <span
                    key={ch.id}
                    className="px-3 py-1.5 rounded-xl bg-blue-50 border border-blue-200 text-xs font-medium text-[#0F294D] dark:bg-sky-500/15 dark:border-sky-400/30 dark:text-sky-200"
                  >
                    {getCefrForChapter(ch.id)} · {ch.title}
                  </span>
                ))}
              </div>
            )}

            <div className="pt-2">
              <button
                onClick={handleStartTest}
                className="px-6 py-3 rounded-full bg-[#0F294D] hover:bg-[#163868] text-white dark:bg-sky-400 dark:hover:bg-sky-300 dark:text-[#061124] text-sm font-bold inline-flex items-center gap-2 min-h-[44px]"
              >
                <Award className="w-4 h-4" />
                <span>Start Weekly Test ({weeklyQuestions.length} Questions)</span>
              </button>
            </div>
          </div>

          {lastWeeklyTestResult && (
            <div className="bg-white dark:bg-[#102342] border border-slate-200 dark:border-blue-200/15 rounded-2xl p-5 space-y-3 shadow-xs">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[#0B1F3A] dark:text-white">
                  Last Weekly Test Report
                </h3>
                <span className="text-base font-bold text-[#1E3A8A] dark:text-sky-300 tabular-nums">
                  {lastWeeklyTestResult.score}/{lastWeeklyTestResult.total} (
                  {lastWeeklyTestResult.percentage}%)
                </span>
              </div>
              {lastWeeklyTestResult.weakTopics.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-xs text-[#1E3A8A] dark:text-sky-300 font-semibold">
                    In weak topics ko review karen:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {lastWeeklyTestResult.weakChapterIds.map((chId) => {
                      const ch = GRAMMAR_CHAPTERS.find((c) => c.id === chId);
                      if (!ch) return null;
                      return (
                        <button
                          key={chId}
                          onClick={() => onJumpToChapter(chId)}
                          className="px-3 py-1.5 rounded-full bg-rose-50 hover:bg-rose-100 border border-rose-300 text-xs font-medium text-rose-800 dark:bg-rose-500/20 dark:hover:bg-rose-500/35 dark:border-rose-400/35 dark:text-rose-100"
                        >
                          Review: {ch.title} →
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-emerald-700 dark:text-emerald-300">
                  Pichle weekly test mein koi weak topic nahi tha!
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Active Test Runner & Result */}
      {testStarted && (
        <div className="space-y-5">
          {!submittedResult ? (
            <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 bg-white dark:bg-[#102342] border border-slate-200 dark:border-blue-200/15 rounded-xl px-4 py-2.5 shadow-xs">
              <span className="tabular-nums">
                Answered {Object.keys(answers).length} / {weeklyQuestions.length}
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#1E3A8A] dark:text-sky-200 tabular-nums">
                <Clock className="w-3.5 h-3.5" />
                {Math.floor(elapsedSec / 60)}m {elapsedSec % 60}s
              </span>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Score & Updated CEFR Level Progress */}
              <div className="rounded-3xl bg-gradient-to-br from-[#0B1F3A] via-[#0F294D] to-[#1E3A8A] dark:from-[#122B54] dark:via-[#173668] dark:to-[#1E4482] border border-[#0F294D] dark:border-sky-400/35 p-6 space-y-4 text-white">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs text-sky-200 font-semibold">Weekly Test Completed!</p>
                    <p className="text-3xl font-bold text-white tabular-nums mt-0.5">
                      {submittedResult.score} / {submittedResult.total} ({submittedResult.pct}%)
                    </p>
                  </div>
                  <button
                    onClick={handleStartTest}
                    className="px-4 py-2 rounded-full bg-white text-[#0F294D] hover:bg-blue-50 text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Retake</span>
                  </button>
                </div>

                {/* Real English Levels Progress */}
                <div className="space-y-2 pt-2 border-t border-white/15">
                  <p className="text-xs font-semibold text-blue-100">
                    Aap ki English Level Progress (A1 → C1–C2):
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {cefrProgress.map((lvl) => (
                      <div
                        key={lvl.id}
                        className="bg-white/10 border border-white/15 rounded-xl p-2.5 space-y-1"
                      >
                        <div className="flex justify-between text-[11px] font-semibold">
                          <span className="text-sky-200">{lvl.id}</span>
                          <span className="text-white tabular-nums">{lvl.percentage}%</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-white/15 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-emerald-400"
                            style={{ width: `${lvl.percentage}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Weak Topics Review Alert */}
              {submittedResult.weakTopics.length > 0 ? (
                <div className="rounded-2xl bg-rose-50 border border-rose-300 dark:bg-rose-500/12 dark:border-rose-400/35 p-5 space-y-3">
                  <div className="flex items-center gap-2 text-rose-800 dark:text-rose-200 text-sm font-semibold">
                    <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-300" />
                    <span>Weak Topics Review Zaroori Hai</span>
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-200">
                    Test ke mutabiq yeh topics kamzor hain — behtar yaaddasht ke liye inhein dobara
                    review karen:
                  </p>
                  <ul className="space-y-1 text-xs text-rose-900 dark:text-rose-100">
                    {submittedResult.weakTopics.map((wt) => (
                      <li key={wt}>• {wt}</li>
                    ))}
                  </ul>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {submittedResult.weakChapterIds.map((chId) => {
                      const ch = GRAMMAR_CHAPTERS.find((c) => c.id === chId);
                      if (!ch) return null;
                      return (
                        <button
                          key={chId}
                          onClick={() => onJumpToChapter(chId)}
                          className="px-4 py-2 rounded-full bg-[#0F294D] hover:bg-[#163868] text-white dark:bg-sky-400 dark:hover:bg-sky-300 dark:text-[#061124] text-xs font-bold inline-flex items-center gap-1.5"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>Review {ch.title}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-900 dark:bg-emerald-500/15 dark:border-emerald-400/35 dark:text-emerald-100 p-4 flex items-center gap-2.5 text-xs">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-300 shrink-0" />
                  <span>
                    Kamal! Is haftay ke saare topics mein aap ka score 100% raha, koi weak topic
                    nahi.
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Questions List */}
          <div className="space-y-4">
            {weeklyQuestions.map((q, idx) => {
              const sel = answers[q.id];
              return (
                <div
                  key={q.id}
                  className="bg-white dark:bg-[#102342] border border-slate-200 dark:border-blue-200/15 rounded-2xl p-4 sm:p-5 space-y-3 shadow-xs"
                >
                  <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>Question {idx + 1}</span>
                    <span>
                      {getCefrForChapter(q.chapterId)} · {q.topicTag}
                    </span>
                  </div>
                  <p className="text-sm sm:text-base font-medium text-[#0B1F3A] dark:text-white">
                    {q.question}
                  </p>
                  <div className="grid sm:grid-cols-2 gap-2">
                    {q.options.map((opt) => (
                      <button
                        key={opt}
                        disabled={Boolean(submittedResult)}
                        onClick={() => setAnswers((p) => ({ ...p, [q.id]: opt }))}
                        className={`text-left px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm min-h-[40px] ${
                          submittedResult && opt === q.correctAnswer
                            ? 'bg-emerald-50 border-emerald-400 text-emerald-900 dark:bg-emerald-500/20 dark:border-emerald-400/50 dark:text-emerald-100'
                            : submittedResult && sel === opt
                            ? 'bg-rose-50 border-rose-400 text-rose-900 dark:bg-rose-500/20 dark:border-rose-400/50 dark:text-rose-100'
                            : sel === opt
                            ? 'bg-[#0F294D] border-[#0F294D] text-white dark:bg-sky-400/25 dark:border-sky-400 dark:text-white'
                            : 'bg-slate-50 border-slate-200 text-[#0B1F3A] hover:bg-blue-50/70 dark:bg-[#0A1931] dark:border-blue-200/15 dark:text-slate-200 dark:hover:bg-[#162F57]'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>

                  {submittedResult && (
                    <div className="text-xs text-slate-600 dark:text-slate-300 pt-1 space-y-0.5">
                      <p>{q.explanation}</p>
                      <p className="text-[#1E3A8A] dark:text-sky-200">{q.explanationUrdu}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {!submittedResult && (
            <button
              disabled={Object.keys(answers).length < weeklyQuestions.length}
              onClick={handleSubmit}
              className="px-6 py-3 rounded-full bg-[#0F294D] hover:bg-[#163868] disabled:opacity-40 text-white dark:bg-sky-400 dark:hover:bg-sky-300 dark:text-[#061124] text-sm font-bold min-h-[44px]"
            >
              Submit Weekly Test ({Object.keys(answers).length}/{weeklyQuestions.length})
            </button>
          )}
        </div>
      )}
    </div>
  );
};
