import type { CulturalItem, DictionaryEntry, LearningProgress, PhraseEntry } from '../types';

export interface QuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  entryId?: string;
}

export interface MatchingPair {
  id: string;
  runyankore: string;
  english: string;
}

function hashDateKey(date: Date = new Date()): number {
  const str = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function seededShuffle<T>(arr: T[], seed: number): T[] {
  const copy = [...arr];
  let s = seed || 1;
  for (let i = copy.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) % 4294967296;
    const j = s % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function shortEnglish(meaning: string): string {
  const m = meaning
    .replace(/^\d+\)\s*/, '')
    .split(/\s*\d+\)\s*/)[0]
    .split(/;|\.\s/)[0]
    .trim();
  return m.length > 52 ? `${m.slice(0, 49)}...` : m;
}

/**
 * Deterministic daily Word of the Day from the Runyankore–Rukiga dictionary.
 * Prefers entries with rich meanings and examples.
 */
export function getWordOfTheDay(dictionary: DictionaryEntry[], date = new Date()): DictionaryEntry | null {
  if (!dictionary.length) return null;
  const rich = dictionary.filter(
    (e) =>
      e.examples &&
      e.examples.length > 0 &&
      e.meaning.length >= 12 &&
      e.meaning.length <= 160 &&
      !/^See:/i.test(e.meaning)
  );
  const pool = rich.length >= 20 ? rich : dictionary.filter((e) => !/^See:/i.test(e.meaning));
  const targetPool = pool.length ? pool : dictionary;
  return targetPool[hashDateKey(date) % targetPool.length];
}

export function getDailyVocabulary(
  dictionary: DictionaryEntry[],
  count = 5,
  date = new Date()
): DictionaryEntry[] {
  const eligible = dictionary.filter(
    (e) =>
      e.headword.length >= 3 &&
      e.headword.length <= 18 &&
      e.meaning.length >= 4 &&
      e.meaning.length <= 110 &&
      !/^See:/i.test(e.meaning)
  );
  const pool = eligible.length >= count ? eligible : dictionary;
  const seed = hashDateKey(date);
  const start = seed % Math.max(1, pool.length - count);
  return pool.slice(start, start + count);
}

export function generateQuizQuestions(
  dictionary: DictionaryEntry[],
  count = 5,
  seedOffset = 0
): QuizQuestion[] {
  const eligible = dictionary.filter(
    (e) =>
      e.headword.length >= 3 &&
      e.headword.length <= 20 &&
      e.meaning.length >= 4 &&
      e.meaning.length <= 80 &&
      !/^See:/i.test(e.meaning) &&
      !e.meaning.toLowerCase().includes('alphabet')
  );
  if (eligible.length < 4) return [];

  const seed = hashDateKey() + seedOffset * 97 + 13;
  const shuffled = seededShuffle(eligible, seed);
  const chosen = shuffled.slice(0, count);

  return chosen.map((entry, idx) => {
    const distractors: string[] = [];
    for (let j = count + idx; j < shuffled.length && distractors.length < 3; j++) {
      const candidate = shortEnglish(shuffled[j].meaning);
      const correctShort = shortEnglish(entry.meaning);
      if (
        candidate.toLowerCase() !== correctShort.toLowerCase() &&
        !distractors.some((d) => d.toLowerCase() === candidate.toLowerCase())
      ) {
        distractors.push(candidate);
      }
    }
    const correctAnswer = shortEnglish(entry.meaning);
    const options = seededShuffle([correctAnswer, ...distractors], seed + idx * 31);
    return {
      id: `quiz_${entry.id}_${idx}`,
      prompt: `What is the meaning of "${entry.headword}"?`,
      options,
      correctAnswer,
      explanation: `${entry.headword} (${entry.pos}) — ${entry.meaning}`,
      entryId: entry.id,
    };
  });
}

