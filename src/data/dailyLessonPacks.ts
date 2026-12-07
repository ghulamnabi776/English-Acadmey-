export interface LessonTranslationPackItem {
  id: string;
  lessonId: string;
  topicTag: string;
  romanUrdu: string;
  referenceEnglish: string;
  keyVocabHint: string;
  ruleTipRoman: string;
}

export interface LessonPracticePackItem {
  id: string;
  lessonId: string;
  kind: 'mcq' | 'fill';
  topicTag: string;
  prompt: string;
  hintRoman: string;
  options?: string[];
  answer: string;
  explanationEnglish: string;
  explanationRoman: string;
}

export const LESSON_TRANSLATION_PACKS: Record<string, LessonTranslationPackItem[]> = {
  // ===== A1 LEVEL LESSONS (PRIMARY FOCUS) =====
  'ch1-l1': [
    {
      id: 'tr-ch1-l1-1',
      lessonId: 'ch1-l1',
      topicTag: 'SVO Order',
      romanUrdu: 'Ali har roz ek kitab parhta hai.',
      referenceEnglish: 'Ali reads a book every day.',
      keyVocabHint: 'reads (parhta hai) · a book (ek kitab) · every day',
      ruleTipRoman: 'Pehle Subject (Ali), phir Verb (reads), phir Object (a book) lagayen.',
    },
    {
      id: 'tr-ch1-l1-2',
      lessonId: 'ch1-l1',
      topicTag: 'SVO Order',
      romanUrdu: 'Hum subah ko English seekhte hain.',
      referenceEnglish: 'We learn English in the morning.',
      keyVocabHint: 'We (hum) · learn (seekhte hain) · in the morning',
      ruleTipRoman: 'Verb ko aakhir mein na le jayen: We + learn + English.',
    },
    {
      id: 'tr-ch1-l1-3',
      lessonId: 'ch1-l1',
      topicTag: 'SVO Negative',
      romanUrdu: 'Woh chai nahi peeti hai.',
      referenceEnglish: 'She does not drink tea.',
      keyVocabHint: 'does not drink (nahi peeti) · tea (chai)',
      ruleTipRoman: 'She/He ke saath negative mein does not + V1 (drink) aata hai.',
    },
  ],
  'ch1-l2': [
    {
      id: 'tr-ch1-l2-1',
      lessonId: 'ch1-l2',
      topicTag: 'Is / Am / Are',
      romanUrdu: 'Main aaj bahut khush hoon.',
      referenceEnglish: 'I am very happy today.',
      keyVocabHint: 'I am (main hoon) · very happy (bahut khush) · today',
      ruleTipRoman: 'I ke saath hamesha "am" lagayen jab koi action verb na ho.',
    },
    {
      id: 'tr-ch1-l2-2',
      lessonId: 'ch1-l2',
      topicTag: 'Is / Am / Are',
      romanUrdu: 'Mera dost ek acha talib-e-ilm hai.',
      referenceEnglish: 'My friend is a good student.',
      keyVocabHint: 'My friend (mera dost) · is (hai) · a good student',
      ruleTipRoman: 'Ek shakhs (My friend) ke saath "is" lagta hai.',
    },
    {
      id: 'tr-ch1-l2-3',
      lessonId: 'ch1-l2',
      topicTag: 'Is / Am / Are',
      romanUrdu: 'Mere waalidain ghar par hain.',
      referenceEnglish: 'My parents are at home.',
      keyVocabHint: 'My parents (waalidain) · are (hain) · at home',
      ruleTipRoman: 'Jama (plural) subject "parents" ke saath "are" istemaal hota hai.',
    },
  ],
  'ch2-l1': [
    {
      id: 'tr-ch2-l1-1',
      lessonId: 'ch2-l1',
      topicTag: 'A vs An',
      romanUrdu: 'Usne ek ghanta intezar kiya.',
      referenceEnglish: 'She waited for an hour.',
      keyVocabHint: 'waited (intezar kiya) · an hour (ek ghanta)',
      ruleTipRoman: '"Hour" mein h khamosh hai aur vowel aawaz hai, is liye "an" aayega.',
    },
    {
      id: 'tr-ch2-l1-2',
      lessonId: 'ch2-l1',
      topicTag: 'A vs An',
      romanUrdu: 'Mere paas ek chatri aur ek qalam hai.',
      referenceEnglish: 'I have an umbrella and a pen.',
      keyVocabHint: 'an umbrella (ek chatri) · a pen (ek qalam)',
      ruleTipRoman: '"Umbrella" vowel aawaz ("uh") se shuru hota hai -> an umbrella.',
    },
    {
      id: 'tr-ch2-l1-3',
      lessonId: 'ch2-l1',
      topicTag: 'A vs An',
      romanUrdu: 'Woh ek university mein parhta hai.',
      referenceEnglish: 'He studies at a university.',
      keyVocabHint: 'studies (parhta hai) · a university',
      ruleTipRoman: '"University" ki pehli aawaz "yu" (consonant) hai, is liye "a" lagayen.',
    },
  ],
  'ch2-l2': [
    {
      id: 'tr-ch2-l2-1',
      lessonId: 'ch2-l2',
      topicTag: 'The & Zero Article',
      romanUrdu: 'Suraj mashriq se nikalta hai.',
      referenceEnglish: 'The sun rises in the east.',
      keyVocabHint: 'The sun · rises (nikalta hai) · in the east',
      ruleTipRoman: 'Duniya ki wahid (unique) cheezon se pehle hamesha "The" lagta hai.',
    },
    {
      id: 'tr-ch2-l2-2',
      lessonId: 'ch2-l2',
      topicTag: 'Zero Article',
      romanUrdu: 'Woh rawani se English bolti hai.',
      referenceEnglish: 'She speaks English fluently.',
      keyVocabHint: 'speaks · English (no article) · fluently (rawani se)',
      ruleTipRoman: 'Zabaanon ke naam (English, Urdu) se pehle a/an/the nahi lagta.',
    },
    {
      id: 'tr-ch2-l2-3',
      lessonId: 'ch2-l2',
      topicTag: 'Definite The',
      romanUrdu: 'Darwaza band kar den, barah-e-karam.',
      referenceEnglish: 'Please close the door.',
      keyVocabHint: 'Please · close (band karen) · the door',
      ruleTipRoman: 'Khaas maloom darwaze ke liye "the door" bolen.',
    },
  ],
  'ch3-l1': [
    {
      id: 'tr-ch3-l1-1',
      lessonId: 'ch3-l1',
      topicTag: 'Adjective vs Adverb',
      romanUrdu: 'Woh achi English bolta hai.',
      referenceEnglish: 'He speaks good English.',
      keyVocabHint: 'good (adjective for English)',
      ruleTipRoman: 'Noun "English" ki khubi batane ke liye adjective "good" lagayen.',
    },
    {
      id: 'tr-ch3-l1-2',
      lessonId: 'ch3-l1',
      topicTag: 'Adverb (-ly / well)',
      romanUrdu: 'Woh bahut umda gaati hai.',
      referenceEnglish: 'She sings very well.',
      keyVocabHint: 'sings (verb) · well (adverb)',
      ruleTipRoman: 'Verb "sings" ke liye "good" nahi balke adverb "well" lagayen.',
    },
    {
      id: 'tr-ch3-l1-3',
      lessonId: 'ch3-l1',
      topicTag: 'Adverbs',
      romanUrdu: 'Talib-e-ilm ne sawal jaldi hal kar liya.',
      referenceEnglish: 'The student solved the question quickly.',
      keyVocabHint: 'solved (hal kiya) · quickly (jaldi se)',
      ruleTipRoman: 'Kaam karne ka tareeqa batane ke liye "-ly" adverb (quickly) lagayen.',
    },
  ],
  'ch3-l2': [
    {
      id: 'tr-ch3-l2-1',
      lessonId: 'ch3-l2',
      topicTag: 'Because / So',
      romanUrdu: 'Main ghar par raha kyunke barish ho rahi thi.',
      referenceEnglish: 'I stayed at home because it was raining.',
      keyVocabHint: 'stayed (raha) · because (kyunke)',
      ruleTipRoman: 'Wajah (reason) batane ke liye "because" lagayen.',
    },
    {
      id: 'tr-ch3-l2-2',
      lessonId: 'ch3-l2',
      topicTag: 'So (Result)',
      romanUrdu: 'Maine rozana mashq ki, is liye main pass ho gaya.',
      referenceEnglish: 'I practiced daily, so I passed.',
      keyVocabHint: 'practiced daily · so (is liye) · passed',
      ruleTipRoman: 'Nateeja (result) batane ke liye "so" istemaal karen.',
    },
    {
      id: 'tr-ch3-l2-3',
      lessonId: 'ch3-l2',
      topicTag: 'Although',
      romanUrdu: 'Agarche woh thaka hua tha, usne apna kaam mukammal kiya.',
      referenceEnglish: 'Although he was tired, he finished his work.',
      keyVocabHint: 'Although (agarche) · tired (thaka hua) · finished',
      ruleTipRoman: '"Although" ke saath doosre hissay mein "but" kabhi na lagayen.',
    },
  ],

  // ===== A2 – C1-C2 LESSONS (FOLLOW AFTER A1 IS COMPLETE) =====
  'ch4-l1': [
    {
      id: 'tr-ch4-l1-1',
      lessonId: 'ch4-l1',
      topicTag: 'Object Pronouns',
      romanUrdu: 'Barah-e-karam yeh kitab mujhe aur usay de den.',
      referenceEnglish: 'Please give this book to him and me.',
      keyVocabHint: 'give to · him and me',
      ruleTipRoman: 'Preposition "to" ke baad object pronouns "him" aur "me" aate hain.',
    },
    {
      id: 'tr-ch4-l1-2',
      lessonId: 'ch4-l1',
      topicTag: 'Possessive Pronouns',
      romanUrdu: 'Yeh notebook us ki hai, meri nahi.',
      referenceEnglish: 'This notebook is hers, not mine.',
      keyVocabHint: 'hers (us ki) · mine (meri)',
      ruleTipRoman: 'Hers aur mine ke saath kabhi apostrophe nahi lagate.',
    },
  ],
  'ch4-l2': [
    {
      id: 'tr-ch4-l2-1',
      lessonId: 'ch4-l2',
      topicTag: 'Reflexive & Intro',
      romanUrdu: 'Mera naam Hamza hai aur main Lahore se hoon.',
      referenceEnglish: 'My name is Hamza and I am from Lahore.',
      keyVocabHint: 'My name is · I am from',
      ruleTipRoman: 'Taaruf mein "Myself" nahi balke "My name is" ya "I am" bolen.',
    },
    {
      id: 'tr-ch4-l2-2',
      lessonId: 'ch4-l2',
      topicTag: 'Reflexive Pronouns',
      romanUrdu: 'Maine khud ko English bolna sikhaya.',
      referenceEnglish: 'I taught myself how to speak English.',
      keyVocabHint: 'taught myself (khud ko sikhaya)',
      ruleTipRoman: 'Jab subject aur object ek hi hon toh "myself" istemaal hota hai.',
    },
  ],
  'ch5-l1': [
    {
      id: 'tr-ch5-l1-1',
      lessonId: 'ch5-l1',
      topicTag: 'In / On / At',
      romanUrdu: 'Hamari class subah 9 baje shuru hoti hai.',
      referenceEnglish: 'Our class starts at 9:00 AM.',
      keyVocabHint: 'starts at 9:00 AM',
      ruleTipRoman: 'Ghari ke sahi waqt ke liye hamesha "at" lagayen.',
    },
    {
      id: 'tr-ch5-l1-2',
      lessonId: 'ch5-l1',
      topicTag: 'On / In',
      romanUrdu: 'Haftawar test Itwar ko hoga.',
      referenceEnglish: 'The weekly test will be on Sunday.',
      keyVocabHint: 'on Sunday',
      ruleTipRoman: 'Dinon aur tareekhon se pehle "on" lagta hai.',
    },
  ],
  'ch5-l2': [
    {
      id: 'tr-ch5-l2-1',
      lessonId: 'ch5-l2',
      topicTag: 'Zero Preposition',
      romanUrdu: 'Humne naye lesson par baat ki.',
      referenceEnglish: 'We discussed the new lesson.',
      keyVocabHint: 'discussed (baat ki) — no "about"',
      ruleTipRoman: '"Discuss" ke baad "about" nahi lagta.',
    },
    {
      id: 'tr-ch5-l2-2',
      lessonId: 'ch5-l2',
      topicTag: 'Listen to',
      romanUrdu: 'Barah-e-karam ustaad ki baat ghor se sunen.',
      referenceEnglish: 'Please listen to the teacher carefully.',
      keyVocabHint: 'listen to · carefully',
      ruleTipRoman: '"Listen" ke baad hamesha "to" lagana zaroori hai.',
    },
  ],
  'ch6-l1': [
    {
      id: 'tr-ch6-l1-1',
      lessonId: 'ch6-l1',
      topicTag: 'Present Simple',
      romanUrdu: 'Woh har roz subah chhe baje uthta hai.',
      referenceEnglish: 'He wakes up at six o’clock every morning.',
      keyVocabHint: 'wakes up · every morning',
      ruleTipRoman: 'He/She ke saath V1 mein s/es lagayen (wakes).',
    },
    {
      id: 'tr-ch6-l1-2',
      lessonId: 'ch6-l1',
      topicTag: 'Present Simple Question',
      romanUrdu: 'Kya aap rozana English ki mashq karte hain?',
      referenceEnglish: 'Do you practice English daily?',
      keyVocabHint: 'Do you practice',
      ruleTipRoman: 'You ke saath sawal "Do you + V1" se shuru hota hai.',
    },
  ],
  'ch6-l2': [
    {
      id: 'tr-ch6-l2-1',
      lessonId: 'ch6-l2',
      topicTag: 'Past Simple',
      romanUrdu: 'Usne kal apna homework mukammal kiya.',
      referenceEnglish: 'She finished her homework yesterday.',
      keyVocabHint: 'finished (V2) · yesterday',
      ruleTipRoman: 'Guzre hue waqt (yesterday) mein seedhi V2 (finished) lagayen.',
    },
    {
      id: 'tr-ch6-l2-2',
      lessonId: 'ch6-l2',
      topicTag: 'Did + V1',
      romanUrdu: 'Woh kal bazaar nahi gaya.',
      referenceEnglish: 'He did not go to the market yesterday.',
      keyVocabHint: 'did not go (V1)',
      ruleTipRoman: '"Did not" ke baad hamesha pehli form "go" aati hai.',
    },
  ],
  'ch7-l1': [
    {
      id: 'tr-ch7-l1-1',
      lessonId: 'ch7-l1',
      topicTag: 'Present Continuous',
      romanUrdu: 'Main is waqt English seekh raha hoon.',
      referenceEnglish: 'I am learning English right now.',
      keyVocabHint: 'am learning · right now',
      ruleTipRoman: 'Abhi jari kaam ke liye am/is/are + verb-ing lagayen.',
    },
  ],
  'ch7-l2': [
    {
      id: 'tr-ch7-l2-1',
      lessonId: 'ch7-l2',
      topicTag: 'Going To',
      romanUrdu: 'Main aglay haftay ek naya course shuru karne ja raha hoon.',
      referenceEnglish: 'I am going to start a new course next week.',
      keyVocabHint: 'am going to start',
      ruleTipRoman: 'Pehle se tay shuda mansoobay ke liye "going to" istemaal karen.',
    },
  ],
  'ch8-l1': [
    {
      id: 'tr-ch8-l1-1',
      lessonId: 'ch8-l1',
      topicTag: 'Present Perfect',
      romanUrdu: 'Maine aaj bees naye lafz seekh liye hain.',
      referenceEnglish: 'I have learned twenty new words today.',
      keyVocabHint: 'have learned (has/have + V3)',
      ruleTipRoman: 'Jab kaam mukammal ho aur asar abhi ho toh has/have + V3 lagayen.',
    },
  ],
  'ch8-l2': [
    {
      id: 'tr-ch8-l2-1',
      lessonId: 'ch8-l2',
      topicTag: 'Past Perfect',
      romanUrdu: 'Mere pahunchne se pehle class shuru ho chuki thi.',
      referenceEnglish: 'The class had started before I arrived.',
      keyVocabHint: 'had started · before I arrived',
      ruleTipRoman: 'Maazi ke do kaamon mein pehle honay walay kaam mein had + V3 lagayen.',
    },
  ],
  'ch9-l1': [
    {
      id: 'tr-ch9-l1-1',
      lessonId: 'ch9-l1',
      topicTag: 'Modals',
      romanUrdu: 'Kya aap barah-e-karam yeh jumla dohra saktay hain?',
      referenceEnglish: 'Could you please repeat this sentence?',
      keyVocabHint: 'Could you please + V1',
      ruleTipRoman: 'Shaishta darkhwast ke liye "Could you please + V1" lagayen.',
    },
  ],
  'ch9-l2': [
    {
      id: 'tr-ch9-l2-1',
      lessonId: 'ch9-l2',
      topicTag: 'Past Modals',
      romanUrdu: 'Tumhein test se pehle mashq karni chahiye thi.',
      referenceEnglish: 'You should have practiced before the test.',
      keyVocabHint: 'should have practiced (V3)',
      ruleTipRoman: 'Guzri hui ghalti ke liye "should have + V3" bolte hain.',
    },
  ],
  'ch10-l1': [
    {
      id: 'tr-ch10-l1-1',
      lessonId: 'ch10-l1',
      topicTag: 'Passive Voice',
      romanUrdu: 'Yeh kitab do sau saal pehle likhi gayi thi.',
      referenceEnglish: 'This book was written two hundred years ago.',
      keyVocabHint: 'was written (be + V3)',
      ruleTipRoman: 'Passive mein Be-verb (is/was) + V3 lagta hai.',
    },
  ],
  'ch11-l1': [
    {
      id: 'tr-ch11-l1-1',
      lessonId: 'ch11-l1',
      topicTag: 'Indirect Speech',
      romanUrdu: 'Usne kaha ke woh rozana mashq karti hai.',
      referenceEnglish: 'She said that she practiced daily.',
      keyVocabHint: 'said that + Past tense',
      ruleTipRoman: 'Indirect mein reporting verb "said" ho toh tense piche (V2) chala jata hai.',
    },
  ],
  'ch12-l1': [
    {
      id: 'tr-ch12-l1-1',
      lessonId: 'ch12-l1',
      topicTag: '2nd Conditional',
      romanUrdu: 'Agar mere paas waqt hota, toh main mazeed parhta.',
      referenceEnglish: 'If I had time, I would study more.',
      keyVocabHint: 'If + had · would study',
      ruleTipRoman: 'Khayali shart mein If + V2, aur aglay hissay mein would + V1 aata hai.',
    },
  ],
  'ch12-l2': [
    {
      id: 'tr-ch12-l2-1',
      lessonId: 'ch12-l2',
      topicTag: 'Relative Clauses',
      romanUrdu: 'Woh talib-e-ilm jo rozana dohraai karta hai, kamyab hota hai.',
      referenceEnglish: 'The student who revises daily succeeds.',
      keyVocabHint: 'who revises daily · succeeds',
      ruleTipRoman: 'Insaan ki tafseel jorne ke liye "who" istemaal karen.',
    },
  ],
};

