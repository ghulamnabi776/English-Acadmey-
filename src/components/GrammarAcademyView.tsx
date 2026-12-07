import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  RefreshCw,
  Volume2,
  XCircle,
} from 'lucide-react';
import { CEFR_LEVELS, CefrLevelId, getCefrForChapter } from '../data/cefrLevels';
import { GRAMMAR_CHAPTERS, GrammarChapter } from '../data/grammarCurriculum';
import { LESSON_ROMAN_EXPLANATIONS } from '../data/romanUrduHelpers';
import {
  ChapterMemoryRecord,
  ChapterStatus,
  MistakeEntry,
  SPACED_INTERVAL_LABELS,
} from '../types/learning';
import { speakText } from '../utils/speech';

interface GrammarAcademyViewProps {
  initialChapterId?: string | null;
  initialCefrLevel?: CefrLevelId | null;
  chaptersMap: Record<string, ChapterMemoryRecord>;
  onCompleteLesson: (chapterId: string, lessonId: string) => void;
  onRecordChapterTest: (
    chapterId: string,
    correctCount: number,
    totalCount: number,
    remembered: string[],
    forgotten: string[],
    mistakes: Omit<MistakeEntry, 'id' | 'createdAt' | 'resolvedCount' | 'resolved'>[]
  ) => void;
  onLogMistake: (
    entries: Omit<MistakeEntry, 'id' | 'createdAt' | 'resolvedCount' | 'resolved'>[]
  ) => void;
}