export function generateMatchingPairs(
  dictionary: DictionaryEntry[],
  count = 5,
  seedOffset = 0
): MatchingPair[] {
  const eligible = dictionary.filter(
    (e) =>
      e.headword.length >= 3 &&
      e.headword.length <= 16 &&
      e.meaning.length >= 3 &&
      e.meaning.length <= 55 &&
      !/^See:/i.test(e.meaning)
  );
  const shuffled = seededShuffle(eligible, hashDateKey() + seedOffset * 53 + 7);
  return shuffled.slice(0, count).map((e) => ({
    id: e.id,
    runyankore: e.headword,
    english: shortEnglish(e.meaning),
  }));
}

export function getSentenceDrill(
  phrasebank: PhraseEntry[],
  seedOffset = 0
): { phrase: PhraseEntry; scrambledTokens: string[]; correctTokens: string[] } | null {
  const eligible = phrasebank.filter((p) => {
    const words = p.runyankore.trim().split(/\s+/);
    return words.length >= 3 && words.length <= 7;
  });
  if (!eligible.length) return null;
  const idx = (hashDateKey() + seedOffset * 17) % eligible.length;
  const phrase = eligible[idx];
  const correctTokens = phrase.runyankore.trim().split(/\s+/);
  const scrambledTokens = seededShuffle(correctTokens, hashDateKey() + seedOffset * 41 + 9);
  return { phrase, scrambledTokens, correctTokens };
}

/**
 * Strictly Runyankore–Rukiga riddles only for learning exercises.
 * Never mixes Runyarwanda–Rufumbira or Luganda items into learning drills.
 */
export function getRunyankoreRiddlesForPractice(culturalLibrary: CulturalItem[]): CulturalItem[] {
  return culturalLibrary.filter(
    (item) => item.language === 'runyankore-rukiga' && item.category === 'riddles'
  );
}

export function getRunyankoreSongsForPractice(culturalLibrary: CulturalItem[]): CulturalItem[] {
  return culturalLibrary.filter(
    (item) => item.language === 'runyankore-rukiga' && item.category === 'songs'
  );
}

export function awardLearningXp(
  progress: LearningProgress,
  xpGain: number,
  extra?: {
    studiedWordId?: string;
    solvedRiddleId?: string;
    songId?: string;
    quizCompleted?: boolean;
    correct?: boolean;
  }
): LearningProgress {
  const today = new Date().toISOString().slice(0, 10);
  let nextStreak = progress.streakDays;
  if (progress.lastActiveDate !== today) {
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    nextStreak = progress.lastActiveDate === yesterday ? progress.streakDays + 1 : 1;
  }

  const wordsStudiedIds =
    extra?.studiedWordId && !progress.wordsStudiedIds.includes(extra.studiedWordId)
      ? [...progress.wordsStudiedIds, extra.studiedWordId]
      : progress.wordsStudiedIds;

  const riddlesSolvedIds =
    extra?.solvedRiddleId && !progress.riddlesSolvedIds.includes(extra.solvedRiddleId)
      ? [...progress.riddlesSolvedIds, extra.solvedRiddleId]
      : progress.riddlesSolvedIds;

  const songsExploredIds =
    extra?.songId && !progress.songsExploredIds.includes(extra.songId)
      ? [...progress.songsExploredIds, extra.songId]
      : progress.songsExploredIds;

  return {
    ...progress,
    xp: progress.xp + xpGain,
    streakDays: Math.max(1, nextStreak),
    lastActiveDate: today,
    wordsStudiedIds,
    riddlesSolvedIds,
    songsExploredIds,
    quizzesCompleted: progress.quizzesCompleted + (extra?.quizCompleted ? 1 : 0),
    correctAnswers: progress.correctAnswers + (extra?.correct === true ? 1 : 0),
    totalAnswers: progress.totalAnswers + (extra?.correct !== undefined ? 1 : 0),
    updatedAt: new Date().toISOString(),
  };
}
