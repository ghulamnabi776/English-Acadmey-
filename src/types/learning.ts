export type ChapterStatus =
  | 'Not Started'
  | 'Learning'
  | 'Good'
  | 'Needs Revision'
  | 'Mastered';

export type SkillType =
  | 'speaking'
  | 'listening'
  | 'reading'
  | 'writing'
  | 'translation'
  | 'pronunciation';

export type MistakeSource =
  | 'grammar'
  | 'vocab'
  | 'translation'
  | 'exam'
  | 'practice'
  | 'listening'
  | 'reading'
  | 'writing';

export type ExamType = 'daily' | 'weekly' | 'monthly' | 'quarterly';

export type NavSection =
  | 'hub'
  | 'todays-lesson'
  | 'weekly-test'
  | 'grammar'
  | 'vocabulary'
  | 'skills'
  | 'exams'
  | 'progress';

export interface ChapterReviewEntry {
  date: string;
  score: number;
  passed: boolean;
}

export interface ChapterMemoryRecord {
  chapterId: string;
  status: ChapterStatus;
  lessonsCompleted: string[];
  correctCount: number;
  incorrectCount: number;
  testScores: number[];
  bestScore: number;
  masteryPct: number;
  intervalStage: number; // 0: Same Day, 1: 1d, 2: 3d, 3: 7d, 4: 14d, 5: 30d
  nextReviewAt: string | null;
  lastStudiedAt: string | null;
  reviewHistory: ChapterReviewEntry[];
  rememberedTopics: string[];
  forgottenTopics: string[];
}

export type AnkiRating = 'again' | 'hard' | 'good' | 'easy';

export interface AnkiSettings {
  dailyNewLimit: number;
  dailyReviewLimit: number;
  graduatingIntervalDays: number;
  easyIntervalDays: number;
  startingEase: number; // e.g. 2.5
  autoPlayAudio: boolean;
  cardOrder: 'due-first' | 'new-first' | 'mixed';
  showTimer: boolean;
}

export interface AnkiDailyCounter {
  date: string; // YYYY-MM-DD
  newSeen: number;
  reviewsDone: number;
}

export interface VocabProgressRecord {
  wordId: string;
  status: 'new' | 'learning' | 'learned' | 'forgotten';
  favorite: boolean;
  suspended?: boolean;
  correctCount: number;
  wrongCount: number;
  intervalStage: number;
  easeFactor?: number;
  intervalDays?: number;
  reps?: number;
  lapses?: number;
  nextReviewAt: string | null;
  lastReviewedAt: string | null;
}

export interface MistakeEntry {
  id: string;
  source: MistakeSource;
  topicId: string;
  topicTitle: string;
  question: string;
  userAnswer: string;
  correctAnswer: string;
  explanation: string;
  explanationUrdu: string; // Stored in clean Roman Urdu
  createdAt: string;
  resolvedCount: number;
  resolved: boolean;
}

export interface ExamResult {
  id: string;
  type: ExamType;
  title: string;
  date: string;
  score: number;
  total: number;
  percentage: number;
  weakTopics: string[];
  wrongCount: number;
  durationSeconds: number;
  estimatedLevel?: string;
}

export interface SkillLog {
  id: string;
  skill: SkillType;
  title: string;
  score: number;
  date: string;
  notes?: string;
}

export interface StudyDayLog {
  date: string; // YYYY-MM-DD
  secondsStudied: number;
  activitiesCompleted: number;
}

export interface TutorMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  mode: string;
  timestamp: string;
}

export interface DictionaryWord {
  id: string;
  word: string;
  phonetic: string;
  partOfSpeech: string;
  category:
    | 'daily'
    | 'verbs'
    | 'adjectives'
    | 'synonyms_antonyms'
    | 'phrasal_verbs'
    | 'idioms'
    | 'advanced';
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  romanUrdu: string;
  romanUrduExplanation: string;
  definition: string;
  synonyms: string[];
  antonyms: string[];
  examples: { en: string; urRoman: string }[];
  verbForms?: { v1: string; v2: string; v3: string };
}

export interface StudentProfile {
  name: string;
  dailyTargetMinutes: number;
  selectedCefrLevel?: 'A1' | 'A2' | 'B1' | 'B2' | 'C1-C2' | 'auto';
  createdAt: string;
}

export interface TodaysLessonState {
  date: string; // YYYY-MM-DD
  focusLevel?: 'A1' | 'A2' | 'B1' | 'B2' | 'C1-C2';
  assignedLessonIds: string[];
  tickedLessonIds: string[];
  assignedVocabIds?: string[];
  tickedTranslationIds?: string[];
  tickedPracticeIds?: string[];
}

export interface WeeklyStudyState {
  cycleStartedAt: string; // YYYY-MM-DD
  studiedLessonIds: string[];
  studiedChapterIds: string[];
  lastWeeklyTestAt: string | null;
  lastWeeklyTestResult?: {
    date: string;
    score: number;
    total: number;
    percentage: number;
    weakChapterIds: string[];
    weakTopics: string[];
  };
}

export interface StudentProgressState {
  profile: StudentProfile;
  studyDays: Record<string, StudyDayLog>;
  dailyPlanTicks: Record<string, Record<string, boolean>>; // dayKey -> taskId -> checked
  todaysLesson?: TodaysLessonState;
  weeklyStudy?: WeeklyStudyState;
  ankiSettings: AnkiSettings;
  ankiDaily: AnkiDailyCounter;
  chapters: Record<string, ChapterMemoryRecord>;
  vocab: Record<string, VocabProgressRecord>;
  mistakes: MistakeEntry[];
  exams: ExamResult[];
  skills: SkillLog[];
  tutorHistory: TutorMessage[];
  customDictionary: DictionaryWord[];
}

export const SPACED_INTERVAL_DAYS = [0, 1, 3, 7, 14, 30] as const;
export const SPACED_INTERVAL_LABELS = [
  'Same Day',
  '1 Day',
  '3 Days',
  '7 Days',
  '14 Days',
  '30 Days',
] as const;
