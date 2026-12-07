import React from 'react';
import {
  Award,
  BellRing,
  BookOpen,
  BookOpenText,
  BookX,
  Bot,
  Calendar,
  CheckCircle2,
  FileCheck2,
  Headphones,
  Languages,
  Layers,
  Library,
  Mic,
  PenLine,
  RefreshCw,
} from 'lucide-react';
import { CefrLevelId } from '../data/cefrLevels';
import { StudentProgressState, TodaysLessonState } from '../types/learning';

export type HubCardDestination =
  | { section: 'todays-lesson' }
  | { section: 'weekly-test' }
  | { section: 'grammar'; chapterId?: string; cefrLevel?: CefrLevelId }
  | { section: 'vocabulary'; subTab: 'words' | 'anki' | 'quiz' | 'dictionary' }
  | { section: 'ankiFull' }
  | { section: 'skills'; subTab: 'speaking' | 'listening' | 'reading' | 'writing' | 'translation' }
  | { section: 'exams'; subTab: 'practice' | 'exams' | 'mistakes' }
  | { section: 'progress'; subTab: 'progress' | 'revision' | 'planner' }
  | { section: 'tutor' };

export interface CefrProgressSummary {
  id: CefrLevelId;
  label: string;
  subtitle: string;
  completedLessons: number;
  totalLessons: number;
  percentage: number;
  chapterIds: string[];
}

interface StudyHubViewProps {
  state: StudentProgressState;
  todaysLesson: TodaysLessonState;
  cefrProgress: CefrProgressSummary[];
  activeCefrLevel: CefrProgressSummary;
  weeklyStatus: {
    daysSinceCycleStart: number;
    daysUntilWeeklyTest: number;
    isWeeklyTestDue: boolean;
    studiedLessonIds: string[];
    studiedChapterIds: string[];
  };
  totalHours: number;
  completedChaptersCount: number;
  totalChaptersCount: number;
  learnedVocabCount: number;
  dueChaptersCount: number;
  dueVocabCount: number;
  activeMistakesCount: number;
  todaysPlanMeta?: {
    focusLevel: CefrLevelId;
    newVocabCount: number;
    pendingReviewsCount: number;
    translationsCount: number;
    practicesCount: number;
  };
  onNavigateDestination: (dest: HubCardDestination) => void;
}

