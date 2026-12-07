import { GRAMMAR_CHAPTERS, GrammarChapter, GrammarLesson } from './grammarCurriculum';

export type CefrLevelId = 'A1' | 'A2' | 'B1' | 'B2' | 'C1-C2';

export interface CefrLevelMeta {
  id: CefrLevelId;
  label: string;
  subtitle: string;
  urduSummary: string;
  vocabTier: 'Beginner' | 'Intermediate' | 'Advanced';
  chapterIds: string[];
}

export const CEFR_LEVELS: CefrLevelMeta[] = [
  {
    id: 'A1',
    label: 'Level A1',
    subtitle: 'Zero & Foundation',
    urduSummary: 'Buniyadi jumlay, Is/Am/Are, A/An/The, Parts of Speech, Wh- Sawalat aur Wahid/Jama.',
    vocabTier: 'Beginner',
    chapterIds: [
      'ch-1-sentence-structure',
      'ch-2-articles',
      'ch-3-parts-of-speech',
      'ch-13-questions-plurals',
    ],
  },
  {
    id: 'A2',
    label: 'Level A2',
    subtitle: 'Elementary Core',
    urduSummary: 'Pronouns, In/On/At Prepositions, Comparatives/Superlatives aur Some/Any/Much/Many.',
    vocabTier: 'Beginner',
    chapterIds: [
      'ch-4-pronouns',
      'ch-5-prepositions',
      'ch-14-comparatives-superlatives',
      'ch-15-countables-quantifiers',
    ],
  },
  {
    id: 'B1',
    label: 'Level B1',
    subtitle: 'Intermediate Tenses & Modals',
    urduSummary: 'Tamam Tenses (Simple, Continuous, Perfect, Future), For/Since aur Can/Should/Must Modals.',
    vocabTier: 'Intermediate',
    chapterIds: [
      'ch-6-simple-tenses',
      'ch-7-continuous-future',
      'ch-8-perfect-tenses',
      'ch-9-modals',
    ],
  },
  {
    id: 'B2',
    label: 'Level B2',
    subtitle: 'Upper-Intermediate Fluency',
    urduSummary: 'Active/Passive Voice, Direct/Indirect Narration, Gerunds/Infinitives aur Phrasal Verbs.',
    vocabTier: 'Intermediate',
    chapterIds: [
      'ch-10-passive-voice',
      'ch-11-direct-indirect',
      'ch-16-gerunds-infinitives',
      'ch-17-phrasal-verbs-clauses',
    ],
  },
  {
    id: 'C1-C2',
    label: 'Level C1–C2',
    subtitle: 'Hero Mastery & Executive English',
    urduSummary: 'Conditionals, Inversion, Subjunctive, Participle/Cleft Clauses, Idioms aur Collocations.',
    vocabTier: 'Advanced',
    chapterIds: [
      'ch-12-advanced-grammar',
      'ch-18-subjunctive-mixed-conditionals',
      'ch-19-participles-cleft',
      'ch-20-idioms-executive-fluency',
    ],
  },
];

export interface OrderedLessonItem {
  lessonId: string;
  chapterId: string;
  chapterTitle: string;
  cefrLevel: CefrLevelId;
  lesson: GrammarLesson;
  chapter: GrammarChapter;
}

export function getCefrForChapter(chapterId: string): CefrLevelId {
  const found = CEFR_LEVELS.find((lvl) => lvl.chapterIds.includes(chapterId));
  return found ? found.id : 'A1';
}

export function getCefrMeta(levelId: CefrLevelId): CefrLevelMeta {
  return CEFR_LEVELS.find((l) => l.id === levelId) || CEFR_LEVELS[0];
}

export const ALL_ORDERED_LESSONS: OrderedLessonItem[] = CEFR_LEVELS.flatMap((lvl) =>
  lvl.chapterIds.flatMap((chId) => {
    const chapter = GRAMMAR_CHAPTERS.find((c) => c.id === chId);
    if (!chapter) return [];
    return chapter.lessons.map((lesson) => ({
      lessonId: lesson.id,
      chapterId: chapter.id,
      chapterTitle: chapter.title,
      cefrLevel: lvl.id,
      lesson,
      chapter,
    }));
  })
);
