import type { CefrLevelId } from './cefrLevels';

export interface FillBlankItem {
  id: string;
  cefrLevel: CefrLevelId;
  topicId: string;
  topicTitle: string;
  sentence: string; // Use ___ for blank
  hintUrdu: string; // Stored in Roman Urdu
  answer: string;
  explanation: string;
  explanationUrdu: string; // Stored in Roman Urdu
}

export interface SentenceFormationItem {
  id: string;
  cefrLevel: CefrLevelId;
  topicId: string;
  topicTitle: string;
  urduPrompt: string; // Stored in Roman Urdu
  words: string[];
  correctSentence: string;
  explanation: string;
  explanationUrdu: string;
}

export interface ErrorCorrectionItem {
  id: string;
  cefrLevel: CefrLevelId;
  topicId: string;
  topicTitle: string;
  faultySentence: string;
  options: string[];
  correctSentence: string;
  explanation: string;
  explanationUrdu: string;
}

export interface TranslationItem {
  id: string;
  cefrLevel: CefrLevelId;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  topicTitle: string;
  urduSentence: string; // Roman Urdu prompt
  romanUrdu: string;
  referenceEnglish: string;
  keyVocabHint: string;
}

export interface ListeningExercise {
  id: string;
  cefrLevel: CefrLevelId;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  title: string;
  titleUrdu: string;
  audioScript: string;
  questions: {
    id: string;
    question: string;
    options: string[];
    correctAnswer: string;
    explanation: string;
    explanationUrdu: string;
  }[];
}

export interface ReadingPassage {
  id: string;
  cefrLevel: CefrLevelId;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  title: string;
  titleUrdu: string;
  passage: string;
  urduGlossary: { word: string; urdu: string }[];
  questions: {
    id: string;
    question: string;
    options: string[];
    correctAnswer: string;
    explanation: string;
    explanationUrdu: string;
  }[];
}

export interface WritingPrompt {
  id: string;
  cefrLevel: CefrLevelId;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  title: string;
  prompt: string;
  urduInstruction: string;
  minWords: number;
  tips: string[];
}

export interface SpeakingDrill {
  id: string;
  cefrLevel: CefrLevelId;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  category: 'Pronunciation' | 'Conversation' | 'Fluency';
  title: string;
  targetPhrase: string;
  phoneticGuide: string;
  urduMeaning: string;
  pronunciationTip: string;
}

