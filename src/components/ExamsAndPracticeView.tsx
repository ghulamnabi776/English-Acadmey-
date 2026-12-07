import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookX,
  CheckCircle2,
  Clock,
  FileCheck2,
  RotateCcw,
} from 'lucide-react';
import { CEFR_LEVELS, CefrLevelId } from '../data/cefrLevels';
import { GRAMMAR_CHAPTERS } from '../data/grammarCurriculum';
import {
  ERROR_CORRECTIONS,
  FILL_IN_BLANKS,
  SENTENCE_FORMATIONS,
} from '../data/practiceAndExams';
import { ExamResult, ExamType, MistakeEntry } from '../types/learning';

interface ExamsAndPracticeViewProps {
  initialTab?: 'practice' | 'exams' | 'mistakes';
  activeCefrLevel?: CefrLevelId;
  mistakes: MistakeEntry[];
  exams: ExamResult[];
  onLogMistakes: (
    entries: Omit<MistakeEntry, 'id' | 'createdAt' | 'resolvedCount' | 'resolved'>[]
  ) => void;
  onMarkMistakePracticed: (mistakeId: string, correctNow: boolean) => void;
  onRecordExam: (
    exam: Omit<ExamResult, 'id' | 'date'>,
    mistakes: Omit<MistakeEntry, 'id' | 'createdAt' | 'resolvedCount' | 'resolved'>[]
  ) => void;
}

interface BuiltExamQuestion {
  id: string;
  topicTitle: string;
  question: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  explanationUrdu: string;
}

const EXAM_BLUEPRINTS: {
  type: ExamType;
  title: string;
  subtitle: string;
  questionCount: number;
}[] = [
  {
    type: 'daily',
    title: 'Daily Practice Test',
    subtitle: 'Quick mixed check on grammar & error correction',
    questionCount: 8,
  },
  {
    type: 'weekly',
    title: 'Weekly Mock Test',
    subtitle: 'Multi-chapter tenses, prepositions, modals & voice',
    questionCount: 12,
  },
  {
    type: 'monthly',
    title: 'Monthly Comprehensive Exam',
    subtitle: 'Full Zero-to-Hero assessment across all modules',
    questionCount: 18,
  },
  {
    type: 'quarterly',
    title: 'Quarterly Level Assessment',
    subtitle: 'Diagnostic placement from A0 Zero to C1/C2 Hero',
    questionCount: 22,
  },
];

