import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AiTutorModal } from './components/AiTutorModal';
import { AnkiFullPageView } from './components/AnkiFullPageView';
import { ExamsAndPracticeView } from './components/ExamsAndPracticeView';
import { GrammarAcademyView } from './components/GrammarAcademyView';
import { ProgressAndRevisionView } from './components/ProgressAndRevisionView';
import { SkillsLabView } from './components/SkillsLabView';
import { DnaStudyHub } from './components/DnaStudyHub';
import { SpatialLayout } from './components/SpatialLayout';
import type { HubCardDestination } from './components/StudyHubView';
import { TodaysLessonView } from './components/TodaysLessonView';
import { VocabularyView } from './components/VocabularyView';
import { WeeklyTestView } from './components/WeeklyTestView';
import { CefrLevelId } from './data/cefrLevels';
import { GRAMMAR_CHAPTERS } from './data/grammarCurriculum';
import { DEFAULT_ANKI_SETTINGS, getTodayKey, useLearningStore } from './hooks/useLearningStore';
import { NavSection } from './types/learning';

export default function App() {
  const {
    state,
    loaded,
    analytics,
    canUndoAnki,
    updateProfile,
    setStudyLevel,
    completeGrammarLesson,
    recordChapterTest,
    recordVocabReview,
    recordAnkiVocabReview,
    undoLastAnkiReview,
    toggleVocabSuspended,
    updateAnkiSettings,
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
  } = useLearningStore();

  const [activeSection, setActiveSection] = useState<NavSection>('hub');
  const [selectedChapterId, setSelectedChapterId] = useState<string | null>(null);
  const [selectedCefrLevel, setSelectedCefrLevel] = useState<CefrLevelId | null>(null);
  const [vocabInitialTab, setVocabInitialTab] = useState<'words' | 'anki' | 'quiz' | 'dictionary'>('words');
  const [skillsInitialTab, setSkillsInitialTab] = useState<
    'speaking' | 'listening' | 'reading' | 'writing' | 'translation'
  >('speaking');
  const [examsInitialTab, setExamsInitialTab] = useState<'practice' | 'exams' | 'mistakes'>('practice');
  const [progressInitialTab, setProgressInitialTab] = useState<'progress' | 'revision' | 'planner'>('progress');
  const [tutorOpen, setTutorOpen] = useState(false);
  const [tutorInitialPrompt, setTutorInitialPrompt] = useState<string | null>(null);
  const [ankiFullScreenOpen, setAnkiFullScreenOpen] = useState(false);
  const [ankiScopedWordIds, setAnkiScopedWordIds] = useState<string[] | null>(null);
  const [ankiCustomTitle, setAnkiCustomTitle] = useState<string | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem('zth_video_theme');
      if (saved === 'light') return 'light';
    } catch {
      // Ignore storage failures
    }
    return 'dark';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('zth_video_theme', theme);
    } catch {
      // Ignore storage failures
    }
  }, [theme]);

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const tutorContextSummary = useMemo(() => {
    const weakList =
      analytics.weakTopics.length > 0
        ? analytics.weakTopics.map((w) => `${w.topic} (${w.count})`).join(', ')
        : 'None yet';
    return `Level: ${analytics.activeCefrLevel.label} (${analytics.currentLevel}); Completed Chapters: ${analytics.completedChaptersCount}/${GRAMMAR_CHAPTERS.length}; Learned Words: ${analytics.learnedVocabCount}; Forgotten Words: ${analytics.forgottenVocabCount}; Active Mistakes: ${analytics.activeMistakes.length}; Weak Topics: ${weakList}; Recommended Next Chapter: ${analytics.recommendedChapter.title}.`;
  }, [analytics]);

  const handleJumpToChapter = (chapterId: string) => {
    setSelectedCefrLevel(null);
    setSelectedChapterId(chapterId);
    setActiveSection('grammar');
  };

  const handleOpenRevision = () => {
    setProgressInitialTab('revision');
    setActiveSection('progress');
  };

  const handleOpenMistakes = () => {
    setExamsInitialTab('mistakes');
    setActiveSection('exams');
  };

  const handleOpenTutorWithPrompt = (prompt: string) => {
    setTutorInitialPrompt(prompt);
    setTutorOpen(true);
  };

  const handleNavigateDestination = (dest: HubCardDestination) => {
    if (dest.section === 'todays-lesson') {
      setActiveSection('todays-lesson');
      return;
    }
    if (dest.section === 'weekly-test') {
      setActiveSection('weekly-test');
      return;
    }
    if (dest.section === 'tutor') {
      setTutorInitialPrompt(null);
      setTutorOpen(true);
      return;
    }
    if (dest.section === 'ankiFull') {
      setAnkiScopedWordIds(null);
      setAnkiCustomTitle(null);
      setAnkiFullScreenOpen(true);
      return;
    }
    if (dest.section === 'grammar') {
      setSelectedChapterId(dest.chapterId || null);
      setSelectedCefrLevel(dest.cefrLevel || null);
      setActiveSection('grammar');
      return;
    }
    if (dest.section === 'vocabulary') {
      if (dest.subTab === 'anki') {
        setAnkiScopedWordIds(null);
        setAnkiCustomTitle(null);
        setAnkiFullScreenOpen(true);
      } else {
        setVocabInitialTab(dest.subTab);
        setActiveSection('vocabulary');
      }
      return;
    }
    if (dest.section === 'skills') {
      setSkillsInitialTab(dest.subTab);
      setActiveSection('skills');
      return;
    }
    if (dest.section === 'exams') {
      setExamsInitialTab(dest.subTab);
      setActiveSection('exams');
      return;
    }
    if (dest.section === 'progress') {
      setProgressInitialTab(dest.subTab);
      setActiveSection('progress');
    }
  };

  if (!loaded) {
    return (
      <div className="spatial-room-bg min-h-screen w-full flex items-center justify-center text-sm text-[#0B1F3A] dark:text-slate-200">
        Loading your Zero to Hero workspace...
      </div>
    );
  }

  const ankiSettings = { ...DEFAULT_ANKI_SETTINGS, ...(state.ankiSettings || {}) };
  const ankiDaily = state.ankiDaily || { date: getTodayKey(), newSeen: 0, reviewsDone: 0 };

  return (
    <>
      <AnimatePresence mode="wait" initial={false}>
        {activeSection === 'hub' ? (
          <motion.div
            key="dna-hub-shell"
            initial={{ opacity: 0, scale: 1.015 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.985 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="will-change-transform"
          >
            <DnaStudyHub
              theme={theme}
              onToggleTheme={handleToggleTheme}
              state={state}
              todaysLesson={analytics.todaysLesson}
              cefrProgress={analytics.cefrProgress}
              activeCefrLevel={analytics.activeCefrLevel}
              weeklyStatus={analytics.weeklyStatus}
              totalHours={analytics.totalHours}
              completedChaptersCount={analytics.completedChaptersCount}
              totalChaptersCount={GRAMMAR_CHAPTERS.length}
              learnedVocabCount={analytics.learnedVocabCount}
              dueChaptersCount={analytics.dueChapters.length}
              dueVocabCount={analytics.dueVocab.length}
              activeMistakesCount={analytics.activeMistakes.length}
              streak={analytics.streak}
              todaysPlanMeta={{
                focusLevel: analytics.todaysPlan.focusLevel,
                newVocabCount: analytics.todaysPlan.todayNewWords.length,
                pendingReviewsCount: analytics.todaysPlan.pendingDueReviews.length,
                translationsCount: analytics.todaysPlan.todayTranslations.length,
                practicesCount: analytics.todaysPlan.todayPractices.length,
              }}
              selectedStudyLevel={analytics.selectedStudyLevel}
              onSelectStudyLevel={setStudyLevel}
              onNavigateDestination={handleNavigateDestination}
            />
          </motion.div>
        ) : (
          <motion.div
            key="spatial-workspace-shell"
            initial={{ opacity: 0, scale: 0.985, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.99, y: 6 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="will-change-transform"
          >
            <SpatialLayout
          theme={theme}
          onToggleTheme={handleToggleTheme}
          activeSection={activeSection}
          onSelectSection={(sec) => {
            if (sec === 'grammar') {
              setSelectedChapterId(null);
              setSelectedCefrLevel(null);
            }
            if (sec === 'vocabulary') setVocabInitialTab('words');
            if (sec === 'skills') setSkillsInitialTab('speaking');
            if (sec === 'exams') setExamsInitialTab('practice');
            if (sec === 'progress') setProgressInitialTab('progress');
            setActiveSection(sec);
          }}
          onOpenTutor={() => {
            setTutorInitialPrompt(null);
            setTutorOpen(true);
          }}
          onOpenRevision={handleOpenRevision}
          onOpenMistakes={handleOpenMistakes}
          onOpenTodaysLesson={() => setActiveSection('todays-lesson')}
          onOpenWeeklyTest={() => setActiveSection('weekly-test')}
          studentName={state.profile.name}
          currentLevel={`${analytics.activeCefrLevel.label} · ${analytics.activeCefrLevel.subtitle}`}
          todayMinutes={analytics.todayMinutes}
          streak={analytics.streak}
          dueChaptersCount={analytics.dueChapters.length}
          dueVocabCount={analytics.dueVocab.length}
          activeMistakesCount={analytics.activeMistakes.length}
          weakTopics={analytics.weakTopics}
          cefrProgress={analytics.cefrProgress}
          selectedStudyLevel={analytics.selectedStudyLevel}
          activeCefrId={analytics.activeCefrLevel.id}
          onSelectStudyLevel={setStudyLevel}
          isWeeklyTestDue={analytics.weeklyStatus.isWeeklyTestDue}
          daysUntilWeeklyTest={analytics.weeklyStatus.daysUntilWeeklyTest}
          todayLessonDone={analytics.todaysLesson.tickedLessonIds.length}
          todayLessonTotal={analytics.todaysLesson.assignedLessonIds.length}
        >
          {activeSection === 'todays-lesson' && (
            <TodaysLessonView
              todaysLesson={analytics.todaysLesson}
              focusLevel={analytics.todaysPlan.focusLevel}
              focusLevelPct={
                analytics.cefrProgress.find((c) => c.id === analytics.todaysPlan.focusLevel)
                  ?.percentage ?? 0
              }
              selectedStudyLevel={analytics.selectedStudyLevel}
              cefrProgress={analytics.cefrProgress}
              onSelectStudyLevel={setStudyLevel}
              todayNewWords={analytics.todaysPlan.todayNewWords}
              pendingDueReviews={analytics.todaysPlan.pendingDueReviews}
              reviewedDueTodayWords={analytics.todaysPlan.reviewedDueTodayWords}
              newCompletedTodayCount={analytics.todaysPlan.newCompletedTodayCount}
              totalTodayReviewsTarget={analytics.todaysPlan.totalTodayReviewsTarget}
              vocabMap={state.vocab}
              todayTranslations={analytics.todaysPlan.todayTranslations}
              todayPractices={analytics.todaysPlan.todayPractices}
              onBackHome={() => setActiveSection('hub')}
              onToggleLessonTick={toggleTodayLessonTick}
              onToggleTranslationTick={toggleTodayTranslationTick}
              onTogglePracticeTick={toggleTodayPracticeTick}
              onOpenTodaysAnkiDeck={() => {
                setAnkiScopedWordIds(analytics.todaysPlan.scopedAnkiWordIds);
                setAnkiCustomTitle(`Today’s ${analytics.todaysPlan.focusLevel} Anki Deck`);
                setAnkiFullScreenOpen(true);
              }}
              onLogMistake={logMistakes}
            />
          )}

          {activeSection === 'weekly-test' && (
            <WeeklyTestView
              studiedChapterIds={analytics.weeklyStatus.studiedChapterIds}
              studiedLessonIds={analytics.weeklyStatus.studiedLessonIds}
              daysSinceCycleStart={analytics.weeklyStatus.daysSinceCycleStart}
              daysUntilWeeklyTest={analytics.weeklyStatus.daysUntilWeeklyTest}
              isWeeklyTestDue={analytics.weeklyStatus.isWeeklyTestDue}
              cefrProgress={analytics.cefrProgress}
              lastWeeklyTestResult={analytics.weeklyStatus.lastWeeklyTestResult}
              onBackHome={() => setActiveSection('hub')}
              onJumpToChapter={handleJumpToChapter}
              onSubmitWeeklyTest={recordWeeklyTestResult}
            />
          )}

          {activeSection === 'grammar' && (
            <GrammarAcademyView
              initialChapterId={selectedChapterId}
              initialCefrLevel={selectedCefrLevel}
              chaptersMap={state.chapters}
              onCompleteLesson={completeGrammarLesson}
              onRecordChapterTest={recordChapterTest}
              onLogMistake={logMistakes}
            />
          )}

          {activeSection === 'vocabulary' && (
            <VocabularyView
              initialTab={vocabInitialTab}
              activeCefrLevel={analytics.activeCefrLevel.id}
              vocabMap={state.vocab}
              customDictionary={state.customDictionary}
              ankiSettings={ankiSettings}
              onOpenFullAnki={() => {
                setAnkiScopedWordIds(null);
                setAnkiCustomTitle(null);
                setAnkiFullScreenOpen(true);
              }}
              onRecordVocabReview={recordVocabReview}
              onToggleFavorite={toggleVocabFavorite}
              onToggleSuspend={toggleVocabSuspended}
              onAddCustomDictionaryWord={addCustomDictionaryWord}
            />
          )}

          {activeSection === 'skills' && (
            <SkillsLabView
              initialTab={skillsInitialTab}
              activeCefrLevel={analytics.activeCefrLevel.id}
              onRecordSkill={recordSkillLog}
            />
          )}

          {activeSection === 'exams' && (
            <ExamsAndPracticeView
              initialTab={examsInitialTab}
              activeCefrLevel={analytics.activeCefrLevel.id}
              mistakes={state.mistakes}
              exams={state.exams}
              onLogMistakes={logMistakes}
              onMarkMistakePracticed={markMistakePracticed}
              onRecordExam={recordExam}
            />
          )}

          {activeSection === 'progress' && (
            <ProgressAndRevisionView
              initialTab={progressInitialTab}
              state={state}
              analytics={analytics}
              onUpdateProfile={updateProfile}
              onJumpToChapter={handleJumpToChapter}
              onJumpToVocabFlashcards={() => {
                setAnkiScopedWordIds(null);
                setAnkiCustomTitle(null);
                setAnkiFullScreenOpen(true);
              }}
              onOpenTutor={() =>
                handleOpenTutorWithPrompt(
                  'Analyze my real progress and recommend in easy Roman Urdu what I should study and revise next.'
                )
              }
              onResetProgress={() => void resetAllProgress()}
            />
          )}
            </SpatialLayout>
          </motion.div>
        )}
      </AnimatePresence>

      <AnkiFullPageView
        open={ankiFullScreenOpen}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        allWords={analytics.allVocab}
        vocabMap={state.vocab}
        ankiSettings={ankiSettings}
        ankiDaily={ankiDaily}
        canUndo={canUndoAnki}
        scopedWordIds={ankiScopedWordIds}
        customTitle={ankiCustomTitle}
        onClose={() => {
          setAnkiFullScreenOpen(false);
          setAnkiScopedWordIds(null);
          setAnkiCustomTitle(null);
        }}
        onRecordAnkiReview={recordAnkiVocabReview}
        onUndo={undoLastAnkiReview}
        onToggleFavorite={toggleVocabFavorite}
        onToggleSuspend={toggleVocabSuspended}
        onUpdateSettings={updateAnkiSettings}
      />

      <AiTutorModal
        open={tutorOpen}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        initialPrompt={tutorInitialPrompt}
        onClose={() => setTutorOpen(false)}
        history={state.tutorHistory}
        contextSummary={tutorContextSummary}
        onAppendMessages={appendTutorMessages}
        onClearHistory={clearTutorHistory}
      />
    </>
  );
}
