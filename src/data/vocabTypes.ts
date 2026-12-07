import { DictionaryWord } from '../types/learning';

export type VocabTuple = [
  word: string,
  pos: string,
  level: DictionaryWord['level'],
  category: DictionaryWord['category'],
  romanUrdu: string,
  romanUrduExplanation: string,
  definition: string,
  exEn: string,
  exRoman: string
];

export function hydrateVocabBatch(tuples: VocabTuple[], offset: number): DictionaryWord[] {
  return tuples.map((t, idx) => {
    const [word, partOfSpeech, level, category, romanUrdu, romanUrduExplanation, definition, exEn, exRoman] = t;
    const slug = word.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    return {
      id: `v-${offset + idx + 1}-${slug}`,
      word,
      phonetic: `/${word.toLowerCase()}/`,
      partOfSpeech,
      category,
      level,
      romanUrdu,
      romanUrduExplanation,
      definition,
      synonyms: [],
      antonyms: [],
      examples: [{ en: exEn, urRoman: exRoman }],
    };
  });
}