export const FILL_IN_BLANKS: FillBlankItem[] = [
  {
    id: 'fb-1',
    cefrLevel: 'A1',
    topicId: 'ch-1-sentence-structure',
    topicTitle: 'Sentence Structure & Be-Verbs',
    sentence: 'My parents ___ very proud of my daily progress.',
    hintUrdu: 'Mere waalidain meri rozana tarraqi par bahut fakhr mehsoos karte hain.',
    answer: 'are',
    explanation: '"My parents" is a plural subject, so use "are".',
    explanationUrdu: '"My parents" jama (plural) subject hai, is liye "are" lagega.',
  },
  {
    id: 'fb-2',
    cefrLevel: 'A1',
    topicId: 'ch-2-articles',
    topicTitle: 'Articles (A, An, The)',
    sentence: 'She waited for ___ hour outside the library.',
    hintUrdu: 'Usne library ke bahar ek ghanta intezar kiya.',
    answer: 'an',
    explanation: '"Hour" starts with a silent h and a vowel sound, requiring "an".',
    explanationUrdu: '"Hour" ki shuru ki aawaz vowel (Alif/Aa) se nikalti hai, is liye "an" aayega.',
  },
  {
    id: 'fb-3',
    cefrLevel: 'A2',
    topicId: 'ch-5-prepositions',
    topicTitle: 'Prepositions',
    sentence: 'Our weekly mock test begins ___ 10:00 AM.',
    hintUrdu: 'Hamara haftawar mock test subah 10 baje shuru hota hai.',
    answer: 'at',
    explanation: 'Exact clock times always take "at".',
    explanationUrdu: 'Ghari ke bilkul sahi waqt ke saath hamesha "at" lagta hai.',
  },
  {
    id: 'fb-4',
    cefrLevel: 'A2',
    topicId: 'ch-6-simple-tenses',
    topicTitle: 'Present & Past Simple Tenses',
    sentence: 'Did Bilal ___ his homework before dinner?',
    hintUrdu: 'Kya Bilal ne raat ke khane se pehle apna homework mukammal kiya?',
    answer: 'finish',
    explanation: 'After "Did", always use the base verb V1 ("finish").',
    explanationUrdu: '"Did" ke baad hamesha verb ki pehli form (V1) aati hai.',
  },
  {
    id: 'fb-5',
    cefrLevel: 'B1',
    topicId: 'ch-8-perfect-tenses',
    topicTitle: 'Perfect Tenses',
    sentence: 'I have been learning English ___ three months.',
    hintUrdu: 'Main teen maheenon se English seekh raha hoon.',
    answer: 'for',
    explanation: '"Three months" is a duration, so use "for".',
    explanationUrdu: 'Waqt ki muddat (duration) batane ke liye "for" istemaal hota hai.',
  },
  {
    id: 'fb-6',
    cefrLevel: 'B2',
    topicId: 'ch-16-gerunds-infinitives',
    topicTitle: 'Gerunds & Prepositions',
    sentence: 'She is looking forward to ___ you at the seminar.',
    hintUrdu: 'Woh seminar mein aap se mulaqat ka intezar kar rahi hai.',
    answer: 'meeting',
    explanation: '"Look forward to" ends with preposition "to", so it always takes verb-ing.',
    explanationUrdu: '"Look forward to" ke baad hamesha verb-ing (meeting) lagta hai.',
  },
  {
    id: 'fb-7',
    cefrLevel: 'C1-C2',
    topicId: 'ch-12-advanced-grammar',
    topicTitle: 'Conditionals & Subjunctive',
    sentence: 'If I ___ fluent, I would deliver the presentation confidently.',
    hintUrdu: 'Agar main rawani se bolta hota, toh aitemad se taqreer karta.',
    answer: 'were',
    explanation: 'Hypothetical 2nd conditional uses "were" for all subjects.',
    explanationUrdu: 'Khayali shartiya jumlay (2nd conditional) mein "I" ke saath "were" lagta hai.',
  },
  {
    id: 'fb-8',
    cefrLevel: 'C1-C2',
    topicId: 'ch-18-subjunctive-mixed-conditionals',
    topicTitle: 'Formal Subjunctive',
    sentence: 'It is imperative that every delegate ___ on time.',
    hintUrdu: 'Zaroori hai ke har numainda waqt par pahunche.',
    answer: 'arrive',
    explanation: 'After "It is imperative that...", formal English uses the bare infinitive without -s.',
    explanationUrdu: 'Formal subjunctive mein singular subject ke baad bhi base verb (arrive) aata hai.',
  },
];

