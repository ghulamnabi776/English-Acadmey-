import React, { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Award,
  BellRing,
  BookOpen,
  Bot,
  Calendar,
  ChevronRight,
  Compass,
  FileCheck2,
  Flame,
  Home,
  Languages,
  Mic,
  Moon,
  RefreshCw,
  Sun,
  TrendingUp,
} from 'lucide-react';
import { CefrLevelId } from '../data/cefrLevels';
import { NavSection } from '../types/learning';

export interface SidebarCefrProgress {
  id: CefrLevelId;
  label: string;
  subtitle: string;
  percentage: number;
}

interface SpatialLayoutProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  onOpenTutor: () => void;
  onOpenRevision: () => void;
  onOpenMistakes: () => void;
  onOpenTodaysLesson: () => void;
  onOpenWeeklyTest: () => void;
  studentName: string;
  currentLevel: string;
  todayMinutes: number;
  streak: number;
  dueChaptersCount: number;
  dueVocabCount: number;
  activeMistakesCount: number;
  weakTopics: { topic: string; count: number }[];
  cefrProgress: SidebarCefrProgress[];
  selectedStudyLevel: CefrLevelId | 'auto';
  activeCefrId: CefrLevelId;
  onSelectStudyLevel: (level: CefrLevelId | 'auto') => void;
  isWeeklyTestDue: boolean;
  daysUntilWeeklyTest: number;
  todayLessonDone: number;
  todayLessonTotal: number;
  children: React.ReactNode;
}

const DOCK_ITEMS: { id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'hub', label: 'Home', icon: Home },
  { id: 'todays-lesson', label: "Today's Lesson", icon: Calendar },
  { id: 'grammar', label: 'Grammar', icon: BookOpen },
  { id: 'vocabulary', label: 'Vocab & Anki', icon: Languages },
  { id: 'skills', label: 'Skills Lab', icon: Mic },
  { id: 'exams', label: 'Exams', icon: FileCheck2 },
  { id: 'progress', label: 'Progress', icon: TrendingUp },
];

