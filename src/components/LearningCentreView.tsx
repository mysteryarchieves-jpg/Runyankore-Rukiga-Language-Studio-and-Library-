import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  Check,
  ChevronRight,
  HelpCircle,
  Mic,
  Music,
  Play,
  RefreshCw,
  RotateCcw,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import type {
  CulturalItem,
  DictionaryEntry,
  LearningProgress,
  PhraseEntry,
  PronunciationGrammarData,
} from '../types';
import {
  awardLearningXp,
  generateMatchingPairs,
  generateQuizQuestions,
  getDailyVocabulary,
  getRunyankoreRiddlesForPractice,
  getRunyankoreSongsForPractice,
  getSentenceDrill,
  getWordOfTheDay,
} from '../engines/learning';
import { analyzeRunyankorePronunciation } from '../engines/pronunciation';
import {
  EditorialDivider,
  MetaLine,
  SectionHeader,
  SynthesizedAudioButton,
} from './SharedUI';

type LearningMode =
  | 'overview'
  | 'daily'
  | 'pronounce'
  | 'quiz'
  | 'match'
  | 'sentence'
  | 'spelling'
  | 'riddles'
  | 'songs';

interface LearningCentreViewProps {
  dictionary: DictionaryEntry[];
  phrasebank: PhraseEntry[];
  culturalLibrary: CulturalItem[];
  pronunciationGrammar: PronunciationGrammarData;
  progress: LearningProgress;
  dailyWordGoal: number;
  speechRate: number;
  ttsVoiceURI: string;
  onUpdateProgress: (next: LearningProgress) => void;
  onOpenDictionaryEntry: (id: string) => void;
  onOpenCulturalItem: (id: string) => void;
  onNotify: (text: string, tone?: 'success' | 'warning' | 'info') => void;
}

