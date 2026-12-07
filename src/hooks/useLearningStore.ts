import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ALL_ORDERED_LESSONS, CEFR_LEVELS, CefrLevelId } from '../data/cefrLevels';
import { getPracticeForLessons, getTranslationsForLessons } from '../data/dailyLessonPacks';
import { GRAMMAR_CHAPTERS } from '../data/grammarCurriculum';
import { VOCABULARY_BANK } from '../data/vocabularyData';
import {
  AnkiSettings,
  ChapterMemoryRecord,
  ChapterStatus,
  DictionaryWord,
  ExamResult,
  MistakeEntry,
  SkillLog,
  SPACED_INTERVAL_DAYS,
  StudentProgressState,
  TodaysLessonState,
  TutorMessage,
  VocabProgressRecord,
  WeeklyStudyState,
} from '../types/learning';

const STORAGE_KEY = 'zth_english_academy_state_v1';

export function getTodayKey(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

function addDaysIso(days: number): string {
  const d = new Date();
  if (days === 0) {
    d.setMinutes(d.getMinutes() + 1);
  } else {
    d.setDate(d.getDate() + days);
    // Available immediately from midnight on the scheduled review day ("agle din todays lesson main")
    d.setHours(0, 0, 0, 0);
  }
  return d.toISOString();
}

export const DEFAULT_ANKI_SETTINGS: AnkiSettings = {
  dailyNewLimit: 20,
  dailyReviewLimit: 100,
  graduatingIntervalDays: 1,
  easyIntervalDays: 4,
  startingEase: 2.5,
  autoPlayAudio: true,
  cardOrder: 'due-first',
  showTimer: true,
};

export function computeFocusCefrLevel(
  chapters: Record<string, ChapterMemoryRecord>,
  preferredLevel?: CefrLevelId | 'auto'
): CefrLevelId {
  if (preferredLevel && preferredLevel !== 'auto') {
    return preferredLevel;
  }
  for (const lvl of CEFR_LEVELS) {
    const lessonsInLevel = ALL_ORDERED_LESSONS.filter((l) => l.cefrLevel === lvl.id);
    const hasPending = lessonsInLevel.some((item) => {
      const rec = chapters[item.chapterId];
      return !rec || !rec.lessonsCompleted.includes(item.lessonId);
    });
    if (hasPending) return lvl.id;
  }
  return 'C1-C2';
}

export function computeNextDailyLessonIds(
  chapters: Record<string, ChapterMemoryRecord>,
  count = 2,
  preferredLevel?: CefrLevelId | 'auto'
): string[] {
  const focusLevel = computeFocusCefrLevel(chapters, preferredLevel);
  const lessonsInFocus = ALL_ORDERED_LESSONS.filter((item) => item.cefrLevel === focusLevel);
  const uncompletedInFocus = lessonsInFocus.filter((item) => {
    const rec = chapters[item.chapterId];
    return !rec || !rec.lessonsCompleted.includes(item.lessonId);
  });
  if (uncompletedInFocus.length > 0) {
    return uncompletedInFocus.slice(0, count).map((i) => i.lessonId);
  }

  // If the user explicitly picked a completed level, return its lowest-mastery lessons for revision
  if (preferredLevel && preferredLevel !== 'auto' && lessonsInFocus.length > 0) {
    return [...lessonsInFocus]
      .sort((a, b) => (chapters[a.chapterId]?.masteryPct ?? 0) - (chapters[b.chapterId]?.masteryPct ?? 0))
      .slice(0, count)
      .map((i) => i.lessonId);
  }

  const anyUncompleted = ALL_ORDERED_LESSONS.filter((item) => {
    const rec = chapters[item.chapterId];
    return !rec || !rec.lessonsCompleted.includes(item.lessonId);
  });
  if (anyUncompleted.length > 0) {
    return anyUncompleted.slice(0, count).map((i) => i.lessonId);
  }

  // If all lessons completed, pick lessons from lowest-mastery chapters for revision
  const sortedByMastery = [...ALL_ORDERED_LESSONS].sort((a, b) => {
    const ma = chapters[a.chapterId]?.masteryPct ?? 0;
    const mb = chapters[b.chapterId]?.masteryPct ?? 0;
    return ma - mb;
  });
  return sortedByMastery.slice(0, count).map((i) => i.lessonId);
}

export function computeNextDailyVocabIds(
  vocab: Record<string, VocabProgressRecord>,
  focusLevel: CefrLevelId,
  count = 20,
  customDictionary: DictionaryWord[] = []
): string[] {
  const allWords = [...VOCABULARY_BANK, ...customDictionary];
  const unseen = allWords.filter((w) => {
    const rec = vocab[w.id];
    if (rec?.suspended) return false;
    return !rec || rec.status === 'new';
  });

  const preferredOrder: DictionaryWord['level'][] =
    focusLevel === 'A1' || focusLevel === 'A2'
      ? ['Beginner', 'Intermediate', 'Advanced']
      : focusLevel === 'B1' || focusLevel === 'B2'
      ? ['Intermediate', 'Beginner', 'Advanced']
      : ['Advanced', 'Intermediate', 'Beginner'];

  const picked: string[] = [];
  for (const targetLvl of preferredOrder) {
    for (const w of unseen) {
      if (w.level === targetLvl && !picked.includes(w.id)) {
        picked.push(w.id);
        if (picked.length >= count) return picked;
      }
    }
  }
  return picked;
}

export function buildDailyLessonState(
  chapters: Record<string, ChapterMemoryRecord>,
  vocab: Record<string, VocabProgressRecord>,
  dailyNewLimit = 20,
  customDictionary: DictionaryWord[] = [],
  preferredLevel?: CefrLevelId | 'auto'
): TodaysLessonState {
  const today = getTodayKey();
  const focusLevel = computeFocusCefrLevel(chapters, preferredLevel);
  return {
    date: today,
    focusLevel,
    assignedLessonIds: computeNextDailyLessonIds(chapters, 2, preferredLevel),
    tickedLessonIds: [],
    assignedVocabIds: computeNextDailyVocabIds(vocab, focusLevel, dailyNewLimit, customDictionary),
    tickedTranslationIds: [],
    tickedPracticeIds: [],
  };
}

export function normalizeDailyAndWeeklyState(raw: StudentProgressState): StudentProgressState {
  const today = getTodayKey();
  const chapters = raw.chapters || {};
  const vocab = raw.vocab || {};
  const dailyNewLimit = raw.ankiSettings?.dailyNewLimit || DEFAULT_ANKI_SETTINGS.dailyNewLimit;
  const preferredLevel = raw.profile?.selectedCefrLevel || 'auto';
  const existingToday = raw.todaysLesson;
  const focusLevel = computeFocusCefrLevel(chapters, preferredLevel);

  let todaysLesson: TodaysLessonState;
  if (
    existingToday &&
    existingToday.date === today &&
    Array.isArray(existingToday.assignedLessonIds) &&
    existingToday.assignedLessonIds.length > 0 &&
    (preferredLevel === 'auto' || existingToday.focusLevel === focusLevel)
  ) {
    const assignedVocabIds =
      Array.isArray(existingToday.assignedVocabIds) && existingToday.assignedVocabIds.length > 0
        ? existingToday.assignedVocabIds
        : computeNextDailyVocabIds(vocab, focusLevel, dailyNewLimit, raw.customDictionary || []);
    todaysLesson = {
      ...existingToday,
      focusLevel: existingToday.focusLevel || focusLevel,
      assignedVocabIds,
      tickedTranslationIds: existingToday.tickedTranslationIds || [],
      tickedPracticeIds: existingToday.tickedPracticeIds || [],
    };
  } else {
    todaysLesson = buildDailyLessonState(
      chapters,
      vocab,
      dailyNewLimit,
      raw.customDictionary || [],
      preferredLevel
    );
  }

  const weeklyStudy: WeeklyStudyState = raw.weeklyStudy?.cycleStartedAt
    ? raw.weeklyStudy
    : {
        cycleStartedAt: today,
        studiedLessonIds: [],
        studiedChapterIds: [],
        lastWeeklyTestAt: null,
      };

  return {
    ...raw,
    todaysLesson,
    weeklyStudy,
  };
}

export function createEmptyState(): StudentProgressState {
  const today = getTodayKey();
  return {
    profile: {
      name: 'Learner',
      dailyTargetMinutes: 30,
      selectedCefrLevel: 'auto',
      createdAt: new Date().toISOString(),
    },
    studyDays: {},
    dailyPlanTicks: {},
    todaysLesson: buildDailyLessonState({}, {}, DEFAULT_ANKI_SETTINGS.dailyNewLimit, []),
    weeklyStudy: {
      cycleStartedAt: today,
      studiedLessonIds: [],
      studiedChapterIds: [],
      lastWeeklyTestAt: null,
    },
    ankiSettings: { ...DEFAULT_ANKI_SETTINGS },
    ankiDaily: {
      date: today,
      newSeen: 0,
      reviewsDone: 0,
    },
    chapters: {},
    vocab: {},
    mistakes: [],
    exams: [],
    skills: [],
    tutorHistory: [],
    customDictionary: [],
  };
}

function computeChapterStatus(
  lessonsCompleted: number,
  totalLessons: number,
  bestScore: number,
  intervalStage: number,
  incorrectCount: number,
  correctCount: number
): ChapterStatus {
  if (lessonsCompleted === 0 && correctCount === 0 && incorrectCount === 0) {
    return 'Not Started';
  }
  if (bestScore > 0 && bestScore < 70) {
    return 'Needs Revision';
  }
  if (lessonsCompleted >= totalLessons && bestScore >= 85 && intervalStage >= 2) {
    return 'Mastered';
  }
  if (bestScore >= 70) {
    return 'Good';
  }
  return 'Learning';
}

export function useLearningStore() {
  const [state, setState] = useState<StudentProgressState>(createEmptyState);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [ankiUndoStack, setAnkiUndoStack] = useState<
    { wordId: string; prevRecord: VocabProgressRecord | null; prevDaily: StudentProgressState['ankiDaily'] }[]
  >([]);
  const saveTimerRef = useRef<number | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  // Initial load from Express persistent backend with localStorage fallback (offline-safe for single HTML)
  useEffect(() => {
    let cancelled = false;
    const isFileMode = typeof window !== 'undefined' && window.location.protocol === 'file:';

    async function load() {
      if (!isFileMode) {
        try {
          const res = await fetch('/api/state');
          const ctype = res.headers.get('content-type') || '';
          if (res.ok && ctype.includes('application/json')) {
            const data = (await res.json()) as StudentProgressState;
            if (!cancelled && data && data.profile) {
              const normalized = normalizeDailyAndWeeklyState({ ...createEmptyState(), ...data });
              setState(normalized);
              localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
              setLoaded(true);
              return;
            }
          }
        } catch {
          // Fallback to localStorage if server offline
        }
      }
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw && !cancelled) {
          const normalized = normalizeDailyAndWeeklyState({
            ...createEmptyState(),
            ...JSON.parse(raw),
          });
          setState(normalized);
        }
      } catch {
        // Keep clean empty state
      }
      if (!cancelled) setLoaded(true);
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const persistNow = useCallback(async (next: StudentProgressState) => {
    const isFileMode = typeof window !== 'undefined' && window.location.protocol === 'file:';
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      if (isFileMode) return;
      setSaving(true);
      await fetch('/api/state', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(next),
      });
    } catch {
      // LocalStorage already captured state
    } finally {
      setSaving(false);
    }
  }, []);

  const updateState = useCallback(
    (updater: (prev: StudentProgressState) => StudentProgressState, immediate = true) => {
      setState((prev) => {
        const next = updater(prev);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        if (immediate) {
          if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
          void persistNow(next);
        } else {
          if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
          saveTimerRef.current = window.setTimeout(() => {
            void persistNow(stateRef.current);
          }, 3000);
        }
        return next;
      });
    },
    [persistNow]
  );

  // Real active study timer: counts seconds while tab is visible
  useEffect(() => {
    if (!loaded) return;
    let tickCount = 0;
    const interval = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      tickCount += 1;
      const today = getTodayKey();
      setState((prev) => {
        const existing = prev.studyDays[today] || {
          date: today,
          secondsStudied: 0,
          activitiesCompleted: 0,
        };
        const needsDailyRefresh = prev.todaysLesson?.date !== today;
        const refreshedToday = needsDailyRefresh
          ? buildDailyLessonState(
              prev.chapters || {},
              prev.vocab || {},
              prev.ankiSettings?.dailyNewLimit || DEFAULT_ANKI_SETTINGS.dailyNewLimit,
              prev.customDictionary || [],
              prev.profile?.selectedCefrLevel || 'auto'
            )
          : prev.todaysLesson;
        const next: StudentProgressState = {
          ...prev,
          todaysLesson: refreshedToday,
          studyDays: {
            ...prev.studyDays,
            [today]: {
              ...existing,
              secondsStudied: existing.secondsStudied + 1,
            },
          },
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        if (tickCount % 20 === 0 || needsDailyRefresh) {
          void persistNow(next);
        }
        return next;
      });
    }, 1000);

    return () => {
      window.clearInterval(interval);
      void persistNow(stateRef.current);
    };
  }, [loaded, persistNow]);

  const bumpTodayActivity = (prev: StudentProgressState): StudentProgressState => {
    const today = getTodayKey();
    const existing = prev.studyDays[today] || {
      date: today,
      secondsStudied: 0,
      activitiesCompleted: 0,
    };
    return {
      ...prev,
      studyDays: {
        ...prev.studyDays,
        [today]: {
          ...existing,
          activitiesCompleted: existing.activitiesCompleted + 1,
        },
      },
    };
  };

  const updateProfile = useCallback(
    (patch: Partial<StudentProgressState['profile']>) => {
      updateState((prev) => ({
        ...prev,
        profile: { ...prev.profile, ...patch },
      }));
    },
    [updateState]
  );

  const setStudyLevel = useCallback(
    (level: CefrLevelId | 'auto') => {
      updateState((prev) => {
        const dailyNewLimit =
          prev.ankiSettings?.dailyNewLimit || DEFAULT_ANKI_SETTINGS.dailyNewLimit;
        const rebuiltToday = buildDailyLessonState(
          prev.chapters || {},
          prev.vocab || {},
          dailyNewLimit,
          prev.customDictionary || [],
          level
        );
        return {
          ...prev,
          profile: { ...prev.profile, selectedCefrLevel: level },
          todaysLesson: rebuiltToday,
        };
      });
    },
    [updateState]
  );

  const completeGrammarLesson = useCallback(
    (chapterId: string, lessonId: string) => {
      const chapter = GRAMMAR_CHAPTERS.find((c) => c.id === chapterId);
      if (!chapter) return;
      updateState((prev) => {
        const existing: ChapterMemoryRecord = prev.chapters[chapterId] || {
          chapterId,
          status: 'Not Started',
          lessonsCompleted: [],
          correctCount: 0,
          incorrectCount: 0,
          testScores: [],
          bestScore: 0,
          masteryPct: 0,
          intervalStage: 0,
          nextReviewAt: null,
          lastStudiedAt: null,
          reviewHistory: [],
          rememberedTopics: [],
          forgottenTopics: [],
        };

        const lessonsCompleted = existing.lessonsCompleted.includes(lessonId)
          ? existing.lessonsCompleted
          : [...existing.lessonsCompleted, lessonId];

        const lessonWeight = (lessonsCompleted.length / chapter.lessons.length) * 35;
        const testWeight = (existing.bestScore / 100) * 65;
        const masteryPct = Math.min(100, Math.round(lessonWeight + testWeight));

        const status = computeChapterStatus(
          lessonsCompleted.length,
          chapter.lessons.length,
          existing.bestScore,
          existing.intervalStage,
          existing.incorrectCount,
          existing.correctCount
        );

        const nextReviewAt = existing.nextReviewAt || addDaysIso(0);
        const existingWeekly = prev.weeklyStudy || {
          cycleStartedAt: getTodayKey(),
          studiedLessonIds: [],
          studiedChapterIds: [],
          lastWeeklyTestAt: null,
        };
        const nextWeeklyLessons = existingWeekly.studiedLessonIds.includes(lessonId)
          ? existingWeekly.studiedLessonIds
          : [...existingWeekly.studiedLessonIds, lessonId];
        const nextWeeklyChapters = existingWeekly.studiedChapterIds.includes(chapterId)
          ? existingWeekly.studiedChapterIds
          : [...existingWeekly.studiedChapterIds, chapterId];

        return bumpTodayActivity({
          ...prev,
          weeklyStudy: {
            ...existingWeekly,
            studiedLessonIds: nextWeeklyLessons,
            studiedChapterIds: nextWeeklyChapters,
          },
          chapters: {
            ...prev.chapters,
            [chapterId]: {
              ...existing,
              lessonsCompleted,
              masteryPct,
              status,
              nextReviewAt,
              lastStudiedAt: new Date().toISOString(),
            },
          },
        });
      });
    },
    [updateState]
  );

  const recordChapterTest = useCallback(
    (
      chapterId: string,
      correctCount: number,
      totalCount: number,
      remembered: string[],
      forgotten: string[],
      newMistakes: Omit<MistakeEntry, 'id' | 'createdAt' | 'resolvedCount' | 'resolved'>[]
    ) => {
      const chapter = GRAMMAR_CHAPTERS.find((c) => c.id === chapterId);
      if (!chapter) return;
      const scorePct = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;
      const passed = scorePct >= 70;

      updateState((prev) => {
        const existing: ChapterMemoryRecord = prev.chapters[chapterId] || {
          chapterId,
          status: 'Not Started',
          lessonsCompleted: [],
          correctCount: 0,
          incorrectCount: 0,
          testScores: [],
          bestScore: 0,
          masteryPct: 0,
          intervalStage: 0,
          nextReviewAt: null,
          lastStudiedAt: null,
          reviewHistory: [],
          rememberedTopics: [],
          forgottenTopics: [],
        };

        const nextStage = passed
          ? Math.min(SPACED_INTERVAL_DAYS.length - 1, existing.intervalStage + 1)
          : 0; // Reset to Same Day when score < 70%

        const nextReviewAt = addDaysIso(SPACED_INTERVAL_DAYS[nextStage]);
        const bestScore = Math.max(existing.bestScore, scorePct);
        const totalCorrect = existing.correctCount + correctCount;
        const totalIncorrect = existing.incorrectCount + (totalCount - correctCount);

        const mergedRemembered = Array.from(
          new Set([
            ...existing.rememberedTopics.filter((t) => !forgotten.includes(t)),
            ...remembered,
          ])
        );
        const mergedForgotten = Array.from(
          new Set([
            ...existing.forgottenTopics.filter((t) => !remembered.includes(t)),
            ...forgotten,
          ])
        );

        const lessonWeight = (existing.lessonsCompleted.length / chapter.lessons.length) * 35;
        const testWeight = (scorePct / 100) * 65;
        const masteryPct = Math.min(100, Math.round(lessonWeight + testWeight));

        const status = computeChapterStatus(
          existing.lessonsCompleted.length,
          chapter.lessons.length,
          scorePct,
          nextStage,
          totalIncorrect,
          totalCorrect
        );

        const addedMistakes: MistakeEntry[] = newMistakes.map((m, i) => ({
          ...m,
          id: `m-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
          createdAt: new Date().toISOString(),
          resolvedCount: 0,
          resolved: false,
        }));

        return bumpTodayActivity({
          ...prev,
          chapters: {
            ...prev.chapters,
            [chapterId]: {
              ...existing,
              correctCount: totalCorrect,
              incorrectCount: totalIncorrect,
              testScores: [...existing.testScores, scorePct],
              bestScore,
              masteryPct,
              intervalStage: nextStage,
              nextReviewAt,
              lastStudiedAt: new Date().toISOString(),
              reviewHistory: [
                ...existing.reviewHistory,
                { date: new Date().toISOString(), score: scorePct, passed },
              ],
              rememberedTopics: mergedRemembered,
              forgottenTopics: mergedForgotten,
              status,
            },
          },
          mistakes: [...addedMistakes, ...prev.mistakes],
        });
      });
    },
    [updateState]
  );

  const recordVocabReview = useCallback(
    (
      wordId: string,
      known: boolean,
      mistakeIfForgot?: Omit<MistakeEntry, 'id' | 'createdAt' | 'resolvedCount' | 'resolved'>
    ) => {
      updateState((prev) => {
        const existing: VocabProgressRecord = prev.vocab[wordId] || {
          wordId,
          status: 'new',
          favorite: false,
          correctCount: 0,
          wrongCount: 0,
          intervalStage: 0,
          easeFactor: 2.5,
          intervalDays: 0,
          reps: 0,
          lapses: 0,
          nextReviewAt: null,
          lastReviewedAt: null,
        };

        const nextStage = known
          ? Math.min(SPACED_INTERVAL_DAYS.length - 1, existing.intervalStage + 1)
          : 0; // Same day repeat if forgotten!

        const updated: VocabProgressRecord = {
          ...existing,
          status: known ? 'learned' : 'forgotten',
          correctCount: existing.correctCount + (known ? 1 : 0),
          wrongCount: existing.wrongCount + (known ? 0 : 1),
          intervalStage: nextStage,
          intervalDays: SPACED_INTERVAL_DAYS[nextStage],
          reps: known ? (existing.reps || 0) + 1 : 0,
          lapses: known ? existing.lapses || 0 : (existing.lapses || 0) + 1,
          nextReviewAt: addDaysIso(SPACED_INTERVAL_DAYS[nextStage]),
          lastReviewedAt: new Date().toISOString(),
        };

        const addedMistake: MistakeEntry[] =
          !known && mistakeIfForgot
            ? [
                {
                  ...mistakeIfForgot,
                  id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                  createdAt: new Date().toISOString(),
                  resolvedCount: 0,
                  resolved: false,
                },
              ]
            : [];

        return bumpTodayActivity({
          ...prev,
          vocab: {
            ...prev.vocab,
            [wordId]: updated,
          },
          mistakes: [...addedMistake, ...prev.mistakes],
        });
      });
    },
    [updateState]
  );

  // AnkiWeb-style SM-2 SRS Rating: again (<1m / same day), hard, good, easy
  const recordAnkiVocabReview = useCallback(
    (
      wordId: string,
      rating: 'again' | 'hard' | 'good' | 'easy',
      mistakeIfAgain?: Omit<MistakeEntry, 'id' | 'createdAt' | 'resolvedCount' | 'resolved'>
    ) => {
      const snap = stateRef.current;
      const todayKey = getTodayKey();
      const prevDaily =
        snap.ankiDaily?.date === todayKey
          ? snap.ankiDaily
          : { date: todayKey, newSeen: 0, reviewsDone: 0 };
      setAnkiUndoStack((stk) => [
        ...stk.slice(-19),
        {
          wordId,
          prevRecord: snap.vocab[wordId] ? { ...snap.vocab[wordId] } : null,
          prevDaily: { ...prevDaily },
        },
      ]);

      updateState((prev) => {
        const settings = { ...DEFAULT_ANKI_SETTINGS, ...(prev.ankiSettings || {}) };
        const existing: VocabProgressRecord = prev.vocab[wordId] || {
          wordId,
          status: 'new',
          favorite: false,
          suspended: false,
          correctCount: 0,
          wrongCount: 0,
          intervalStage: 0,
          easeFactor: settings.startingEase,
          intervalDays: 0,
          reps: 0,
          lapses: 0,
          nextReviewAt: null,
          lastReviewedAt: null,
        };

        const isNewCard = existing.status === 'new' && (existing.reps || 0) === 0;
        const ease = existing.easeFactor ?? settings.startingEase;
        const currentDays = existing.intervalDays ?? 0;
        const reps = existing.reps ?? 0;
        const lapses = existing.lapses ?? 0;

        let nextEase = ease;
        let nextDays = 1;
        let nextReps = reps;
        let nextLapses = lapses;
        let nextStage = existing.intervalStage;
        let nextStatus: VocabProgressRecord['status'] = 'learned';

        if (rating === 'again') {
          nextEase = Math.max(1.3, +(ease - 0.2).toFixed(2));
          nextDays = 0;
          nextReps = 0;
          nextLapses = lapses + 1;
          nextStage = 0;
          nextStatus = 'forgotten';
        } else if (rating === 'hard') {
          nextEase = Math.max(1.3, +(ease - 0.15).toFixed(2));
          nextDays =
            currentDays === 0
              ? Math.max(1, settings.graduatingIntervalDays)
              : Math.max(1, Math.round(currentDays * 1.2));
          nextReps = reps + 1;
          nextStage = Math.min(5, Math.max(1, existing.intervalStage));
          nextStatus = currentDays === 0 ? 'learning' : 'learned';
        } else if (rating === 'good') {
          if (reps === 0) nextDays = Math.max(1, settings.graduatingIntervalDays);
          else if (reps === 1) nextDays = Math.max(3, settings.graduatingIntervalDays * 3);
          else nextDays = Math.min(30, Math.round(Math.max(1, currentDays) * ease));
          nextReps = reps + 1;
          nextStage = Math.min(5, existing.intervalStage + 1);
          nextStatus = 'learned';
        } else {
          // easy
          nextEase = +(ease + 0.15).toFixed(2);
          if (reps === 0) nextDays = Math.max(2, settings.easyIntervalDays);
          else nextDays = Math.min(30, Math.round(Math.max(3, currentDays) * ease * 1.3));
          nextReps = reps + 1;
          nextStage = Math.min(5, existing.intervalStage + 2);
          nextStatus = 'learned';
        }

        const updated: VocabProgressRecord = {
          ...existing,
          status: nextStatus,
          correctCount: existing.correctCount + (rating === 'again' ? 0 : 1),
          wrongCount: existing.wrongCount + (rating === 'again' ? 1 : 0),
          intervalStage: nextStage,
          easeFactor: nextEase,
          intervalDays: nextDays,
          reps: nextReps,
          lapses: nextLapses,
          nextReviewAt: addDaysIso(nextDays),
          lastReviewedAt: new Date().toISOString(),
        };

        const baseDaily =
          prev.ankiDaily?.date === todayKey
            ? prev.ankiDaily
            : { date: todayKey, newSeen: 0, reviewsDone: 0 };

        const nextDaily = {
          date: todayKey,
          newSeen: baseDaily.newSeen + (isNewCard ? 1 : 0),
          reviewsDone: baseDaily.reviewsDone + (isNewCard ? 0 : 1),
        };

        const addedMistake: MistakeEntry[] =
          rating === 'again' && mistakeIfAgain
            ? [
                {
                  ...mistakeIfAgain,
                  id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                  createdAt: new Date().toISOString(),
                  resolvedCount: 0,
                  resolved: false,
                },
              ]
            : [];

        return bumpTodayActivity({
          ...prev,
          ankiDaily: nextDaily,
          vocab: {
            ...prev.vocab,
            [wordId]: updated,
          },
          mistakes: [...addedMistake, ...prev.mistakes],
        });
      });
    },
    [updateState]
  );

  const undoLastAnkiReview = useCallback((): string | null => {
    if (ankiUndoStack.length === 0) return null;
    const last = ankiUndoStack[ankiUndoStack.length - 1];
    setAnkiUndoStack((stk) => stk.slice(0, -1));
    updateState((prev) => {
      const nextVocab = { ...prev.vocab };
      if (last.prevRecord) {
        nextVocab[last.wordId] = last.prevRecord;
      } else {
        delete nextVocab[last.wordId];
      }
      return {
        ...prev,
        ankiDaily: last.prevDaily,
        vocab: nextVocab,
      };
    });
    return last.wordId;
  }, [ankiUndoStack, updateState]);

  const toggleVocabSuspended = useCallback(
    (wordId: string) => {
      updateState((prev) => {
        const existing: VocabProgressRecord = prev.vocab[wordId] || {
          wordId,
          status: 'new',
          favorite: false,
          suspended: false,
          correctCount: 0,
          wrongCount: 0,
          intervalStage: 0,
          nextReviewAt: null,
          lastReviewedAt: null,
        };
        return {
          ...prev,
          vocab: {
            ...prev.vocab,
            [wordId]: { ...existing, suspended: !existing.suspended },
          },
        };
      });
    },
    [updateState]
  );

  const updateAnkiSettings = useCallback(
    (patch: Partial<AnkiSettings>) => {
      updateState((prev) => ({
        ...prev,
        ankiSettings: { ...DEFAULT_ANKI_SETTINGS, ...(prev.ankiSettings || {}), ...patch },
      }));
    },
    [updateState]
  );

  const toggleDailyPlanTick = useCallback(
    (dayKey: string, taskId: string) => {
      updateState((prev) => {
        const dayMap = prev.dailyPlanTicks?.[dayKey] || {};
        const nextChecked = !dayMap[taskId];
        const nextState: StudentProgressState = {
          ...prev,
          dailyPlanTicks: {
            ...(prev.dailyPlanTicks || {}),
            [dayKey]: {
              ...dayMap,
              [taskId]: nextChecked,
            },
          },
        };
        return nextChecked ? bumpTodayActivity(nextState) : nextState;
      });
    },
    [updateState]
  );

  const toggleTodayLessonTick = useCallback(
    (lessonId: string) => {
      const lessonMeta = ALL_ORDERED_LESSONS.find((l) => l.lessonId === lessonId);
      if (!lessonMeta) return;
      const { chapterId, chapter } = lessonMeta;

      updateState((prev) => {
        const today = getTodayKey();
        const curToday: TodaysLessonState =
          prev.todaysLesson?.date === today
            ? {
                ...prev.todaysLesson,
                tickedTranslationIds: prev.todaysLesson.tickedTranslationIds || [],
                tickedPracticeIds: prev.todaysLesson.tickedPracticeIds || [],
              }
            : buildDailyLessonState(
                prev.chapters || {},
                prev.vocab || {},
                prev.ankiSettings?.dailyNewLimit || DEFAULT_ANKI_SETTINGS.dailyNewLimit,
                prev.customDictionary || []
              );

        const alreadyTicked = curToday.tickedLessonIds.includes(lessonId);
        const nextTicked = alreadyTicked
          ? curToday.tickedLessonIds.filter((id) => id !== lessonId)
          : [...curToday.tickedLessonIds, lessonId];

        const existingChapter: ChapterMemoryRecord = prev.chapters[chapterId] || {
          chapterId,
          status: 'Not Started',
          lessonsCompleted: [],
          correctCount: 0,
          incorrectCount: 0,
          testScores: [],
          bestScore: 0,
          masteryPct: 0,
          intervalStage: 0,
          nextReviewAt: null,
          lastStudiedAt: null,
          reviewHistory: [],
          rememberedTopics: [],
          forgottenTopics: [],
        };

        const lessonsCompleted = alreadyTicked
          ? existingChapter.lessonsCompleted.filter((id) => id !== lessonId)
          : existingChapter.lessonsCompleted.includes(lessonId)
          ? existingChapter.lessonsCompleted
          : [...existingChapter.lessonsCompleted, lessonId];

        const lessonWeight = (lessonsCompleted.length / chapter.lessons.length) * 35;
        const testWeight = (existingChapter.bestScore / 100) * 65;
        const masteryPct = Math.min(100, Math.round(lessonWeight + testWeight));

        const status = computeChapterStatus(
          lessonsCompleted.length,
          chapter.lessons.length,
          existingChapter.bestScore,
          existingChapter.intervalStage,
          existingChapter.incorrectCount,
          existingChapter.correctCount
        );

        const existingWeekly = prev.weeklyStudy || {
          cycleStartedAt: today,
          studiedLessonIds: [],
          studiedChapterIds: [],
          lastWeeklyTestAt: null,
        };

        const studiedLessonIds = alreadyTicked
          ? existingWeekly.studiedLessonIds
          : existingWeekly.studiedLessonIds.includes(lessonId)
          ? existingWeekly.studiedLessonIds
          : [...existingWeekly.studiedLessonIds, lessonId];

        const studiedChapterIds = alreadyTicked
          ? existingWeekly.studiedChapterIds
          : existingWeekly.studiedChapterIds.includes(chapterId)
          ? existingWeekly.studiedChapterIds
          : [...existingWeekly.studiedChapterIds, chapterId];

        const nextState: StudentProgressState = {
          ...prev,
          todaysLesson: {
            ...curToday,
            tickedLessonIds: nextTicked,
          },
          weeklyStudy: {
            ...existingWeekly,
            studiedLessonIds,
            studiedChapterIds,
          },
          chapters: {
            ...prev.chapters,
            [chapterId]: {
              ...existingChapter,
              lessonsCompleted,
              masteryPct,
              status,
              nextReviewAt: existingChapter.nextReviewAt || addDaysIso(0),
              lastStudiedAt: new Date().toISOString(),
            },
          },
        };

        return !alreadyTicked ? bumpTodayActivity(nextState) : nextState;
      });
    },
    [updateState]
  );

  const toggleTodayTranslationTick = useCallback(
    (translationId: string, forceDone?: boolean) => {
      updateState((prev) => {
        const today = getTodayKey();
        const curToday: TodaysLessonState =
          prev.todaysLesson?.date === today
            ? prev.todaysLesson
            : buildDailyLessonState(
                prev.chapters || {},
                prev.vocab || {},
                prev.ankiSettings?.dailyNewLimit || DEFAULT_ANKI_SETTINGS.dailyNewLimit,
                prev.customDictionary || []
              );
        const existingTicks = curToday.tickedTranslationIds || [];
        const currentlyTicked = existingTicks.includes(translationId);
        const shouldTick = forceDone !== undefined ? forceDone : !currentlyTicked;
        const nextTicks = shouldTick
          ? Array.from(new Set([...existingTicks, translationId]))
          : existingTicks.filter((id) => id !== translationId);

        const nextState: StudentProgressState = {
          ...prev,
          todaysLesson: {
            ...curToday,
            tickedTranslationIds: nextTicks,
          },
        };
        return shouldTick && !currentlyTicked ? bumpTodayActivity(nextState) : nextState;
      });
    },
    [updateState]
  );

  const toggleTodayPracticeTick = useCallback(
    (practiceId: string, forceDone?: boolean) => {
      updateState((prev) => {
        const today = getTodayKey();
        const curToday: TodaysLessonState =
          prev.todaysLesson?.date === today
            ? prev.todaysLesson
            : buildDailyLessonState(
                prev.chapters || {},
                prev.vocab || {},
                prev.ankiSettings?.dailyNewLimit || DEFAULT_ANKI_SETTINGS.dailyNewLimit,
                prev.customDictionary || []
              );
        const existingTicks = curToday.tickedPracticeIds || [];
        const currentlyTicked = existingTicks.includes(practiceId);
        const shouldTick = forceDone !== undefined ? forceDone : !currentlyTicked;
        const nextTicks = shouldTick
          ? Array.from(new Set([...existingTicks, practiceId]))
          : existingTicks.filter((id) => id !== practiceId);

        const nextState: StudentProgressState = {
          ...prev,
          todaysLesson: {
            ...curToday,
            tickedPracticeIds: nextTicks,
          },
        };
        return shouldTick && !currentlyTicked ? bumpTodayActivity(nextState) : nextState;
      });
    },
    [updateState]
  );

  const recordWeeklyTestResult = useCallback(
    (params: {
      score: number;
      total: number;
      percentage: number;
      durationSeconds: number;
      weakChapterIds: string[];
      weakTopics: string[];
      newMistakes: Omit<MistakeEntry, 'id' | 'createdAt' | 'resolvedCount' | 'resolved'>[];
    }) => {
      updateState((prev) => {
        const today = getTodayKey();
        const nowIso = new Date().toISOString();
        const fullExam: ExamResult = {
          id: `ex-weekly-${Date.now()}`,
          type: 'weekly',
          title: 'Weekly Syllabus Test',
          date: nowIso,
          score: params.score,
          total: params.total,
          percentage: params.percentage,
          weakTopics: params.weakTopics,
          wrongCount: Math.max(0, params.total - params.score),
          durationSeconds: params.durationSeconds,
        };
        const createdMistakes: MistakeEntry[] = params.newMistakes.map((m, i) => ({
          ...m,
          id: `m-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
          createdAt: nowIso,
          resolvedCount: 0,
          resolved: false,
        }));

        // Flag weak chapters as needing revision if score < 70 or missed in weekly test
        const nextChapters = { ...prev.chapters };
        for (const chId of params.weakChapterIds) {
          const existing = nextChapters[chId];
          if (existing) {
            nextChapters[chId] = {
              ...existing,
              intervalStage: 0,
              nextReviewAt: addDaysIso(0),
              status: 'Needs Revision',
            };
          }
        }

        return bumpTodayActivity({
          ...prev,
          chapters: nextChapters,
          exams: [fullExam, ...prev.exams],
          mistakes: [...createdMistakes, ...prev.mistakes],
          weeklyStudy: {
            cycleStartedAt: today,
            studiedLessonIds: [],
            studiedChapterIds: [],
            lastWeeklyTestAt: nowIso,
            lastWeeklyTestResult: {
              date: nowIso,
              score: params.score,
              total: params.total,
              percentage: params.percentage,
              weakChapterIds: params.weakChapterIds,
              weakTopics: params.weakTopics,
            },
          },
        });
      });
    },
    [updateState]
  );

  const toggleVocabFavorite = useCallback(
    (wordId: string) => {
      updateState((prev) => {
        const existing: VocabProgressRecord = prev.vocab[wordId] || {
          wordId,
          status: 'new',
          favorite: false,
          correctCount: 0,
          wrongCount: 0,
          intervalStage: 0,
          nextReviewAt: null,
          lastReviewedAt: null,
        };
        return {
          ...prev,
          vocab: {
            ...prev.vocab,
            [wordId]: { ...existing, favorite: !existing.favorite },
          },
        };
      });
    },
    [updateState]
  );

  const logMistakes = useCallback(
    (entries: Omit<MistakeEntry, 'id' | 'createdAt' | 'resolvedCount' | 'resolved'>[]) => {
      if (entries.length === 0) return;
      updateState((prev) => {
        const created: MistakeEntry[] = entries.map((e, i) => ({
          ...e,
          id: `m-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
          createdAt: new Date().toISOString(),
          resolvedCount: 0,
          resolved: false,
        }));
        return {
          ...prev,
          mistakes: [...created, ...prev.mistakes],
        };
      });
    },
    [updateState]
  );

  const markMistakePracticed = useCallback(
    (mistakeId: string, correctNow: boolean) => {
      updateState((prev) => ({
        ...prev,
        mistakes: prev.mistakes.map((m) => {
          if (m.id !== mistakeId) return m;
          const nextResolvedCount = correctNow ? m.resolvedCount + 1 : 0;
          return {
            ...m,
            resolvedCount: nextResolvedCount,
            resolved: nextResolvedCount >= 1,
          };
        }),
      }));
    },
    [updateState]
  );

  const recordExam = useCallback(
    (
      exam: Omit<ExamResult, 'id' | 'date'>,
      newMistakes: Omit<MistakeEntry, 'id' | 'createdAt' | 'resolvedCount' | 'resolved'>[]
    ) => {
      updateState((prev) => {
        const fullExam: ExamResult = {
          ...exam,
          id: `ex-${Date.now()}`,
          date: new Date().toISOString(),
        };
        const createdMistakes: MistakeEntry[] = newMistakes.map((m, i) => ({
          ...m,
          id: `m-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
          createdAt: new Date().toISOString(),
          resolvedCount: 0,
          resolved: false,
        }));

        return bumpTodayActivity({
          ...prev,
          exams: [fullExam, ...prev.exams],
          mistakes: [...createdMistakes, ...prev.mistakes],
        });
      });
    },
    [updateState]
  );

  const recordSkillLog = useCallback(
    (
      log: Omit<SkillLog, 'id' | 'date'>,
      newMistakes: Omit<MistakeEntry, 'id' | 'createdAt' | 'resolvedCount' | 'resolved'>[] = []
    ) => {
      updateState((prev) => {
        const entry: SkillLog = {
          ...log,
          id: `sk-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          date: new Date().toISOString(),
        };
        const createdMistakes: MistakeEntry[] = newMistakes.map((m, i) => ({
          ...m,
          id: `m-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
          createdAt: new Date().toISOString(),
          resolvedCount: 0,
          resolved: false,
        }));
        return bumpTodayActivity({
          ...prev,
          skills: [entry, ...prev.skills],
          mistakes: [...createdMistakes, ...prev.mistakes],
        });
      });
    },
    [updateState]
  );

  const addCustomDictionaryWord = useCallback(
    (word: DictionaryWord) => {
      updateState((prev) => {
        const exists = prev.customDictionary.some(
          (w) => w.word.toLowerCase() === word.word.toLowerCase()
        );
        if (exists) return prev;
        return {
          ...prev,
          customDictionary: [word, ...prev.customDictionary],
        };
      });
    },
    [updateState]
  );

  const appendTutorMessages = useCallback(
    (msgs: TutorMessage[]) => {
      updateState((prev) => ({
        ...prev,
        tutorHistory: [...prev.tutorHistory, ...msgs].slice(-60),
      }));
    },
    [updateState]
  );

  const clearTutorHistory = useCallback(() => {
    updateState((prev) => ({ ...prev, tutorHistory: [] }));
  }, [updateState]);

  const resetAllProgress = useCallback(async () => {
    const fresh = createEmptyState();
    setState(fresh);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    if (typeof window !== 'undefined' && window.location.protocol === 'file:') return;
    try {
      await fetch('/api/state/reset', { method: 'POST' });
    } catch {
      // ignore
    }
  }, []);

  // Real Analytics & Smart Recommendations Engine
  const analytics = useMemo(() => {
    const today = getTodayKey();
    const todayLog = state.studyDays[today] || { date: today, secondsStudied: 0, activitiesCompleted: 0 };
    const todayMinutes = Math.floor(todayLog.secondsStudied / 60);

    const allDays = Object.values(state.studyDays);
    const totalSeconds = allDays.reduce((acc, d) => acc + d.secondsStudied, 0);

    // Weekly (last 7 days) & Monthly (last 30 days)
    const now = Date.now();
    const weeklySeconds = allDays
      .filter((d) => now - new Date(d.date).getTime() <= 7 * 86400000)
      .reduce((acc, d) => acc + d.secondsStudied, 0);
    const monthlySeconds = allDays
      .filter((d) => now - new Date(d.date).getTime() <= 30 * 86400000)
      .reduce((acc, d) => acc + d.secondsStudied, 0);

    // Real consecutive day streak (days with >= 1 activity OR >= 60s active study)
    let streak = 0;
    const cursor = new Date();
    for (let i = 0; i < 365; i++) {
      const k = getTodayKey(cursor);
      const log = state.studyDays[k];
      const active = log && (log.activitiesCompleted > 0 || log.secondsStudied >= 60);
      if (active) {
        streak += 1;
        cursor.setDate(cursor.getDate() - 1);
      } else if (i === 0) {
        // Check yesterday if today hasn't crossed 60s yet
        cursor.setDate(cursor.getDate() - 1);
      } else {
        break;
      }
    }

    // Chapters breakdown
    const chapterRecords = GRAMMAR_CHAPTERS.map((ch) => {
      const rec = state.chapters[ch.id];
      return {
        chapter: ch,
        record: rec || {
          chapterId: ch.id,
          status: 'Not Started' as ChapterStatus,
          lessonsCompleted: [],
          correctCount: 0,
          incorrectCount: 0,
          testScores: [],
          bestScore: 0,
          masteryPct: 0,
          intervalStage: 0,
          nextReviewAt: null,
          lastStudiedAt: null,
          reviewHistory: [],
          rememberedTopics: [],
          forgottenTopics: [],
        },
      };
    });

    const completedChaptersCount = chapterRecords.filter(
      (c) => c.record.status === 'Good' || c.record.status === 'Mastered'
    ).length;
    const masteredChaptersCount = chapterRecords.filter(
      (c) => c.record.status === 'Mastered'
    ).length;

    const totalGrammarCorrect = chapterRecords.reduce((a, c) => a + c.record.correctCount, 0);
    const totalGrammarAttempts = chapterRecords.reduce(
      (a, c) => a + c.record.correctCount + c.record.incorrectCount,
      0
    );
    const grammarAccuracy =
      totalGrammarAttempts > 0 ? Math.round((totalGrammarCorrect / totalGrammarAttempts) * 100) : null;

    // Vocabulary stats
    const allVocab = [...VOCABULARY_BANK, ...state.customDictionary];
    const vocabValues = Object.values(state.vocab);
    const learnedVocabCount = vocabValues.filter((v) => v.status === 'learned').length;
    const forgottenVocabCount = vocabValues.filter((v) => v.status === 'forgotten').length;
    const favoriteVocabCount = vocabValues.filter((v) => v.favorite).length;

    // Due Spaced Repetition Items
    const nowIso = new Date().toISOString();
    const dueChapters = chapterRecords.filter(
      (c) =>
        c.record.status === 'Needs Revision' ||
        (c.record.nextReviewAt !== null && c.record.nextReviewAt <= nowIso)
    );

    const dueVocab = allVocab.filter((w) => {
      const vp = state.vocab[w.id];
      if (!vp || vp.suspended) return false;
      return vp.status === 'forgotten' || (vp.nextReviewAt !== null && vp.nextReviewAt <= nowIso);
    });

    // Unresolved mistakes
    const activeMistakes = state.mistakes.filter((m) => !m.resolved);

    // Weak topics derived strictly from real mistakes & low-scoring chapters
    const weakTopicCounts: Record<string, number> = {};
    for (const m of activeMistakes) {
      weakTopicCounts[m.topicTitle] = (weakTopicCounts[m.topicTitle] || 0) + 1;
    }
    for (const c of chapterRecords) {
      if (c.record.status === 'Needs Revision') {
        weakTopicCounts[c.chapter.title] = (weakTopicCounts[c.chapter.title] || 0) + 2;
      }
      for (const ft of c.record.forgottenTopics) {
        weakTopicCounts[ft] = (weakTopicCounts[ft] || 0) + 1;
      }
    }
    const weakTopics = Object.entries(weakTopicCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([topic, count]) => ({ topic, count }));

    // Skill averages (null if no sessions recorded yet — never fake!)
    const skillAvg = (skill: SkillLog['skill']) => {
      const items = state.skills.filter((s) => s.skill === skill);
      if (items.length === 0) return null;
      return Math.round(items.reduce((a, b) => a + b.score, 0) / items.length);
    };

    const avgExamScore =
      state.exams.length > 0
        ? Math.round(state.exams.reduce((a, b) => a + b.percentage, 0) / state.exams.length)
        : null;

    // Current Real Level (across 20 full-course chapters)
    let currentLevel = 'Zero Foundation (A0)';
    if (masteredChaptersCount >= 16 && learnedVocabCount >= 30 && (avgExamScore ?? 0) >= 80) {
      currentLevel = 'Hero Fluency (C1-C2)';
    } else if (completedChaptersCount >= 12) {
      currentLevel = 'Upper-Intermediate (B2)';
    } else if (completedChaptersCount >= 8) {
      currentLevel = 'Intermediate (B1)';
    } else if (completedChaptersCount >= 4) {
      currentLevel = 'Elementary (A2)';
    } else if (completedChaptersCount >= 1 || learnedVocabCount >= 5) {
      currentLevel = 'Beginner (A1)';
    }

    // CEFR A1 -> C1-C2 Level Progress
    const cefrProgress = CEFR_LEVELS.map((lvl) => {
      const chaptersInLvl = GRAMMAR_CHAPTERS.filter((c) => lvl.chapterIds.includes(c.id));
      const totalLessons = chaptersInLvl.reduce((acc, c) => acc + c.lessons.length, 0);
      const completedLessons = chaptersInLvl.reduce((acc, c) => {
        const rec = state.chapters[c.id];
        return acc + (rec?.lessonsCompleted.length || 0);
      }, 0);
      const avgMastery =
        chaptersInLvl.length > 0
          ? Math.round(
              chaptersInLvl.reduce((acc, c) => acc + (state.chapters[c.id]?.masteryPct || 0), 0) /
                chaptersInLvl.length
            )
          : 0;
      const pct =
        totalLessons > 0
          ? Math.max(avgMastery, Math.round((completedLessons / totalLessons) * 100))
          : 0;
      return {
        id: lvl.id,
        label: lvl.label,
        subtitle: lvl.subtitle,
        completedLessons,
        totalLessons,
        percentage: Math.min(100, pct),
        chapterIds: lvl.chapterIds,
      };
    });

    const selectedStudyLevel = state.profile?.selectedCefrLevel || 'auto';
    const autoCefrLevel =
      cefrProgress.find((lvl) => lvl.percentage < 100) || cefrProgress[cefrProgress.length - 1];
    const activeCefrLevel =
      selectedStudyLevel !== 'auto'
        ? cefrProgress.find((lvl) => lvl.id === selectedStudyLevel) || autoCefrLevel
        : autoCefrLevel;

    // Recommended Next Chapter prioritizes active CEFR level
    const activeLevelChapters = chapterRecords.filter((c) =>
      activeCefrLevel.chapterIds.includes(c.chapter.id)
    );
    const recommendedChapter =
      dueChapters.find((c) => activeCefrLevel.chapterIds.includes(c.chapter.id))?.chapter ||
      activeLevelChapters.find((c) => c.record.status === 'Learning')?.chapter ||
      activeLevelChapters.find((c) => c.record.status === 'Not Started')?.chapter ||
      dueChapters[0]?.chapter ||
      chapterRecords.find((c) => c.record.status === 'Learning')?.chapter ||
      chapterRecords.find((c) => c.record.status === 'Not Started')?.chapter ||
      GRAMMAR_CHAPTERS[0];

    // Weekly Study & Alert Status (Every 7 days or when weekly cycle ends)
    const weeklyData = state.weeklyStudy || {
      cycleStartedAt: today,
      studiedLessonIds: [],
      studiedChapterIds: [],
      lastWeeklyTestAt: null,
    };
    const msPerDay = 86400000;
    const cycleStartMs = new Date(`${weeklyData.cycleStartedAt}T00:00:00Z`).getTime();
    const todayMs = new Date(`${today}T00:00:00Z`).getTime();
    const daysSinceCycleStart = Math.max(0, Math.floor((todayMs - cycleStartMs) / msPerDay));
    const daysUntilWeeklyTest = Math.max(0, 7 - daysSinceCycleStart);
    const isSunday = new Date().getDay() === 0;
    const testedToday =
      weeklyData.lastWeeklyTestAt && weeklyData.lastWeeklyTestAt.slice(0, 10) === today;
    const isWeeklyTestDue =
      !testedToday &&
      (daysSinceCycleStart >= 7 || (isSunday && weeklyData.studiedLessonIds.length > 0));

    // Today's Lesson State (follows selectedStudyLevel or auto A1->C1-C2 progression)
    const dailyNewLimit = state.ankiSettings?.dailyNewLimit || DEFAULT_ANKI_SETTINGS.dailyNewLimit;
    const focusLevel = computeFocusCefrLevel(state.chapters || {}, selectedStudyLevel);
    const todaysLesson: TodaysLessonState =
      state.todaysLesson?.date === today &&
      state.todaysLesson.assignedLessonIds.length > 0 &&
      (selectedStudyLevel === 'auto' || state.todaysLesson.focusLevel === focusLevel)
        ? {
            ...state.todaysLesson,
            focusLevel: state.todaysLesson.focusLevel || focusLevel,
            assignedVocabIds:
              state.todaysLesson.assignedVocabIds && state.todaysLesson.assignedVocabIds.length > 0
                ? state.todaysLesson.assignedVocabIds
                : computeNextDailyVocabIds(
                    state.vocab || {},
                    focusLevel,
                    dailyNewLimit,
                    state.customDictionary || []
                  ),
            tickedTranslationIds: state.todaysLesson.tickedTranslationIds || [],
            tickedPracticeIds: state.todaysLesson.tickedPracticeIds || [],
          }
        : buildDailyLessonState(
            state.chapters || {},
            state.vocab || {},
            dailyNewLimit,
            state.customDictionary || [],
            selectedStudyLevel
          );

    const assignedVocabIds = todaysLesson.assignedVocabIds || [];
    const assignedVocabSet = new Set(assignedVocabIds);
    const wordLookup = new Map(allVocab.map((w) => [w.id, w]));
    const todayNewWords = assignedVocabIds
      .map((id) => wordLookup.get(id))
      .filter((w): w is DictionaryWord => Boolean(w));

    const pendingDueReviews = allVocab.filter((w) => {
      if (assignedVocabSet.has(w.id)) return false;
      const vp = state.vocab[w.id];
      if (!vp || vp.suspended || vp.status === 'new') return false;
      return (
        vp.status === 'forgotten' ||
        vp.status === 'learning' ||
        (vp.nextReviewAt !== null && vp.nextReviewAt <= nowIso)
      );
    });

    const reviewedDueTodayWords = allVocab.filter((w) => {
      if (assignedVocabSet.has(w.id)) return false;
      const vp = state.vocab[w.id];
      return Boolean(
        vp &&
          vp.lastReviewedAt?.slice(0, 10) === today &&
          vp.status === 'learned' &&
          (vp.reps || 0) >= 1
      );
    });

    const newCompletedTodayCount = todayNewWords.filter((w) => {
      const vp = state.vocab[w.id];
      return Boolean(vp && vp.lastReviewedAt?.slice(0, 10) === today && vp.status !== 'forgotten');
    }).length;

    const totalTodayReviewsTarget = pendingDueReviews.length + reviewedDueTodayWords.length;
    const scopedAnkiWordIds = [
      ...pendingDueReviews.map((w) => w.id),
      ...todayNewWords.map((w) => w.id),
    ];

    const todayTranslations = getTranslationsForLessons(todaysLesson.assignedLessonIds);
    const todayPractices = getPracticeForLessons(todaysLesson.assignedLessonIds, GRAMMAR_CHAPTERS);

    return {
      todayMinutes,
      todaySeconds: todayLog.secondsStudied,
      todayActivities: todayLog.activitiesCompleted,
      totalHours: +(totalSeconds / 3600).toFixed(1),
      totalMinutes: Math.floor(totalSeconds / 60),
      weeklyMinutes: Math.floor(weeklySeconds / 60),
      monthlyMinutes: Math.floor(monthlySeconds / 60),
      streak,
      chapterRecords,
      completedChaptersCount,
      masteredChaptersCount,
      grammarAccuracy,
      learnedVocabCount,
      forgottenVocabCount,
      favoriteVocabCount,
      dueChapters,
      dueVocab,
      activeMistakes,
      weakTopics,
      avgExamScore,
      skillAverages: {
        speaking: skillAvg('speaking'),
        listening: skillAvg('listening'),
        reading: skillAvg('reading'),
        writing: skillAvg('writing'),
        translation: skillAvg('translation'),
        pronunciation: skillAvg('pronunciation'),
      },
      currentLevel,
      recommendedChapter,
      allVocab,
      cefrProgress,
      activeCefrLevel,
      selectedStudyLevel,
      todaysLesson,
      todaysPlan: {
        focusLevel: todaysLesson.focusLevel || focusLevel,
        todayNewWords,
        pendingDueReviews,
        reviewedDueTodayWords,
        newCompletedTodayCount,
        totalTodayReviewsTarget,
        scopedAnkiWordIds,
        todayTranslations,
        todayPractices,
      },
      weeklyStatus: {
        cycleStartedAt: weeklyData.cycleStartedAt,
        daysSinceCycleStart,
        daysUntilWeeklyTest,
        isWeeklyTestDue,
        studiedLessonIds: weeklyData.studiedLessonIds,
        studiedChapterIds: weeklyData.studiedChapterIds,
        lastWeeklyTestAt: weeklyData.lastWeeklyTestAt,
        lastWeeklyTestResult: weeklyData.lastWeeklyTestResult,
      },
    };
  }, [state]);

  return {
    state,
    loaded,
    saving,
    analytics,
    canUndoAnki: ankiUndoStack.length > 0,
    updateProfile,
    setStudyLevel,
    completeGrammarLesson,
    recordChapterTest,
    recordVocabReview,
    recordAnkiVocabReview,
    undoLastAnkiReview,
    toggleVocabSuspended,
    updateAnkiSettings,
    toggleDailyPlanTick,
    toggleTodayLessonTick,
    toggleTodayTranslationTick,
    toggleTodayPracticeTick,
    recordWeeklyTestResult,
    toggleVocabFavorite,
    logMistakes,
    markMistakePracticed,
    recordExam,
    recordSkillLog,
    addCustomDictionaryWord,
    appendTutorMessages,
    clearTutorHistory,
    resetAllProgress,
  };
}