export const LESSON_PRACTICE_PACKS: Record<string, LessonPracticePackItem[]> = {
  // ===== A1 LEVEL PRACTICE (PRIMARY FOCUS) =====
  'ch1-l1': [
    {
      id: 'pr-ch1-l1-1',
      lessonId: 'ch1-l1',
      kind: 'mcq',
      topicTag: 'SVO Word Order',
      prompt: 'Choose the sentence with correct English Subject + Verb + Object order:',
      hintRoman: 'English mein pehle Subject, phir Verb aur aakhir mein Object aata hai.',
      options: [
        'Ali every day reads a book.',
        'Ali reads a book every day.',
        'Reads Ali a book every day.',
        'Ali a book reads every day.',
      ],
      answer: 'Ali reads a book every day.',
      explanationEnglish: 'Standard English order places Subject (Ali) + Verb (reads) + Object (a book) + Time.',
      explanationRoman: 'Sahi tarteeb Ali (Subject) + reads (Verb) + a book (Object) + every day hai.',
    },
    {
      id: 'pr-ch1-l1-2',
      lessonId: 'ch1-l1',
      kind: 'fill',
      topicTag: 'SVO Negative',
      prompt: 'She ___ not drink coffee in the morning. (do / does)',
      hintRoman: 'Singular "She" ke saath manfi jumlay mein kya lagta hai?',
      answer: 'does',
      explanationEnglish: 'Third-person singular subjects (he/she/it) take "does not" in negative present statements.',
      explanationRoman: 'She/He/It ke saath "does" lagaya jata hai.',
    },
    {
      id: 'pr-ch1-l1-3',
      lessonId: 'ch1-l1',
      kind: 'mcq',
      topicTag: 'SVO Question',
      prompt: 'Select the right question form for "Kya tum English bolte ho?":',
      hintRoman: 'You ke saath sawal kis lafz se shuru hota hai?',
      options: [
        'You speak English?',
        'Does you speak English?',
        'Do you speak English?',
        'Speak you English?',
      ],
      answer: 'Do you speak English?',
      explanationEnglish: 'Questions with "you" begin with "Do + you + base verb".',
      explanationRoman: 'Sawal banane ke liye shuru mein "Do you" lagana zaroori hai.',
    },
  ],
  'ch1-l2': [
    {
      id: 'pr-ch1-l2-1',
      lessonId: 'ch1-l2',
      kind: 'fill',
      topicTag: 'Is / Am / Are',
      prompt: 'My sister and I ___ ready for today’s lesson. (am / is / are)',
      hintRoman: 'Do log (My sister and I) jama subject hain.',
      answer: 'are',
      explanationEnglish: '"My sister and I" equals "we" (plural), so it takes "are".',
      explanationRoman: 'Do logon ke liye jama verb "are" lagta hai.',
    },
    {
      id: 'pr-ch1-l2-2',
      lessonId: 'ch1-l2',
      kind: 'fill',
      topicTag: 'Is / Am / Are',
      prompt: 'The classroom ___ very quiet right now. (is / am / are)',
      hintRoman: 'Ek jagah (classroom) ke liye wahid verb lagayen.',
      answer: 'is',
      explanationEnglish: '"The classroom" is singular, so use "is".',
      explanationRoman: 'Ek wahid cheez ke saath hamesha "is" aata hai.',
    },
    {
      id: 'pr-ch1-l2-3',
      lessonId: 'ch1-l2',
      kind: 'mcq',
      topicTag: 'Be-Verb Negative',
      prompt: 'Choose the grammatically correct negative sentence:',
      hintRoman: 'Am/Is/Are ke baad not kahan lagta hai?',
      options: [
        'I not am tired.',
        'I am not tired.',
        'I is not tired.',
        'I are not tired.',
      ],
      answer: 'I am not tired.',
      explanationEnglish: 'Place "not" right after "am".',
      explanationRoman: '"am" ke foran baad "not" aata hai: I am not tired.',
    },
  ],
  'ch2-l1': [
    {
      id: 'pr-ch2-l1-1',
      lessonId: 'ch2-l1',
      kind: 'fill',
      topicTag: 'Silent H Sound Rule',
      prompt: 'He waited for ___ hour outside the gate. (a / an)',
      hintRoman: '"Hour" ki pehli aawaz vowel (Aa) hai.',
      answer: 'an',
      explanationEnglish: '"Hour" begins with a silent h and a vowel sound, so use "an".',
      explanationRoman: '"Hour" mein h khamosh hai, is liye "an hour" sahi hai.',
    },
    {
      id: 'pr-ch2-l1-2',
      lessonId: 'ch2-l1',
      kind: 'fill',
      topicTag: 'Consonant Sound Rule',
      prompt: 'She wants to study at ___ university in London. (a / an)',
      hintRoman: '"University" ki aawaz "yu" (consonant) se shuru hoti hai.',
      answer: 'a',
      explanationEnglish: '"University" starts with a "yoo" consonant sound, so it takes "a".',
      explanationRoman: '"University" ke shuru mein "yu" ki aawaz hai is liye "a" lagega.',
    },
    {
      id: 'pr-ch2-l1-3',
      lessonId: 'ch2-l1',
      kind: 'mcq',
      topicTag: 'Uncountable Nouns',
      prompt: 'Which sentence is grammatically correct?',
      hintRoman: 'Paani (water) gina nahi ja sakta (uncountable).',
      options: [
        'Please give me a water.',
        'Please give me an water.',
        'Please give me some water.',
        'Please give me a waters.',
      ],
      answer: 'Please give me some water.',
      explanationEnglish: 'Never use a/an before uncountable nouns like water; use "some" or "a glass of".',
      explanationRoman: 'Uncountable nouns ke saath a/an nahi lagta; "some water" sahi hai.',
    },
  ],
  'ch2-l2': [
    {
      id: 'pr-ch2-l2-1',
      lessonId: 'ch2-l2',
      kind: 'fill',
      topicTag: 'Second Mention Rule',
      prompt: 'I bought a pen yesterday. ___ pen writes smoothly. (A / The)',
      hintRoman: 'Jab ek hi cheez ka zikr doosri baar ho toh kya lagta hai?',
      answer: 'The',
      explanationEnglish: 'Use "The" when referring to a noun already introduced.',
      explanationRoman: 'Doosri baar zikr karne par cheez khaas ho jati hai, is liye "The" aayega.',
    },
    {
      id: 'pr-ch2-l2-2',
      lessonId: 'ch2-l2',
      kind: 'mcq',
      topicTag: 'Zero Article',
      prompt: 'Choose the correct sentence about languages:',
      hintRoman: 'Zabaanon ke naam se pehle article nahi lagta.',
      options: [
        'She speaks the English fluently.',
        'She speaks an English fluently.',
        'She speaks English fluently.',
        'She speaks a English fluently.',
      ],
      answer: 'She speaks English fluently.',
      explanationEnglish: 'Do not use articles before names of languages like English or Urdu.',
      explanationRoman: 'Zabaanon ke naam se pehle a/an/the nahi lagate.',
    },
    {
      id: 'pr-ch2-l2-3',
      lessonId: 'ch2-l2',
      kind: 'fill',
      topicTag: 'Superlative The',
      prompt: 'This is ___ fastest way to improve your speaking. (a / the)',
      hintRoman: 'Superlative degree (fastest, best) se pehle kya lagta hai?',
      answer: 'the',
      explanationEnglish: 'Superlative adjectives always take "the".',
      explanationRoman: 'Superlative degree se pehle hamesha "the" aata hai.',
    },
  ],
  'ch3-l1': [
    {
      id: 'pr-ch3-l1-1',
      lessonId: 'ch3-l1',
      kind: 'fill',
      topicTag: 'Adjective vs Adverb',
      prompt: 'She speaks English very ___. (good / well)',
      hintRoman: 'Action verb "speaks" ke liye adverb zaroori hai.',
      answer: 'well',
      explanationEnglish: '"Well" is the adverb modifying the verb "speaks".',
      explanationRoman: 'Kaam "speaks" ki khubi batane ke liye adverb "well" lagayen.',
    },
    {
      id: 'pr-ch3-l1-2',
      lessonId: 'ch3-l1',
      kind: 'mcq',
      topicTag: 'Adjectives',
      prompt: 'Which word is the adjective in "The brave girl helped everyone"?',
      hintRoman: 'Kaunsa lafz "girl" ki khubi bayan kar raha hai?',
      options: ['brave', 'girl', 'helped', 'everyone'],
      answer: 'brave',
      explanationEnglish: '"Brave" describes the noun "girl", making it an adjective.',
      explanationRoman: '"Brave" noun "girl" ki sifat/khubi bata raha hai.',
    },
    {
      id: 'pr-ch3-l1-3',
      lessonId: 'ch3-l1',
      kind: 'fill',
      topicTag: 'Adverbs',
      prompt: 'He answered all questions ___. (correct / correctly)',
      hintRoman: 'Verb "answered" ki wazahat ke liye -ly adverb chahiye.',
      answer: 'correctly',
      explanationEnglish: 'Use the adverb "correctly" to modify the verb "answered".',
      explanationRoman: 'Kaam karne ka tareeqa batane ke liye "correctly" lagayen.',
    },
  ],
  'ch3-l2': [
    {
      id: 'pr-ch3-l2-1',
      lessonId: 'ch3-l2',
      kind: 'fill',
      topicTag: 'Because vs So',
      prompt: 'We stayed indoors ___ it was raining heavily. (because / so)',
      hintRoman: 'Aagay wajah (reason) di ja rahi hai.',
      answer: 'because',
      explanationEnglish: '"Because" introduces the reason for staying indoors.',
      explanationRoman: 'Wajah batane ke liye hamesha "because" lagta hai.',
    },
    {
      id: 'pr-ch3-l2-2',
      lessonId: 'ch3-l2',
      kind: 'mcq',
      topicTag: 'Although Rule',
      prompt: 'Pick the sentence with zero conjunction mistakes:',
      hintRoman: 'Although ke saath "but" nahi lagta.',
      options: [
        'Although he was tired, but he studied.',
        'Although he was tired, he studied.',
        'Although he was tired, so he studied.',
        'But although he was tired, he studied.',
      ],
      answer: 'Although he was tired, he studied.',
      explanationEnglish: 'Never pair "Although" with "but" in the same sentence.',
      explanationRoman: '"Although" ke saath kabhi "but" nahi lagate.',
    },
    {
      id: 'pr-ch3-l2-3',
      lessonId: 'ch3-l2',
      kind: 'fill',
      topicTag: 'Result Connector',
      prompt: 'I revised my notes daily, ___ I scored 90% in the test. (so / because)',
      hintRoman: 'Doosra hissa nateeja (result) bata raha hai.',
      answer: 'so',
      explanationEnglish: 'Use "so" to introduce a result.',
      explanationRoman: 'Nateeja batane ke liye "so" istemaal karen.',
    },
  ],
};