export const SENTENCE_FORMATIONS: SentenceFormationItem[] = [
  {
    id: 'sf-1',
    cefrLevel: 'A1',
    topicId: 'ch-1-sentence-structure',
    topicTitle: 'SVO Word Order',
    urduPrompt: 'Main har subah English ki mashq karta hoon.',
    words: ['every', 'practice', 'morning', 'I', 'English'],
    correctSentence: 'I practice English every morning',
    explanation: 'Follow Subject (I) + Verb (practice) + Object (English) + Time (every morning).',
    explanationUrdu: 'English tarteeb: Subject (I) + Verb (practice) + Object (English) + Waqt.',
  },
  {
    id: 'sf-2',
    cefrLevel: 'A2',
    topicId: 'ch-6-simple-tenses',
    topicTitle: 'Past Simple Questions',
    urduPrompt: 'Kya aap ne kal kitab parhi?',
    words: ['book', 'you', 'the', 'Did', 'read', 'yesterday'],
    correctSentence: 'Did you read the book yesterday',
    explanation: 'Past Simple question starts with Did + Subject + V1 + Object.',
    explanationUrdu: 'Sawaliya jumlay mein Did shuru mein aata hai aur verb pehli form mein rehta hai.',
  },
  {
    id: 'sf-3',
    cefrLevel: 'B1',
    topicId: 'ch-10-passive-voice',
    topicTitle: 'Passive Voice',
    urduPrompt: 'Yahan rozana naye lafz sikhaye jate hain.',
    words: ['daily', 'taught', 'New', 'are', 'words', 'here'],
    correctSentence: 'New words are taught here daily',
    explanation: 'Present Simple Passive: Subject (New words) + are + V3 (taught).',
    explanationUrdu: 'Passive voice mein jama object ke baad "are" aur verb ki teesri form (V3) aati hai.',
  },
  {
    id: 'sf-4',
    cefrLevel: 'B2',
    topicId: 'ch-17-phrasal-verbs-clauses',
    topicTitle: 'Contrast Clauses (Despite)',
    urduPrompt: 'Barish ke bawajood hum waqt par pahunche.',
    words: ['on', 'reached', 'rain', 'we', 'the', 'Despite', 'time'],
    correctSentence: 'Despite the rain we reached on time',
    explanation: '"Despite" directly precedes a noun phrase without "of".',
    explanationUrdu: '"Despite" ke baad seedha noun (the rain) aata hai, "of" nahi lagta.',
  },
  {
    id: 'sf-5',
    cefrLevel: 'C1-C2',
    topicId: 'ch-12-advanced-grammar',
    topicTitle: '2nd Conditional',
    urduPrompt: 'Agar mere paas waqt hota, toh main mazeed parhta.',
    words: ['more', 'would', 'I', 'had', 'time', 'If', 'study', 'I'],
    correctSentence: 'If I had time I would study more',
    explanation: '2nd Conditional: If + Subject + V2, Subject + would + V1.',
    explanationUrdu: 'Doosray shartiya jumlay mein If ke saath V2 (had) aur aglay hissay mein would + V1 aata hai.',
  },
];