export const SpatialLayout: React.FC<SpatialLayoutProps> = ({
  theme,
  onToggleTheme,
  activeSection,
  onSelectSection,
  onOpenTutor,
  onOpenRevision,
  onOpenMistakes,
  onOpenTodaysLesson,
  onOpenWeeklyTest,
  studentName,
  currentLevel,
  todayMinutes,
  streak,
  dueChaptersCount,
  dueVocabCount,
  activeMistakesCount,
  weakTopics,
  cefrProgress,
  selectedStudyLevel,
  activeCefrId,
  onSelectStudyLevel,
  isWeeklyTestDue,
  daysUntilWeeklyTest,
  todayLessonDone,
  todayLessonTotal,
  children,
}) => {
  const totalDue = dueChaptersCount + dueVocabCount;
  const contentScrollRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (contentScrollRef.current) {
      contentScrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [activeSection]);

  return (
    <div className="spatial-room-bg min-h-screen w-full relative flex flex-col items-center justify-center p-2 sm:p-4 lg:p-6 overflow-x-hidden transition-colors duration-200">
      <div
        className="spatial-wall-grid pointer-events-none fixed inset-0 opacity-80"
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-[1360px] flex items-center justify-center gap-4 lg:gap-5 pb-20 lg:pb-0">
        {/* Left Floating Vertical Dock (Desktop) */}
        <nav
          aria-label="Primary sections"
          className="hidden lg:flex flex-col items-center gap-2 glass-dock rounded-full py-3 px-2 shrink-0"
        >
          {DOCK_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectSection(item.id)}
                title={item.label}
                aria-label={item.label}
                className={`group relative w-11 h-11 rounded-full flex items-center justify-center transition-all duration-150 focus-visible:outline-2 focus-visible:outline-[#1E3A8A] dark:focus-visible:outline-[#FFB02E] ${
                  active
                    ? 'bg-[#0F294D] text-white shadow-md dark:bg-[#FFB02E] dark:text-[#040C18]'
                    : 'text-[#0B1F3A]/65 hover:text-[#0B1F3A] hover:bg-slate-100 dark:text-slate-300/80 dark:hover:text-white dark:hover:bg-white/10'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="pointer-events-none absolute left-14 px-2.5 py-1 rounded-lg bg-[#0F294D] dark:bg-[#071529] border border-slate-200/20 dark:border-sky-400/20 text-xs font-medium text-white opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap shadow-xl z-50">
                  {item.label}
                </span>
              </button>
            );
          })}
          <div className="w-6 h-px bg-slate-200 dark:bg-blue-200/15 my-1" />
          <button
            onClick={onOpenTutor}
            title="AI Personal Tutor"
            aria-label="AI Personal Tutor"
            className="group relative w-11 h-11 rounded-full flex items-center justify-center text-[#1E3A8A] hover:bg-blue-50 dark:text-[#FFB02E] dark:hover:text-white dark:hover:bg-sky-500/20 transition-colors focus-visible:outline-2 focus-visible:outline-[#1E3A8A] dark:focus-visible:outline-[#FFB02E]"
          >
            <Bot className="w-5 h-5" />
            <span className="pointer-events-none absolute left-14 px-2.5 py-1 rounded-lg bg-[#0F294D] dark:bg-[#071529] border border-slate-200/20 dark:border-sky-400/20 text-xs font-medium text-white opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap shadow-xl z-50">
              AI English Tutor
            </span>
          </button>
        </nav>

        {/* Main Frosted White & Navy / Video Obsidian-Navy Application Window */}
        <main className="glass-window w-full rounded-[26px] lg:rounded-[34px] overflow-hidden flex flex-col lg:h-[min(86vh,820px)]">
          {/* Top Bar */}
          <header className="flex items-center justify-between gap-3 px-4 sm:px-7 py-3.5 sm:py-4 border-b border-slate-200/90 dark:border-sky-400/12 bg-white/80 dark:bg-[#040C18]/85 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              {activeSection !== 'hub' && (
                <button
                  onClick={() => onSelectSection('hub')}
                  className="px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 border border-slate-200 text-[#0B1F3A] dark:bg-[#09182D] dark:hover:bg-[#102544] dark:border-sky-400/20 dark:text-sky-200 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors shrink-0"
                  aria-label="Back to DNA Home"
                >
                  <Home className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">DNA Home</span>
                </button>
              )}
              <button
                onClick={() => onSelectSection('progress')}
                className="w-10 h-10 rounded-full bg-gradient-to-br from-[#0F294D] to-[#1E3A8A] dark:from-[#0C2140] dark:to-[#102D57] border border-slate-200 dark:border-sky-400/25 flex items-center justify-center text-sm font-semibold text-white shrink-0 hover:scale-105 transition-transform shadow-sm"
                aria-label="Open progress profile"
              >
                {studentName.slice(0, 1).toUpperCase()}
              </button>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm sm:text-base font-bold text-[#0B1F3A] dark:text-white truncate">
                    Zero to Hero
                  </span>
                  <span className="text-slate-300 dark:text-slate-500 hidden sm:inline" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-xs font-medium text-[#1E3A8A] dark:text-[#FFB02E] hidden sm:inline truncate">
                    {currentLevel}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                  <span>{todayMinutes}m studied today</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <Flame className="w-3.5 h-3.5 text-[#1E3A8A] dark:text-[#FFB02E]" />
                    {streak}d streak
                  </span>
                </div>
              </div>
            </div>

            {/* Section Quick Tabs (Desktop) */}
            <div className="hidden xl:flex items-center gap-1 bg-slate-100/90 dark:bg-[#051020]/90 p-1 rounded-full border border-slate-200 dark:border-sky-400/15">
              {DOCK_ITEMS.slice(0, 6).map((item) => {
                const isActive = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => onSelectSection(item.id)}
                    className={`relative px-3 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'text-white dark:text-[#040C18] dark:font-semibold'
                        : 'text-slate-600 hover:text-[#0B1F3A] dark:text-slate-300 dark:hover:text-white'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="spatial-top-tab-pill"
                        transition={{ type: 'spring', stiffness: 440, damping: 34 }}
                        className="absolute inset-0 rounded-full bg-[#0F294D] dark:bg-[#FFB02E] shadow-sm"
                      />
                    )}
                    <span className="relative z-10">{item.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {isWeeklyTestDue && (
                <button
                  onClick={onOpenWeeklyTest}
                  className="px-3 sm:px-3.5 py-2 rounded-full bg-[#0F294D] hover:bg-[#163868] text-white dark:bg-[#FFB02E] dark:hover:bg-amber-300 dark:text-[#040C18] text-xs font-bold inline-flex items-center gap-1.5 min-h-[38px] whitespace-nowrap shrink-0 shadow-sm"
                >
                  <BellRing className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Weekly Test</span>
                </button>
              )}

              <div
                role="group"
                aria-label="Theme mode"
                className="inline-flex items-center rounded-full p-0.5 bg-slate-100 border border-slate-200 dark:bg-[#09182D] dark:border-sky-400/20 shrink-0 min-h-[38px]"
              >
                <button
                  onClick={() => {
                    if (theme === 'dark') onToggleTheme();
                  }}
                  aria-label="Switch to White Mode"
                  title="White Mode"
                  className={`px-2.5 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1 transition-colors ${
                    theme === 'light'
                      ? 'bg-[#0F294D] text-white shadow-xs'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" />
                  <span>White</span>
                </button>
                <button
                  onClick={() => {
                    if (theme === 'light') onToggleTheme();
                  }}
                  aria-label="Switch to Dark Mode"
                  title="Dark Mode"
                  className={`px-2.5 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1 transition-colors ${
                    theme === 'dark'
                      ? 'bg-[#FFB02E] text-[#040C18] shadow-xs'
                      : 'text-slate-600 hover:text-[#0B1F3A]'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" />
                  <span>Dark</span>
                </button>
              </div>

              <button
                onClick={onOpenTutor}
                className="px-3.5 sm:px-4 py-2 rounded-full bg-[#0F294D] hover:bg-[#163868] text-white dark:bg-[#0E2442] dark:hover:bg-[#153560] border border-[#0F294D] dark:border-sky-400/25 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 min-h-[38px] shadow-sm"
              >
                <Bot className="w-4 h-4 text-sky-200 dark:text-[#FFB02E]" />
                <span>Ask Tutor</span>
              </button>
            </div>
          </header>

          {/* 2-Column Split Interior */}
          <div className="flex-1 flex flex-col lg:flex-row min-h-0">
            {/* Left Main Learning Workspace */}
            <section
              ref={contentScrollRef}
              className="flex-1 lg:w-[66%] overflow-y-auto glass-scroll scroll-smooth p-5 sm:p-7"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={activeSection}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                  className="will-change-transform"
                >
                  {children}
                </motion.div>
              </AnimatePresence>
            </section>

            {/* Right Contextual Sidebar (Levels A1->C1-C2, Today's Lesson, Weekly Test & Smart Revision) */}
            <aside className="lg:w-[34%] border-t lg:border-t-0 lg:border-l border-slate-200/90 dark:border-sky-400/12 overflow-y-auto glass-scroll scroll-smooth p-5 sm:p-6 flex flex-col gap-5 bg-slate-50/75 dark:bg-[#050E1E]/85">
              {/* Quick Today's Lesson & Weekly Test Cards */}
              <div className="space-y-2.5">
                <button
                  onClick={onOpenTodaysLesson}
                  className="w-full text-left rounded-2xl bg-white hover:bg-blue-50/60 border border-slate-200 hover:border-[#0F294D]/30 dark:bg-[#081529] dark:hover:bg-[#0D213D] dark:border-sky-400/15 p-3.5 flex items-center justify-between gap-3 transition-colors shadow-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Calendar className="w-4 h-4 text-[#1E3A8A] dark:text-[#FFB02E] shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0B1F3A] dark:text-white truncate">
                        Today’s Lesson
                      </p>
                      <p className="text-xs text-slate-600 dark:text-[#A6B8CC] tabular-nums">
                        {todayLessonDone}/{todayLessonTotal} ticked today
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 dark:text-slate-400 shrink-0" />
                </button>

                <button
                  onClick={onOpenWeeklyTest}
                  className={`w-full text-left rounded-2xl border p-3.5 flex items-center justify-between gap-3 transition-colors shadow-xs ${
                    isWeeklyTestDue
                      ? 'bg-[#0F294D] hover:bg-[#163868] border-[#0F294D] text-white dark:bg-[#FFB02E] dark:hover:bg-amber-300 dark:border-amber-300'
                      : 'bg-white hover:bg-blue-50/60 border-slate-200 hover:border-[#0F294D]/30 dark:bg-[#081529] dark:hover:bg-[#0D213D] dark:border-sky-400/15'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Award
                      className={`w-4 h-4 shrink-0 ${
                        isWeeklyTestDue
                          ? 'text-sky-200 dark:text-[#040C18]'
                          : 'text-[#1E3A8A] dark:text-sky-300'
                      }`}
                    />
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-semibold truncate ${
                          isWeeklyTestDue
                            ? 'text-white dark:text-[#040C18]'
                            : 'text-[#0B1F3A] dark:text-white'
                        }`}
                      >
                        Weekly Test
                      </p>
                      <p
                        className={`text-xs ${
                          isWeeklyTestDue
                            ? 'text-blue-100 dark:text-[#040C18]/80 font-medium'
                            : 'text-slate-600 dark:text-[#A6B8CC]'
                        }`}
                      >
                        {isWeeklyTestDue
                          ? 'Alert: Aaj test den!'
                          : `Next test in ${daysUntilWeeklyTest}d`}
                      </p>
                    </div>
                  </div>
                  <ChevronRight
                    className={`w-4 h-4 shrink-0 ${
                      isWeeklyTestDue ? 'text-blue-200 dark:text-[#040C18]' : 'text-slate-400'
                    }`}
                  />
                </button>
              </div>

              <div className="h-px bg-slate-200 dark:bg-sky-400/12" />

              {/* English Levels Progress (A1 -> C1-C2) */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-xs font-semibold text-slate-600 dark:text-[#A6B8CC] uppercase tracking-wider">
                    Syllabus Level (A1 → C2)
                  </h2>
                  <button
                    onClick={() => onSelectStudyLevel('auto')}
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-full transition-colors ${
                      selectedStudyLevel === 'auto'
                        ? 'bg-[#0F294D] text-white dark:bg-[#FFB02E] dark:text-[#040C18]'
                        : 'text-[#1E3A8A] hover:underline dark:text-[#FFB02E]'
                    }`}
                  >
                    Auto
                  </button>
                </div>
                <div className="space-y-2">
                  {cefrProgress.map((lvl) => {
                    const isFocused = lvl.id === activeCefrId;
                    return (
                      <button
                        key={lvl.id}
                        type="button"
                        onClick={() => onSelectStudyLevel(lvl.id)}
                        className={`w-full text-left space-y-1 rounded-xl p-1.5 -mx-1.5 transition-colors ${
                          isFocused
                            ? 'bg-blue-50/90 dark:bg-[#0D213D]'
                            : 'hover:bg-slate-100/80 dark:hover:bg-[#0A1A32]'
                        }`}
                      >
                        <div className="flex justify-between text-xs">
                          <span
                            className={`font-medium ${
                              isFocused
                                ? 'text-[#0F294D] dark:text-[#FFB02E] font-semibold'
                                : 'text-[#0B1F3A] dark:text-slate-200'
                            }`}
                          >
                            {lvl.label}
                          </span>
                          <span className="text-slate-600 dark:text-[#A6B8CC] tabular-nums">
                            {lvl.percentage}%
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-200 dark:bg-sky-300/12 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-[width] duration-500 ease-out ${
                              lvl.percentage >= 100
                                ? 'bg-emerald-600 dark:bg-emerald-400'
                                : 'bg-[#0F294D] dark:bg-[#FFB02E]'
                            }`}
                            style={{ width: `${lvl.percentage}%` }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="h-px bg-slate-200 dark:bg-sky-400/12" />

              {/* Smart Revision & Mistakes Summary */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <RefreshCw className="w-4 h-4 text-[#1E3A8A] dark:text-[#FFB02E]" />
                    <h2 className="text-sm font-semibold text-[#0B1F3A] dark:text-white">
                      Smart Revision
                    </h2>
                  </div>
                  <button
                    onClick={onOpenRevision}
                    className="px-3 py-1 rounded-full bg-white hover:bg-slate-100 border border-slate-200 text-xs font-semibold text-[#0B1F3A] dark:bg-[#09182D] dark:hover:bg-[#102544] dark:border-sky-400/20 dark:text-slate-100 transition-colors whitespace-nowrap"
                  >
                    Revise ({totalDue})
                  </button>
                </div>

                <div className="space-y-2.5 mb-4">
                  <div className="flex items-center justify-between text-xs text-slate-600 dark:text-[#A6B8CC]">
                    <span>Mistake Notebook</span>
                    <button
                      onClick={onOpenMistakes}
                      className="text-[#1E3A8A] hover:text-[#0B1F3A] dark:text-[#FFB02E] dark:hover:text-amber-300 font-semibold inline-flex items-center gap-1"
                    >
                      <span>{activeMistakesCount} active</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {weakTopics.length > 0 ? (
                    <div className="space-y-1.5">
                      {weakTopics.slice(0, 3).map((w) => (
                        <div
                          key={w.topic}
                          className="flex items-center justify-between text-xs py-1.5 border-b border-slate-200 dark:border-sky-400/10"
                        >
                          <span className="text-[#0B1F3A] dark:text-slate-200 truncate pr-2">
                            {w.topic}
                          </span>
                          <span className="text-[#1E3A8A] dark:text-[#FFB02E] font-medium tabular-nums shrink-0">
                            {w.count} {w.count === 1 ? 'miss' : 'misses'}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                      Koi weak topic abhi nahi hai. Tests dene par yahan weak topics show honge.
                    </p>
                  )}
                </div>

                <button
                  onClick={() => onSelectSection('skills')}
                  className="w-full text-left rounded-2xl overflow-hidden border border-[#0F294D]/20 bg-gradient-to-br from-[#0F294D] via-[#153564] to-[#1E3A8A] dark:from-[#071529] dark:via-[#0A1D38] dark:to-[#0F2A52] dark:border-sky-400/20 p-4 hover:shadow-md transition-all group"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-medium text-blue-100 dark:text-[#FFB02E]">
                      Method · Learn → Master
                    </span>
                    <Compass className="w-4 h-4 text-white/80 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                  <p className="text-sm font-semibold text-white mb-1">
                    Active Skills & Fluency Lab
                  </p>
                  <p className="text-xs text-blue-100/90 dark:text-[#A6B8CC] leading-relaxed">
                    Speaking, Listening, Reading, Writing aur Roman Urdu → English practice.
                  </p>
                </button>
              </div>
            </aside>
          </div>
        </main>
      </div>

      {/* Desktop Spatial Window Grabber Pill */}
      <div className="hidden lg:flex items-center gap-2 mt-4 z-10" aria-hidden="true">
        <span className="w-2 h-2 rounded-full bg-[#0F294D]/25 dark:bg-white/30" />
        <span className="w-28 h-1.5 rounded-full bg-[#0F294D]/25 dark:bg-white/30" />
      </div>

      {/* Mobile Fixed Bottom Dock */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-2 left-3 right-3 z-40 glass-dock rounded-2xl px-2 py-1.5 grid grid-cols-6 gap-1"
      >
        {DOCK_ITEMS.slice(0, 6).map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelectSection(item.id)}
              className={`min-h-[44px] flex flex-col items-center justify-center rounded-xl text-[10px] font-medium transition-colors ${
                active
                  ? 'bg-[#0F294D] text-white dark:bg-[#FFB02E] dark:text-[#040C18] dark:font-semibold'
                  : 'text-slate-600 dark:text-slate-300/85'
              }`}
            >
              <Icon className="w-4 h-4 mb-0.5" />
              <span className="truncate max-w-full px-0.5">{item.label.split(' ')[0]}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