// Fallback generator so any A2–C1-C2 lesson also yields matched Translation & Practice items
export function getTranslationsForLessons(lessonIds: string[]): LessonTranslationPackItem[] {
  const items: LessonTranslationPackItem[] = [];
  for (const lid of lessonIds) {
    const direct = LESSON_TRANSLATION_PACKS[lid];
    if (direct && direct.length > 0) {
      items.push(...direct);
    }
  }
  return items;
}

export function getPracticeForLessons(
  lessonIds: string[],
  chapters: { lessons: { id: string }[]; exercises: { id: string; type: 'fill' | 'mcq'; prompt: string; options?: string[]; answer: string; explanation: string; explanationUrdu: string }[]; title: string }[]
): LessonPracticePackItem[] {
  const items: LessonPracticePackItem[] = [];
  for (const lid of lessonIds) {
    const direct = LESSON_PRACTICE_PACKS[lid];
    if (direct && direct.length > 0) {
      items.push(...direct);
    } else {
      const ch = chapters.find((c) => c.lessons.some((l) => l.id === lid));
      if (ch) {
        for (const ex of ch.exercises) {
          items.push({
            id: `pr-${lid}-${ex.id}`,
            lessonId: lid,
            kind: ex.type,
            topicTag: ch.title,
            prompt: ex.prompt,
            hintRoman: ex.explanationUrdu,
            options: ex.options,
            answer: ex.answer,
            explanationEnglish: ex.explanation,
            explanationRoman: ex.explanationUrdu,
          });
        }
      }
    }
  }
  return items;
}