export function LearningCentreView({
  dictionary,
  phrasebank,
  culturalLibrary,
  progress,
  dailyWordGoal,
  speechRate,
  ttsVoiceURI,
  onUpdateProgress,
  onOpenDictionaryEntry,
  onOpenCulturalItem,
  onNotify,
}: LearningCentreViewProps) {
  const [mode, setMode] = useState<LearningMode>('overview');

  const wordOfDay = useMemo(() => getWordOfTheDay(dictionary), [dictionary]);
  const dailyVocab = useMemo(
    () => getDailyVocabulary(dictionary, Math.max(5, Math.min(dailyWordGoal, 15))),
    [dictionary, dailyWordGoal],
  );
  const rkRiddles = useMemo(
    () => getRunyankoreRiddlesForPractice(culturalLibrary),
    [culturalLibrary],
  );
  const rkSongs = useMemo(
    () => getRunyankoreSongsForPractice(culturalLibrary),
    [culturalLibrary],
  );

  // Quiz state
  const [quizSeed, setQuizSeed] = useState(0);
  const quizQuestions = useMemo(
    () => generateQuizQuestions(dictionary, 5, quizSeed),
    [dictionary, quizSeed],
  );
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizSelected, setQuizSelected] = useState<string | null>(null);
  const [quizScore, setQuizScore] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);

  // Matching state
  const [matchSeed, setMatchSeed] = useState(0);
  const matchPairs = useMemo(
    () => generateMatchingPairs(dictionary, 5, matchSeed),
    [dictionary, matchSeed],
  );
  const shuffledEnglish = useMemo(() => {
    const arr = [...matchPairs];
    for (let i = arr.length - 1; i > 0; i -= 1) {
      const j = (i * 7 + matchSeed + 3) % (i + 1);
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }, [matchPairs, matchSeed]);
  const [selectedLeftId, setSelectedLeftId] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [matchMistakes, setMatchMistakes] = useState(0);

  // Sentence builder state
  const [sentenceSeed, setSentenceSeed] = useState(0);
  const sentenceDrill = useMemo(
    () => getSentenceDrill(phrasebank, sentenceSeed),
    [phrasebank, sentenceSeed],
  );
  const [pickedIndices, setPickedIndices] = useState<number[]>([]);
  const [sentenceChecked, setSentenceChecked] = useState<'idle' | 'correct' | 'wrong'>('idle');

  // Spelling state
  const [spellingIndex, setSpellingIndex] = useState(0);
  const [spellingInput, setSpellingInput] = useState('');
  const [spellingResult, setSpellingResult] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const spellingTarget = dailyVocab[spellingIndex % Math.max(1, dailyVocab.length)] ?? null;

  // Riddles practice state
  const [riddleIdx, setRiddleIdx] = useState(0);
  const [showRiddleAnswer, setShowRiddleAnswer] = useState(false);
  const activeRiddle = rkRiddles[riddleIdx % Math.max(1, rkRiddles.length)] ?? null;

  // Songs practice state
  const [songIdx, setSongIdx] = useState(0);
  const [showSongTranslation, setShowSongTranslation] = useState(false);
  const activeSong = rkSongs[songIdx % Math.max(1, rkSongs.length)] ?? null;

  // Pronunciation practice recording state
  const [pronounceIdx, setPronounceIdx] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [recError, setRecError] = useState<string | null>(null);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const pronounceTarget = dailyVocab[pronounceIdx % Math.max(1, dailyVocab.length)] ?? null;
  const pronounceAnalysis = useMemo(
    () => (pronounceTarget ? analyzeRunyankorePronunciation(pronounceTarget.headword) : null),
    [pronounceTarget],
  );

  useEffect(() => {
    return () => {
      if (recordedUrl) URL.revokeObjectURL(recordedUrl);
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, [recordedUrl]);

  const accuracyPct =
    progress.totalAnswers > 0
      ? Math.round((progress.correctAnswers / progress.totalAnswers) * 100)
      : null;

  const markWordStudied = (entry: DictionaryEntry) => {
    if (progress.wordsStudiedIds.includes(entry.id)) {
      onNotify(`"${entry.headword}" is already marked studied.`, 'info');
      return;
    }
    const next = awardLearningXp(progress, 10, { studiedWordId: entry.id });
    onUpdateProgress(next);
    onNotify(`Marked "${entry.headword}" studied (+10 XP).`, 'success');
  };

  const handleStartRecording = async () => {
    setRecError(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setRecError('Local microphone recording is unavailable in this browser context.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        if (recordedUrl) URL.revokeObjectURL(recordedUrl);
        setRecordedUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        setIsRecording(false);
        if (pronounceTarget) {
          onUpdateProgress(
            awardLearningXp(progress, 8, { studiedWordId: pronounceTarget.id }),
          );
          onNotify('Practice clip captured locally for comparison.', 'success');
        }
      };
      recorder.start();
      setIsRecording(true);
    } catch {
      setRecError('Microphone permission denied or no input device found.');
      setIsRecording(false);
    }
  };

  const handleStopRecording = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
  };

  const handleQuizPick = (option: string) => {
    if (quizSelected !== null) return;
    const current = quizQuestions[quizIndex];
    if (!current) return;
    const isCorrect = option === current.correctAnswer;
    setQuizSelected(option);
    if (isCorrect) setQuizScore((s) => s + 1);
    onUpdateProgress(
      awardLearningXp(progress, isCorrect ? 15 : 3, {
        correct: isCorrect,
        studiedWordId: isCorrect ? current.entryId : undefined,
      }),
    );
  };

  const handleQuizNext = () => {
    if (quizIndex + 1 >= quizQuestions.length) {
      setQuizFinished(true);
      onUpdateProgress(awardLearningXp(progress, 25, { quizCompleted: true }));
    } else {
      setQuizIndex((i) => i + 1);
      setQuizSelected(null);
    }
  };

  const resetQuiz = () => {
    setQuizSeed((s) => s + 1);
    setQuizIndex(0);
    setQuizSelected(null);
    setQuizScore(0);
    setQuizFinished(false);
  };

  const handleMatchRight = (rightId: string) => {
    if (!selectedLeftId || matchedIds.includes(rightId)) return;
    if (selectedLeftId === rightId) {
      const nextMatched = [...matchedIds, rightId];
      setMatchedIds(nextMatched);
      setSelectedLeftId(null);
      onUpdateProgress(awardLearningXp(progress, 10, { correct: true }));
      if (nextMatched.length === matchPairs.length) {
        onNotify('All pairs matched (+20 XP bonus).', 'success');
        onUpdateProgress(awardLearningXp(progress, 20, { quizCompleted: true }));
      }
    } else {
      setMatchMistakes((m) => m + 1);
      onUpdateProgress(awardLearningXp(progress, 0, { correct: false }));
      setSelectedLeftId(null);
    }
  };

  const resetMatch = () => {
    setMatchSeed((s) => s + 1);
    setSelectedLeftId(null);
    setMatchedIds([]);
    setMatchMistakes(0);
  };

  const handleCheckSentence = () => {
    if (!sentenceDrill) return;
    const built = pickedIndices.map((idx) => sentenceDrill.scrambledTokens[idx]).join(' ');
    const target = sentenceDrill.correctTokens.join(' ');
    const ok = built.toLowerCase() === target.toLowerCase();
    setSentenceChecked(ok ? 'correct' : 'wrong');
    onUpdateProgress(awardLearningXp(progress, ok ? 15 : 2, { correct: ok }));
    if (ok) onNotify('Exact phrase match (+15 XP).', 'success');
  };

  const handleCheckSpelling = (e: React.FormEvent) => {
    e.preventDefault();
    if (!spellingTarget) return;
    const normalizedInput = spellingInput.trim().toLowerCase();
    const normalizedTarget = spellingTarget.headword.trim().toLowerCase();
    const ok = normalizedInput === normalizedTarget;
    setSpellingResult(ok ? 'correct' : 'wrong');
    onUpdateProgress(
      awardLearningXp(progress, ok ? 15 : 2, {
        correct: ok,
        studiedWordId: ok ? spellingTarget.id : undefined,
      }),
    );
  };

  const handleSolveRiddle = () => {
    if (!activeRiddle) return;
    setShowRiddleAnswer(true);
    if (!progress.riddlesSolvedIds.includes(activeRiddle.id)) {
      onUpdateProgress(awardLearningXp(progress, 12, { solvedRiddleId: activeRiddle.id }));
      onNotify('Riddle explored (+12 XP).', 'success');
    }
  };

  const handleExploreSong = () => {
    if (!activeSong) return;
    setShowSongTranslation(true);
    if (!progress.songsExploredIds.includes(activeSong.id)) {
      onUpdateProgress(awardLearningXp(progress, 12, { songId: activeSong.id }));
      onNotify('Song added to your studied count (+12 XP).', 'success');
    }
  };

  const modes: Array<{ id: LearningMode; label: string; desc: string; count?: string }> = [
    {
      id: 'daily',
      label: 'Daily vocabulary',
      desc: 'Focused word list drawn from the UNESCO & manual lexicon',
      count: `${dailyVocab.length} words`,
    },
    {
      id: 'pronounce',
      label: 'Pronunciation drill',
      desc: 'Syllable breakdown with local microphone comparison',
      count: 'Offline mic',
    },
    {
      id: 'quiz',
      label: 'Meaning quiz',
      desc: 'Multiple-choice recall strictly from Runyankore–Rukiga entries',
      count: '5 questions',
    },
    {
      id: 'match',
      label: 'Word matching',
      desc: 'Pair Runyankore–Rukiga headwords with English definitions',
      count: '5 pairs',
    },
    {
      id: 'sentence',
      label: 'Sentence builder',
      desc: 'Reconstruct real phrasebank and dictionary example sentences',
      count: `${phrasebank.length} phrases`,
    },
    {
      id: 'spelling',
      label: 'Spelling challenge',
      desc: 'Type exact orthography including double vowels and prefixes',
      count: 'Orthography',
    },
    {
      id: 'riddles',
      label: 'Ebishakuzo practice',
      desc: 'Traditional Runyankore–Rukiga riddles (Appendix A only)',
      count: `${rkRiddles.length} riddles`,
    },
    {
      id: 'songs',
      label: 'Children’s songs',
      desc: 'Runyankore–Rukiga rhymes and verses (Appendix D only)',
      count: `${rkSongs.length} songs`,
    },
  ];

  return (
    <div className="space-y-8">
      <SectionHeader
        eyebrow="Runyankore–Rukiga Only"
        title="Learning & Practice Centre"
        subtitle="Offline study drills built strictly from extracted Runyankore–Rukiga dictionary entries, phrase examples, riddles, and songs. Runyarwanda–Rufumbira and Luganda items are excluded."
        action={
          mode !== 'overview' ? (
            <button
              type="button"
              onClick={() => setMode('overview')}
              className="inline-flex min-h-[44px] items-center gap-1.5 border border-border-light px-3.5 text-sm font-medium text-ink-light transition hover:bg-surface-muted-light dark:border-border-dark dark:text-ink-dark dark:hover:bg-surface-muted-dark"
            >
              All activities
            </button>
          ) : undefined
        }
      />

      {/* Local Progress Summary Strip */}
      <div className="grid grid-cols-2 gap-px border border-border-light bg-border-light sm:grid-cols-4 dark:border-border-dark dark:bg-border-dark">
        <div className="bg-surface-light p-4 dark:bg-surface-dark">
          <div className="text-xs uppercase tracking-[0.12em] text-ink-muted-light dark:text-ink-muted-dark">
            Experience
          </div>
          <div className="font-mono-tech tabular-nums mt-1 text-2xl font-semibold text-forest dark:text-forest-bright">
            {progress.xp}
          </div>
          <div className="text-xs text-ink-muted-light dark:text-ink-muted-dark">Local XP</div>
        </div>
        <div className="bg-surface-light p-4 dark:bg-surface-dark">
          <div className="text-xs uppercase tracking-[0.12em] text-ink-muted-light dark:text-ink-muted-dark">
            Streak
          </div>
          <div className="font-mono-tech tabular-nums mt-1 text-2xl font-semibold text-ink-light dark:text-ink-dark">
            {progress.streakDays}d
          </div>
          <div className="text-xs text-ink-muted-light dark:text-ink-muted-dark">Active days</div>
        </div>
        <div className="bg-surface-light p-4 dark:bg-surface-dark">
          <div className="text-xs uppercase tracking-[0.12em] text-ink-muted-light dark:text-ink-muted-dark">
            Studied
          </div>
          <div className="font-mono-tech tabular-nums mt-1 text-2xl font-semibold text-ink-light dark:text-ink-dark">
            {progress.wordsStudiedIds.length}
          </div>
          <div className="text-xs text-ink-muted-light dark:text-ink-muted-dark">
            Goal {dailyWordGoal}/day
          </div>
        </div>
        <div className="bg-surface-light p-4 dark:bg-surface-dark">
          <div className="text-xs uppercase tracking-[0.12em] text-ink-muted-light dark:text-ink-muted-dark">
            Drill accuracy
          </div>
          <div className="font-mono-tech tabular-nums mt-1 text-2xl font-semibold text-ochre dark:text-ochre-bright">
            {accuracyPct === null ? '—' : `${accuracyPct}%`}
          </div>
          <div className="text-xs text-ink-muted-light dark:text-ink-muted-dark">
            {progress.totalAnswers > 0
              ? `${progress.correctAnswers}/${progress.totalAnswers} answers`
              : 'No answers yet'}
          </div>
        </div>
      </div>

      {mode === 'overview' && (
        <div className="space-y-8">
          {wordOfDay && (
            <div className="border border-border-light bg-surface-light p-6 dark:border-border-dark dark:bg-surface-dark">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-2">
                  <div className="text-xs font-medium uppercase tracking-[0.14em] text-ochre dark:text-ochre-bright">
                    Word of the Day
                  </div>
                  <h3 className="font-display text-3xl font-semibold tracking-tight text-ink-light dark:text-ink-dark">
                    {wordOfDay.headword}
                  </h3>
                  <MetaLine
                    items={[
                      wordOfDay.pos,
                      wordOfDay.dialect === 'shared'
                        ? 'Runyankore–Rukiga'
                        : wordOfDay.dialect,
                      wordOfDay.sourceRef,
                    ]}
                  />
                  <p className="max-w-2xl pt-1 text-base leading-relaxed text-ink-light dark:text-ink-dark">
                    {wordOfDay.meaning}
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  <SynthesizedAudioButton
                    text={wordOfDay.headword}
                    rate={speechRate}
                    voiceURI={ttsVoiceURI}
                    label="Preview audio"
                  />
                  <button
                    type="button"
                    onClick={() => onOpenDictionaryEntry(wordOfDay.id)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 border border-border-light px-3.5 text-sm font-medium text-ink-light transition hover:bg-surface-muted-light dark:border-border-dark dark:text-ink-dark dark:hover:bg-surface-muted-dark"
                  >
                    <BookOpen className="h-4 w-4" />
                    Full entry
                  </button>
                </div>
              </div>
            </div>
          )}

          <div>
            <h3 className="mb-3 text-xs font-medium uppercase tracking-[0.14em] text-ink-muted-light dark:text-ink-muted-dark">
              Practice modules
            </h3>
            <div className="divide-y divide-border-light border border-border-light bg-surface-light dark:divide-border-dark dark:border-border-dark dark:bg-surface-dark">
              {modes.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  className="flex min-h-[64px] w-full items-center justify-between gap-4 px-5 py-4 text-left transition hover:bg-surface-muted-light dark:hover:bg-surface-muted-dark"
                >
                  <div className="min-w-0">
                    <div className="text-base font-medium text-ink-light dark:text-ink-dark">
                      {m.label}
                    </div>
                    <div className="mt-0.5 text-sm text-ink-muted-light dark:text-ink-muted-dark">
                      {m.desc}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    {m.count && (
                      <span className="font-mono-tech hidden text-xs text-ink-muted-light sm:inline dark:text-ink-muted-dark">
                        {m.count}
                      </span>
                    )}
                    <ChevronRight className="h-4 w-4 text-ink-muted-light dark:text-ink-muted-dark" />
                  </div>
                </button>
              ))}
            </div>
          </div>

          <p className="text-xs leading-relaxed text-ink-muted-light dark:text-ink-muted-dark">
            All XP, streaks, riddles solved, and study records stay strictly on this device in
            IndexedDB. No online grading or cloud AI calls are used.
          </p>
        </div>
      )}

      {mode === 'daily' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-2xl text-ink-light dark:text-ink-dark">
              Today’s Vocabulary Set
            </h3>
            <span className="font-mono-tech text-xs text-ink-muted-light dark:text-ink-muted-dark">
              {dailyVocab.length} Runyankore–Rukiga entries
            </span>
          </div>
          <div className="divide-y divide-border-light border border-border-light bg-surface-light dark:divide-border-dark dark:border-border-dark dark:bg-surface-dark">
            {dailyVocab.map((entry) => {
              const studied = progress.wordsStudiedIds.includes(entry.id);
              return (
                <div key={entry.id} className="space-y-2 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => onOpenDictionaryEntry(entry.id)}
                        className="font-display text-xl font-medium text-ink-light hover:text-forest dark:text-ink-dark dark:hover:text-forest-bright"
                      >
                        {entry.headword}
                      </button>
                      <MetaLine
                        items={[
                          entry.pos,
                          entry.dialect === 'shared' ? 'shared' : entry.dialect,
                          entry.sourceRef,
                        ]}
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <SynthesizedAudioButton
                        text={entry.headword}
                        rate={speechRate}
                        voiceURI={ttsVoiceURI}
                        compact
                      />
                      <button
                        type="button"
                        onClick={() => markWordStudied(entry)}
                        className={`inline-flex min-h-[44px] items-center gap-1.5 border px-3 text-sm font-medium transition ${
                          studied
                            ? 'border-forest bg-forest-soft text-forest dark:border-forest-bright dark:bg-surface-muted-dark dark:text-forest-bright'
                            : 'border-border-light text-ink-light hover:bg-surface-muted-light dark:border-border-dark dark:text-ink-dark dark:hover:bg-surface-muted-dark'
                        }`}
                      >
                        <Check className="h-4 w-4" />
                        {studied ? 'Studied' : 'Mark studied'}
                      </button>
                    </div>
                  </div>
                  <p className="text-sm leading-relaxed text-ink-light dark:text-ink-dark">
                    {entry.meaning}
                  </p>
                  {entry.examples && entry.examples[0] && (
                    <div className="pt-1 text-sm text-ink-muted-light dark:text-ink-muted-dark">
                      <span className="italic text-ink-light dark:text-ink-dark">
                        {entry.examples[0].runyankore}
                      </span>{' '}
                      — {entry.examples[0].english}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {mode === 'pronounce' && pronounceTarget && pronounceAnalysis && (
        <div className="space-y-6 border border-border-light bg-surface-light p-6 dark:border-border-dark dark:bg-surface-dark">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="text-xs uppercase tracking-[0.14em] text-ink-muted-light dark:text-ink-muted-dark">
                Pronunciation Drill {(pronounceIdx % dailyVocab.length) + 1} / {dailyVocab.length}
              </div>
              <h3 className="font-display mt-1 text-4xl font-semibold text-ink-light dark:text-ink-dark">
                {pronounceTarget.headword}
              </h3>
              <p className="mt-2 max-w-xl text-sm text-ink-muted-light dark:text-ink-muted-dark">
                {pronounceTarget.meaning}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setPronounceIdx((i) => i + 1);
                if (recordedUrl) {
                  URL.revokeObjectURL(recordedUrl);
                  setRecordedUrl(null);
                }
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 border border-border-light px-3.5 text-sm font-medium text-ink-light hover:bg-surface-muted-light dark:border-border-dark dark:text-ink-dark dark:hover:bg-surface-muted-dark"
            >
              Next word
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <EditorialDivider />

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <div className="text-xs uppercase tracking-[0.12em] text-ink-muted-light dark:text-ink-muted-dark">
                Syllable breakdown
              </div>
              <div className="font-mono-tech mt-1 text-lg text-forest dark:text-forest-bright">
                {pronounceAnalysis.syllables.join(' · ')}
              </div>
            </div>
            <div>
              <div className="text-xs uppercase tracking-[0.12em] text-ink-muted-light dark:text-ink-muted-dark">
                Heuristic IPA guide
              </div>
              <div className="font-mono-tech mt-1 text-lg text-ink-light dark:text-ink-dark">
                {pronounceAnalysis.ipaApprox}
              </div>
            </div>
          </div>

          {(() => {
            const notes = [
              ...pronounceAnalysis.features.soundChanges,
              ...pronounceAnalysis.features.dialectHints,
              ...pronounceAnalysis.warnings,
            ];
            return notes.length > 0 ? (
              <ul className="space-y-1 text-sm text-ink-muted-light dark:text-ink-muted-dark">
                {notes.map((n, i) => (
                  <li key={i}>• {n}</li>
                ))}
              </ul>
            ) : null;
          })()}

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <SynthesizedAudioButton
              text={pronounceTarget.headword}
              rate={speechRate}
              voiceURI={ttsVoiceURI}
              label="Synthesized preview"
            />
            {!isRecording ? (
              <button
                type="button"
                onClick={handleStartRecording}
                className="inline-flex min-h-[44px] items-center gap-2 bg-forest px-4 text-sm font-medium text-white transition hover:opacity-90 dark:bg-forest-bright dark:text-canvas-dark"
              >
                <Mic className="h-4 w-4" />
                Record your voice
              </button>
            ) : (
              <button
                type="button"
                onClick={handleStopRecording}
                className="inline-flex min-h-[44px] items-center gap-2 bg-ochre px-4 text-sm font-medium text-white transition hover:opacity-90"
              >
                <Square className="h-4 w-4" />
                Stop recording
              </button>
            )}
          </div>

          {recError && (
            <p className="text-sm text-ochre dark:text-ochre-bright">{recError}</p>
          )}

          {recordedUrl && (
            <div className="space-y-2 border-t border-border-light pt-4 dark:border-border-dark">
              <div className="flex items-center gap-2 text-xs uppercase tracking-[0.12em] text-ink-muted-light dark:text-ink-muted-dark">
                <Volume2 className="h-3.5 w-3.5" />
                Your local recording playback
              </div>
              <audio controls src={recordedUrl} className="w-full" />
              <p className="text-xs text-ink-muted-light dark:text-ink-muted-dark">
                No automated pronunciation score is fabricated — compare your vowel length and
                consonant stops against the rule breakdown above.
              </p>
            </div>
          )}
        </div>
      )}

      {mode === 'quiz' && (
        <div className="space-y-6 border border-border-light bg-surface-light p-6 dark:border-border-dark dark:bg-surface-dark">
          {quizFinished ? (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-ochre dark:text-ochre-bright">
                <Award className="h-5 w-5" />
                <span className="text-xs font-medium uppercase tracking-[0.14em]">
                  Quiz complete
                </span>
              </div>
              <h3 className="font-display text-3xl text-ink-light dark:text-ink-dark">
                You scored {quizScore} out of {quizQuestions.length}
              </h3>
              <p className="text-sm text-ink-muted-light dark:text-ink-muted-dark">
                +25 completion XP recorded locally. Start a new round with fresh vocabulary from the
                extracted dictionary.
              </p>
              <button
                type="button"
                onClick={resetQuiz}
                className="inline-flex min-h-[44px] items-center gap-2 bg-forest px-4 text-sm font-medium text-white dark:bg-forest-bright dark:text-canvas-dark"
              >
                <RefreshCw className="h-4 w-4" />
                New quiz round
              </button>
            </div>
          ) : (
            (() => {
              const current = quizQuestions[quizIndex];
              if (!current) return null;
              return (
                <div className="space-y-5">
                  <div className="flex items-center justify-between text-xs uppercase tracking-[0.12em] text-ink-muted-light dark:text-ink-muted-dark">
                    <span>
                      Question {quizIndex + 1} / {quizQuestions.length}
                    </span>
                    <span className="font-mono-tech tabular-nums">Score {quizScore}</span>
                  </div>
                  <h3 className="font-display text-2xl leading-snug text-ink-light dark:text-ink-dark">
                    {current.prompt}
                  </h3>
                  <div className="grid gap-2.5">
                    {current.options.map((opt) => {
                      const picked = quizSelected === opt;
                      const isCorrect = opt === current.correctAnswer;
                      let classes =
                        'border-border-light bg-canvas-light text-ink-light hover:bg-surface-muted-light dark:border-border-dark dark:bg-canvas-dark dark:text-ink-dark dark:hover:bg-surface-muted-dark';
                      if (quizSelected !== null) {
                        if (isCorrect) {
                          classes =
                            'border-forest bg-forest-soft text-forest dark:border-forest-bright dark:bg-surface-muted-dark dark:text-forest-bright';
                        } else if (picked) {
                          classes =
                            'border-ochre bg-ochre-soft text-ink-light dark:border-ochre-bright dark:bg-surface-muted-dark dark:text-ochre-bright';
                        }
                      }
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => handleQuizPick(opt)}
                          className={`flex min-h-[48px] w-full items-center justify-between gap-3 border px-4 py-3 text-left text-sm transition ${classes}`}
                        >
                          <span>{opt}</span>
                          {quizSelected !== null && isCorrect && <Check className="h-4 w-4 shrink-0" />}
                          {quizSelected !== null && picked && !isCorrect && (
                            <X className="h-4 w-4 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                  {quizSelected !== null && (
                    <div className="flex flex-col gap-3 border-t border-border-light pt-4 sm:flex-row sm:items-center sm:justify-between dark:border-border-dark">
                      <p className="text-sm text-ink-muted-light dark:text-ink-muted-dark">
                        {current.explanation}
                      </p>
                      <button
                        type="button"
                        onClick={handleQuizNext}
                        className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 bg-forest px-4 text-sm font-medium text-white dark:bg-forest-bright dark:text-canvas-dark"
                      >
                        {quizIndex + 1 >= quizQuestions.length ? 'Finish' : 'Next question'}
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })()
          )}
        </div>
      )}

      {mode === 'match' && (
        <div className="space-y-5 border border-border-light bg-surface-light p-6 dark:border-border-dark dark:bg-surface-dark">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-2xl text-ink-light dark:text-ink-dark">
                Meaning Match
              </h3>
              <p className="text-sm text-ink-muted-light dark:text-ink-muted-dark">
                Select a Runyankore–Rukiga word, then select its matching English gloss.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-mono-tech tabular-nums text-xs text-ink-muted-light dark:text-ink-muted-dark">
                {matchedIds.length}/{matchPairs.length} · {matchMistakes} miss
              </span>
              <button
                type="button"
                onClick={resetMatch}
                className="inline-flex min-h-[44px] items-center gap-1.5 border border-border-light px-3 text-sm text-ink-light hover:bg-surface-muted-light dark:border-border-dark dark:text-ink-dark dark:hover:bg-surface-muted-dark"
              >
                <RotateCcw className="h-4 w-4" />
                Shuffle
              </button>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <div className="text-xs uppercase tracking-[0.12em] text-ink-muted-light dark:text-ink-muted-dark">
                Runyankore–Rukiga
              </div>
              {matchPairs.map((p) => {
                const matched = matchedIds.includes(p.id);
                const selected = selectedLeftId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    disabled={matched}
                    onClick={() => setSelectedLeftId(p.id)}
                    className={`flex min-h-[48px] w-full items-center justify-between border px-4 py-2.5 text-left text-sm font-medium transition ${
                      matched
                        ? 'border-forest bg-forest-soft text-forest opacity-70 dark:border-forest-bright dark:bg-surface-muted-dark dark:text-forest-bright'
                        : selected
                          ? 'border-forest bg-forest text-white dark:border-forest-bright dark:bg-forest-bright dark:text-canvas-dark'
                          : 'border-border-light text-ink-light hover:bg-surface-muted-light dark:border-border-dark dark:text-ink-dark dark:hover:bg-surface-muted-dark'
                    }`}
                  >
                    <span>{p.runyankore}</span>
                    {matched && <Check className="h-4 w-4" />}
                  </button>
                );
              })}
            </div>

            <div className="space-y-2">
              <div className="text-xs uppercase tracking-[0.12em] text-ink-muted-light dark:text-ink-muted-dark">
                English meaning
              </div>
              {shuffledEnglish.map((p) => {
                const matched = matchedIds.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    disabled={matched || !selectedLeftId}
                    onClick={() => handleMatchRight(p.id)}
                    className={`flex min-h-[48px] w-full items-center justify-between border px-4 py-2.5 text-left text-sm transition ${
                      matched
                        ? 'border-forest bg-forest-soft text-forest opacity-70 dark:border-forest-bright dark:bg-surface-muted-dark dark:text-forest-bright'
                        : 'border-border-light text-ink-light hover:bg-surface-muted-light disabled:opacity-60 dark:border-border-dark dark:text-ink-dark dark:hover:bg-surface-muted-dark'
                    }`}
                  >
                    <span>{p.english}</span>
                    {matched && <Check className="h-4 w-4 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {mode === 'sentence' && sentenceDrill && (
        <div className="space-y-5 border border-border-light bg-surface-light p-6 dark:border-border-dark dark:bg-surface-dark">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="text-xs uppercase tracking-[0.12em] text-ink-muted-light dark:text-ink-muted-dark">
                Sentence Builder · {sentenceDrill.phrase.category}
              </div>
              <h3 className="font-display mt-1 text-2xl text-ink-light dark:text-ink-dark">
                {sentenceDrill.phrase.english}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => {
                setSentenceSeed((s) => s + 1);
                setPickedIndices([]);
                setSentenceChecked('idle');
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 border border-border-light px-3 text-sm text-ink-light hover:bg-surface-muted-light dark:border-border-dark dark:text-ink-dark dark:hover:bg-surface-muted-dark"
            >
              <RefreshCw className="h-4 w-4" />
              Another phrase
            </button>
          </div>

          <div className="min-h-[60px] border border-dashed border-border-light bg-canvas-light p-3 dark:border-border-dark dark:bg-canvas-dark">
            {pickedIndices.length === 0 ? (
              <span className="text-sm text-ink-muted-light dark:text-ink-muted-dark">
                Tap tokens below to assemble the Runyankore–Rukiga sentence…
              </span>
            ) : (
              <div className="flex flex-wrap gap-2">
                {pickedIndices.map((idx, pos) => (
                  <button
                    key={`${idx}-${pos}`}
                    type="button"
                    onClick={() => {
                      setPickedIndices((prev) => prev.filter((_, p) => p !== pos));
                      setSentenceChecked('idle');
                    }}
                    className="min-h-[40px] border border-forest bg-forest-soft px-3 text-sm font-medium text-forest dark:border-forest-bright dark:bg-surface-muted-dark dark:text-forest-bright"
                  >
                    {sentenceDrill.scrambledTokens[idx]}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {sentenceDrill.scrambledTokens.map((tok, idx) => {
              const used = pickedIndices.includes(idx);
              return (
                <button
                  key={`${tok}-${idx}`}
                  type="button"
                  disabled={used}
                  onClick={() => {
                    setPickedIndices((prev) => [...prev, idx]);
                    setSentenceChecked('idle');
                  }}
                  className="min-h-[44px] border border-border-light px-3.5 text-sm text-ink-light transition hover:bg-surface-muted-light disabled:opacity-35 dark:border-border-dark dark:text-ink-dark dark:hover:bg-surface-muted-dark"
                >
                  {tok}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={pickedIndices.length !== sentenceDrill.correctTokens.length}
              onClick={handleCheckSentence}
              className="inline-flex min-h-[44px] items-center gap-2 bg-forest px-4 text-sm font-medium text-white disabled:opacity-40 dark:bg-forest-bright dark:text-canvas-dark"
            >
              Check sentence
            </button>
            <button
              type="button"
              onClick={() => {
                setPickedIndices([]);
                setSentenceChecked('idle');
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 border border-border-light px-3 text-sm text-ink-light dark:border-border-dark dark:text-ink-dark"
            >
              Clear
            </button>
          </div>

          {sentenceChecked !== 'idle' && (
            <div className="border-t border-border-light pt-3 text-sm dark:border-border-dark">
              {sentenceChecked === 'correct' ? (
                <p className="font-medium text-forest dark:text-forest-bright">
                  Correct — source: {sentenceDrill.phrase.source}
                </p>
              ) : (
                <p className="text-ochre dark:text-ochre-bright">
                  Expected: <span className="font-medium">{sentenceDrill.phrase.runyankore}</span>
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {mode === 'spelling' && spellingTarget && (
        <form
          onSubmit={handleCheckSpelling}
          className="space-y-5 border border-border-light bg-surface-light p-6 dark:border-border-dark dark:bg-surface-dark"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="text-xs uppercase tracking-[0.12em] text-ink-muted-light dark:text-ink-muted-dark">
                Spelling Challenge · {spellingTarget.pos}
              </div>
              <p className="mt-2 max-w-2xl text-lg text-ink-light dark:text-ink-dark">
                {spellingTarget.meaning}
              </p>
            </div>
            <SynthesizedAudioButton
              text={spellingTarget.headword}
              rate={speechRate}
              voiceURI={ttsVoiceURI}
              compact
            />
          </div>

          <div className="space-y-2">
            <label
              htmlFor="spelling-input"
              className="block text-xs uppercase tracking-[0.12em] text-ink-muted-light dark:text-ink-muted-dark"
            >
              Type the Runyankore–Rukiga headword ({spellingTarget.headword.length} letters)
            </label>
            <input
              id="spelling-input"
              type="text"
              value={spellingInput}
              onChange={(e) => {
                setSpellingInput(e.target.value);
                setSpellingResult('idle');
              }}
              placeholder="Write exact spelling…"
              className="min-h-[48px] w-full border border-border-light bg-canvas-light px-4 text-base text-ink-light outline-none focus:border-forest dark:border-border-dark dark:bg-canvas-dark dark:text-ink-dark dark:focus:border-forest-bright"
            />
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              className="inline-flex min-h-[44px] items-center bg-forest px-4 text-sm font-medium text-white dark:bg-forest-bright dark:text-canvas-dark"
            >
              Verify spelling
            </button>
            <button
              type="button"
              onClick={() => {
                setSpellingIndex((i) => i + 1);
                setSpellingInput('');
                setSpellingResult('idle');
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 border border-border-light px-3.5 text-sm text-ink-light dark:border-border-dark dark:text-ink-dark"
            >
              Next word
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {spellingResult !== 'idle' && (
            <p
              className={`text-sm font-medium ${
                spellingResult === 'correct'
                  ? 'text-forest dark:text-forest-bright'
                  : 'text-ochre dark:text-ochre-bright'
              }`}
            >
              {spellingResult === 'correct'
                ? `Exact match: ${spellingTarget.headword} (+15 XP).`
                : `Source spelling: ${spellingTarget.headword} (${spellingTarget.sourceRef}).`}
            </p>
          )}
        </form>
      )}

      {mode === 'riddles' && activeRiddle && (
        <div className="space-y-5 border border-border-light bg-surface-light p-6 dark:border-border-dark dark:bg-surface-dark">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.12em] text-forest dark:text-forest-bright">
              <HelpCircle className="h-4 w-4" />
              <span>
                Ebishakuzo (Appendix A) · {(riddleIdx % rkRiddles.length) + 1} / {rkRiddles.length}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setRiddleIdx((i) => i + 1);
                setShowRiddleAnswer(false);
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 border border-border-light px-3.5 text-sm text-ink-light dark:border-border-dark dark:text-ink-dark"
            >
              Next riddle
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <p className="font-display text-2xl leading-relaxed text-ink-light dark:text-ink-dark">
            {activeRiddle.originalText}
          </p>
          <p className="text-sm italic text-ink-muted-light dark:text-ink-muted-dark">
            {activeRiddle.englishTranslation}
          </p>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleSolveRiddle}
              className="inline-flex min-h-[44px] items-center bg-forest px-4 text-sm font-medium text-white dark:bg-forest-bright dark:text-canvas-dark"
            >
              {showRiddleAnswer ? 'Answer revealed' : 'Reveal traditional answer'}
            </button>
            <button
              type="button"
              onClick={() => onOpenCulturalItem(activeRiddle.id)}
              className="inline-flex min-h-[44px] items-center border border-border-light px-3.5 text-sm text-ink-light dark:border-border-dark dark:text-ink-dark"
            >
              Open in Library
            </button>
          </div>

          {showRiddleAnswer && (
            <div className="space-y-1 border-t border-border-light pt-4 dark:border-border-dark">
              <div className="text-xs uppercase tracking-[0.12em] text-ochre dark:text-ochre-bright">
                Answer
              </div>
              <p className="font-display text-xl text-ink-light dark:text-ink-dark">
                {activeRiddle.answerOriginal || 'See cultural library entry'}
              </p>
              {activeRiddle.answerEnglish && (
                <p className="text-sm text-ink-muted-light dark:text-ink-muted-dark">
                  {activeRiddle.answerEnglish}
                </p>
              )}
              <MetaLine items={[activeRiddle.informant, activeRiddle.location, activeRiddle.sourceRef]} />
            </div>
          )}
        </div>
      )}

      {mode === 'songs' && activeSong && (
        <div className="space-y-5 border border-border-light bg-surface-light p-6 dark:border-border-dark dark:bg-surface-dark">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.12em] text-forest dark:text-forest-bright">
              <Music className="h-4 w-4" />
              <span>
                Obweshongoro bw’abaana (Appendix D) · {(songIdx % rkSongs.length) + 1} /{' '}
                {rkSongs.length}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setSongIdx((i) => i + 1);
                setShowSongTranslation(false);
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 border border-border-light px-3.5 text-sm text-ink-light dark:border-border-dark dark:text-ink-dark"
            >
              Next song
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div>
            <h3 className="font-display text-2xl text-ink-light dark:text-ink-dark">
              {activeSong.title}
            </h3>
            <MetaLine
              items={[
                activeSong.englishTitle,
                activeSong.informant,
                activeSong.location,
                'Text only — no original audio bundled',
              ]}
            />
          </div>

          <pre className="whitespace-pre-wrap border border-border-light bg-canvas-light p-4 font-sans text-sm leading-relaxed text-ink-light dark:border-border-dark dark:bg-canvas-dark dark:text-ink-dark">
            {activeSong.originalText}
          </pre>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleExploreSong}
              className="inline-flex min-h-[44px] items-center gap-2 bg-forest px-4 text-sm font-medium text-white dark:bg-forest-bright dark:text-canvas-dark"
            >
              <Play className="h-4 w-4" />
              {showSongTranslation ? 'Translation shown' : 'Show English translation'}
            </button>
            <button
              type="button"
              onClick={() => onOpenCulturalItem(activeSong.id)}
              className="inline-flex min-h-[44px] items-center border border-border-light px-3.5 text-sm text-ink-light dark:border-border-dark dark:text-ink-dark"
            >
              Open in Library
            </button>
          </div>

          {showSongTranslation && (
            <pre className="whitespace-pre-wrap border-t border-border-light pt-4 font-sans text-sm leading-relaxed text-ink-muted-light dark:border-border-dark dark:text-ink-muted-dark">
              {activeSong.englishTranslation}
            </pre>
          )}
        </div>
      )}
    </div>
  );
}