export const ERROR_CORRECTIONS: ErrorCorrectionItem[] = [
  {
    id: 'ec-1',
    cefrLevel: 'A2',
    topicId: 'ch-6-simple-tenses',
    topicTitle: 'Did + V1 Rule',
    faultySentence: 'She did not went to the market yesterday.',
    options: [
      'She did not go to the market yesterday.',
      'She does not went to the market yesterday.',
      'She did not gone to the market yesterday.',
      'She not went to the market yesterday.',
    ],
    correctSentence: 'She did not go to the market yesterday.',
    explanation: 'After "did not", always use the base verb "go", never V2 "went".',
    explanationUrdu: '"Did not" ke baad hamesha pehli form "go" aati hai, "went" galat hai.',
  },
  {
    id: 'ec-2',
    cefrLevel: 'A2',
    topicId: 'ch-5-prepositions',
    topicTitle: 'Preposition Errors',
    faultySentence: 'We discussed about the new grammar rules.',
    options: [
      'We discussed on the new grammar rules.',
      'We discussed the new grammar rules.',
      'We discussed for the new grammar rules.',
      'We discussing about the new grammar rules.',
    ],
    correctSentence: 'We discussed the new grammar rules.',
    explanation: 'The verb "discuss" does not take the preposition "about".',
    explanationUrdu: '"Discuss" ke baad kabhi "about" nahi lagta; seedha object aata hai.',
  },
  {
    id: 'ec-3',
    cefrLevel: 'B1',
    topicId: 'ch-8-perfect-tenses',
    topicTitle: 'Present Perfect vs Past',
    faultySentence: 'I have graduated from university in 2022.',
    options: [
      'I graduated from university in 2022.',
      'I has graduated from university in 2022.',
      'I am graduated from university in 2022.',
      'I have graduate from university in 2022.',
    ],
    correctSentence: 'I graduated from university in 2022.',
    explanation: 'With a specific finished past year ("in 2022"), use Past Simple.',
    explanationUrdu: 'Maazi ke pakkay saal (jaise in 2022) ke saath has/have nahi balke seedha Past Simple (V2) aata hai.',
  },
  {
    id: 'ec-4',
    cefrLevel: 'A1',
    topicId: 'ch-4-pronouns',
    topicTitle: 'Reflexive Introductions',
    faultySentence: 'Myself is Hamza and I am from Multan.',
    options: [
      'My name is Hamza and I am from Multan.',
      'Mine self is Hamza and I am from Multan.',
      'Me is Hamza and I am from Multan.',
      'I myself is Hamza and I am from Multan.',
    ],
    correctSentence: 'My name is Hamza and I am from Multan.',
    explanation: 'Never use "Myself" as a subject; use "I am" or "My name is".',
    explanationUrdu: 'Taaruf mein kabhi "Myself" nahi bolte, hamesha "My name is" ya "I am" kahen.',
  },
  {
    id: 'ec-5',
    cefrLevel: 'B2',
    topicId: 'ch-17-phrasal-verbs-clauses',
    topicTitle: 'Although vs But',
    faultySentence: 'Although the exam was difficult, but she scored 90%.',
    options: [
      'Although the exam was difficult, she scored 90%.',
      'Despite the exam was difficult, but she scored 90%.',
      'Although the exam was difficult, so she scored 90%.',
      'Because the exam was difficult, but she scored 90%.',
    ],
    correctSentence: 'Although the exam was difficult, she scored 90%.',
    explanation: 'Never pair "Although" with "but" in the same sentence.',
    explanationUrdu: '"Although" ke saath doosre hissay mein "but" kabhi nahi lagate.',
  },
  {
    id: 'ec-6',
    cefrLevel: 'C1-C2',
    topicId: 'ch-18-subjunctive-mixed-conditionals',
    topicTitle: 'Negative Inversion',
    faultySentence: 'Never I have heard such an articulate speech.',
    options: [
      'Never have I heard such an articulate speech.',
      'Never did I heard such an articulate speech.',
      'Never I had heard such an articulate speech.',
      'Never has I heard such an articulate speech.',
    ],
    correctSentence: 'Never have I heard such an articulate speech.',
    explanation: 'Starting with "Never" requires auxiliary inversion: "Never + have + I + V3".',
    explanationUrdu: 'Jumlay ke shuru mein "Never" aane par auxiliary verb ("have") subject se pehle lagta hai.',
  },
];

export const TRANSLATION_EXERCISES: TranslationItem[] = [
  {
    id: 'tr-1',
    cefrLevel: 'A1',
    level: 'Beginner',
    topicTitle: 'Daily Routine (Present Simple)',
    urduSentence: 'Main rozana subah chhay bajay uthta hoon aur English parhta hoon.',
    romanUrdu: 'Main rozana subah chhay bajay uthta hoon aur English parhta hoon.',
    referenceEnglish: 'I wake up at six o’clock every morning and study English.',
    keyVocabHint: 'wake up (uthna) · at six o’clock · study English',
  },
  {
    id: 'tr-2',
    cefrLevel: 'A2',
    level: 'Beginner',
    topicTitle: 'Polite Request (Modals)',
    urduSentence: 'Kya aap baraye meherbani yeh jumla dobara dohra saktay hain?',
    romanUrdu: 'Kya aap baraye meherbani yeh jumla dobara dohra saktay hain?',
    referenceEnglish: 'Could you please repeat this sentence?',
    keyVocabHint: 'Could you please · repeat (dohranna)',
  },
  {
    id: 'tr-3',
    cefrLevel: 'B1',
    level: 'Intermediate',
    topicTitle: 'Present Perfect + Since/For',
    urduSentence: 'Woh pichlay do saal se is company mein kaam kar rahi hai.',
    romanUrdu: 'Woh pichlay do saal se is company mein kaam kar rahi hai.',
    referenceEnglish: 'She has been working at this company for the past two years.',
    keyVocabHint: 'has been working · for the past two years',
  },
  {
    id: 'tr-4',
    cefrLevel: 'B1',
    level: 'Intermediate',
    topicTitle: 'Passive Voice',
    urduSentence: 'Yeh kitaab do sau saal pehlay likhi gayi thi.',
    romanUrdu: 'Yeh kitaab do sau saal pehlay likhi gayi thi.',
    referenceEnglish: 'This book was written two hundred years ago.',
    keyVocabHint: 'was written (likhi gayi thi) · ago',
  },
  {
    id: 'tr-5',
    cefrLevel: 'B2',
    level: 'Intermediate',
    topicTitle: 'Despite Contrast & Phrasal Verbs',
    urduSentence: 'Mushkilaat ke bawajood usne kabhi haar nahi maani.',
    romanUrdu: 'Mushkilaat ke bawajood usne kabhi haar nahi maani.',
    referenceEnglish: 'Despite the difficulties, he never gave up.',
    keyVocabHint: 'Despite the difficulties · never gave up',
  },
  {
    id: 'tr-6',
    cefrLevel: 'C1-C2',
    level: 'Advanced',
    topicTitle: '3rd Conditional',
    urduSentence: 'Agar us ne waqt par mashq ki hoti, toh woh aasani se imtihaan paas kar leta.',
    romanUrdu: 'Agar us ne waqt par mashq ki hoti, toh woh aasani se imtihaan paas kar leta.',
    referenceEnglish: 'If he had practiced on time, he would have passed the exam easily.',
    keyVocabHint: 'If + had practiced · would have passed',
  },
];

