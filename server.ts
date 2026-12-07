import express from 'express';
import dotenv from 'dotenv';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, 'data');
const STATE_FILE = path.join(DATA_DIR, 'student_state.json');

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function createInitialState() {
  return {
    profile: {
      name: 'Student',
      dailyTargetMinutes: 30,
      createdAt: new Date().toISOString(),
    },
    studyDays: {},
    dailyPlanTicks: {},
    todaysLesson: {
      date: new Date().toISOString().slice(0, 10),
      focusLevel: 'A1',
      assignedLessonIds: ['ch1-l1', 'ch1-l2'],
      tickedLessonIds: [],
      assignedVocabIds: [],
      tickedTranslationIds: [],
      tickedPracticeIds: [],
    },
    weeklyStudy: {
      cycleStartedAt: new Date().toISOString().slice(0, 10),
      studiedLessonIds: [],
      studiedChapterIds: [],
      lastWeeklyTestAt: null,
    },
    ankiSettings: {
      dailyNewLimit: 20,
      dailyReviewLimit: 100,
      graduatingIntervalDays: 1,
      easyIntervalDays: 4,
      startingEase: 2.5,
      autoPlayAudio: false,
      cardOrder: 'due-first',
      showTimer: true,
    },
    ankiDaily: {
      date: new Date().toISOString().slice(0, 10),
      newSeen: 0,
      reviewsDone: 0,
    },
    chapters: {},
    vocab: {},
    mistakes: [],
    exams: [],
    skills: [],
    tutorHistory: [],
    customDictionary: [],
  };
}

function readPersistedState() {
  ensureDataDir();
  if (!fs.existsSync(STATE_FILE)) {
    const initial = createInitialState();
    writePersistedState(initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(STATE_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return { ...createInitialState(), ...parsed };
  } catch {
    const initial = createInitialState();
    writePersistedState(initial);
    return initial;
  }
}

function writePersistedState(state: unknown) {
  ensureDataDir();
  const tmpFile = `${STATE_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), 'utf-8');
  fs.renameSync(tmpFile, STATE_FILE);
}

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '4mb' }));

  app.get('/api/state', (_req, res) => {
    try {
      const state = readPersistedState();
      res.json(state);
    } catch (error) {
      console.error('Failed to read state:', error);
      res.status(500).json({ error: 'Unable to load saved learning progress.' });
    }
  });

  app.put('/api/state', (req, res) => {
    try {
      const nextState = req.body;
      if (!nextState || typeof nextState !== 'object') {
        res.status(400).json({ error: 'Invalid progress payload.' });
        return;
      }
      writePersistedState(nextState);
      res.json({ ok: true, savedAt: new Date().toISOString() });
    } catch (error) {
      console.error('Failed to save state:', error);
      res.status(500).json({ error: 'Unable to persist learning progress.' });
    }
  });

  app.post('/api/state/reset', (_req, res) => {
    try {
      const fresh = createInitialState();
      writePersistedState(fresh);
      res.json(fresh);
    } catch (error) {
      console.error('Failed to reset state:', error);
      res.status(500).json({ error: 'Unable to reset progress.' });
    }
  });

  app.post('/api/tutor/chat', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'AI Tutor needs a valid Gemini API key configured in Settings > Secrets.',
      });
      return;
    }

    try {
      const { message, mode, contextSummary, history } = req.body as {
        message: string;
        mode?: string;
        contextSummary?: string;
        history?: Array<{ role: string; text: string }>;
      };

      if (!message || typeof message !== 'string') {
        res.status(400).json({ error: 'Message is required.' });
        return;
      }

      const systemInstruction = `You are a warm, clean, easy-to-understand English & Roman Urdu Personal Tutor taking a student from Zero to Hero fluency.
Current mode: ${mode || 'general'}.
Student real progress context: ${contextSummary || 'New learner starting from Zero.'}

CRITICAL LANGUAGE RULE:
- Write Urdu explanations ONLY in **Roman Urdu** (Latin script like "Is ka matlab hai...", "Yahan verb ki pehli form lagayen"). NEVER use Arabic/Nastaliq Urdu script.
- Keep responses clean, well-spaced, and easy to understand.
- If mode is "conversation", reply naturally in simple English, show any gentle correction in Roman Urdu, and ask one short follow-up question.
- If mode is "grammar", give: 1) Simple Roman Urdu Rule, 2) Formula, 3) 2-3 Short Examples (English + Roman Urdu).
- If mode is "correction", show the Corrected Sentence + short Roman Urdu reason why.
- If mode is "recommend", give a clean 3-step next study plan in Roman Urdu based on their real progress.`;

      const recentHistory = Array.isArray(history)
        ? history
            .slice(-6)
            .map((h) => `${h.role === 'user' ? 'Student' : 'Tutor'}: ${h.text}`)
            .join('\n')
        : '';

      const prompt = recentHistory
        ? `Previous conversation:\n${recentHistory}\n\nStudent now says:\n${message}`
        : message;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction,
        },
      });

      res.json({ reply: response.text || 'I could not generate a response. Please try again.' });
    } catch (error: unknown) {
      console.error('AI Tutor error:', error);
      const errMsg = error instanceof Error ? error.message : 'AI Tutor request failed.';
      res.status(500).json({ error: errMsg });
    }
  });

  app.post('/api/tutor/evaluate', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'AI evaluation needs a valid Gemini API key configured in Settings > Secrets.',
      });
      return;
    }

    try {
      const { taskType, promptText, userAnswer, referenceAnswer } = req.body as {
        taskType: 'writing' | 'translation' | 'speaking' | 'sentence';
        promptText: string;
        userAnswer: string;
        referenceAnswer?: string;
      };

      if (!userAnswer || !promptText) {
        res.status(400).json({ error: 'Prompt and answer are required.' });
        return;
      }

      const evalPrompt = `Evaluate this English student's ${taskType} submission.