export const GrammarAcademyView: React.FC<GrammarAcademyViewProps> = ({
  initialChapterId,
  initialCefrLevel,
  chaptersMap,
  onCompleteLesson,
  onRecordChapterTest,
  onLogMistake,
}) => {
  const [selectedLevel, setSelectedLevel] = useState<string>(initialCefrLevel || 'all');
  const [activeChapterId, setActiveChapterId] = useState<string | null>(initialChapterId || null);
  const [chapterTab, setChapterTab] = useState<'lessons' | 'exercises' | 'test' | 'memory'>('lessons');

  const [exerciseInputs, setExerciseInputs] = useState<Record<string, string>>({});
  const [exerciseChecked, setExerciseChecked] = useState<Record<string, boolean>>({});

  const [testAnswers, setTestAnswers] = useState<Record<string, string>>({});
  const [testSubmitted, setTestSubmitted] = useState(false);

  useEffect(() => {
    if (initialCefrLevel) {
      setSelectedLevel(initialCefrLevel);
    }
  }, [initialCefrLevel]);

  useEffect(() => {
    if (initialChapterId) {
      setActiveChapterId(initialChapterId);
      setChapterTab('lessons');
      setTestAnswers({});
      setTestSubmitted(false);
    }
  }, [initialChapterId]);

  const activeChapter: GrammarChapter | undefined = GRAMMAR_CHAPTERS.find(
    (c) => c.id === activeChapterId
  );

  const filteredChapters =
    selectedLevel === 'all'
      ? GRAMMAR_CHAPTERS
      : GRAMMAR_CHAPTERS.filter((c) => getCefrForChapter(c.id) === selectedLevel);

  if (!activeChapter) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0B1F3A] dark:text-white">
            Grammar Academy
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-0.5">
            Kisi bhi grammar pattern stack par tap kar ke lesson, mashq aur test kholen
          </p>
        </div>

        {/* Level Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            onClick={() => setSelectedLevel('all')}
            className={`px-3.5 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-colors min-h-[38px] ${
              selectedLevel === 'all'
                ? 'bg-[#0F294D] text-white dark:bg-white dark:text-[#0B1F3A]'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#102342] dark:text-slate-300 dark:hover:bg-[#173059]'
            }`}
          >
            All Patterns ({GRAMMAR_CHAPTERS.length})
          </button>
          {CEFR_LEVELS.map((lvl) => (
            <button
              key={lvl.id}
              onClick={() => setSelectedLevel(lvl.id)}
              className={`px-3.5 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-colors min-h-[38px] ${
                selectedLevel === lvl.id
                  ? 'bg-[#0F294D] text-white dark:bg-white dark:text-[#0B1F3A]'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#102342] dark:text-slate-300 dark:hover:bg-[#173059]'
              }`}
            >
              {lvl.label}
            </button>
          ))}
        </div>

        {/* Pure Pattern-Name-Only Stacks Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-1">
          {filteredChapters.map((ch) => (
            <button
              key={ch.id}
              onClick={() => {
                setActiveChapterId(ch.id);
                setChapterTab('lessons');
                setExerciseInputs({});
                setExerciseChecked({});
                setTestAnswers({});
                setTestSubmitted(false);
              }}
              className="group relative text-left focus-visible:outline-2 focus-visible:outline-[#1E3A8A] dark:focus-visible:outline-sky-400"
            >
              {/* Layered Card Stack Effect */}
              <div
                aria-hidden="true"
                className="absolute inset-x-3 -bottom-2 h-full rounded-2xl bg-slate-200/70 border border-slate-300/70 dark:bg-[#0D1E3A]/60 dark:border-blue-200/10 transition-transform duration-150 group-hover:translate-y-0.5"
              />
              <div
                aria-hidden="true"
                className="absolute inset-x-1.5 -bottom-1 h-full rounded-2xl bg-slate-100 border border-slate-200 dark:bg-[#11264A]/80 dark:border-blue-200/15 transition-transform duration-150 group-hover:translate-y-0.5"
              />
              {/* Front Stack Face — Strictly Pattern Name Only */}
              <div className="relative rounded-2xl bg-white hover:bg-blue-50/50 border border-slate-200 hover:border-[#0F294D]/55 dark:bg-[#13294B] dark:hover:bg-[#193561] dark:border-blue-200/20 dark:hover:border-sky-400/55 px-5 py-6 min-h-[104px] flex items-center justify-center text-center shadow-sm transition-all duration-150 group-hover:-translate-y-0.5">
                <h2 className="text-base font-semibold text-[#0B1F3A] group-hover:text-[#1E3A8A] dark:text-white dark:group-hover:text-sky-200 transition-colors">
                  {ch.title}
                </h2>
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  const record = chaptersMap[activeChapter.id];
  const status: ChapterStatus = record?.status || 'Not Started';

  const handleCheckExercise = (
    exId: string,
    correctAnswer: string,
    prompt: string,
    explanation: string,
    explanationUrdu: string
  ) => {
    const userAns = (exerciseInputs[exId] || '').trim();
    if (!userAns) return;
    setExerciseChecked((prev) => ({ ...prev, [exId]: true }));
    if (userAns.toLowerCase() !== correctAnswer.toLowerCase()) {
      onLogMistake([
        {
          source: 'grammar',
          topicId: activeChapter.id,
          topicTitle: activeChapter.title,
          question: prompt,
          userAnswer: userAns,
          correctAnswer,
          explanation,
          explanationUrdu,
        },
      ]);
    }
  };

  const handleSubmitChapterTest = () => {
    let correct = 0;
    const remembered: string[] = [];
    const forgotten: string[] = [];
    const mistakesToLog: Omit<
      MistakeEntry,
      'id' | 'createdAt' | 'resolvedCount' | 'resolved'
    >[] = [];

    for (const q of activeChapter.chapterTest) {
      const userAns = testAnswers[q.id] || '';
      if (userAns === q.correctAnswer) {
        correct += 1;
        remembered.push(q.topicTag);
      } else {
        forgotten.push(q.topicTag);
        mistakesToLog.push({
          source: 'grammar',
          topicId: activeChapter.id,
          topicTitle: `${activeChapter.title}: ${q.topicTag}`,
          question: q.question,
          userAnswer: userAns || '(No answer)',
          correctAnswer: q.correctAnswer,
          explanation: q.explanation,
          explanationUrdu: q.explanationUrdu,
        });
      }
    }

    onRecordChapterTest(
      activeChapter.id,
      correct,
      activeChapter.chapterTest.length,
      remembered,
      forgotten,
      mistakesToLog
    );
    setTestSubmitted(true);
  };

  const testCorrectCount = activeChapter.chapterTest.filter(
    (q) => testAnswers[q.id] === q.correctAnswer
  ).length;

  return (
    <div className="space-y-6">
      {/* Chapter Header */}
      <div className="space-y-3 border-b border-slate-200 dark:border-blue-200/15 pb-4">
        <button
          onClick={() => setActiveChapterId(null)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#0B1F3A] dark:text-slate-300 dark:hover:text-white min-h-[36px]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>All Grammar Stacks</span>
        </button>

        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#1E3A8A] dark:text-sky-300">
              Pattern {activeChapter.number} · {activeChapter.levelLabel}
            </p>
            <h1 className="text-xl sm:text-2xl font-bold text-[#0B1F3A] dark:text-white mt-0.5">
              {activeChapter.title}
            </h1>
            <p className="text-sm text-[#1E3A8A] dark:text-sky-200 mt-1">
              {activeChapter.titleUrdu}
            </p>
          </div>
          <div className="text-right tabular-nums">
            <p className="text-xs text-slate-500 dark:text-slate-400">Status: {status}</p>
            <p className="text-lg font-bold text-[#0B1F3A] dark:text-white">
              {record?.masteryPct || 0}% Mastery
            </p>
          </div>
        </div>

        {/* Sub-Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          {[
            { id: 'lessons', label: `Lessons (${activeChapter.lessons.length})` },
            { id: 'exercises', label: `Exercises (${activeChapter.exercises.length})` },
            { id: 'test', label: `Chapter Test (${activeChapter.chapterTest.length} MCQs)` },
            { id: 'memory', label: 'Memory Tracker' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setChapterTab(tab.id as typeof chapterTab)}
              className={`px-3.5 py-2 rounded-full text-xs font-semibold transition-colors whitespace-nowrap min-h-[38px] ${
                chapterTab === tab.id
                  ? 'bg-[#0F294D] text-white dark:bg-white dark:text-[#0B1F3A]'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#102342] dark:text-slate-300 dark:hover:bg-[#173059]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: Lessons */}
      {chapterTab === 'lessons' && (
        <div className="space-y-8">
          {activeChapter.lessons.map((lesson, idx) => {
            const isDone = record?.lessonsCompleted.includes(lesson.id);
            const romanText = LESSON_ROMAN_EXPLANATIONS[lesson.id] || lesson.urduExplanation;
            return (
              <div
                key={lesson.id}
                className="space-y-4 pb-6 border-b border-slate-200 dark:border-blue-200/15 last:border-b-0"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="text-xs text-[#1E3A8A] dark:text-sky-300 font-semibold">
                      Lesson {idx + 1}
                    </span>
                    <h2 className="text-lg font-semibold text-[#0B1F3A] dark:text-white">
                      {lesson.title}
                    </h2>
                    <p className="text-sm text-[#1E3A8A] dark:text-sky-200">{lesson.titleUrdu}</p>
                  </div>
                  <button
                    onClick={() => onCompleteLesson(activeChapter.id, lesson.id)}
                    className={`px-4 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors min-h-[38px] ${
                      isDone
                        ? 'bg-emerald-50 border border-emerald-400 text-emerald-800 dark:bg-emerald-500/20 dark:border-emerald-400/35 dark:text-emerald-200'
                        : 'bg-[#0F294D] hover:bg-[#163868] text-white dark:bg-sky-400 dark:hover:bg-sky-300 dark:text-[#061124]'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{isDone ? 'Lesson Completed' : 'Mark Complete'}</span>
                  </button>
                </div>

                {/* Clean Roman Urdu + English Explanation */}
                <div className="space-y-3 bg-white dark:bg-[#102342] border border-slate-200 dark:border-blue-200/15 rounded-2xl p-4 sm:p-5 shadow-xs">
                  <div className="space-y-1">
                    <span className="text-xs font-semibold text-[#1E3A8A] dark:text-sky-300">
                      Aasaan Roman Urdu Samajh
                    </span>
                    <p className="text-sm text-[#0B1F3A] dark:text-white leading-relaxed">
                      {romanText}
                    </p>
                  </div>
                  <div className="h-px bg-slate-200 dark:bg-blue-200/15" />
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {lesson.englishExplanation}
                  </p>
                </div>

                {/* Key Rules */}
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Core Rules & Formulas
                  </h3>
                  <ul className="space-y-1.5">
                    {lesson.rules.map((r, rIdx) => (
                      <li
                        key={rIdx}
                        className="text-sm text-[#0B1F3A] dark:text-slate-200 flex items-start gap-2"
                      >
                        <span className="text-[#1E3A8A] dark:text-sky-300 mt-0.5">•</span>
                        <span>{r}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Bilingual Examples */}
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Examples (Click to Listen)
                  </h3>
                  <div className="divide-y divide-slate-200 dark:divide-blue-200/12 bg-white dark:bg-[#0D1E3B] rounded-2xl border border-slate-200 dark:border-blue-200/15 px-4 shadow-xs">
                    {lesson.examples.map((ex, eIdx) => (
                      <div key={eIdx} className="py-3 flex items-center justify-between gap-3">
                        <div className="space-y-1">
                          <p className="text-sm font-medium text-[#0B1F3A] dark:text-white">
                            {ex.en}
                          </p>
                          <p className="text-xs sm:text-sm text-[#1E3A8A] dark:text-sky-200">
                            {ex.ur}
                          </p>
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
            );
          })}

          <div className="flex justify-end">
            <button
              onClick={() => setChapterTab('exercises')}
              className="px-5 py-2.5 rounded-full bg-[#0F294D] hover:bg-[#163868] text-white dark:bg-white dark:text-[#0B1F3A] dark:hover:bg-blue-50 text-sm font-semibold transition-colors min-h-[42px]"
            >
              Next: Practice Exercises →
            </button>
          </div>
        </div>
      )}

      {/* TAB 2: Interactive Lesson Exercises */}
      {chapterTab === 'exercises' && (
        <div className="space-y-5">
          {activeChapter.exercises.map((ex, idx) => {
            const val = exerciseInputs[ex.id] || '';
            const checked = exerciseChecked[ex.id];
            const isCorrect = val.trim().toLowerCase() === ex.answer.toLowerCase();

            return (
              <div
                key={ex.id}
                className="bg-white dark:bg-[#102342] border border-slate-200 dark:border-blue-200/15 rounded-2xl p-5 space-y-3 shadow-xs"
              >
                <p className="text-xs text-slate-500 dark:text-slate-400">Exercise {idx + 1}</p>
                <p className="text-base font-medium text-[#0B1F3A] dark:text-white">{ex.prompt}</p>

                {ex.type === 'fill' ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={val}
                      onChange={(e) => {
                        setExerciseInputs((p) => ({ ...p, [ex.id]: e.target.value }));
                        setExerciseChecked((p) => ({ ...p, [ex.id]: false }));
                      }}
                      placeholder="Type your answer..."
                      className="flex-1 min-w-[180px] bg-slate-50 dark:bg-[#08152B] border border-slate-300 dark:border-blue-300/20 rounded-xl px-3.5 py-2.5 text-sm text-[#0B1F3A] dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#0F294D] dark:focus:border-sky-400"
                    />
                    <button
                      onClick={() =>
                        handleCheckExercise(
                          ex.id,
                          ex.answer,
                          ex.prompt,
                          ex.explanation,
                          ex.explanationUrdu
                        )
                      }
                      className="px-4 py-2.5 rounded-xl bg-[#0F294D] hover:bg-[#163868] text-white dark:bg-sky-400 dark:hover:bg-sky-300 dark:text-[#061124] text-xs font-semibold min-h-[40px]"
                    >
                      Check Answer
                    </button>
                  </div>
                ) : (
                  <div className="grid sm:grid-cols-2 gap-2">
                    {ex.options?.map((opt) => (
                      <button
                        key={opt}
                        onClick={() => {
                          setExerciseInputs((p) => ({ ...p, [ex.id]: opt }));
                          setExerciseChecked((p) => ({ ...p, [ex.id]: true }));
                          if (opt !== ex.answer) {
                            onLogMistake([
                              {
                                source: 'grammar',
                                topicId: activeChapter.id,
                                topicTitle: activeChapter.title,
                                question: ex.prompt,
                                userAnswer: opt,
                                correctAnswer: ex.answer,
                                explanation: ex.explanation,
                                explanationUrdu: ex.explanationUrdu,
                              },
                            ]);
                          }
                        }}
                        className={`text-left px-4 py-2.5 rounded-xl border text-sm transition-colors min-h-[42px] ${
                          checked && opt === ex.answer
                            ? 'bg-emerald-50 border-emerald-400 text-emerald-900 dark:bg-emerald-500/20 dark:border-emerald-400/50 dark:text-emerald-100'
                            : checked && val === opt && opt !== ex.answer
                            ? 'bg-rose-50 border-rose-400 text-rose-900 dark:bg-rose-500/20 dark:border-rose-400/50 dark:text-rose-100'
                            : val === opt
                            ? 'bg-[#0F294D] border-[#0F294D] text-white dark:bg-sky-400/25 dark:border-sky-400 dark:text-white'
                            : 'bg-slate-50 border-slate-200 text-[#0B1F3A] hover:bg-blue-50/70 dark:bg-[#0A1931] dark:border-blue-200/15 dark:text-slate-200 dark:hover:bg-[#162F57]'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                )}

                {checked && (
                  <div
                    className={`rounded-xl p-3.5 text-xs space-y-1 ${
                      isCorrect
                        ? 'bg-emerald-50 border border-emerald-300 text-emerald-900 dark:bg-emerald-500/15 dark:border-emerald-400/30 dark:text-emerald-100'
                        : 'bg-rose-50 border border-rose-300 text-rose-900 dark:bg-rose-500/15 dark:border-rose-400/30 dark:text-rose-100'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-semibold">
                      {isCorrect ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-300" />
                      ) : (
                        <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-300" />
                      )}
                      <span>
                        {isCorrect
                          ? 'Correct!'
                          : `Incorrect — Correct answer: "${ex.answer}" (Saved to Mistake Notebook)`}
                      </span>
                    </div>
                    <p className="text-slate-700 dark:text-slate-200">{ex.explanation}</p>
                    <p className="text-sm text-[#1E3A8A] dark:text-sky-100">{ex.explanationUrdu}</p>
                  </div>
                )}
              </div>
            );
          })}

          <div className="flex justify-end">
            <button
              onClick={() => setChapterTab('test')}
              className="px-5 py-2.5 rounded-full bg-[#0F294D] hover:bg-[#163868] text-white dark:bg-white dark:text-[#0B1F3A] dark:hover:bg-blue-50 text-sm font-semibold transition-colors min-h-[42px]"
            >
              Take Chapter Mastery Test →
            </button>
          </div>
        </div>
      )}

      {/* TAB 3: Chapter Mastery Test */}
      {chapterTab === 'test' && (
        <div className="space-y-5">
          {testSubmitted && (
            <div className="rounded-2xl bg-[#0F294D] text-white dark:bg-gradient-to-r dark:from-[#122B54] dark:to-[#1E4482] border border-[#0F294D] dark:border-sky-400/35 p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs text-sky-200 font-medium">Chapter Test Completed</p>
                <p className="text-2xl font-bold text-white tabular-nums mt-0.5">
                  {testCorrectCount} / {activeChapter.chapterTest.length} (
                  {Math.round((testCorrectCount / activeChapter.chapterTest.length) * 100)}%)
                </p>
                <p className="text-xs text-blue-100 mt-1">
                  {testCorrectCount / activeChapter.chapterTest.length >= 0.7
                    ? 'Passed! Spaced repetition interval advanced.'
                    : 'Score below 70%. Chapter flagged for Same-Day revision and wrong answers saved to Mistake Notebook.'}
                </p>
              </div>
              <button
                onClick={() => {
                  setTestAnswers({});
                  setTestSubmitted(false);
                }}
                className="px-4 py-2 rounded-full bg-white text-[#0F294D] hover:bg-blue-50 text-xs font-semibold inline-flex items-center gap-1.5 min-h-[38px]"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Retake Test</span>
              </button>
            </div>
          )}

          {activeChapter.chapterTest.map((q, idx) => {
            const selected = testAnswers[q.id];
            const isCorrect = selected === q.correctAnswer;

            return (
              <div
                key={q.id}
                className="bg-white dark:bg-[#102342] border border-slate-200 dark:border-blue-200/15 rounded-2xl p-5 space-y-3 shadow-xs"
              >
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>Question {idx + 1}</span>
                  <span>{q.topicTag}</span>
                </div>
                <p className="text-base font-medium text-[#0B1F3A] dark:text-white">{q.question}</p>

                <div className="grid sm:grid-cols-2 gap-2">
                  {q.options.map((opt) => {
                    let style =
                      'bg-slate-50 border-slate-200 text-[#0B1F3A] hover:bg-blue-50/70 dark:bg-[#0A1931] dark:border-blue-200/15 dark:text-slate-200 dark:hover:bg-[#162F57]';
                    if (testSubmitted) {
                      if (opt === q.correctAnswer) {
                        style =
                          'bg-emerald-50 border-emerald-400 text-emerald-900 dark:bg-emerald-500/20 dark:border-emerald-400/50 dark:text-emerald-100';
                      } else if (selected === opt && opt !== q.correctAnswer) {
                        style =
                          'bg-rose-50 border-rose-400 text-rose-900 dark:bg-rose-500/20 dark:border-rose-400/50 dark:text-rose-100';
                      }
                    } else if (selected === opt) {
                      style =
                        'bg-[#0F294D] border-[#0F294D] text-white dark:bg-sky-400/25 dark:border-sky-400 dark:text-white';
                    }

                    return (
                      <button
                        key={opt}
                        disabled={testSubmitted}
                        onClick={() => setTestAnswers((p) => ({ ...p, [q.id]: opt }))}
                        className={`text-left px-4 py-2.5 rounded-xl border text-sm transition-colors min-h-[42px] ${style}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {testSubmitted && (
                  <div className="pt-2 border-t border-slate-200 dark:border-blue-200/15 text-xs space-y-1">
                    <p
                      className={
                        isCorrect
                          ? 'text-emerald-700 dark:text-emerald-300 font-semibold'
                          : 'text-rose-700 dark:text-rose-300 font-semibold'
                      }
                    >
                      {isCorrect ? 'Correct' : `Incorrect · Correct: ${q.correctAnswer}`}
                    </p>
                    <p className="text-slate-600 dark:text-slate-300">{q.explanation}</p>
                    <p className="text-sm text-[#1E3A8A] dark:text-sky-200">{q.explanationUrdu}</p>
                  </div>
                )}
              </div>
            );
          })}

          {!testSubmitted && (
            <button
              onClick={handleSubmitChapterTest}
              disabled={Object.keys(testAnswers).length < activeChapter.chapterTest.length}
              className="w-full sm:w-auto px-6 py-3 rounded-full bg-[#0F294D] hover:bg-[#163868] disabled:opacity-40 disabled:cursor-not-allowed text-white dark:bg-sky-400 dark:hover:bg-sky-300 dark:text-[#061124] text-sm font-semibold transition-colors min-h-[44px]"
            >
              Submit Chapter Test ({Object.keys(testAnswers).length}/{activeChapter.chapterTest.length})
            </button>
          )}
        </div>
      )}

      {/* TAB 4: Chapter Memory Tracker */}
      {chapterTab === 'memory' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white dark:bg-[#102342] border border-slate-200 dark:border-blue-200/15 rounded-2xl p-4 shadow-xs">
              <p className="text-xs text-slate-500 dark:text-slate-400">Chapter Status</p>
              <p className="text-base font-semibold text-[#0B1F3A] dark:text-white mt-1">
                {status}
              </p>
            </div>
            <div className="bg-white dark:bg-[#102342] border border-slate-200 dark:border-blue-200/15 rounded-2xl p-4 shadow-xs">
              <p className="text-xs text-slate-500 dark:text-slate-400">Mastery</p>
              <p className="text-base font-semibold text-[#0B1F3A] dark:text-white tabular-nums mt-1">
                {record?.masteryPct || 0}%
              </p>
            </div>
            <div className="bg-white dark:bg-[#102342] border border-slate-200 dark:border-blue-200/15 rounded-2xl p-4 shadow-xs">
              <p className="text-xs text-slate-500 dark:text-slate-400">Correct / Wrong</p>
              <p className="text-base font-semibold text-[#0B1F3A] dark:text-white tabular-nums mt-1">
                {record?.correctCount || 0} / {record?.incorrectCount || 0}
              </p>
            </div>
            <div className="bg-white dark:bg-[#102342] border border-slate-200 dark:border-blue-200/15 rounded-2xl p-4 shadow-xs">
              <p className="text-xs text-slate-500 dark:text-slate-400">Revision Stage</p>
              <p className="text-base font-semibold text-[#1E3A8A] dark:text-sky-300 mt-1">
                {SPACED_INTERVAL_LABELS[record?.intervalStage || 0]}
              </p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="bg-white dark:bg-[#102342] border border-slate-200 dark:border-blue-200/15 rounded-2xl p-4 space-y-2 shadow-xs">
              <h3 className="text-sm font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                <span>Remembered Topics</span>
              </h3>
              {record?.rememberedTopics.length ? (
                <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-200">
                  {record.rememberedTopics.map((t) => (
                    <li key={t}>• {t}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Complete the chapter test to track remembered topics.
                </p>
              )}
            </div>

            <div className="bg-white dark:bg-[#102342] border border-slate-200 dark:border-blue-200/15 rounded-2xl p-4 space-y-2 shadow-xs">
              <h3 className="text-sm font-semibold text-[#1E3A8A] dark:text-sky-300 flex items-center gap-1.5">
                <BookOpen className="w-4 h-4" />
                <span>Forgotten / Needs Revision</span>
              </h3>
              {record?.forgottenTopics.length ? (
                <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-200">
                  {record.forgottenTopics.map((t) => (
                    <li key={t}>• {t}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No forgotten topics recorded for this chapter.
                </p>
              )}
            </div>
          </div>

          <div className="bg-white dark:bg-[#102342] border border-slate-200 dark:border-blue-200/15 rounded-2xl p-4 space-y-2 shadow-xs">
            <h3 className="text-sm font-semibold text-[#0B1F3A] dark:text-white">
              Revision & Test History
            </h3>
            {record?.reviewHistory.length ? (
              <div className="divide-y divide-slate-200 dark:divide-blue-200/12">
                {record.reviewHistory.map((h, i) => (
                  <div key={i} className="py-2 flex items-center justify-between text-xs">
                    <span className="text-slate-600 dark:text-slate-300">
                      {new Date(h.date).toLocaleDateString()} ·{' '}
                      {new Date(h.date).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                    <span
                      className={`font-semibold tabular-nums ${
                        h.passed
                          ? 'text-emerald-700 dark:text-emerald-300'
                          : 'text-[#1E3A8A] dark:text-sky-300'
                      }`}
                    >
                      {h.score}% ({h.passed ? 'Passed' : 'Needs Revision'})
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No test history recorded yet.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