export const LISTENING_EXERCISES: ListeningExercise[] = [
  {
    id: 'ls-1',
    cefrLevel: 'A1',
    level: 'Beginner',
    title: 'Morning Study Routine',
    titleUrdu: 'Subah ki Parhai ka Mamool',
    audioScript:
      'Hello! My name is Ayesha. Every morning, I wake up at half past six. After breakfast, I spend thirty minutes learning English. First, I revise five old words using flashcards. Then, I read one grammar lesson and speak three sentences out loud. Studying consistently every day makes me feel confident.',
    questions: [
      {
        id: 'ls1-q1',
        question: 'What time does Ayesha wake up every morning?',
        options: ['At 6:00 AM', 'At 6:30 AM', 'At 7:00 AM', 'At 7:30 AM'],
        correctAnswer: 'At 6:30 AM',
        explanation: 'She says "I wake up at half past six", which means 6:30 AM.',
        explanationUrdu: '"Half past six" ka matlab saarhay chhay baje (6:30) hota hai.',
      },
      {
        id: 'ls1-q2',
        question: 'How many old words does she revise first?',
        options: ['Three', 'Five', 'Ten', 'Thirty'],
        correctAnswer: 'Five',
        explanation: 'She explicitly mentions revising five old words using flashcards.',
        explanationUrdu: 'Usne bataya ke woh flashcards se paanch purane lafz dohraati hai.',
      },
    ],
  },
  {
    id: 'ls-2',
    cefrLevel: 'B1',
    level: 'Intermediate',
    title: 'The Science of Spaced Repetition',
    titleUrdu: 'Waqfon se Dohrane ki Science',
    audioScript:
      'Many learners forget new vocabulary within twenty-four hours because they never review it again. Memory scientists discovered that reviewing a word on the same day, then after one day, three days, seven days, fourteen days, and thirty days locks it into long-term memory. Whenever you forget a topic, resetting the interval helps your brain rebuild the connection.',
    questions: [
      {
        id: 'ls2-q1',
        question: 'Why do many learners forget new words within 24 hours?',
        options: [
          'Because English is too hard',
          'Because they never review them again',
          'Because they read too slowly',
          'Because they use dictionaries',
        ],
        correctAnswer: 'Because they never review them again',
        explanation: 'The speaker notes forgetting happens because words are never reviewed.',
        explanationUrdu: 'Speaker ke mutabiq dohrane ki kami ki wajah se lafz 24 ghanton mein bhool jate hain.',
      },
      {
        id: 'ls2-q2',
        question: 'What should happen whenever you forget a topic?',
        options: [
          'Skip the chapter permanently',
          'Reset the review interval',
          'Only memorize idioms',
          'Take a break for a month',
        ],
        correctAnswer: 'Reset the review interval',
        explanation: 'Resetting the interval helps your brain rebuild the memory connection.',
        explanationUrdu: 'Bhoolay hue topic ka waqfa dobara shuru karne se dimagh yaaddasht mazboot karta hai.',
      },
    ],
  },
  {
    id: 'ls-3',
    cefrLevel: 'C1-C2',
    level: 'Advanced',
    title: 'Diplomatic Communication at Work',
    titleUrdu: 'Daftar mein Shaishta aur Asardaar Guftagu',
    audioScript:
      'In international workplaces, direct criticism can occasionally sound abrupt. Experienced communicators soften requests by framing feedback constructively. Instead of saying "Your report is wrong," they say, "Could we revisit the figures in section two so that our proposal aligns with client expectations?" Notice how collaborative phrasing preserves clarity without creating tension.',
    questions: [
      {
        id: 'ls3-q1',
        question: 'How do experienced communicators handle feedback on a report?',
        options: [
          'They avoid mentioning any numbers',
          'They frame feedback constructively and collaboratively',
          'They send an abrupt two-word message',
          'They rewrite the report silently',
        ],
        correctAnswer: 'They frame feedback constructively and collaboratively',
        explanation: 'Collaborative phrasing ("Could we revisit...") keeps clarity without tension.',
        explanationUrdu: 'Shaishta aur mil kar kaam karne walay andaz se baat bhi wazeh rehti hai aur taluqat bhi behtar rehte hain.',
      },
    ],
  },
];

