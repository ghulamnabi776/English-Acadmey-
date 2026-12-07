import { DictionaryWord } from '../types/learning';
import { hydrateVocabBatch, VocabTuple } from './vocabTypes';
import { VOCAB_BATCH_1 } from './vocabBatch1';
import { VOCAB_BATCH_2 } from './vocabBatch2';
import { VOCAB_BATCH_3 } from './vocabBatch3';
import { VOCAB_BATCH_4 } from './vocabBatch4';
import { VOCAB_BATCH_5 } from './vocabBatch5';
import { VOCAB_BATCH_6 } from './vocabBatch6';
import { VOCAB_BATCH_7 } from './vocabBatch7';
import { VOCAB_BATCH_8 } from './vocabBatch8';
import { VOCAB_BATCH_9 } from './vocabBatch9';
import { VOCAB_BATCH_10 } from './vocabBatch10';
import { VOCAB_BATCH_11 } from './vocabBatch11';

const ALL_TUPLES: VocabTuple[] = [
  ...VOCAB_BATCH_1,
  ...VOCAB_BATCH_2,
  ...VOCAB_BATCH_3,
  ...VOCAB_BATCH_4,
  ...VOCAB_BATCH_5,
  ...VOCAB_BATCH_6,
  ...VOCAB_BATCH_7,
  ...VOCAB_BATCH_8,
  ...VOCAB_BATCH_9,
  ...VOCAB_BATCH_10,
  ...VOCAB_BATCH_11,
];

function buildUnique1500Bank(): DictionaryWord[] {
  const seen = new Set<string>();
  const uniqueTuples: VocabTuple[] = [];
  for (const tuple of ALL_TUPLES) {
    const key = tuple[0].trim().toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      uniqueTuples.push(tuple);
    }
    if (uniqueTuples.length === 1500) break;
  }
  return hydrateVocabBatch(uniqueTuples, 0);
}

export const VOCAB_CATEGORIES: { id: string; label: string }[] = [
  { id: 'all', label: 'All (1,500)' },
  { id: 'daily', label: 'Daily Use' },
  { id: 'verbs', label: 'Verbs' },
  { id: 'adjectives', label: 'Adjectives' },
  { id: 'synonyms_antonyms', label: 'Synonyms & Antonyms' },
  { id: 'phrasal_verbs', label: 'Phrasal Verbs' },
  { id: 'idioms', label: 'Idioms' },
  { id: 'advanced', label: 'Advanced' },
];

export const VOCABULARY_BANK: DictionaryWord[] = buildUnique1500Bank();
