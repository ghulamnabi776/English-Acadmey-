import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpenText,
  CheckCircle2,
  Headphones,
  Languages,
  Loader2,
  Mic,
  MicOff,
  PenLine,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { CEFR_LEVELS, CefrLevelId } from '../data/cefrLevels';
import {
  LISTENING_EXERCISES,
  READING_PASSAGES,
  SPEAKING_DRILLS,
  TRANSLATION_EXERCISES,
  WRITING_PROMPTS,
} from '../data/practiceAndExams';
import { MistakeEntry, SkillLog } from '../types/learning';
import {
  createSpeechRecognition,
  isSpeechRecognitionAvailable,
  speakText,
  SpeechRecognitionLike,
  stopSpeaking,
} from '../utils/speech';

interface SkillsLabViewProps {
  initialTab?: 'speaking' | 'listening' | 'reading' | 'writing' | 'translation';
  activeCefrLevel?: CefrLevelId;
  onRecordSkill: (
    log: Omit<SkillLog, 'id' | 'date'>,
    mistakes?: Omit<MistakeEntry, 'id' | 'createdAt' | 'resolvedCount' | 'resolved'>[]
  ) => void;
}

interface AiEvalResult {
  score: number;
  isCorrect: boolean;
  correctedText: string;
  feedbackEnglish: string;
  feedbackUrdu: string;
  mistakes?: Array<{
    question: string;
    userAnswer: string;
    correctAnswer: string;
    explanation: string;
    explanationUrdu: string;
  }>;
}

function filterByCefrWithFallback<T extends { cefrLevel: CefrLevelId }>(
  items: T[],
  levelFilter: 'all' | CefrLevelId
): T[] {
  if (levelFilter === 'all') return items;
  const exact = items.filter((i) => i.cefrLevel === levelFilter);
  if (exact.length > 0) return exact;
  const band: CefrLevelId[] =
    levelFilter === 'A1' || levelFilter === 'A2'
      ? ['A1', 'A2']
      : levelFilter === 'B1' || levelFilter === 'B2'
      ? ['B1', 'B2']
      : ['C1-C2', 'B2'];
  const bandMatches = items.filter((i) => band.includes(i.cefrLevel));
  return bandMatches.length > 0 ? bandMatches : items;
}