export const READING_PASSAGES: ReadingPassage[] = [
  {
    id: 'rd-1',
    cefrLevel: 'A1',
    level: 'Beginner',
    title: 'Small Steps Lead to Big Fluency',
    titleUrdu: 'Chotay Qadam Bari Kaamyabi ki Taraf Le Jate Hain',
    passage:
      'Learning a language is just like building a house brick by brick. You do not need to memorize a thousand words in a single night. Instead, studying for just thirty focused minutes each day creates lasting progress. When you learn one grammar rule, practice five sentences, and review your mistakes honestly, your brain begins to think naturally in English.',
    urduGlossary: [
      { word: 'brick by brick', urdu: 'eent ba eent / aahista aahista' },
      { word: 'lasting progress', urdu: 'payedar tarraqi' },
      { word: 'honestly', urdu: 'imaandari se' },
    ],
    questions: [
      {
        id: 'rd1-q1',
        question: 'What is language learning compared to in the passage?',
        options: [
          'Running a race',
          'Building a house brick by brick',
          'Climbing a mountain in one day',
          'Solving a math equation',
        ],
        correctAnswer: 'Building a house brick by brick',
        explanation: 'The first sentence compares language learning to building a house brick by brick.',
        explanationUrdu: 'Pehle jumlay mein zabaan seekhne ko eent ba eent ghar banane se milaya gaya hai.',
      },
      {
        id: 'rd1-q2',
        question: 'According to the author, how long should you study daily?',
        options: ['3 hours', '5 minutes', '30 focused minutes', 'Only on weekends'],
        correctAnswer: '30 focused minutes',
        explanation: 'The passage recommends thirty focused minutes each day.',
        explanationUrdu: 'Mazmoon rozana tawajjah ke saath 30 minute parhne ka mashwara deta hai.',
      },
    ],
  },
  {
    id: 'rd-2',
    cefrLevel: 'B2',
    level: 'Intermediate',
    title: 'Why Context Beats Memorizing Word Lists',
    titleUrdu: 'Alfaaz ke Jumlon mein Seekhna Kyun Behtar Hai',
    passage:
      'Memorizing isolated translations often breaks down during real conversations because English words carry nuance depending on context. Although knowing "make" and "do" individually is helpful, fluent speakers rely on collocations such as "make an effort" and "do research." Whenever you encounter a new word, reading two natural example sentences anchors both meaning and grammar simultaneously.',
    urduGlossary: [
      { word: 'isolated translations', urdu: 'sirf alag alag tarjumay' },
      { word: 'collocations', urdu: 'alfaaz ke qudrati joray' },
      { word: 'simultaneously', urdu: 'ek hi waqt mein' },
    ],
    questions: [
      {
        id: 'rd2-mid-q1',
        question: 'Why does memorizing isolated words break down in conversation?',
        options: [
          'Words are too long to spell',
          'Words carry nuance depending on context and collocations',
          'Dictionaries never include examples',
          'Grammar rules forbid long sentences',
        ],
        correctAnswer: 'Words carry nuance depending on context and collocations',
        explanation: 'Context and natural collocations determine how words work together.',
        explanationUrdu: 'Jumlay ke mahol aur natural word pairs (collocations) ki wajah se matlab sahi samajh aata hai.',
      },
    ],
  },
  {
    id: 'rd-3',
    cefrLevel: 'C1-C2',
    level: 'Advanced',
    title: 'Why Active Recall Beats Passive Reading',
    titleUrdu: 'Sirf Parhne ke Muqablay mein Active Recall Kyun Behtar Hai',
    passage:
      'Many students spend hours highlighting textbook pages, assuming that familiarity equals mastery. Cognitive research reveals the opposite: passive rereading creates an illusion of competence. True retention happens through active recall—testing yourself without looking at the notes, articulating rules in your own words, and confronting mistakes immediately. Although retrieving an answer feels harder, that very effort strengthens neural pathways.',
    urduGlossary: [
      { word: 'illusion of competence', urdu: 'maharat ka jhoota ehsaas' },
      { word: 'active recall', urdu: 'bina dekhe yaad karne ki mashq' },
      { word: 'neural pathways', urdu: 'dimaghi aasabi raastay' },
    ],
    questions: [
      {
        id: 'rd3-q1',
        question: 'What danger does passive rereading create according to the passage?',
        options: [
          'It hurts eyesight',
          'It creates an illusion of competence',
          'It improves grammar too quickly',
          'It eliminates all mistakes',
        ],
        correctAnswer: 'It creates an illusion of competence',
        explanation: 'Passive rereading feels familiar, tricking learners into thinking they mastered the topic.',
        explanationUrdu: 'Baar baar sirf parhne se maharat ka jhoota ehsaas paida hota hai.',
      },
      {
        id: 'rd3-q2',
        question: 'Why is retrieving an answer from memory valuable even though it feels harder?',
        options: [
          'It saves paper',
          'It shortens the test',
          'The effort strengthens neural pathways',
          'It replaces speaking practice',
        ],
        correctAnswer: 'The effort strengthens neural pathways',
        explanation: 'The passage states that retrieval effort strengthens neural pathways.',
        explanationUrdu: 'Yaad karne ki mehnat dimaghi raabton ko mazboot karti hai.',
      },
    ],
  },
];