export const StudyHubView: React.FC<StudyHubViewProps> = ({
  state,
  todaysLesson,
  cefrProgress,
  activeCefrLevel,
  weeklyStatus,
  totalHours,
  completedChaptersCount,
  totalChaptersCount,
  learnedVocabCount,
  dueChaptersCount,
  dueVocabCount,
  activeMistakesCount,
  todaysPlanMeta,
  onNavigateDestination,
}) => {
  const totalDue = dueChaptersCount + dueVocabCount;
  const todayDone = todaysLesson.tickedLessonIds.length;
  const todayTotal = todaysLesson.assignedLessonIds.length;

  const sectionCards: {
    id: string;
    title: string;
    subtitle: string;
    meta: string;
    icon: React.ComponentType<{ className?: string }>;
    dest: HubCardDestination;
    accent?: boolean;
  }[] = [
    {
      id: 'card-grammar',
      title: 'Grammar Academy',
      subtitle: 'Grammar patterns ke stacks aur aasaan Roman Urdu rules',
      meta: `${completedChaptersCount}/${totalChaptersCount} done`,
      icon: BookOpen,
      dest: { section: 'grammar' },
    },
    {
      id: 'card-anki-full',
      title: 'Anki SRS (Full Page)',
      subtitle: 'AnkiApp style full-screen cards, daily limit aur settings',
      meta: `${dueVocabCount} due`,
      icon: Layers,
      dest: { section: 'ankiFull' },
      accent: true,
    },
    {
      id: 'card-vocab-bank',
      title: 'Vocabulary (1,500 Words)',
      subtitle: '1,500 English words ke stacks aur mukammal tafseel',
      meta: `${learnedVocabCount}/1500 learned`,
      icon: Library,
      dest: { section: 'vocabulary', subTab: 'words' },
    },
    {
      id: 'card-weekly-test',
      title: 'Weekly Syllabus Test',
      subtitle: 'Haftay bhar parhay gaye topics ka test aur weak topic review',
      meta: weeklyStatus.isWeeklyTestDue
        ? 'Due Today!'
        : `${weeklyStatus.studiedLessonIds.length} studied`,
      icon: Award,
      dest: { section: 'weekly-test' },
    },
    {
      id: 'card-dict',
      title: 'English Dictionary',
      subtitle: 'Kisi bhi lafz ka Roman Urdu matlab aur aawaz dekhen',
      meta: `${state.customDictionary.length} saved`,
      icon: Languages,
      dest: { section: 'vocabulary', subTab: 'dictionary' },
    },
    {
      id: 'card-speaking',
      title: 'Speaking & Pronunciation',
      subtitle: 'Mic se bol kar mashq karen aur lehja saaf karen',
      meta: 'Mic + Audio',
      icon: Mic,
      dest: { section: 'skills', subTab: 'speaking' },
    },
    {
      id: 'card-listening',
      title: 'Listening Practice',
      subtitle: 'Slow aur normal aawaz sun kar sawalon ke jawab den',
      meta: 'Audio Tracks',
      icon: Headphones,
      dest: { section: 'skills', subTab: 'listening' },
    },
    {
      id: 'card-reading',
      title: 'Reading Practice',
      subtitle: 'Chhotay paragraphs aur mushkil alfaaz ke Roman Urdu maani',
      meta: 'Comprehension',
      icon: BookOpenText,
      dest: { section: 'skills', subTab: 'reading' },
    },
    {
      id: 'card-writing',
      title: 'Writing Practice',
      subtitle: 'English likhen aur foran ghaltiyan theek karwayen',
      meta: 'Guided Prompts',
      icon: PenLine,
      dest: { section: 'skills', subTab: 'writing' },
    },
    {
      id: 'card-translation',
      title: 'Translation Practice',
      subtitle: 'Roman Urdu jumlon ko English mein badalna seekhen',
      meta: 'Roman Urdu → EN',
      icon: Languages,
      dest: { section: 'skills', subTab: 'translation' },
    },
    {
      id: 'card-exams',
      title: 'Practice & Exams',
      subtitle: 'Daily, Monthly aur Quarterly imtihaan aur mashq',
      meta: `${state.exams.length} exams`,
      icon: FileCheck2,
      dest: { section: 'exams', subTab: 'exams' },
    },
    {
      id: 'card-mistakes',
      title: 'Mistake Notebook',
      subtitle: 'Aap ki saari ghaltiyan yahan save hoti hain dohrane ke liye',
      meta: `${activeMistakesCount} active`,
      icon: BookX,
      dest: { section: 'exams', subTab: 'mistakes' },
    },
    {
      id: 'card-revision',
      title: 'Smart Revision & Progress',
      subtitle: 'Spaced repetition schedule aur real study hours report',
      meta: `${totalDue} due · ${totalHours}h`,
      icon: RefreshCw,
      dest: { section: 'progress', subTab: 'revision' },
    },
    {
      id: 'card-tutor',
      title: 'AI English Tutor',
      subtitle: 'Roman Urdu mein sawal poochhen aur baat-cheet seekhen',
      meta: 'Ask Anything',
      icon: Bot,
      dest: { section: 'tutor' },
    },
  ];

  return (
    <div className="space-y-5">
      {/* Weekly Test Alert Card */}
      {weeklyStatus.isWeeklyTestDue && (
        <button
          onClick={() => onNavigateDestination({ section: 'weekly-test' })}
          className="w-full text-left rounded-2xl border border-[#0F294D] bg-[#0F294D] hover:bg-[#153663] dark:border-sky-400/55 dark:bg-gradient-to-r dark:from-[#122D59] dark:via-[#173A73] dark:to-[#1E40AF] p-4 sm:p-5 flex items-center justify-between gap-4 shadow-md transition-all"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white text-[#0F294D] dark:bg-sky-400 dark:text-[#061124] flex items-center justify-center shrink-0">
              <BellRing className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-white">
                Weekly Test Alert: Aaj Aap Ka Haftawar Test Hai!
              </h2>
              <p className="text-xs text-blue-100 mt-0.5">
                Is haftay parhay gaye topics ka test den aur weak topics ki report dekhen
              </p>
            </div>
          </div>
          <span className="px-4 py-2 rounded-full bg-white text-[#0F294D] dark:bg-sky-400 dark:text-[#061124] text-xs font-bold shrink-0">
            Start Test →
          </span>
        </button>
      )}

      {/* Top Row Cards: Today's Lesson Card (Navy Hero) + English Levels (White/Navy Card) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Card 1: Today's Lesson Card */}
        <button
          onClick={() => onNavigateDestination({ section: 'todays-lesson' })}
          className="text-left rounded-3xl border border-[#0F294D] bg-gradient-to-br from-[#0B1F3A] via-[#0F294D] to-[#1E3A8A] hover:from-[#0F294D] hover:to-[#2546A6] dark:border-sky-400/35 dark:from-[#122B54] dark:via-[#173668] dark:to-[#1E4482] p-5 sm:p-6 flex flex-col justify-between gap-4 min-h-[164px] shadow-md transition-all group"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center text-white">
              <Calendar className="w-5 h-5" />
            </div>
            <span
              className={`px-3 py-1 rounded-full text-xs font-semibold tabular-nums inline-flex items-center gap-1 ${
                todayDone === todayTotal && todayTotal > 0
                  ? 'bg-emerald-500/25 border border-emerald-300/50 text-emerald-100'
                  : 'bg-white/15 border border-white/25 text-white'
              }`}
            >
              {todayDone === todayTotal && todayTotal > 0 && (
                <CheckCircle2 className="w-3.5 h-3.5" />
              )}
              <span>
                {todayDone}/{todayTotal} Done
              </span>
            </span>
          </div>

          <div>
            <h1 className="text-xl font-bold text-white group-hover:text-sky-200 transition-colors">
              Today’s Lesson ({todaysPlanMeta?.focusLevel || activeCefrLevel.id} Focus)
            </h1>
            <p className="text-xs sm:text-sm text-blue-100 mt-1">
              {todaysPlanMeta
                ? `${todayTotal} Grammar · ${todaysPlanMeta.newVocabCount} New + ${todaysPlanMeta.pendingReviewsCount} Anki Reviews · ${todaysPlanMeta.translationsCount} Translation · ${todaysPlanMeta.practicesCount} Practice`
                : `Aaj ke ${todayTotal} topics kholen, parhen aur wapas aa kar tick karen (${activeCefrLevel.id})`}
            </p>
          </div>
        </button>

        {/* Card 2: English Levels A1 -> C1-C2 Progress Card */}
        <div className="rounded-3xl border border-slate-200 bg-white dark:border-blue-200/15 dark:bg-[#102342] p-5 flex flex-col justify-between gap-3 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="text-sm sm:text-base font-bold text-[#0B1F3A] dark:text-white">
              English Levels (A1 → C1–C2)
            </h2>
            <span className="text-xs font-semibold text-[#1E3A8A] dark:text-sky-300">
              {activeCefrLevel.label}
            </span>
          </div>

          <div className="space-y-2">
            {cefrProgress.map((lvl) => (
              <button
                key={lvl.id}
                onClick={() => onNavigateDestination({ section: 'grammar', cefrLevel: lvl.id })}
                className="w-full text-left group"
              >
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-medium text-[#0B1F3A] group-hover:text-[#1E3A8A] dark:text-slate-200 dark:group-hover:text-sky-300 transition-colors">
                    {lvl.label}{' '}
                    <span className="text-slate-500 dark:text-slate-400 font-normal">
                      ({lvl.subtitle})
                    </span>
                  </span>
                  <span className="text-[#0B1F3A] dark:text-white font-semibold tabular-nums">
                    {lvl.percentage}%
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-200 dark:bg-blue-200/15 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      lvl.percentage >= 100
                        ? 'bg-emerald-600 dark:bg-emerald-400'
                        : 'bg-[#0F294D] dark:bg-sky-400'
                    }`}
                    style={{ width: `${lvl.percentage}%` }}
                  />
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* All Study Sections — Clean Cards Only */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-[#0B1F3A] dark:text-white">
            Study Sections
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">Tap any card to open</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {sectionCards.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.id}
                onClick={() => onNavigateDestination(card.dest)}
                className={`text-left rounded-2xl border p-4 transition-all duration-150 flex flex-col justify-between gap-3 min-h-[116px] group focus-visible:outline-2 focus-visible:outline-[#1E3A8A] dark:focus-visible:outline-sky-400 shadow-xs ${
                  card.accent
                    ? 'bg-blue-50/85 hover:bg-blue-100/70 border-blue-200 hover:border-[#0F294D]/45 dark:bg-[#152E57] dark:hover:bg-[#1B3A6E] dark:border-sky-400/35 dark:hover:border-sky-300/60'
                    : 'bg-white hover:bg-slate-50 border-slate-200 hover:border-[#0F294D]/40 dark:bg-[#102342] dark:hover:bg-[#152D54] dark:border-blue-200/15 dark:hover:border-sky-300/35'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div
                    className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${
                      card.accent
                        ? 'bg-[#0F294D] border-[#0F294D] text-white dark:bg-sky-400/20 dark:border-sky-400/35 dark:text-sky-300'
                        : 'bg-blue-50 border-blue-200 text-[#0F294D] dark:bg-blue-500/15 dark:border-blue-300/25 dark:text-sky-300'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-300 tabular-nums">
                    {card.meta}
                  </span>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-[#0B1F3A] group-hover:text-[#1E3A8A] dark:text-white dark:group-hover:text-sky-300 transition-colors">
                    {card.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                    {card.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
