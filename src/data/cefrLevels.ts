import { GRAMMAR_CHAPTERS, GrammarChapter, GrammarLesson } from './grammarCurriculum';

export type CefrLevelId = 'A1' | 'A2' | 'B1' | 'B2' | 'C1-C2';

export interface CefrLevelMeta {
  id: CefrLevelId;
  label: string;
  subtitle: string;
  chapterIds: string[];
}

export const CEFR_LEVELS: CefrLevelMeta[] = [
  {
    id: 'A1',
    label: 'Level A1',
    subtitle: 'Zero & Foundation',
    chapterIds: ['ch-1-sentence-structure', 'ch-2-articles', 'ch-3-parts-of-speech'],
  },
  {
    id: 'A2',
    label: 'Level A2',
    subtitle: 'Elementary Core',
    chapterIds: ['ch-4-pronouns', 'ch-5-prepositions'],
  },
  {
    id: 'B1',
    label: 'Level B1',
    subtitle: 'Intermediate Tenses & Modals',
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
    subtitle: 'Upper-Intermediate Voice & Narration',
    chapterIds: ['ch-10-passive-voice', 'ch-11-direct-indirect'],
  },
  {
    id: 'C1-C2',
    label: 'Level C1–C2',
    subtitle: 'Advanced Fluency',
    chapterIds: ['ch-12-advanced-grammar'],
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