export const WRITING_PROMPTS: WritingPrompt[] = [
  {
    id: 'wr-1',
    cefrLevel: 'A1',
    level: 'Beginner',
    title: 'Introduce Yourself & Your Goals',
    prompt: 'Write 4 to 6 simple sentences introducing yourself, your daily routine, and why you want to learn English.',
    urduInstruction: 'Apne taaruf, rozana mamool aur English seekhne ke maqsad par 4 se 6 saada jumlay likhen.',
    minWords: 25,
    tips: ['Use Present Simple (I wake up, I work, I study)', 'Use "because" to give a reason'],
  },
  {
    id: 'wr-2',
    cefrLevel: 'B1',
    level: 'Intermediate',
    title: 'Describe a Memorable Challenge',
    prompt: 'Write a short paragraph about a problem you faced recently and how you overcame it.',
    urduInstruction: 'Kisi haaliya mushkil aur us par qaboo paane ke tareeqay ke baare mein ek chota paragraph likhen.',
    minWords: 45,
    tips: ['Use Past Simple (V2) accurately', 'Include connectors like "although", "however", and "finally"'],
  },
  {
    id: 'wr-3',
    cefrLevel: 'C1-C2',
    level: 'Advanced',
    title: 'Opinion Essay: Daily Habits vs Talent',
    prompt: 'Do consistent daily habits matter more than natural talent when mastering a skill? Argue your viewpoint in 80+ words.',
    urduInstruction: 'Kisi hunar mein maharat ke liye musalsal pabandi zyada aham hai ya paidaishi salahiyat? Daleel ke saath likhen.',
    minWords: 70,
    tips: ['Use a clear topic sentence', 'Try at least one conditional or passive sentence'],
  },
];

