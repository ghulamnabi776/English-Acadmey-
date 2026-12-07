import { GRAMMAR_PART_1 } from './grammarPart1';
import { GRAMMAR_PART_2 } from './grammarPart2';
import { GRAMMAR_PART_3 } from './grammarPart3';
import { GRAMMAR_PART_4 } from './grammarPart4';

export interface GrammarExample {
  en: string;
  ur: string; // Roman Urdu
  highlight?: string;
}

export interface GrammarLesson {
  id: string;
  title: string;
  titleUrdu: string; // Roman Urdu
  englishExplanation: string;
  urduExplanation: string; // Roman Urdu
  rules: string[];
  examples: GrammarExample[];
}

export interface GrammarExercise {
  id: string;
  type: 'fill' | 'mcq';
  prompt: string;
  options?: string[];
  answer: string;
  explanation: string;
  explanationUrdu: string; // Roman Urdu
}

export interface GrammarQuestion {
  id: string;
  topicTag: string;
  question: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  explanationUrdu: string; // Roman Urdu
}

export interface GrammarChapter {
  id: string;
  number: number;
  levelId: string;
  levelLabel: string;
  moduleTitle: string;
  title: string;
  titleUrdu: string; // Roman Urdu
  summary: string;
  lessons: GrammarLesson[];
  exercises: GrammarExercise[];
  chapterTest: GrammarQuestion[];
}

export const GRAMMAR_LEVELS = [
  { id: 'level-0', label: 'Level 0 · Zero Foundation', urdu: 'Buniyadi Satah' },
  { id: 'level-1', label: 'Level 1 · Beginner (A1-A2)', urdu: 'Ibtidai Satah' },
  { id: 'level-2', label: 'Level 2 · Intermediate (B1)', urdu: 'Darmiyani Satah' },
  { id: 'level-3', label: 'Level 3 · Upper-Int (B2)', urdu: 'Aala Darmiyani' },
  { id: 'level-4', label: 'Level 4 · Hero Fluency (C1-C2)', urdu: 'Mahirana Satah' },
];

export const GRAMMAR_CHAPTERS: GrammarChapter[] = [
  ...GRAMMAR_PART_1,
  ...GRAMMAR_PART_2,
  ...GRAMMAR_PART_3,
  ...GRAMMAR_PART_4,
];
