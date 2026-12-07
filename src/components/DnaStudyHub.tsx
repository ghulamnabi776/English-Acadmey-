import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValue, useSpring } from 'motion/react';
import {
  Award,
  BellRing,
  BookOpen,
  BookX,
  Bot,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Download,
  FileCheck2,
  Languages,
  Layers,
  Library,
  Mic,
  Moon,
  RefreshCw,
  Sun,
  X,
} from 'lucide-react';
import { CefrLevelId } from '../data/cefrLevels';
import { StudentProgressState, TodaysLessonState } from '../types/learning';
import { DnaHelixCanvas } from './DnaHelixCanvas';
import { CefrProgressSummary, HubCardDestination } from './StudyHubView';

interface DnaSlideItem {
  id: string;
  label: string;
  title: string;
  subtitle: string;
  statText: string;
  ctaLabel: string;
  align: 'left' | 'right';
  icon: React.ComponentType<{ className?: string }>;
  dest: HubCardDestination;
}

interface DnaStudyHubProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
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
  streak: number;
  todaysPlanMeta?: {
    focusLevel: CefrLevelId;
    newVocabCount: number;
    pendingReviewsCount: number;
    translationsCount: number;
    practicesCount: number;
  };
  selectedStudyLevel: CefrLevelId | 'auto';
  onSelectStudyLevel: (level: CefrLevelId | 'auto') => void;
  onNavigateDestination: (dest: HubCardDestination) => void;
}