Prompt / Task: ${promptText}
${referenceAnswer ? `Reference / Target meaning: ${referenceAnswer}` : ''}
Student Submission: ${userAnswer}

Score accurately from 0 to 100 based on grammar, tense accuracy, spelling, vocabulary, and naturalness. Write all Urdu feedback strictly in easy Roman Urdu (NO Arabic/Nastaliq script).`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: evalPrompt,
        config: {
          systemInstruction:
            'You are an accurate English-Roman Urdu examiner. Provide honest scoring, corrected English, simple feedback in English, and clear feedback strictly in easy Roman Urdu (Latin script only, never Nastaliq).',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              score: { type: Type.INTEGER, description: 'Score from 0 to 100.' },
              isCorrect: { type: Type.BOOLEAN, description: 'True if score >= 75 and no major errors.' },
              correctedText: { type: Type.STRING, description: 'Natural, grammatically correct English version.' },
              feedbackEnglish: { type: Type.STRING, description: 'Clear concise feedback in English.' },
              feedbackUrdu: { type: Type.STRING, description: 'Easy-to-understand explanation strictly in Roman Urdu.' },
              mistakes: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    question: { type: Type.STRING },
                    userAnswer: { type: Type.STRING },
                    correctAnswer: { type: Type.STRING },
                    explanation: { type: Type.STRING },
                    explanationUrdu: { type: Type.STRING, description: 'Easy Roman Urdu explanation strictly in Latin script.' },
                  },
                },
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (error: unknown) {
      console.error('AI evaluate error:', error);
      const errMsg = error instanceof Error ? error.message : 'Evaluation failed.';
      res.status(500).json({ error: errMsg });
    }
  });

  app.post('/api/dictionary/lookup', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Live dictionary lookup needs a valid Gemini API key configured in Settings > Secrets.',
      });
      return;
    }

    try {
      const { query } = req.body as { query: string };
      if (!query || !query.trim()) {
        res.status(400).json({ error: 'Search word is required.' });
        return;
      }

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Provide a clean, easy-to-understand English to Roman Urdu dictionary entry for: "${query.trim()}". Write ALL Urdu meanings, explanations, and example translations strictly in Roman Urdu (Latin script only, NO Arabic/Nastaliq script).`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              word: { type: Type.STRING },
              phonetic: { type: Type.STRING, description: 'IPA pronunciation e.g. /ˈhæpi/' },
              partOfSpeech: { type: Type.STRING },
              level: { type: Type.STRING, description: 'Beginner, Intermediate, or Advanced' },
              romanUrdu: { type: Type.STRING, description: 'Short meaning in clear Roman Urdu' },
              romanUrduExplanation: { type: Type.STRING, description: 'Easy 1-sentence Roman Urdu explanation of meaning and usage.' },
              definition: { type: Type.STRING, description: 'Simple English definition.' },
              synonyms: { type: Type.ARRAY, items: { type: Type.STRING } },
              antonyms: { type: Type.ARRAY, items: { type: Type.STRING } },
              examples: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    en: { type: Type.STRING },
                    urRoman: { type: Type.STRING, description: 'Example translation in easy Roman Urdu.' },
                  },
                },
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (error: unknown) {
      console.error('Dictionary lookup error:', error);
      const errMsg = error instanceof Error ? error.message : 'Dictionary lookup failed.';
      res.status(500).json({ error: errMsg });
    }
  });

  app.get('/api/download-html', (_req, res) => {
    const standalonePath = path.resolve(__dirname, 'zero-to-hero-academy.html');
    const distIndexPath = path.resolve(__dirname, 'dist', 'index.html');
    const target = fs.existsSync(standalonePath) ? standalonePath : distIndexPath;
    if (fs.existsSync(target)) {
      res.download(target, 'Zero-to-Hero-English-Academy.html');
    } else {
      res.status(404).send('Single HTML bundle not built yet.');
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = 3000;
  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Zero to Hero English Academy running at http://localhost:${PORT}`);
  });
}

startServer();