export const ExamsAndPracticeView: React.FC<ExamsAndPracticeViewProps> = ({
  initialTab,
  activeCefrLevel,
  mistakes,
  exams,
  onLogMistakes,
  onMarkMistakePracticed,
  onRecordExam,
}) => {
  const [tab, setTab] = useState<'practice' | 'exams' | 'mistakes'>(initialTab || 'practice');
  const [practiceMode, setPracticeMode] = useState<'blanks' | 'formation' | 'correction'>('blanks');
  const [practiceLevelFilter, setPracticeLevelFilter] = useState<'all' | CefrLevelId>('all');
  const [selectedExamCefr, setSelectedExamCefr] = useState<'all' | CefrLevelId>('all');

  useEffect(() => {
    if (initialTab) setTab(initialTab);
  }, [initialTab]);

  const [blankIdx, setBlankIdx] = useState(0);
  const [blankInput, setBlankInput] = useState('');
  const [blankChecked, setBlankChecked] = useState(false);

  const [formIdx, setFormIdx] = useState(0);
  const [pickedWords, setPickedWords] = useState<string[]>([]);
  const [formChecked, setFormChecked] = useState(false);

  const [errIdx, setErrIdx] = useState(0);
  const [errChoice, setErrChoice] = useState<string | null>(null);

  const [activeExamType, setActiveExamType] = useState<ExamType | null>(null);
  const [examTitleOverride, setExamTitleOverride] = useState<string | null>(null);
  const [examQuestions, setExamQuestions] = useState<BuiltExamQuestion[]>([]);
  const [examAnswers, setExamAnswers] = useState<Record<string, string>>({});
  const [examStartedAt, setExamStartedAt] = useState<number>(0);
  const [examElapsedSec, setExamElapsedSec] = useState(0);
  const [examResult, setExamResult] = useState<{
    score: number;
    total: number;
    pct: number;
    weakTopics: string[];
    estimatedLevel?: string;
    previousPct?: number;
  } | null>(null);

  const [repeatInput, setRepeatInput] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!activeExamType || examResult) return;
    const t = window.setInterval(() => {
      setExamElapsedSec(Math.floor((Date.now() - examStartedAt) / 1000));
    }, 1000);
    return () => window.clearInterval(t);
  }, [activeExamType, examStartedAt, examResult]);

  const allBankQuestions = useMemo<(BuiltExamQuestion & { cefrLevel: CefrLevelId })[]>(() => {
    const chapterLevelLookup = new Map<string, CefrLevelId>();
    for (const lvl of CEFR_LEVELS) {
      for (const chId of lvl.chapterIds) {
        chapterLevelLookup.set(chId, lvl.id);
      }
    }
    const grammarQs = GRAMMAR_CHAPTERS.flatMap((ch) =>
      ch.chapterTest.map((q) => ({
        id: q.id,
        cefrLevel: chapterLevelLookup.get(ch.id) || ('A1' as CefrLevelId),
        topicTitle: `${ch.title} (${q.topicTag})`,
        question: q.question,
        options: q.options,
        correctAnswer: q.correctAnswer,
        explanation: q.explanation,
        explanationUrdu: q.explanationUrdu,
      }))
    );
    const errorQs = ERROR_CORRECTIONS.map((ec) => ({
      id: ec.id,
      cefrLevel: ec.cefrLevel,
      topicTitle: `Error Correction: ${ec.topicTitle}`,
      question: `Correct the sentence: "${ec.faultySentence}"`,
      options: ec.options,
      correctAnswer: ec.correctSentence,
      explanation: ec.explanation,
      explanationUrdu: ec.explanationUrdu,
    }));
    return [...grammarQs, ...errorQs];
  }, []);

  const startExam = (type: ExamType, levelScope: 'all' | CefrLevelId = selectedExamCefr) => {
    const bp = EXAM_BLUEPRINTS.find((b) => b.type === type)!;
    const pool =
      levelScope === 'all'
        ? allBankQuestions
        : allBankQuestions.filter((q) => q.cefrLevel === levelScope);
    const shuffled = [...(pool.length > 0 ? pool : allBankQuestions)].sort(
      () => Math.random() - 0.5
    );
    setExamQuestions(shuffled.slice(0, Math.min(bp.questionCount, shuffled.length)));
    setActiveExamType(type);
    setExamTitleOverride(levelScope === 'all' ? bp.title : `${levelScope} ${bp.title}`);
    setExamAnswers({});
    setExamResult(null);
    setExamStartedAt(Date.now());
    setExamElapsedSec(0);
  };

  const submitExam = () => {
    if (!activeExamType) return;
    const bp = EXAM_BLUEPRINTS.find((b) => b.type === activeExamType)!;
    let score = 0;
    const weakSet = new Set<string>();
    const wrongList: Omit<MistakeEntry, 'id' | 'createdAt' | 'resolvedCount' | 'resolved'>[] = [];

    for (const q of examQuestions) {
      const ans = examAnswers[q.id] || '';
      if (ans === q.correctAnswer) {
        score += 1;
      } else {
        weakSet.add(q.topicTitle);
        wrongList.push({
          source: 'exam',
          topicId: q.id,
          topicTitle: q.topicTitle,
          question: q.question,
          userAnswer: ans || '(No answer)',
          correctAnswer: q.correctAnswer,
          explanation: q.explanation,
          explanationUrdu: q.explanationUrdu,
        });
      }
    }

    const total = examQuestions.length;
    const pct = total > 0 ? Math.round((score / total) * 100) : 0;
    const weakTopics = Array.from(weakSet);

    let estimatedLevel: string | undefined;
    if (activeExamType === 'quarterly') {
      if (pct >= 88) estimatedLevel = 'Hero Fluency (C1-C2)';
      else if (pct >= 72) estimatedLevel = 'Upper-Intermediate (B2)';
      else if (pct >= 55) estimatedLevel = 'Intermediate (B1)';
      else if (pct >= 35) estimatedLevel = 'Beginner (A1-A2)';
      else estimatedLevel = 'Zero Foundation (A0)';
    }

    const prevSameType = exams.find((e) => e.type === activeExamType);

    onRecordExam(
      {
        type: activeExamType,
        title: examTitleOverride || bp.title,
        score,
        total,
        percentage: pct,
        weakTopics,
        wrongCount: total - score,
        durationSeconds: examElapsedSec,
        estimatedLevel,
      },
      wrongList
    );

    setExamResult({
      score,
      total,
      pct,
      weakTopics,
      estimatedLevel,
      previousPct: prevSameType?.percentage,
    });
  };

  const filteredBlanks = useMemo(() => {
    if (practiceLevelFilter === 'all') return FILL_IN_BLANKS;
    const matched = FILL_IN_BLANKS.filter((i) => i.cefrLevel === practiceLevelFilter);
    return matched.length > 0 ? matched : FILL_IN_BLANKS;
  }, [practiceLevelFilter]);

  const filteredFormations = useMemo(() => {
    if (practiceLevelFilter === 'all') return SENTENCE_FORMATIONS;
    const matched = SENTENCE_FORMATIONS.filter((i) => i.cefrLevel === practiceLevelFilter);
    return matched.length > 0 ? matched : SENTENCE_FORMATIONS;
  }, [practiceLevelFilter]);

  const filteredErrors = useMemo(() => {
    if (practiceLevelFilter === 'all') return ERROR_CORRECTIONS;
    const matched = ERROR_CORRECTIONS.filter((i) => i.cefrLevel === practiceLevelFilter);
    return matched.length > 0 ? matched : ERROR_CORRECTIONS;
  }, [practiceLevelFilter]);

  const activeBlank = filteredBlanks[blankIdx % filteredBlanks.length];
  const activeForm = filteredFormations[formIdx % filteredFormations.length];
  const activeErr = filteredErrors[errIdx % filteredErrors.length];

  const remainingWords = activeForm.words.filter((w) => {
    const totalInPrompt = activeForm.words.filter((x) => x === w).length;
    const pickedCount = pickedWords.filter((x) => x === w).length;
    return pickedCount < totalInPrompt;
  });

  const activeMistakes = mistakes.filter((m) => !m.resolved);
  const resolvedMistakes = mistakes.filter((m) => m.resolved);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-[#0B1F3A] dark:text-white">
          Practice, Exams & Mistakes
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-0.5">
          Fill-in-the-blanks, sentence formation, error correction, examinations & Mistake Notebook
        </p>
      </div>

      {/* Top Tabs */}
      <div className="flex flex-wrap items-center gap-1.5">
        {[
          { id: 'practice', label: 'Targeted Practice' },
          { id: 'exams', label: `Examinations (${exams.length})` },
          { id: 'mistakes', label: `Mistake Notebook (${activeMistakes.length})` },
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

      {/* TAB 1: TARGETED PRACTICE */}
      {tab === 'practice' && (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'blanks', label: 'Fill in the Blanks' },
              { id: 'formation', label: 'Sentence Formation' },
              { id: 'correction', label: 'Error Correction' },
            ].map((m) => (
              <button
                key={m.id}
                onClick={() => setPracticeMode(m.id as typeof practiceMode)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors ${
                  practiceMode === m.id
                    ? 'bg-[#0F294D] text-white dark:bg-sky-400 dark:text-[#061124] font-semibold'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#102342] dark:text-slate-300 dark:hover:bg-[#173059]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 mr-1">
              Level:
            </span>
            {(['all', 'A1', 'A2', 'B1', 'B2', 'C1-C2'] as const).map((lvl) => (
              <button
                key={lvl}
                onClick={() => {
                  setPracticeLevelFilter(lvl);
                  setBlankIdx(0);
                  setBlankInput('');
                  setBlankChecked(false);
                  setFormIdx(0);
                  setPickedWords([]);
                  setFormChecked(false);
                  setErrIdx(0);
                  setErrChoice(null);
                }}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                  practiceLevelFilter === lvl
                    ? 'bg-[#0F294D] text-white dark:bg-[#FFB02E] dark:text-[#040C18]'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#102342] dark:text-slate-300'
                }`}
              >
                {lvl === 'all' ? 'All Levels' : lvl}
                {activeCefrLevel === lvl ? ' ★' : ''}
              </button>
            ))}
          </div>

          {practiceMode === 'blanks' && (
            <div className="bg-white dark:bg-[#102342] border border-slate-200 dark:border-blue-200/15 rounded-2xl p-5 space-y-4 shadow-xs">
              <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>
                  {activeBlank.cefrLevel} · {activeBlank.topicTitle}
                </span>
                <span className="tabular-nums">
                  {(blankIdx % filteredBlanks.length) + 1} / {filteredBlanks.length}
                </span>
              </div>
              <p className="text-lg font-semibold text-[#0B1F3A] dark:text-white">
                {activeBlank.sentence}
              </p>
              <p className="text-sm text-[#1E3A8A] dark:text-sky-200">{activeBlank.hintUrdu}</p>

              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={blankInput}
                  onChange={(e) => {
                    setBlankInput(e.target.value);
                    setBlankChecked(false);
                  }}
                  placeholder="Type missing word..."
                  className="flex-1 min-w-[180px] bg-slate-50 dark:bg-[#08152B] border border-slate-300 dark:border-blue-300/20 rounded-xl px-4 py-2.5 text-sm text-[#0B1F3A] dark:text-white focus:outline-none focus:border-[#0F294D] dark:focus:border-sky-400"
                />
                <button
                  onClick={() => {
                    if (!blankInput.trim()) return;
                    setBlankChecked(true);
                    if (blankInput.trim().toLowerCase() !== activeBlank.answer.toLowerCase()) {
                      onLogMistakes([
                        {
                          source: 'practice',
                          topicId: activeBlank.topicId,
                          topicTitle: activeBlank.topicTitle,
                          question: activeBlank.sentence,
                          userAnswer: blankInput.trim(),
                          correctAnswer: activeBlank.answer,
                          explanation: activeBlank.explanation,
                          explanationUrdu: activeBlank.explanationUrdu,
                        },
                      ]);
                    }
                  }}
                  className="px-5 py-2.5 rounded-xl bg-[#0F294D] hover:bg-[#163868] text-white dark:bg-sky-400 dark:hover:bg-sky-300 dark:text-[#061124] text-xs font-semibold min-h-[40px]"
                >
                  Check
                </button>
              </div>

              {blankChecked && (
                <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-blue-200/15 text-xs">
                  {blankInput.trim().toLowerCase() === activeBlank.answer.toLowerCase() ? (
                    <p className="text-emerald-700 dark:text-emerald-300 font-semibold">Correct!</p>
                  ) : (
                    <p className="text-rose-700 dark:text-rose-300 font-semibold">
                      Incorrect · Correct word: “{activeBlank.answer}” (Saved to Mistake Notebook)
                    </p>
                  )}
                  <p className="text-slate-600 dark:text-slate-300">{activeBlank.explanation}</p>
                  <p className="text-sm text-[#1E3A8A] dark:text-sky-200">
                    {activeBlank.explanationUrdu}
                  </p>
                </div>
              )}

              <div className="flex justify-end">
                <button
                  onClick={() => {
                    setBlankIdx((i) => i + 1);
                    setBlankInput('');
                    setBlankChecked(false);
                  }}
                  className="text-xs font-semibold text-[#1E3A8A] hover:text-[#0B1F3A] dark:text-sky-300 dark:hover:text-sky-200"
                >
                  Next Sentence →
                </button>
              </div>
            </div>
          )}

          {practiceMode === 'formation' && (
            <div className="bg-white dark:bg-[#102342] border border-slate-200 dark:border-blue-200/15 rounded-2xl p-5 space-y-4 shadow-xs">
              <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>
                  {activeForm.cefrLevel} · {activeForm.topicTitle}
                </span>
                <span className="tabular-nums">
                  {(formIdx % filteredFormations.length) + 1} / {filteredFormations.length}
                </span>
              </div>
              <p className="text-base sm:text-lg font-medium text-[#0B1F3A] dark:text-sky-100">
                {activeForm.urduPrompt}
              </p>

              {/* Built sentence tray */}
              <div className="min-h-[56px] bg-slate-50 dark:bg-[#08152B] border border-slate-200 dark:border-blue-200/15 rounded-xl p-3 flex flex-wrap gap-2 items-center">
                {pickedWords.length === 0 ? (
                  <span className="text-xs text-slate-400 dark:text-slate-500">
                    Tap word tiles below in the right English order...
                  </span>
                ) : (
                  pickedWords.map((w, idx) => (
                    <button
                      key={`${w}-${idx}`}
                      onClick={() => {
                        setFormChecked(false);
                        setPickedWords((p) => p.filter((_, i) => i !== idx));
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#0F294D] text-white dark:bg-sky-400/25 dark:border dark:border-sky-400/40 dark:text-white text-sm font-medium"
                    >
                      {w}
                    </button>
                  ))
                )}
              </div>

              {/* Available tiles */}
              <div className="flex flex-wrap gap-2">
                {remainingWords.map((w, idx) => (
                  <button
                    key={`${w}-${idx}`}
                    onClick={() => {
                      setFormChecked(false);
                      setPickedWords((p) => [...p, w]);
                    }}
                    className="px-3.5 py-2 rounded-lg bg-slate-100 hover:bg-blue-50 border border-slate-200 text-sm text-[#0B1F3A] dark:bg-[#162F57] dark:hover:bg-[#1E3D70] dark:border-blue-200/15 dark:text-slate-100"
                  >
                    {w}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  onClick={() => {
                    setPickedWords([]);
                    setFormChecked(false);
                  }}
                  className="text-xs text-slate-500 hover:text-[#0B1F3A] dark:text-slate-400 dark:hover:text-white inline-flex items-center gap-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Tiles</span>
                </button>

                <div className="flex gap-2">
                  <button
                    disabled={pickedWords.length === 0}
                    onClick={() => {
                      setFormChecked(true);
                      const formed = pickedWords.join(' ').trim();
                      if (formed.toLowerCase() !== activeForm.correctSentence.toLowerCase()) {
                        onLogMistakes([
                          {
                            source: 'practice',
                            topicId: activeForm.topicId,
                            topicTitle: activeForm.topicTitle,
                            question: `Form sentence: ${activeForm.urduPrompt}`,
                            userAnswer: formed,
                            correctAnswer: activeForm.correctSentence,
                            explanation: activeForm.explanation,
                            explanationUrdu: activeForm.explanationUrdu,
                          },
                        ]);
                      }
                    }}
                    className="px-4 py-2 rounded-full bg-[#0F294D] hover:bg-[#163868] disabled:opacity-40 text-white dark:bg-sky-400 dark:hover:bg-sky-300 dark:text-[#061124] text-xs font-semibold"
                  >
                    Verify Sentence
                  </button>
                  <button
                    onClick={() => {
                      setFormIdx((i) => i + 1);
                      setPickedWords([]);
                      setFormChecked(false);
                    }}
                    className="px-4 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-[#0B1F3A] dark:bg-[#162F57] dark:hover:bg-[#1E3D70] dark:text-white text-xs font-medium"
                  >
                    Next →
                  </button>
                </div>
              </div>

              {formChecked && (
                <div className="text-xs space-y-1 pt-2 border-t border-slate-200 dark:border-blue-200/15">
                  {pickedWords.join(' ').trim().toLowerCase() ===
                  activeForm.correctSentence.toLowerCase() ? (
                    <p className="text-emerald-700 dark:text-emerald-300 font-semibold">
                      Perfect sentence structure!
                    </p>
                  ) : (
                    <p className="text-rose-700 dark:text-rose-300 font-semibold">
                      Correct order: “{activeForm.correctSentence}” (Saved to Mistake Notebook)
                    </p>
                  )}
                  <p className="text-slate-600 dark:text-slate-300">{activeForm.explanation}</p>
                  <p className="text-sm text-[#1E3A8A] dark:text-sky-200">
                    {activeForm.explanationUrdu}
                  </p>
                </div>
              )}
            </div>
          )}

          {practiceMode === 'correction' && (
            <div className="bg-white dark:bg-[#102342] border border-slate-200 dark:border-blue-200/15 rounded-2xl p-5 space-y-4 shadow-xs">
              <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>
                  {activeErr.cefrLevel} · Spot & Fix · {activeErr.topicTitle}
                </span>
                <span className="tabular-nums">
                  {(errIdx % filteredErrors.length) + 1} / {filteredErrors.length}
                </span>
              </div>

              <div className="bg-rose-50 border border-rose-200 dark:bg-rose-500/10 dark:border-rose-400/25 rounded-xl p-3.5">
                <p className="text-xs text-rose-700 dark:text-rose-300 font-medium mb-1">
                  Faulty Sentence:
                </p>
                <p className="text-base font-medium text-rose-950 dark:text-white line-through decoration-rose-500/70">
                  {activeErr.faultySentence}
                </p>
              </div>

              <div className="grid gap-2">
                {activeErr.options.map((opt) => {
                  const answered = errChoice !== null;
                  return (
                    <button
                      key={opt}
                      disabled={answered}
                      onClick={() => {
                        setErrChoice(opt);
                        if (opt !== activeErr.correctSentence) {
                          onLogMistakes([
                            {
                              source: 'practice',
                              topicId: activeErr.topicId,
                              topicTitle: activeErr.topicTitle,
                              question: `Fix: ${activeErr.faultySentence}`,
                              userAnswer: opt,
                              correctAnswer: activeErr.correctSentence,
                              explanation: activeErr.explanation,
                              explanationUrdu: activeErr.explanationUrdu,
                            },
                          ]);
                        }
                      }}
                      className={`text-left px-4 py-3 rounded-xl border text-sm transition-colors ${
                        answered && opt === activeErr.correctSentence
                          ? 'bg-emerald-50 border-emerald-400 text-emerald-900 dark:bg-emerald-500/20 dark:border-emerald-400/50 dark:text-emerald-100'
                          : answered && errChoice === opt
                          ? 'bg-rose-50 border-rose-400 text-rose-900 dark:bg-rose-500/20 dark:border-rose-400/50 dark:text-rose-100'
                          : 'bg-slate-50 border-slate-200 text-[#0B1F3A] hover:bg-blue-50/70 dark:bg-[#0A1931] dark:border-blue-200/15 dark:text-slate-200 dark:hover:bg-[#162F57]'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>

              {errChoice && (
                <div className="text-xs space-y-1 pt-2 border-t border-slate-200 dark:border-blue-200/15">
                  <p className="text-slate-700 dark:text-slate-200">{activeErr.explanation}</p>
                  <p className="text-sm text-[#1E3A8A] dark:text-sky-200">
                    {activeErr.explanationUrdu}
                  </p>
                </div>
              )}

              <div className="flex justify-end">
                <button
                  onClick={() => {
                    setErrIdx((i) => i + 1);
                    setErrChoice(null);
                  }}
                  className="text-xs font-semibold text-[#1E3A8A] hover:text-[#0B1F3A] dark:text-sky-300 dark:hover:text-sky-200"
                >
                  Next Sentence →
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: EXAMINATION SYSTEM */}
      {tab === 'exams' && (
        <div className="space-y-6">
          {!activeExamType ? (
            <>
              <div className="bg-white dark:bg-[#102342] border border-slate-200 dark:border-blue-200/15 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-2.5 shadow-xs">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Exam Level Scope:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {(['all', 'A1', 'A2', 'B1', 'B2', 'C1-C2'] as const).map((lvl) => (
                    <button
                      key={lvl}
                      onClick={() => setSelectedExamCefr(lvl)}
                      className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                        selectedExamCefr === lvl
                          ? 'bg-[#0F294D] text-white dark:bg-[#FFB02E] dark:text-[#040C18]'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#0A1931] dark:text-slate-300'
                      }`}
                    >
                      {lvl === 'all' ? 'Full Course (A1–C2)' : `${lvl} Only`}
                      {activeCefrLevel === lvl ? ' ★' : ''}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                {EXAM_BLUEPRINTS.map((bp) => (
                  <div
                    key={bp.type}
                    className="bg-white dark:bg-[#102342] border border-slate-200 dark:border-blue-200/15 rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-xs"
                  >
                    <div>
                      <div className="flex items-center justify-between text-xs font-semibold text-[#1E3A8A] dark:text-sky-300 mb-1">
                        <span className="capitalize">
                          {selectedExamCefr === 'all' ? bp.type : `${selectedExamCefr} ${bp.type}`} Exam
                        </span>
                        <span className="tabular-nums">{bp.questionCount} Questions</span>
                      </div>
                      <h3 className="text-base font-semibold text-[#0B1F3A] dark:text-white">
                        {bp.title}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                        {bp.subtitle}
                      </p>
                    </div>
                    <button
                      onClick={() => startExam(bp.type, selectedExamCefr)}
                      className="px-4 py-2.5 rounded-full bg-[#0F294D] hover:bg-[#163868] text-white dark:bg-white dark:text-[#0B1F3A] dark:hover:bg-blue-50 text-xs font-semibold w-fit min-h-[38px]"
                    >
                      Start Exam
                    </button>
                  </div>
                ))}
              </div>

              {/* Real Exam History */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-[#0B1F3A] dark:text-white">
                  Exam History & Improvement
                </h3>
                {exams.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    No exams taken yet. Complete any Daily, Weekly, Monthly, or Quarterly assessment
                    to generate your real score report.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-200 dark:divide-blue-200/12 bg-white dark:bg-[#102342] border border-slate-200 dark:border-blue-200/15 rounded-2xl px-4 shadow-xs">
                    {exams.map((ex) => (
                      <div
                        key={ex.id}
                        className="py-3 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div>
                          <p className="text-sm font-medium text-[#0B1F3A] dark:text-white">
                            {ex.title}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {new Date(ex.date).toLocaleDateString()} · {ex.score}/{ex.total} correct
                            {ex.estimatedLevel ? ` · Placed: ${ex.estimatedLevel}` : ''}
                          </p>
                        </div>
                        <div className="text-right tabular-nums">
                          <p
                            className={`text-base font-bold ${
                              ex.percentage >= 70
                                ? 'text-emerald-700 dark:text-emerald-300'
                                : 'text-[#1E3A8A] dark:text-sky-300'
                            }`}
                          >
                            {ex.percentage}%
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {ex.wrongCount} mistakes
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-blue-200/15 pb-3">
                <div>
                  <h2 className="text-lg font-semibold text-[#0B1F3A] dark:text-white">
                    {examTitleOverride ||
                      EXAM_BLUEPRINTS.find((b) => b.type === activeExamType)?.title}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    Answered {Object.keys(examAnswers).length} / {examQuestions.length}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E3A8A] dark:text-sky-200 tabular-nums">
                    <Clock className="w-4 h-4" />
                    {Math.floor(examElapsedSec / 60)}m {examElapsedSec % 60}s
                  </span>
                  <button
                    onClick={() => setActiveExamType(null)}
                    className="px-3.5 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-xs font-medium text-[#0B1F3A] dark:bg-[#13294B] dark:hover:bg-[#1C3866] dark:text-slate-200"
                  >
                    Exit
                  </button>
                </div>
              </div>

              {examResult && (
                <div className="rounded-2xl bg-gradient-to-br from-[#0B1F3A] via-[#0F294D] to-[#1E3A8A] dark:from-[#122B54] dark:to-[#1E4482] border border-[#0F294D] dark:border-sky-400/35 p-5 space-y-3 text-white">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs text-sky-200 font-medium">Official Exam Report</p>
                      <p className="text-3xl font-bold text-white tabular-nums mt-0.5">
                        {examResult.score} / {examResult.total} ({examResult.pct}%)
                      </p>
                    </div>
                    {examResult.estimatedLevel && (
                      <div className="text-right">
                        <p className="text-xs text-blue-100">Assessed Level</p>
                        <p className="text-base font-semibold text-emerald-300 inline-flex items-center gap-1">
                          <Award className="w-4 h-4" />
                          {examResult.estimatedLevel}
                        </p>
                      </div>
                    )}
                  </div>

                  {examResult.previousPct !== undefined && (
                    <p className="text-xs text-blue-100">
                      Comparison vs previous attempt:{' '}
                      <strong className="text-sky-200">
                        {examResult.pct - examResult.previousPct >= 0 ? '+' : ''}
                        {examResult.pct - examResult.previousPct}%
                      </strong>
                    </p>
                  )}

                  {examResult.weakTopics.length > 0 && (
                    <div className="text-xs text-blue-100">
                      <span className="text-sky-200 font-semibold">
                        Detected Weak Topics (Saved to Mistake Notebook):{' '}
                      </span>
                      {examResult.weakTopics.join(' · ')}
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-4">
                {examQuestions.map((q, idx) => {
                  const sel = examAnswers[q.id];
                  return (
                    <div
                      key={q.id}
                      className="bg-white dark:bg-[#102342] border border-slate-200 dark:border-blue-200/15 rounded-2xl p-4 space-y-3 shadow-xs"
                    >
                      <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400">
                        <span>Question {idx + 1}</span>
                        <span>{q.topicTitle}</span>
                      </div>
                      <p className="text-sm sm:text-base font-medium text-[#0B1F3A] dark:text-white">
                        {q.question}
                      </p>
                      <div className="grid sm:grid-cols-2 gap-2">
                        {q.options.map((opt) => (
                          <button
                            key={opt}
                            disabled={Boolean(examResult)}
                            onClick={() => setExamAnswers((p) => ({ ...p, [q.id]: opt }))}
                            className={`text-left px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm min-h-[40px] ${
                              examResult && opt === q.correctAnswer
                                ? 'bg-emerald-50 border-emerald-400 text-emerald-900 dark:bg-emerald-500/20 dark:border-emerald-400/50 dark:text-emerald-100'
                                : examResult && sel === opt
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
                      {examResult && (
                        <div className="text-xs text-slate-600 dark:text-slate-300 pt-1">
                          <p>{q.explanation}</p>
                          <p className="text-[#1E3A8A] dark:text-sky-200">{q.explanationUrdu}</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {!examResult && (
                <button
                  disabled={Object.keys(examAnswers).length < examQuestions.length}
                  onClick={submitExam}
                  className="px-6 py-3 rounded-full bg-[#0F294D] hover:bg-[#163868] disabled:opacity-40 text-white dark:bg-sky-400 dark:hover:bg-sky-300 dark:text-[#061124] text-sm font-semibold min-h-[44px]"
                >
                  Finish & Grade Exam ({Object.keys(examAnswers).length}/{examQuestions.length})
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: PERSONAL MISTAKE NOTEBOOK */}
      {tab === 'mistakes' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Every wrong answer from tests, grammar drills, vocab, or AI checks is saved here
              automatically.
            </p>
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {resolvedMistakes.length} cleared
            </span>
          </div>

          {activeMistakes.length === 0 ? (
            <div className="bg-white dark:bg-[#102342] border border-slate-200 dark:border-blue-200/15 rounded-2xl p-8 text-center space-y-2 shadow-xs">
              <FileCheck2 className="w-8 h-8 text-emerald-600 dark:text-emerald-300 mx-auto" />
              <p className="text-sm font-semibold text-[#0B1F3A] dark:text-white">
                No Active Mistakes
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Your mistake notebook is clean. Whenever you miss a question anywhere, it will
                appear here for repeat practice.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {activeMistakes.map((m) => {
                const draft = repeatInput[m.id] || '';
                return (
                  <div
                    key={m.id}
                    className="bg-white dark:bg-[#102342] border border-slate-200 dark:border-blue-200/15 rounded-2xl p-5 space-y-3 shadow-xs"
                  >
                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                      <span className="text-[#1E3A8A] dark:text-sky-300 font-semibold">
                        {m.topicTitle}
                      </span>
                      <span className="capitalize">{m.source}</span>
                    </div>

                    <p className="text-sm font-medium text-[#0B1F3A] dark:text-white">
                      {m.question}
                    </p>

                    <div className="grid sm:grid-cols-2 gap-2 text-xs">
                      <div className="bg-rose-50 border border-rose-200 dark:bg-rose-500/10 dark:border-rose-400/25 rounded-xl p-3">
                        <span className="text-rose-700 dark:text-rose-300 font-medium block mb-0.5">
                          Your Answer:
                        </span>
                        <span className="text-rose-950 dark:text-slate-200">{m.userAnswer}</span>
                      </div>
                      <div className="bg-emerald-50 border border-emerald-200 dark:bg-emerald-500/10 dark:border-emerald-400/25 rounded-xl p-3">
                        <span className="text-emerald-700 dark:text-emerald-300 font-medium block mb-0.5">
                          Correct Answer:
                        </span>
                        <span className="text-emerald-950 dark:text-white font-medium">
                          {m.correctAnswer}
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-300">{m.explanation}</p>
                    {m.explanationUrdu && (
                      <p className="text-sm text-[#1E3A8A] dark:text-sky-200">
                        {m.explanationUrdu}
                      </p>
                    )}

                    {/* Repeat Practice Input */}
                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200 dark:border-blue-200/15">
                      <input
                        type="text"
                        value={draft}
                        onChange={(e) => setRepeatInput((p) => ({ ...p, [m.id]: e.target.value }))}
                        placeholder="Type the correct answer from memory to clear..."
                        className="flex-1 min-w-[200px] bg-slate-50 dark:bg-[#08152B] border border-slate-300 dark:border-blue-300/20 rounded-xl px-3.5 py-2 text-xs text-[#0B1F3A] dark:text-white focus:outline-none focus:border-[#0F294D] dark:focus:border-sky-400"
                      />
                      <button
                        onClick={() => {
                          const ok =
                            draft.trim().toLowerCase() === m.correctAnswer.trim().toLowerCase() ||
                            (m.correctAnswer.toLowerCase().includes(draft.trim().toLowerCase()) &&
                              draft.trim().length >= 3);
                          onMarkMistakePracticed(m.id, ok);
                        }}
                        className="px-4 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white dark:bg-emerald-500/25 dark:hover:bg-emerald-500/35 dark:border dark:border-emerald-400/40 dark:text-emerald-100 text-xs font-medium inline-flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Verify & Clear</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {resolvedMistakes.length > 0 && (
            <div className="pt-2">
              <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2 flex items-center gap-1.5">
                <BookX className="w-3.5 h-3.5" />
                <span>Previously Cleared Mistakes ({resolvedMistakes.length})</span>
              </h3>
              <div className="space-y-1.5 opacity-80">
                {resolvedMistakes.slice(0, 5).map((m) => (
                  <div
                    key={m.id}
                    className="text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between py-1 border-b border-slate-200 dark:border-blue-200/10"
                  >
                    <span className="truncate pr-3">{m.question}</span>
                    <span className="text-emerald-700 dark:text-emerald-300 shrink-0">
                      {m.correctAnswer}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