export const SPEAKING_DRILLS: SpeakingDrill[] = [
  {
    id: 'sp-1',
    cefrLevel: 'A1',
    level: 'Beginner',
    category: 'Pronunciation',
    title: 'V vs W Sound Clarity',
    targetPhrase: 'We visit very warm villages every winter.',
    phoneticGuide: '/wiː ˈvɪzɪt ˈveri wɔːm ˈvɪlɪdʒɪz ˈevri ˈwɪntər/',
    urduMeaning: 'Hum har sardiyon mein bahut garam dehaaton ka daura karte hain.',
    pronunciationTip: 'For V, touch your top teeth gently to your bottom lip. For W, round your lips like "oo" without touching teeth!',
  },
  {
    id: 'sp-2',
    cefrLevel: 'A2',
    level: 'Beginner',
    category: 'Conversation',
    title: 'Polite Restaurant & Shop Request',
    targetPhrase: 'Excuse me, could you please tell me how much this costs?',
    phoneticGuide: '/ɪkˈskjuːz miː, kʊd juː pliːz tel miː haʊ mʌtʃ ðɪs kɒsts/',
    urduMeaning: 'Maaf kijiye, kya aap mujhe bata sakte hain ke is ki qeemat kya hai?',
    pronunciationTip: 'Link "could you" smoothly and stress "how much" and "costs".',
  },
  {
    id: 'sp-3',
    cefrLevel: 'B1',
    level: 'Intermediate',
    category: 'Fluency',
    title: 'Job Interview Strength Summary',
    targetPhrase: 'I am a diligent learner who consistently delivers projects on schedule.',
    phoneticGuide: '/aɪ æm ə ˈdɪlɪdʒənt ˈlɜːrnər huː kənˈsɪstəntli dɪˈlɪvərz ˈprɒdʒekts ɒn ˈʃedjuːl/',
    urduMeaning: 'Main ek mehanti talib-e-ilm hoon jo hamesha waqt par kaam mukammal karta hai.',
    pronunciationTip: 'Pause briefly after "learner" and pronounce all 4 syllables of "con-sis-tent-ly".',
  },
  {
    id: 'sp-4',
    cefrLevel: 'B2',
    level: 'Intermediate',
    category: 'Fluency',
    title: 'Phrasal Verb & Contrast Fluency',
    targetPhrase: 'Despite facing initial setbacks, our team carried on and pulled off the launch.',
    phoneticGuide: '/dɪˈspaɪt ˈfeɪsɪŋ ɪˈnɪʃl ˈsetbæks, aʊər tiːm ˈkærid ɒn ænd pʊld ɒf ðə lɔːntʃ/',
    urduMeaning: 'Shuruati mushkilaat ke bawajood hamari team ne kaam jari rakha aur launch kamyab banaya.',
    pronunciationTip: 'Stress "Despite" clearly and link "carried on" and "pulled off" smoothly.',
  },
  {
    id: 'sp-5',
    cefrLevel: 'C1-C2',
    level: 'Advanced',
    category: 'Pronunciation',
    title: 'Silent Letters & Executive Precision',
    targetPhrase: 'An honest colleague answered the subtle question thoroughly.',
    phoneticGuide: '/æn ˈɒnɪst ˈkɒliːɡ ˈɑːnsərd ðə ˈsʌtl ˈkwestʃən ˈθʌrəli/',
    urduMeaning: 'Ek imaandar saathi ne bareek sawal ka mukammal jawab diya.',
    pronunciationTip: 'Silent h in "honest", silent b in "subtle" (/ˈsʌtl/), and pronounce "thoroughly" as /ˈθʌrəli/.',
  },
];