export const DnaStudyHub: React.FC<DnaStudyHubProps> = ({
  theme,
  onToggleTheme,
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
  streak,
  todaysPlanMeta,
  selectedStudyLevel,
  onSelectStudyLevel,
  onNavigateDestination,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [swipeDir, setSwipeDir] = useState<1 | -1>(1);
  const [menuOpen, setMenuOpen] = useState(false);

  // Zero-rerender GPU drag tracking via MotionValue + spring physics
  const dragXRaw = useMotionValue(0);
  const dragXSpring = useSpring(dragXRaw, { stiffness: 420, damping: 34, mass: 0.55 });

  const dragOffsetRef = useRef(0);
  const swipeDeltaRef = useRef(0);
  const pointerDownRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    dragged: boolean;
    pointerId: number;
  }>({
    active: false,
    startX: 0,
    startY: 0,
    dragged: false,
    pointerId: -1,
  });
  const wheelLockRef = useRef(0);
  const stageRef = useRef<HTMLDivElement>(null);
  const stripBtnRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const todayDone = todaysLesson.tickedLessonIds.length;
  const todayTotal = todaysLesson.assignedLessonIds.length;
  const totalDue = dueChaptersCount + dueVocabCount;

  const slides: DnaSlideItem[] = useMemo(
    () => [
      {
        id: 'todays-lesson',
        label: "Today's Lesson",
        title: `Today’s Lesson · ${todaysPlanMeta?.focusLevel || activeCefrLevel.id}`,
        subtitle: todaysPlanMeta
          ? `Aaj ke ${todayTotal} Grammar topics, ${todaysPlanMeta.newVocabCount} naye words, ${todaysPlanMeta.pendingReviewsCount} Anki reviews aur ${todaysPlanMeta.translationsCount} translation tasks parhen.`
          : `Aaj ke ${todayTotal} topics kholen, parhen aur wapas aa kar tick karen.`,
        statText: `${todayDone}/${todayTotal} done today · ${activeCefrLevel.percentage}% ${activeCefrLevel.id}`,
        ctaLabel: 'Open Today’s Lesson',
        align: 'left',
        icon: Calendar,
        dest: { section: 'todays-lesson' },
      },
      {
        id: 'grammar',
        label: 'Grammar',
        title: 'Grammar Academy',
        subtitle:
          'A1 se C2 tak grammar patterns ke stacks, aasaan Roman Urdu wazahat, examples aur chapter tests.',
        statText: `${completedChaptersCount}/${totalChaptersCount} chapters completed`,
        ctaLabel: 'Open Grammar Academy',
        align: 'right',
        icon: BookOpen,
        dest: { section: 'grammar' },
      },
      {
        id: 'anki',
        label: 'Anki SRS',
        title: 'Anki SRS Full-Page',
        subtitle:
          'Asli AnkiApp style full-screen flashcard revision, daily new/review limit aur spaced repetition settings.',
        statText: `${dueVocabCount} reviews due today`,
        ctaLabel: 'Launch Anki Deck',
        align: 'right',
        icon: Layers,
        dest: { section: 'ankiFull' },
      },
      {
        id: 'vocabulary',
        label: '1,500 Words',
        title: 'Vocabulary Bank (1,500 Words)',
        subtitle:
          'Rozana bol-chaal, verbs, idioms aur advanced alfaaz — har lafz ka Roman Urdu matlab, aawaz aur jumle.',
        statText: `${learnedVocabCount}/1500 words learned`,
        ctaLabel: 'Open Vocabulary Bank',
        align: 'right',
        icon: Library,
        dest: { section: 'vocabulary', subTab: 'words' },
      },
      {
        id: 'weekly-test',
        label: 'Weekly Test',
        title: 'Weekly Syllabus Test',
        subtitle:
          'Pure haftay mein parhe gaye grammar aur vocabulary topics ka imtihaan aur weak topics ki report.',
        statText: weeklyStatus.isWeeklyTestDue
          ? 'Alert: Aaj weekly test due hai!'
          : `${weeklyStatus.studiedLessonIds.length} lessons ready · ${weeklyStatus.daysUntilWeeklyTest}d left`,
        ctaLabel: 'Open Weekly Test',
        align: 'left',
        icon: Award,
        dest: { section: 'weekly-test' },
      },
      {
        id: 'dictionary',
        label: 'Dictionary',
        title: 'English Dictionary',
        subtitle:
          'Kisi bhi English lafz ka fauran Roman Urdu matlab, talaffuz (audio) aur personal wordbook mein save karen.',
        statText: `${state.customDictionary.length} personal words saved`,
        ctaLabel: 'Open Dictionary',
        align: 'right',
        icon: Languages,
        dest: { section: 'vocabulary', subTab: 'dictionary' },
      },
      {
        id: 'skills-speaking',
        label: 'Skills Lab',
        title: 'Speaking, Listening & Reading',
        subtitle:
          'Mic se bol kar pronunciation theek karen, audio tracks sunen aur paragraphs ki Roman Urdu reading karen.',
        statText: 'Speaking · Listening · Reading · Writing',
        ctaLabel: 'Open Skills Lab',
        align: 'right',
        icon: Mic,
        dest: { section: 'skills', subTab: 'speaking' },
      },
      {
        id: 'translation',
        label: 'Translation',
        title: 'Translation Practice',
        subtitle:
          'Rozana ke Roman Urdu jumlon ko sahi English structure aur grammar ke mutabiq translate karna seekhen.',
        statText: 'Roman Urdu → English practice',
        ctaLabel: 'Start Translation',
        align: 'left',
        icon: Languages,
        dest: { section: 'skills', subTab: 'translation' },
      },
      {
        id: 'exams',
        label: 'Exams',
        title: 'Practice & Examinations',
        subtitle:
          'Daily practice quizzes, Monthly comprehensive exams aur Quarterly CEFR level assessments.',
        statText: `${state.exams.length} exams recorded`,
        ctaLabel: 'Open Exams & Practice',
        align: 'right',
        icon: FileCheck2,
        dest: { section: 'exams', subTab: 'exams' },
      },
      {
        id: 'mistakes',
        label: 'Mistakes',
        title: 'Personal Mistake Notebook',
        subtitle:
          'Aap ke galat jawabaat yahan khud-ba-khud save hote hain taake sahi wazahat ke saath dobara mashq karen.',
        statText: `${activeMistakesCount} active mistakes to review`,
        ctaLabel: 'Review Mistakes',
        align: 'left',
        icon: BookX,
        dest: { section: 'exams', subTab: 'mistakes' },
      },
      {
        id: 'progress',
        label: 'Progress & AI',
        title: 'Smart Revision & Progress',
        subtitle:
          'Same day, 1d, 3d, 7d, 14d aur 30d spaced repetition schedule, real study hours aur AI Tutor guidance.',
        statText: `${totalDue} items due · ${totalHours}h logged · ${streak}d streak`,
        ctaLabel: 'View Progress Report',
        align: 'right',
        icon: RefreshCw,
        dest: { section: 'progress', subTab: 'revision' },
      },
    ],
    [
      activeCefrLevel,
      activeMistakesCount,
      completedChaptersCount,
      dueVocabCount,
      learnedVocabCount,
      state.customDictionary.length,
      state.exams.length,
      streak,
      todayDone,
      todayTotal,
      todaysPlanMeta,
      totalChaptersCount,
      totalDue,
      totalHours,
      weeklyStatus,
    ]
  );

  const stepToIndex = useCallback(
    (nextIdx: number, directionHint?: 1 | -1) => {
      const total = slides.length;
      const wrapped = ((nextIdx % total) + total) % total;
      const dir: 1 | -1 =
        directionHint ??
        (wrapped === activeIndex ? 1 : wrapped > activeIndex ? 1 : -1);
      setSwipeDir(dir);
      swipeDeltaRef.current = dir * 1.15;
      setActiveIndex(wrapped);
    },
    [activeIndex, slides.length]
  );

  const goNext = useCallback(() => {
    stepToIndex(activeIndex + 1, 1);
  }, [activeIndex, stepToIndex]);

  const goPrev = useCallback(() => {
    stepToIndex(activeIndex - 1, -1);
  }, [activeIndex, stepToIndex]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (menuOpen) {
        if (e.key === 'Escape') setMenuOpen(false);
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      } else if (e.key === 'Enter') {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag !== 'BUTTON' && tag !== 'A') {
          onNavigateDestination(slides[activeIndex].dest);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, goNext, goPrev, menuOpen, onNavigateDestination, slides]);

  useEffect(() => {
    const activeBtn = stripBtnRefs.current[activeIndex];
    if (activeBtn) {
      activeBtn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [activeIndex]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('button') || target.closest('a')) return;

    pointerDownRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      dragged: false,
      pointerId: e.pointerId,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointerDownRef.current.active) return;
    const dx = e.clientX - pointerDownRef.current.startX;
    const dy = e.clientY - pointerDownRef.current.startY;
    if (Math.abs(dx) > 10 && Math.abs(dx) >= Math.abs(dy) * 0.75) {
      pointerDownRef.current.dragged = true;
    }
    const widthRef = Math.max(stageRef.current?.clientWidth || 600, 320);
    dragOffsetRef.current = Math.max(-1.15, Math.min(1.15, (dx / widthRef) * 2.5));
    dragXRaw.set(Math.max(-52, Math.min(52, dx * 0.24)));
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointerDownRef.current.active) return;
    const dx = e.clientX - pointerDownRef.current.startX;
    pointerDownRef.current.active = false;
    dragOffsetRef.current = 0;
    dragXRaw.set(0);

    if (dx <= -42) {
      goNext();
    } else if (dx >= 42) {
      goPrev();
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (menuOpen) return;
    const now = Date.now();
    if (now - wheelLockRef.current < 420) return;
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(delta) > 22) {
      wheelLockRef.current = now;
      if (delta > 0) goNext();
      else goPrev();
    }
  };

  const currentSlide = slides[activeIndex];
  const isDark = theme === 'dark';

  return (
    <div
      ref={stageRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
      onWheel={handleWheel}
      className={`relative w-full h-[100dvh] min-h-[600px] overflow-hidden select-none touch-pan-y transition-colors duration-300 ${
        isDark ? 'bg-[#040C18] text-white' : 'bg-[#F1F6FD] text-[#0B1F3A]'
      }`}
    >
      {/* Full-Viewport 3D DNA Double-Helix Canvas */}
      <div className="absolute inset-0 z-0 cursor-grab active:cursor-grabbing">
        <DnaHelixCanvas
          activeIndex={activeIndex}
          theme={theme}
          dragOffsetRef={dragOffsetRef}
          swipeDeltaRef={swipeDeltaRef}
        />
      </div>

      {/* Subtle directional vignette scrim for text contrast without hiding peripheral neuron stars */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 z-[1] ${
          isDark
            ? 'bg-[radial-gradient(circle_at_50%_48%,transparent_34%,rgba(3,9,18,0.45)_100%)]'
            : 'bg-[radial-gradient(circle_at_50%_48%,transparent_34%,rgba(241,246,253,0.48)_100%)]'
        }`}
      />

      {/* Video-Matched Minimal Top Header: Left Quiet Status | Center White Square Mark | Right "menu" */}
      <header className="relative z-20 grid grid-cols-3 items-center px-6 sm:px-10 pt-5 sm:pt-7">
        {/* Left: Quiet status + Weekly test alert if due */}
        <div className="flex items-center gap-3 justify-start min-w-0">
          {weeklyStatus.isWeeklyTestDue ? (
            <button
              onClick={() => onNavigateDestination({ section: 'weekly-test' })}
              className={`inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide transition-colors ${
                isDark
                  ? 'text-[#FFB02E] hover:text-amber-200'
                  : 'text-[#0F294D] hover:text-[#1E40AF]'
              }`}
            >
              <BellRing className="w-3.5 h-3.5" />
              <span className="truncate">weekly test due</span>
            </button>
          ) : (
            <button
              onClick={() => setMenuOpen(true)}
              className={`inline-flex items-center gap-1.5 text-xs font-medium tracking-wide truncate tabular-nums transition-colors ${
                isDark
                  ? 'text-sky-200/85 hover:text-[#FFB02E]'
                  : 'text-[#1E3A8A]/85 hover:text-[#0F294D]'
              }`}
            >
              <span>
                {selectedStudyLevel === 'auto' ? 'Auto' : 'Level'} · {activeCefrLevel.id} (
                {activeCefrLevel.percentage}%)
              </span>
            </button>
          )}
        </div>

        {/* Center: Square Logo Mark matching the centered white square in the video */}
        <div className="flex justify-center">
          <button
            onClick={() => stepToIndex(0, -1)}
            aria-label="Reset DNA view to Today's Lesson"
            className={`w-8 h-8 rounded-[3px] font-black text-base flex items-center justify-center shadow-sm transition-transform hover:scale-105 ${
              isDark ? 'bg-white text-[#040C18]' : 'bg-[#0F294D] text-white'
            }`}
          >
            Z
          </button>
        </div>

        {/* Right: Theme toggle + AI Tutor + lowercase "menu" */}
        <div className="flex items-center justify-end gap-3 sm:gap-4">
          <div
            role="group"
            aria-label="Theme switch"
            className={`inline-flex items-center rounded-full p-0.5 border text-[11px] font-semibold transition-colors ${
              isDark
                ? 'bg-[#081529]/90 border-sky-400/20 text-slate-300'
                : 'bg-white/90 border-slate-300 text-slate-600 shadow-xs'
            }`}
          >
            <button
              onClick={() => {
                if (isDark) onToggleTheme();
              }}
              aria-label="White Light Mode"
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-full transition-colors ${
                !isDark
                  ? 'bg-[#0F294D] text-white'
                  : 'hover:text-white'
              }`}
            >
              <Sun className="w-3 h-3" />
              <span className="hidden md:inline">White</span>
            </button>
            <button
              onClick={() => {
                if (!isDark) onToggleTheme();
              }}
              aria-label="Dark Mode"
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-full transition-colors ${
                isDark
                  ? 'bg-[#FFB02E] text-[#040C18]'
                  : 'hover:text-[#0B1F3A]'
              }`}
            >
              <Moon className="w-3 h-3" />
              <span className="hidden md:inline">Dark</span>
            </button>
          </div>

          <button
            onClick={() => onNavigateDestination({ section: 'tutor' })}
            className={`hidden sm:inline-flex items-center gap-1.5 text-xs font-medium tracking-wide transition-colors ${
              isDark
                ? 'text-slate-300/80 hover:text-white'
                : 'text-[#0B1F3A]/75 hover:text-[#0B1F3A]'
            }`}
          >
            <Bot className="w-3.5 h-3.5" />
            <span>ai tutor</span>
          </button>

          <button
            onClick={() => setMenuOpen(true)}
            className={`text-xs sm:text-sm font-medium tracking-wide transition-colors ${
              isDark
                ? 'text-[#7CC0F8] hover:text-white'
                : 'text-[#1E3A8A] hover:text-[#0B1F3A]'
            }`}
          >
            menu
          </button>
        </div>
      </header>

      {/* Video-Matched Asymmetric Editorial Option Typography (GPU-composited MotionValue drag & spring transitions) */}
      <div className="relative z-10 h-[calc(100dvh-146px)] min-h-[380px] max-w-7xl mx-auto px-6 sm:px-14 flex items-end sm:items-center pointer-events-none">
        <motion.div
          style={{ x: dragXSpring }}
          className={`w-full flex will-change-transform ${
            currentSlide.align === 'right'
              ? 'justify-end'
              : 'justify-start sm:items-end sm:h-full sm:pb-16'
          } pb-6 sm:pb-0`}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={currentSlide.id}
              initial={{
                opacity: 0,
                x: swipeDir > 0 ? 78 : -78,
                y: 12,
                scale: 0.94,
              }}
              animate={{
                opacity: 1,
                x: 0,
                y: 0,
                scale: 1,
              }}
              exit={{
                opacity: 0,
                x: swipeDir > 0 ? -78 : 78,
                y: -10,
                scale: 0.95,
              }}
              transition={{
                type: 'spring',
                stiffness: 340,
                damping: 30,
                mass: 0.8,
              }}
              className="pointer-events-auto w-full max-w-[400px] will-change-transform"
            >
              <motion.p
                initial={{ opacity: 0, x: swipeDir > 0 ? 22 : -22 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.28, delay: 0.02, ease: [0.16, 1, 0.3, 1] }}
                className={`text-[11px] font-semibold uppercase tracking-[0.18em] mb-2 tabular-nums ${
                  isDark ? 'text-[#FFB02E]' : 'text-[#1E40AF]'
                }`}
              >
                {String(activeIndex + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')} ·{' '}
                {currentSlide.statText}
              </motion.p>

              {/* Animated energy sweep accent bar synchronized with DNA shockwave */}
              <motion.div
                initial={{ scaleX: 0, opacity: 0.95 }}
                animate={{ scaleX: 1, opacity: 0.52 }}
                transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
                style={{ transformOrigin: swipeDir > 0 ? 'left center' : 'right center' }}
                className={`h-[2px] w-24 rounded-full mb-3 ${
                  isDark
                    ? 'bg-gradient-to-r from-[#FFB02E] via-sky-300 to-transparent'
                    : 'bg-gradient-to-r from-[#0F294D] via-[#3B82F6] to-transparent'
                }`}
              />

              <motion.button
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 0.04, ease: [0.16, 1, 0.3, 1] }}
                whileTap={{ scale: 0.985 }}
                onClick={() => onNavigateDestination(currentSlide.dest)}
                className="text-left group block w-full"
              >
                <h1
                  className={`text-3xl sm:text-[38px] font-semibold tracking-[-0.02em] leading-[1.12] transition-colors ${
                    isDark
                      ? 'text-white group-hover:text-[#FFB02E]'
                      : 'text-[#0B1F3A] group-hover:text-[#1E40AF]'
                  }`}
                >
                  {currentSlide.title}
                </h1>
              </motion.button>

              <motion.p
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.32, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                className={`text-sm mt-3 leading-relaxed ${
                  isDark ? 'text-[#A6B8CC]' : 'text-slate-600'
                }`}
              >
                {currentSlide.subtitle}
              </motion.p>

              <motion.button
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.32, delay: 0.11, ease: [0.16, 1, 0.3, 1] }}
                whileHover={{ x: 3 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => onNavigateDestination(currentSlide.dest)}
                className={`mt-5 inline-flex items-center gap-2 text-sm font-semibold tracking-wide group transition-colors ${
                  isDark
                    ? 'text-white hover:text-[#FFB02E]'
                    : 'text-[#0F294D] hover:text-[#1E40AF]'
                }`}
              >
                <ChevronRight
                  className={`w-4 h-4 transition-transform group-hover:translate-x-1 ${
                    isDark ? 'text-[#FFB02E]' : 'text-[#1E40AF]'
                  }`}
                />
                <span>{currentSlide.ctaLabel}</span>
              </motion.button>
            </motion.div>
          </AnimatePresence>
        </motion.div>
      </div>

      {/* Minimal Bottom DNA Swipe Strip (Transparent, non-intrusive, interactive nodes) */}
      <footer className="absolute bottom-0 left-0 right-0 z-20 px-6 sm:px-12 pb-5 sm:pb-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          {/* Left-Right arrows + clickable DNA section names */}
          <div className="flex items-center gap-2 overflow-x-auto glass-scroll pb-1 sm:pb-0">
            <button
              onClick={goPrev}
              aria-label="Previous DNA option"
              className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                isDark
                  ? 'text-slate-300 hover:text-white hover:bg-white/10'
                  : 'text-[#0B1F3A]/70 hover:text-[#0B1F3A] hover:bg-slate-200/70'
              }`}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3 overflow-x-auto glass-scroll">
              {slides.map((slide, idx) => {
                const isSelected = idx === activeIndex;
                return (
                  <button
                    key={slide.id}
                    ref={(el) => {
                      stripBtnRefs.current[idx] = el;
                    }}
                    onClick={() => {
                      if (isSelected) {
                        onNavigateDestination(slide.dest);
                      } else {
                        stepToIndex(idx);
                      }
                    }}
                    className={`relative py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                      isSelected
                        ? isDark
                          ? 'text-[#FFB02E] font-semibold'
                          : 'text-[#0F294D] font-bold'
                        : isDark
                        ? 'text-slate-400/80 hover:text-white'
                        : 'text-slate-500 hover:text-[#0B1F3A]'
                    }`}
                  >
                    {slide.label}
                    {isSelected && (
                      <motion.span
                        layoutId="dna-strip-underline"
                        transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                        className={`block h-[2px] w-full mt-0.5 rounded-full ${
                          isDark ? 'bg-[#FFB02E]' : 'bg-[#0F294D]'
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <button
              onClick={goNext}
              aria-label="Next DNA option"
              className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                isDark
                  ? 'text-slate-300 hover:text-white hover:bg-white/10'
                  : 'text-[#0B1F3A]/70 hover:text-[#0B1F3A] hover:bg-slate-200/70'
              }`}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <span
            className={`hidden md:inline text-[11px] tracking-wide shrink-0 ${
              isDark ? 'text-slate-400/80' : 'text-slate-500'
            }`}
          >
            Swipe Left / Right · Tap option to open
          </span>
        </div>
      </footer>

      {/* Slide-Over Complete Study Drawer ("menu") */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex justify-end bg-black/65"
            onClick={() => setMenuOpen(false)}
          >
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className={`w-full max-w-md h-full overflow-y-auto glass-scroll p-6 flex flex-col gap-5 border-l shadow-2xl ${
                isDark
                  ? 'bg-[#040C18] border-sky-400/15 text-white'
                  : 'bg-white border-slate-200 text-[#0B1F3A]'
              }`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold">Zero to Hero Study Menu</h2>
                  <p
                    className={`text-xs mt-0.5 ${
                      isDark ? 'text-[#A6B8CC]' : 'text-slate-600'
                    }`}
                  >
                    Kisi bhi section par tap karen aur seedha kholen
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={onToggleTheme}
                    aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Video Mode'}
                    title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Video Mode'}
                    className={`w-9 h-9 rounded-full border flex items-center justify-center transition-colors ${
                      isDark
                        ? 'bg-[#09182D] border-sky-400/20 text-[#FFB02E] hover:bg-[#102544]'
                        : 'bg-slate-100 border-slate-200 text-[#0B1F3A] hover:bg-slate-200'
                    }`}
                  >
                    {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                  </button>
                  <button
                    onClick={() => setMenuOpen(false)}
                    aria-label="Close menu"
                    className={`w-9 h-9 rounded-full border flex items-center justify-center ${
                      isDark
                        ? 'bg-[#09182D] border-sky-400/20 text-white hover:bg-[#102544]'
                        : 'bg-slate-100 border-slate-200 text-[#0B1F3A] hover:bg-slate-200'
                    }`}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* CEFR Level Progress & Active Syllabus Level Switcher */}
              <div
                className={`rounded-2xl border p-4 space-y-3 ${
                  isDark
                    ? 'bg-[#081529] border-sky-400/15'
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider">
                    Syllabus Level (A1 → C2)
                  </span>
                  <span
                    className={`text-xs font-semibold ${
                      isDark ? 'text-[#FFB02E]' : 'text-[#1E3A8A]'
                    }`}
                  >
                    {selectedStudyLevel === 'auto' ? `Auto (${activeCefrLevel.id})` : activeCefrLevel.label}
                  </span>
                </div>

                {/* Quick Study Level Pills */}
                <div className="flex flex-wrap gap-1.5">
                  {(['auto', 'A1', 'A2', 'B1', 'B2', 'C1-C2'] as const).map((lvlKey) => {
                    const active = selectedStudyLevel === lvlKey;
                    return (
                      <button
                        key={lvlKey}
                        onClick={() => onSelectStudyLevel(lvlKey)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors ${
                          active
                            ? isDark
                              ? 'bg-[#FFB02E] text-[#040C18]'
                              : 'bg-[#0F294D] text-white'
                            : isDark
                            ? 'bg-[#0E2442] text-slate-300 hover:text-white'
                            : 'bg-white border border-slate-200 text-slate-600 hover:text-[#0B1F3A]'
                        }`}
                      >
                        {lvlKey === 'auto' ? 'Auto' : lvlKey}
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-2.5 pt-1">
                  {cefrProgress.map((lvl) => (
                    <button
                      key={lvl.id}
                      onClick={() => {
                        onSelectStudyLevel(lvl.id);
                        setMenuOpen(false);
                        onNavigateDestination({ section: 'grammar', cefrLevel: lvl.id });
                      }}
                      className="w-full text-left block"
                    >
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-medium">
                          {lvl.label} ({lvl.subtitle})
                        </span>
                        <span className="font-semibold tabular-nums">{lvl.percentage}%</span>
                      </div>
                      <div
                        className={`h-1.5 rounded-full overflow-hidden ${
                          isDark ? 'bg-sky-200/12' : 'bg-slate-200'
                        }`}
                      >
                        <div
                          className={`h-full rounded-full ${
                            lvl.percentage >= 100
                              ? 'bg-emerald-500'
                              : isDark
                              ? 'bg-[#FFB02E]'
                              : 'bg-[#0F294D]'
                          }`}
                          style={{ width: `${lvl.percentage}%` }}
                        />
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* All Study Sections */}
              <div className="space-y-2">
                {slides.map((slide) => {
                  const Icon = slide.icon;
                  return (
                    <button
                      key={slide.id}
                      onClick={() => {
                        setMenuOpen(false);
                        onNavigateDestination(slide.dest);
                      }}
                      className={`w-full text-left rounded-2xl border p-3.5 flex items-center justify-between gap-3 transition-colors ${
                        isDark
                          ? 'bg-[#081529] hover:bg-[#0D213D] border-sky-400/15'
                          : 'bg-white hover:bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                            isDark
                              ? 'bg-[#0E2442] text-[#FFB02E] border border-sky-400/20'
                              : 'bg-[#0F294D] text-white'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate">{slide.title}</p>
                          <p
                            className={`text-xs truncate ${
                              isDark ? 'text-[#A6B8CC]' : 'text-slate-600'
                            }`}
                          >
                            {slide.statText}
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 shrink-0 opacity-65" />
                    </button>
                  );
                })}

                <button
                  onClick={() => {
                    setMenuOpen(false);
                    onNavigateDestination({ section: 'tutor' });
                  }}
                  className={`w-full text-left rounded-2xl border p-3.5 flex items-center justify-between gap-3 transition-colors ${
                    isDark
                      ? 'bg-[#FFB02E] text-[#040C18] border-amber-300 hover:bg-amber-300'
                      : 'bg-[#0F294D] text-white border-[#0F294D] hover:bg-[#173A6B]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Bot className="w-5 h-5 shrink-0" />
                    <div>
                      <p className="text-sm font-bold">AI English Personal Tutor</p>
                      <p className="text-xs opacity-85">
                        Roman Urdu mein sawal poochhen aur practice karen
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 shrink-0" />
                </button>

                {typeof window !== 'undefined' && window.location.protocol !== 'file:' && (
                  <a
                    href="/api/download-html"
                    download="Zero-to-Hero-English-Academy.html"
                    className={`w-full text-left rounded-2xl border p-3.5 flex items-center justify-between gap-3 transition-colors ${
                      isDark
                        ? 'bg-[#081529] hover:bg-[#0D213D] border-sky-400/20 text-sky-200'
                        : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-[#0F294D]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Download className="w-5 h-5 shrink-0" />
                      <div>
                        <p className="text-sm font-semibold">Download 1-File HTML</p>
                        <p className="text-xs opacity-80">
                          Pura program aik single offline HTML file mein save karen
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 shrink-0 opacity-70" />
                  </a>
                )}
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