export const SkillsLabView: React.FC<SkillsLabViewProps> = ({
  initialTab,
  activeCefrLevel,
  onRecordSkill,
}) => {
  const [skillTab, setSkillTab] = useState<
    'speaking' | 'listening' | 'reading' | 'writing' | 'translation'
  >(initialTab || 'speaking');
  const [levelFilter, setLevelFilter] = useState<'all' | CefrLevelId>('all');

  useEffect(() => {
    if (initialTab) setSkillTab(initialTab);
  }, [initialTab]);

  const [drillIdx, setDrillIdx] = useState(0);
  const [spokenText, setSpokenText] = useState('');
  const [listeningMic, setListeningMic] = useState(false);
  const [micNote, setMicNote] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const [listenIdx, setListenIdx] = useState(0);
  const [showScript, setShowScript] = useState(false);
  const [listenAnswers, setListenAnswers] = useState<Record<string, string>>({});
  const [listenSubmitted, setListenSubmitted] = useState(false);

  const [readIdx, setReadIdx] = useState(0);
  const [readAnswers, setReadAnswers] = useState<Record<string, string>>({});
  const [readSubmitted, setReadSubmitted] = useState(false);

  const [writeIdx, setWriteIdx] = useState(0);
  const [writingDraft, setWritingDraft] = useState('');

  const [transIdx, setTransIdx] = useState(0);
  const [transInput, setTransInput] = useState('');

  const [evalLoading, setEvalLoading] = useState(false);
  const [evalError, setEvalError] = useState<string | null>(null);
  const [evalResult, setEvalResult] = useState<AiEvalResult | null>(null);

  const filteredDrills = filterByCefrWithFallback(SPEAKING_DRILLS, levelFilter);
  const filteredListen = filterByCefrWithFallback(LISTENING_EXERCISES, levelFilter);
  const filteredRead = filterByCefrWithFallback(READING_PASSAGES, levelFilter);
  const filteredWrite = filterByCefrWithFallback(WRITING_PROMPTS, levelFilter);
  const filteredTrans = filterByCefrWithFallback(TRANSLATION_EXERCISES, levelFilter);

  const activeDrill = filteredDrills[drillIdx % filteredDrills.length];
  const activeListen = filteredListen[listenIdx % filteredListen.length];
  const activeRead = filteredRead[readIdx % filteredRead.length];
  const activeWrite = filteredWrite[writeIdx % filteredWrite.length];
  const activeTrans = filteredTrans[transIdx % filteredTrans.length];

  const buildOfflineEval = (
    promptText: string,
    userAnswer: string,
    referenceAnswer: string | undefined
  ): AiEvalResult => {
    const cleanUser = userAnswer.trim().toLowerCase().replace(/[^\w\s]/g, '');
    const cleanRef = (referenceAnswer || '').trim().toLowerCase().replace(/[^\w\s]/g, '');
    if (cleanRef) {
      const refWords = cleanRef.split(/\s+/).filter(Boolean);
      const userWords = cleanUser.split(/\s+/).filter(Boolean);
      const matched = refWords.filter((w) => userWords.includes(w)).length;
      const ratio = refWords.length > 0 ? matched / refWords.length : 0;
      const score = Math.min(100, Math.max(25, Math.round(ratio * 100)));
      const isCorrect = score >= 75;
      return {
        score,
        isCorrect,
        correctedText: referenceAnswer || userAnswer,
        feedbackEnglish: isCorrect
          ? 'Great match! Your answer closely matches the target sentence.'
          : 'Offline check compared your words against the target answer.',
        feedbackUrdu: isCorrect
          ? 'Shabash! Aap ka jawab target English sentence se bohat qareeb aur durust hai.'
          : 'Aap ke jawab mein kuch alfaaz ya tense tabdeel hain. Upar diye gaye sahi jawab se mila kar dobara likhen.',
        mistakes: isCorrect
          ? []
          : [
              {
                question: promptText,
                userAnswer,
                correctAnswer: referenceAnswer || userAnswer,
                explanation: 'Compare word order and tense with the reference sentence.',
                explanationUrdu: 'Alfaaz ki tarteeb aur verb ki form sahi English jumle se milayen.',
              },
            ],
      };
    }

    const words = cleanUser.split(/\s+/).filter(Boolean);
    const score = words.length >= 12 ? 84 : words.length >= 6 ? 76 : 62;
    return {
      score,
      isCorrect: score >= 75,
      correctedText: userAnswer.trim(),
      feedbackEnglish: 'Offline check completed based on sentence length and structure.',
      feedbackUrdu:
        words.length >= 8
          ? 'Acha! Aap ne mukammal jumla likha. Spelling aur punctuation check kar len.'
          : 'Thoda aur lamba aur wazeh jumla likhne ki koshish karen.',
      mistakes: [],
    };
  };

  const runAiEvaluate = async (
    taskType: 'writing' | 'translation' | 'speaking',
    promptText: string,
    userAnswer: string,
    referenceAnswer: string | undefined,
    skillName: SkillLog['skill'],
    title: string
  ) => {
    setEvalLoading(true);
    setEvalError(null);
    setEvalResult(null);
    const isFileMode = typeof window !== 'undefined' && window.location.protocol === 'file:';

    const applyResult = (data: AiEvalResult) => {
      setEvalResult(data);
      const mistakesToLog =
        Array.isArray(data.mistakes) && data.mistakes.length > 0
          ? data.mistakes.map((m: NonNullable<AiEvalResult['mistakes']>[number]) => ({
              source: skillName === 'translation' ? ('translation' as const) : ('writing' as const),
              topicId: title,
              topicTitle: title,
              question: m.question || promptText,
              userAnswer: m.userAnswer || userAnswer,
              correctAnswer: m.correctAnswer || data.correctedText,
              explanation: m.explanation || data.feedbackEnglish,
              explanationUrdu: m.explanationUrdu || data.feedbackUrdu,
            }))
          : [];

      onRecordSkill(
        {
          skill: skillName,
          title,
          score: typeof data.score === 'number' ? data.score : 0,
        },
        mistakesToLog
      );
    };

    if (isFileMode) {
      applyResult(buildOfflineEval(promptText, userAnswer, referenceAnswer));
      setEvalLoading(false);
      return;
    }

    try {
      const res = await fetch('/api/tutor/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ taskType, promptText, userAnswer, referenceAnswer }),
      });
      const ctype = res.headers.get('content-type') || '';
      if (!ctype.includes('application/json')) {
        applyResult(buildOfflineEval(promptText, userAnswer, referenceAnswer));
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Evaluation failed.');
      applyResult(data as AiEvalResult);
    } catch {
      applyResult(buildOfflineEval(promptText, userAnswer, referenceAnswer));
    } finally {
      setEvalLoading(false);
    }
  };

  const handleToggleMic = () => {
    if (listeningMic) {
      recognitionRef.current?.stop();
      setListeningMic(false);
      return;
    }

    if (!isSpeechRecognitionAvailable()) {
      setMicNote(
        'Voice recognition is not supported in this browser. You can type what you practiced below for instant AI pronunciation & grammar scoring.'
      );
      return;
    }

    const rec = createSpeechRecognition();
    if (!rec) return;
    setMicNote(null);
    setListeningMic(true);
    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      setSpokenText(transcript);
      setListeningMic(false);
    };
    rec.onerror = (event) => {
      setMicNote(
        `Microphone status: ${event.error}. You can also type your spoken response below.`
      );
      setListeningMic(false);
    };
    rec.onend = () => {
      setListeningMic(false);
    };
    recognitionRef.current = rec;
    rec.start();
  };

  const computeLocalWordMatch = (target: string, spoken: string) => {
    const clean = (s: string) =>
      s
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, '')
        .split(/\s+/)
        .filter(Boolean);
    const tWords = clean(target);
    const sWords = clean(spoken);
    if (tWords.length === 0 || sWords.length === 0) return 0;
    const matched = tWords.filter((w) => sWords.includes(w)).length;
    return Math.round((matched / tWords.length) * 100);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-[#0B1F3A] dark:text-white">
          Active Skills Lab
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-0.5">
          Speaking, Pronunciation, Listening, Reading, Writing & Urdu → English Translation
        </p>
      </div>

      {/* Skill Selector Tabs */}
      <div className="flex flex-wrap items-center gap-1.5">
        {[
          { id: 'speaking', label: 'Speaking & Pronunciation', icon: Mic },
          { id: 'listening', label: 'Listening', icon: Headphones },
          { id: 'reading', label: 'Reading', icon: BookOpenText },
          { id: 'writing', label: 'Writing', icon: PenLine },
          { id: 'translation', label: 'Urdu → English', icon: Languages },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => {
                setSkillTab(t.id as typeof skillTab);
                setEvalResult(null);
                setEvalError(null);
                stopSpeaking();
              }}
              className={`px-3.5 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors min-h-[38px] ${
                skillTab === t.id
                  ? 'bg-[#0F294D] text-white dark:bg-white dark:text-[#0B1F3A]'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#102342] dark:text-slate-300 dark:hover:bg-[#173059]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* CEFR Level Filter Strip */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 mr-1">
          Level:
        </span>
        <button
          onClick={() => {
            setLevelFilter('all');
            setDrillIdx(0);
            setListenIdx(0);
            setReadIdx(0);
            setWriteIdx(0);
            setTransIdx(0);
          }}
          className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
            levelFilter === 'all'
              ? 'bg-[#0F294D] text-white dark:bg-[#FFB02E] dark:text-[#040C18]'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#102342] dark:text-slate-300'
          }`}
        >
          All Levels
        </button>
        {CEFR_LEVELS.map((lvl) => (
          <button
            key={lvl.id}
            onClick={() => {
              setLevelFilter(lvl.id);
              setDrillIdx(0);
              setListenIdx(0);
              setReadIdx(0);
              setWriteIdx(0);
              setTransIdx(0);
            }}
            className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
              levelFilter === lvl.id
                ? 'bg-[#0F294D] text-white dark:bg-sky-400 dark:text-[#061124]'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#102342] dark:text-slate-300'
            }`}
          >
            {lvl.id}
            {activeCefrLevel === lvl.id ? ' ★' : ''}
          </button>
        ))}
      </div>

      {/* 1. SPEAKING & PRONUNCIATION */}
      {skillTab === 'speaking' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-[#1E3A8A] dark:text-sky-300 font-semibold">
              {activeDrill.cefrLevel} · {activeDrill.level} · {activeDrill.category}
            </span>
            <div className="flex gap-1.5">
              {filteredDrills.map((d, i) => (
                <button
                  key={d.id}
                  onClick={() => {
                    setDrillIdx(i);
                    setSpokenText('');
                    setEvalResult(null);
                  }}
                  className={`px-3 py-1 rounded-full text-xs font-medium ${
                    i === drillIdx % filteredDrills.length
                      ? 'bg-[#0F294D] text-white dark:bg-sky-400 dark:text-[#061124] font-semibold'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#102342] dark:text-slate-300'
                  }`}
                >
                  Drill {i + 1}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white dark:bg-[#102342] border border-slate-200 dark:border-blue-200/15 rounded-2xl p-5 space-y-4 shadow-xs">
            <h2 className="text-lg font-semibold text-[#0B1F3A] dark:text-white">
              {activeDrill.title}
            </h2>
            <p className="text-xl font-bold text-[#1E3A8A] dark:text-sky-200 leading-snug">
              “{activeDrill.targetPhrase}”
            </p>
            <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
              {activeDrill.phoneticGuide}
            </p>
            <p className="text-sm sm:text-base text-slate-700 dark:text-slate-200">
              {activeDrill.urduMeaning}
            </p>

            <div className="bg-blue-50/70 dark:bg-[#0A1931] border border-blue-200 dark:border-blue-200/15 rounded-xl p-3 text-xs text-slate-700 dark:text-slate-300">
              <strong className="text-[#0F294D] dark:text-sky-300">Pronunciation Tip:</strong>{' '}
              {activeDrill.pronunciationTip}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                onClick={() => speakText(activeDrill.targetPhrase, { rate: 0.95 })}
                className="px-4 py-2 rounded-full bg-slate-100 hover:bg-slate-200 border border-slate-200 text-[#0B1F3A] dark:bg-[#162F57] dark:hover:bg-[#1E3D70] dark:border-blue-200/20 dark:text-white text-xs font-medium inline-flex items-center gap-1.5 min-h-[40px]"
              >
                <Volume2 className="w-4 h-4 text-[#1E3A8A] dark:text-sky-300" />
                <span>Listen Normal</span>
              </button>
              <button
                onClick={() => speakText(activeDrill.targetPhrase, { rate: 0.65 })}
                className="px-4 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-[#0B1F3A] dark:bg-[#13294B] dark:hover:bg-[#1C3866] dark:text-slate-200 text-xs font-medium min-h-[40px]"
              >
                Listen Slowly (0.65x)
              </button>
              <button
                onClick={handleToggleMic}
                className={`px-4 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 min-h-[40px] ${
                  listeningMic
                    ? 'bg-rose-600 text-white'
                    : 'bg-[#0F294D] hover:bg-[#163868] text-white dark:bg-sky-400 dark:hover:bg-sky-300 dark:text-[#061124]'
                }`}
              >
                {listeningMic ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                <span>{listeningMic ? 'Listening... Stop' : 'Speak into Mic'}</span>
              </button>
            </div>

            {micNote && <p className="text-xs text-[#1E3A8A] dark:text-sky-200">{micNote}</p>}

            <div className="space-y-2 pt-2">
              <label className="block text-xs text-slate-500 dark:text-slate-400">
                Your Spoken Transcript (auto-filled by mic or type to practice):
              </label>
              <textarea
                rows={2}
                value={spokenText}
                onChange={(e) => setSpokenText(e.target.value)}
                placeholder="Speak the sentence above or type your own spoken English sentence..."
                className="w-full bg-slate-50 dark:bg-[#08152B] border border-slate-300 dark:border-blue-300/20 rounded-xl p-3 text-sm text-[#0B1F3A] dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#0F294D] dark:focus:border-sky-400"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                {spokenText.trim() && (
                  <span className="text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                    Phrase Word Match:{' '}
                    <strong className="text-[#1E3A8A] dark:text-sky-300">
                      {computeLocalWordMatch(activeDrill.targetPhrase, spokenText)}%
                    </strong>
                  </span>
                )}
                <div className="flex gap-2 ml-auto">
                  <button
                    disabled={!spokenText.trim()}
                    onClick={() => {
                      const matchScore = computeLocalWordMatch(
                        activeDrill.targetPhrase,
                        spokenText
                      );
                      onRecordSkill({
                        skill: 'pronunciation',
                        title: activeDrill.title,
                        score: matchScore,
                      });
                      setEvalResult({
                        score: matchScore,
                        isCorrect: matchScore >= 75,
                        correctedText: activeDrill.targetPhrase,
                        feedbackEnglish:
                          matchScore >= 75
                            ? 'Clear match! Great pronunciation rhythm.'
                            : 'Some words differed from the target phrase. Listen slowly and try again.',
                        feedbackUrdu:
                          matchScore >= 75
                            ? 'Bahut khoob! Aap ke alfaaz ki adaigi bilkul sahi rahi.'
                            : 'Kuch alfaaz target se mukhtalif thay, aahista sun kar dobara bolen.',
                      });
                    }}
                    className="px-4 py-2 rounded-full bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-[#0B1F3A] dark:bg-[#162F57] dark:hover:bg-[#1E3D70] dark:text-white text-xs font-medium min-h-[38px]"
                  >
                    Quick Score
                  </button>
                  <button
                    disabled={!spokenText.trim() || evalLoading}
                    onClick={() =>
                      runAiEvaluate(
                        'speaking',
                        `Target speaking phrase: "${activeDrill.targetPhrase}"`,
                        spokenText,
                        activeDrill.targetPhrase,
                        'speaking',
                        activeDrill.title
                      )
                    }
                    className="px-4 py-2 rounded-full bg-[#0F294D] hover:bg-[#163868] disabled:opacity-40 text-white dark:bg-sky-400 dark:hover:bg-sky-300 dark:text-[#061124] text-xs font-semibold inline-flex items-center gap-1.5 min-h-[38px]"
                  >
                    {evalLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    <span>AI Speaking Coach</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. LISTENING */}
      {skillTab === 'listening' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs font-semibold text-[#1E3A8A] dark:text-sky-300">
                {activeListen.cefrLevel} · {activeListen.level} Listening
              </span>
              <h2 className="text-lg font-semibold text-[#0B1F3A] dark:text-white">
                {activeListen.title}
              </h2>
              <p className="text-sm text-[#1E3A8A] dark:text-sky-200">{activeListen.titleUrdu}</p>
            </div>
            <div className="flex gap-1.5">
              {filteredListen.map((l, i) => (
                <button
                  key={l.id}
                  onClick={() => {
                    setListenIdx(i);
                    setListenAnswers({});
                    setListenSubmitted(false);
                    setShowScript(false);
                    stopSpeaking();
                  }}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium ${
                    i === listenIdx % filteredListen.length
                      ? 'bg-[#0F294D] text-white dark:bg-sky-400 dark:text-[#061124] font-semibold'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#102342] dark:text-slate-300'
                  }`}
                >
                  Track {i + 1}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white dark:bg-[#102342] border border-slate-200 dark:border-blue-200/15 rounded-2xl p-5 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                onClick={() => speakText(activeListen.audioScript, { rate: 0.92 })}
                className="px-4 py-2.5 rounded-full bg-[#0F294D] hover:bg-[#163868] text-white dark:bg-sky-400 dark:hover:bg-sky-300 dark:text-[#061124] text-xs font-semibold inline-flex items-center gap-1.5 min-h-[40px]"
              >
                <Volume2 className="w-4 h-4" />
                <span>Play Audio Track</span>
              </button>
              <button
                onClick={() => speakText(activeListen.audioScript, { rate: 0.72 })}
                className="px-4 py-2.5 rounded-full bg-slate-100 hover:bg-slate-200 text-[#0B1F3A] dark:bg-[#162F57] dark:hover:bg-[#1E3D70] dark:text-white text-xs font-medium min-h-[40px]"
              >
                Play Slowly (0.7x)
              </button>
              <button
                onClick={stopSpeaking}
                className="px-4 py-2.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-[#13294B] dark:hover:bg-[#1C3866] dark:text-slate-300 text-xs min-h-[40px]"
              >
                Stop
              </button>
              <button
                onClick={() => setShowScript((s) => !s)}
                className="ml-auto text-xs font-semibold text-[#1E3A8A] hover:text-[#0B1F3A] dark:text-sky-300 dark:hover:text-sky-200"
              >
                {showScript ? 'Hide Transcript' : 'Show Transcript'}
              </button>
            </div>

            {showScript && (
              <p className="text-sm text-[#0B1F3A] dark:text-slate-200 bg-slate-50 dark:bg-[#0A1931] border border-slate-200 dark:border-blue-200/15 rounded-xl p-4 leading-relaxed">
                {activeListen.audioScript}
              </p>
            )}
          </div>

          <div className="space-y-4">
            {activeListen.questions.map((q, idx) => {
              const sel = listenAnswers[q.id];
              return (
                <div
                  key={q.id}
                  className="bg-white dark:bg-[#102342] border border-slate-200 dark:border-blue-200/15 rounded-2xl p-4 space-y-3 shadow-xs"
                >
                  <p className="text-sm font-medium text-[#0B1F3A] dark:text-white">
                    {idx + 1}. {q.question}
                  </p>
                  <div className="grid sm:grid-cols-2 gap-2">
                    {q.options.map((opt) => (
                      <button
                        key={opt}
                        disabled={listenSubmitted}
                        onClick={() => setListenAnswers((p) => ({ ...p, [q.id]: opt }))}
                        className={`text-left px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm min-h-[40px] ${
                          listenSubmitted && opt === q.correctAnswer
                            ? 'bg-emerald-50 border-emerald-400 text-emerald-900 dark:bg-emerald-500/20 dark:border-emerald-400/50 dark:text-emerald-100'
                            : listenSubmitted && sel === opt
                            ? 'bg-rose-50 border-rose-400 text-rose-900 dark:bg-rose-500/20 dark:border-rose-400/50 dark:text-rose-100'
                            : sel === opt
                            ? 'bg-[#0F294D] border-[#0F294D] text-white dark:bg-sky-400/25 dark:border-sky-400 dark:text-white'
                            : 'bg-slate-50 border-slate-200 text-[#0B1F3A] hover:bg-blue-50/70 dark:bg-[#0A1931] dark:border-blue-200/15 dark:text-slate-200 dark:hover:bg-[#162F57]'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                  {listenSubmitted && (
                    <div className="text-xs text-slate-600 dark:text-slate-300 space-y-0.5 pt-1">
                      <p>{q.explanation}</p>
                      <p className="text-[#1E3A8A] dark:text-sky-200">{q.explanationUrdu}</p>
                    </div>
                  )}
                </div>
              );
            })}

            {!listenSubmitted && (
              <button
                disabled={Object.keys(listenAnswers).length < activeListen.questions.length}
                onClick={() => {
                  let correct = 0;
                  const mistakes: Omit<
                    MistakeEntry,
                    'id' | 'createdAt' | 'resolvedCount' | 'resolved'
                  >[] = [];
                  for (const q of activeListen.questions) {
                    if (listenAnswers[q.id] === q.correctAnswer) {
                      correct += 1;
                    } else {
                      mistakes.push({
                        source: 'listening',
                        topicId: activeListen.id,
                        topicTitle: `Listening: ${activeListen.title}`,
                        question: q.question,
                        userAnswer: listenAnswers[q.id] || '',
                        correctAnswer: q.correctAnswer,
                        explanation: q.explanation,
                        explanationUrdu: q.explanationUrdu,
                      });
                    }
                  }
                  const pct = Math.round((correct / activeListen.questions.length) * 100);
                  onRecordSkill(
                    { skill: 'listening', title: activeListen.title, score: pct },
                    mistakes
                  );
                  setListenSubmitted(true);
                }}
                className="px-5 py-2.5 rounded-full bg-[#0F294D] hover:bg-[#163868] disabled:opacity-40 text-white dark:bg-sky-400 dark:hover:bg-sky-300 dark:text-[#061124] text-xs font-semibold min-h-[42px]"
              >
                Submit Listening Answers
              </button>
            )}
          </div>
        </div>
      )}

      {/* 3. READING COMPREHENSION */}
      {skillTab === 'reading' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs font-semibold text-[#1E3A8A] dark:text-sky-300">
                {activeRead.cefrLevel} · {activeRead.level} Reading
              </span>
              <h2 className="text-lg font-semibold text-[#0B1F3A] dark:text-white">
                {activeRead.title}
              </h2>
              <p className="text-sm text-[#1E3A8A] dark:text-sky-200">{activeRead.titleUrdu}</p>
            </div>
            <div className="flex gap-1.5">
              {filteredRead.map((r, i) => (
                <button
                  key={r.id}
                  onClick={() => {
                    setReadIdx(i);
                    setReadAnswers({});
                    setReadSubmitted(false);
                  }}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium ${
                    i === readIdx % filteredRead.length
                      ? 'bg-[#0F294D] text-white dark:bg-sky-400 dark:text-[#061124] font-semibold'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#102342] dark:text-slate-300'
                  }`}
                >
                  Passage {i + 1}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white dark:bg-[#102342] border border-slate-200 dark:border-blue-200/15 rounded-2xl p-5 space-y-4 shadow-xs">
            <div className="flex justify-between items-center">
              <span className="text-xs text-slate-500 dark:text-slate-400">Read carefully</span>
              <button
                onClick={() => speakText(activeRead.passage, { rate: 0.92 })}
                className="text-xs font-semibold text-[#1E3A8A] hover:text-[#0B1F3A] dark:text-sky-300 dark:hover:text-sky-200 inline-flex items-center gap-1"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>Read Aloud</span>
              </button>
            </div>
            <p className="text-sm sm:text-base text-[#0B1F3A] dark:text-slate-100 leading-relaxed">
              {activeRead.passage}
            </p>
            <div className="border-t border-slate-200 dark:border-blue-200/15 pt-3 flex flex-wrap gap-4 text-xs">
              {activeRead.urduGlossary.map((g) => (
                <span key={g.word} className="text-slate-600 dark:text-slate-300">
                  <strong className="text-[#0B1F3A] dark:text-white">{g.word}:</strong>{' '}
                  <span className="text-[#1E3A8A] dark:text-sky-200 font-medium">{g.urdu}</span>
                </span>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            {activeRead.questions.map((q, idx) => {
              const sel = readAnswers[q.id];
              return (
                <div
                  key={q.id}
                  className="bg-white dark:bg-[#102342] border border-slate-200 dark:border-blue-200/15 rounded-2xl p-4 space-y-3 shadow-xs"
                >
                  <p className="text-sm font-medium text-[#0B1F3A] dark:text-white">
                    {idx + 1}. {q.question}
                  </p>
                  <div className="grid sm:grid-cols-2 gap-2">
                    {q.options.map((opt) => (
                      <button
                        key={opt}
                        disabled={readSubmitted}
                        onClick={() => setReadAnswers((p) => ({ ...p, [q.id]: opt }))}
                        className={`text-left px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm min-h-[40px] ${
                          readSubmitted && opt === q.correctAnswer
                            ? 'bg-emerald-50 border-emerald-400 text-emerald-900 dark:bg-emerald-500/20 dark:border-emerald-400/50 dark:text-emerald-100'
                            : readSubmitted && sel === opt
                            ? 'bg-rose-50 border-rose-400 text-rose-900 dark:bg-rose-500/20 dark:border-rose-400/50 dark:text-rose-100'
                            : sel === opt
                            ? 'bg-[#0F294D] border-[#0F294D] text-white dark:bg-sky-400/25 dark:border-sky-400 dark:text-white'
                            : 'bg-slate-50 border-slate-200 text-[#0B1F3A] hover:bg-blue-50/70 dark:bg-[#0A1931] dark:border-blue-200/15 dark:text-slate-200 dark:hover:bg-[#162F57]'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                  {readSubmitted && (
                    <div className="text-xs text-slate-600 dark:text-slate-300 space-y-0.5 pt-1">
                      <p>{q.explanation}</p>
                      <p className="text-[#1E3A8A] dark:text-sky-200">{q.explanationUrdu}</p>
                    </div>
                  )}
                </div>
              );
            })}

            {!readSubmitted && (
              <button
                disabled={Object.keys(readAnswers).length < activeRead.questions.length}
                onClick={() => {
                  let correct = 0;
                  const mistakes: Omit<
                    MistakeEntry,
                    'id' | 'createdAt' | 'resolvedCount' | 'resolved'
                  >[] = [];
                  for (const q of activeRead.questions) {
                    if (readAnswers[q.id] === q.correctAnswer) correct += 1;
                    else
                      mistakes.push({
                        source: 'reading',
                        topicId: activeRead.id,
                        topicTitle: `Reading: ${activeRead.title}`,
                        question: q.question,
                        userAnswer: readAnswers[q.id] || '',
                        correctAnswer: q.correctAnswer,
                        explanation: q.explanation,
                        explanationUrdu: q.explanationUrdu,
                      });
                  }
                  const pct = Math.round((correct / activeRead.questions.length) * 100);
                  onRecordSkill({ skill: 'reading', title: activeRead.title, score: pct }, mistakes);
                  setReadSubmitted(true);
                }}
                className="px-5 py-2.5 rounded-full bg-[#0F294D] hover:bg-[#163868] disabled:opacity-40 text-white dark:bg-sky-400 dark:hover:bg-sky-300 dark:text-[#061124] text-xs font-semibold min-h-[42px]"
              >
                Submit Reading Answers
              </button>
            )}
          </div>
        </div>
      )}

      {/* 4. WRITING PRACTICE */}
      {skillTab === 'writing' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs font-semibold text-[#1E3A8A] dark:text-sky-300">
                {activeWrite.cefrLevel} · {activeWrite.level} Writing
              </span>
              <h2 className="text-lg font-semibold text-[#0B1F3A] dark:text-white">
                {activeWrite.title}
              </h2>
            </div>
            <div className="flex gap-1.5">
              {filteredWrite.map((w, i) => (
                <button
                  key={w.id}
                  onClick={() => {
                    setWriteIdx(i);
                    setWritingDraft('');
                    setEvalResult(null);
                  }}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium ${
                    i === writeIdx % filteredWrite.length
                      ? 'bg-[#0F294D] text-white dark:bg-sky-400 dark:text-[#061124] font-semibold'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#102342] dark:text-slate-300'
                  }`}
                >
                  Prompt {i + 1}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white dark:bg-[#102342] border border-slate-200 dark:border-blue-200/15 rounded-2xl p-5 space-y-3 shadow-xs">
            <p className="text-sm font-medium text-[#0B1F3A] dark:text-white">
              {activeWrite.prompt}
            </p>
            <p className="text-sm text-[#1E3A8A] dark:text-sky-200">
              {activeWrite.urduInstruction}
            </p>
            <div className="flex flex-wrap gap-3 text-xs text-slate-500 dark:text-slate-400">
              {activeWrite.tips.map((t, i) => (
                <span key={i}>• {t}</span>
              ))}
            </div>

            <textarea
              rows={5}
              value={writingDraft}
              onChange={(e) => setWritingDraft(e.target.value)}
              placeholder={`Write at least ${activeWrite.minWords} words here...`}
              className="w-full bg-slate-50 dark:bg-[#08152B] border border-slate-300 dark:border-blue-300/20 rounded-xl p-4 text-sm text-[#0B1F3A] dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#0F294D] dark:focus:border-sky-400"
            />

            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                Word count:{' '}
                {writingDraft.trim() ? writingDraft.trim().split(/\s+/).length : 0} /{' '}
                {activeWrite.minWords} min
              </span>
              <button
                disabled={!writingDraft.trim() || evalLoading}
                onClick={() =>
                  runAiEvaluate(
                    'writing',
                    activeWrite.prompt,
                    writingDraft,
                    undefined,
                    'writing',
                    activeWrite.title
                  )
                }
                className="px-5 py-2.5 rounded-full bg-[#0F294D] hover:bg-[#163868] disabled:opacity-40 text-white dark:bg-sky-400 dark:hover:bg-sky-300 dark:text-[#061124] text-xs font-semibold inline-flex items-center gap-1.5 min-h-[40px]"
              >
                {evalLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
                <span>Evaluate & Correct Writing</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. URDU -> ENGLISH TRANSLATION */}
      {skillTab === 'translation' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs font-semibold text-[#1E3A8A] dark:text-sky-300">
                {activeTrans.cefrLevel} · {activeTrans.level} · {activeTrans.topicTitle}
              </span>
              <h2 className="text-lg font-semibold text-[#0B1F3A] dark:text-white">
                Urdu → English Translation
              </h2>
            </div>
            <div className="flex gap-1.5">
              {filteredTrans.map((tr, i) => (
                <button
                  key={tr.id}
                  onClick={() => {
                    setTransIdx(i);
                    setTransInput('');
                    setEvalResult(null);
                  }}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium ${
                    i === transIdx % filteredTrans.length
                      ? 'bg-[#0F294D] text-white dark:bg-sky-400 dark:text-[#061124] font-semibold'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#102342] dark:text-slate-300'
                  }`}
                >
                  #{i + 1}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white dark:bg-[#102342] border border-slate-200 dark:border-blue-200/15 rounded-2xl p-5 space-y-4 shadow-xs">
            <p className="text-lg sm:text-xl font-medium text-[#0B1F3A] dark:text-sky-100 leading-relaxed">
              {activeTrans.romanUrdu}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              <strong className="text-[#1E3A8A] dark:text-sky-300">Hint:</strong>{' '}
              {activeTrans.keyVocabHint}
            </p>

            <textarea
              rows={2}
              value={transInput}
              onChange={(e) => setTransInput(e.target.value)}
              placeholder="Translate this Urdu sentence into natural English..."
              className="w-full bg-slate-50 dark:bg-[#08152B] border border-slate-300 dark:border-blue-300/20 rounded-xl p-3.5 text-sm text-[#0B1F3A] dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#0F294D] dark:focus:border-sky-400"
            />

            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                disabled={!transInput.trim()}
                onClick={() => {
                  const score = computeLocalWordMatch(activeTrans.referenceEnglish, transInput);
                  onRecordSkill(
                    {
                      skill: 'translation',
                      title: activeTrans.topicTitle,
                      score,
                    },
                    score < 70
                      ? [
                          {
                            source: 'translation',
                            topicId: activeTrans.id,
                            topicTitle: `Translation: ${activeTrans.topicTitle}`,
                            question: activeTrans.urduSentence,
                            userAnswer: transInput,
                            correctAnswer: activeTrans.referenceEnglish,
                            explanation: `Model translation: "${activeTrans.referenceEnglish}"`,
                            explanationUrdu: activeTrans.urduSentence,
                          },
                        ]
                      : []
                  );
                  setEvalResult({
                    score,
                    isCorrect: score >= 70,
                    correctedText: activeTrans.referenceEnglish,
                    feedbackEnglish: `Model translation: "${activeTrans.referenceEnglish}"`,
                    feedbackUrdu:
                      'Oopar diya gaya model jumla dekh kar apne tense aur alfaaz ka muwazna karen.',
                  });
                }}
                className="px-4 py-2 rounded-full bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-[#0B1F3A] dark:bg-[#162F57] dark:hover:bg-[#1E3D70] dark:text-white text-xs font-medium min-h-[38px]"
              >
                Check Against Model
              </button>

              <button
                disabled={!transInput.trim() || evalLoading}
                onClick={() =>
                  runAiEvaluate(
                    'translation',
                    `Translate from Urdu to English: "${activeTrans.urduSentence}"`,
                    transInput,
                    activeTrans.referenceEnglish,
                    'translation',
                    activeTrans.topicTitle
                  )
                }
                className="px-4 py-2 rounded-full bg-[#0F294D] hover:bg-[#163868] disabled:opacity-40 text-white dark:bg-sky-400 dark:hover:bg-sky-300 dark:text-[#061124] text-xs font-semibold inline-flex items-center gap-1.5 min-h-[38px]"
              >
                {evalLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>AI Check Translation</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Shared Evaluation Feedback Panel */}
      {evalError && (
        <div className="rounded-xl bg-rose-50 border border-rose-300 text-rose-800 dark:bg-rose-500/15 dark:border-rose-400/30 dark:text-rose-200 p-3.5 text-xs">
          {evalError}
        </div>
      )}

      {evalResult && (
        <div className="bg-white dark:bg-[#102342] border border-slate-200 dark:border-blue-200/15 rounded-2xl p-5 space-y-3 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2
                className={`w-5 h-5 ${
                  evalResult.isCorrect
                    ? 'text-emerald-600 dark:text-emerald-300'
                    : 'text-[#1E3A8A] dark:text-sky-300'
                }`}
              />
              <span className="text-sm font-semibold text-[#0B1F3A] dark:text-white">
                Evaluation Result
              </span>
            </div>
            <span className="text-lg font-bold text-[#1E3A8A] dark:text-sky-300 tabular-nums">
              {evalResult.score} / 100
            </span>
          </div>

          <div className="bg-slate-50 dark:bg-[#0A1931] border border-slate-200 dark:border-blue-200/15 rounded-xl p-3.5 space-y-1">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Corrected / Natural English:
            </p>
            <p className="text-sm font-medium text-emerald-700 dark:text-emerald-300">
              {evalResult.correctedText}
            </p>
          </div>

          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200">
            {evalResult.feedbackEnglish}
          </p>
          <p className="text-sm text-[#1E3A8A] dark:text-sky-200">{evalResult.feedbackUrdu}</p>
        </div>
      )}
    </div>
  );
};
