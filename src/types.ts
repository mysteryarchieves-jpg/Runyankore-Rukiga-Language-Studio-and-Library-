export type TabId = 'home' | 'transcribe' | 'dictionary' | 'translate' | 'library' | 'more';

export type MoreSubView =
  | 'menu'
  | 'lab'
  | 'learning'
  | 'vault'
  | 'docs'
  | 'qa'
  | 'settings'
  | 'about';

export type Dialect = 'shared' | 'runyankore' | 'rukiga';
export type DialectPreference = 'both' | 'runyankore' | 'rukiga';
export type CulturalLanguage = 'runyankore-rukiga' | 'runyarwanda-rufumbira' | 'luganda';
export type CulturalCategory = 'riddles' | 'songs' | 'folktales';
export type ThemeMode = 'system' | 'light' | 'dark';
export type TextScale = 'sm' | 'md' | 'lg' | 'xl';
export type RecordingQuality = 'voice-16k' | 'balanced-32k' | 'studio-48k';

export interface DictionaryExample {
  runyankore: string;
  english: string;
}

export interface DictionaryEntry {
  id: string;
  headword: string;
  letter: string;
  pos: string;
  meaning: string;
  dialect: Dialect;
  source: string;
  sourceRef: string;
  homograph?: number | string;
  examples?: DictionaryExample[];
  nounClass?: string;
  additionalMeanings?: string[];
  singular?: string;
  plural?: string;
  crossRefs?: string[];
  variant?: string;
  usage?: string;
  etymology?: string;
  note?: string;
  pronunciationNote?: string;
}

export interface PhraseEntry {
  id: string;
  runyankore: string;
  english: string;
  category: string;
  source: string;
}

export interface VowelItem {
  grapheme: string;
  ipa: string;
  guide: string;
  example: string;
  meaning: string;
  syllables: string;
}

export interface ConsonantExample {
  word: string;
  breakdown: string;
  meaning: string;
}

export interface ConsonantItem {
  id: string | number;
  letter: string;
  ipa: string;
  rule: string;
  examples: ConsonantExample[];
}

export interface SoundChangeRule {
  rule: string;
  explanation: string;
  example: string;
}

export interface ElisionRule {
  rule: string;
  explanation: string;
  examples: string[];
}

export interface DialectNote {
  topic: string;
  detail: string;
}

export interface CommonMistake {
  mistake: string;
  correction: string;
}

export interface NounClassRow {
  className: string;
  sgPrefix: string;
  plPrefix: string;
  spSg: string;
  spPl: string;
  copSg: string;
  copPl: string;
  emphSg: string;
  emphPl: string;
  ofSg: string;
  ofPl: string;
  mineSg: string;
  minePl?: string;
}

export interface TenseRow {
  name: string;
  formula: string;
  negative: string;
  example: string;
}

export interface ModifiedStemRule {
  pattern: string;
  rule: string;
  examples: string;
}

export interface AdverbialSuffix {
  suffix: string;
  meaning: string;
  example: string;
}

export interface InterrogativeItem {
  word: string;
  english: string;
}

export interface VerbToHaveRow {
  person: string;
  aff: string;
  neg: string;
}

export interface VerbDerivative {
  form: string;
  rule: string;
  example: string;
}

export interface NumberItem {
  n: number;
  word: string;
}

export interface DayItem {
  english: string;
  runyankore: string;
}

export interface MonthItem {
  english: string;
  runyankore: string;
}

export interface CulturalNoteItem {
  title: string;
  body: string;
}

export interface GrammarExercise {
  id: string;
  prompt: string;
  answer: string;
  source: string;
}

export interface PronunciationGrammarData {
  sources: string[];
  overview: {
    vowelCount: number;
    shortVowelsCount: number;
    longVowelsCount: number;
    diphthongsCount: number;
    consonantLettersCount: number;
    consonantSoundsCount: number;
    absentLetters: string[];
    absentNote: string;
  };
  vowels: {
    short: VowelItem[];
    long: VowelItem[];
    diphthongs: VowelItem[];
  };
  consonants: ConsonantItem[];
  soundChanges: SoundChangeRule[];
  elisionRules: ElisionRule[];
  dialectNotes: DialectNote[];
  commonMistakes: CommonMistake[];
  grammar: {
    nounClasses: NounClassRow[];
    tenses: TenseRow[];
    modifiedStemRules: ModifiedStemRule[];
    adverbialSuffixes: AdverbialSuffix[];
    interrogatives: InterrogativeItem[];
    verbToHave: VerbToHaveRow[];
    verbDerivatives: VerbDerivative[];
    numbers: NumberItem[];
    daysOfWeek: DayItem[];
    months: MonthItem[];
    culturalNotes: CulturalNoteItem[];
    exercises: GrammarExercise[];
  };
}

export interface CulturalItem {
  id: string;
  language: CulturalLanguage;
  category: CulturalCategory;
  localGenre: string;
  title: string;
  englishTitle?: string;
  originalText: string;
  englishTranslation: string;
  answerOriginal?: string;
  answerEnglish?: string;
  openingFormula?: string;
  culturalNotes?: string;
  informant: string;
  informantCode: string;
  collector: string;
  location: string;
  date: string;
  source: string;
  sourceRef: string;
  audioStatus: string;
}

export interface ExtractionAnomaly {
  id?: string;
  source?: string;
  category?: string;
  severity?: string;
  title?: string;
  description?: string;
  detail?: string;
  affected?: string;
}

export interface ExtractionSourceInfo {
  file?: string;
  name?: string;
  pages?: number;
  extractedCount?: number;
  notes?: string;
  role?: string;
}

export interface ExtractionReport {
  generatedAt: string;
  sources: Array<ExtractionSourceInfo | string>;
  totals: {
    dictionaryEntries: number;
    unescoEntries: number;
    manualSupplementaryEntries: number;
    dictionaryExamples: number;
    phrasebankPairs: number;
    culturalLibraryItems: number;
    [key: string]: number;
  };
  dictionaryByDialect: Record<string, number>;
  dictionaryByLetter: Record<string, number>;
  culturalLibraryCounts: Record<string, Record<string, number> | number>;
  anomalies: Array<ExtractionAnomaly | string>;
}

export interface LoadedDatasets {
  dictionary: DictionaryEntry[];
  phrasebank: PhraseEntry[];
  pronunciationGrammar: PronunciationGrammarData;
  culturalLibrary: CulturalItem[];
  extractionReport: ExtractionReport;
  sizesBytes: {
    dictionary: number;
    phrasebank: number;
    pronunciationGrammar: number;
    culturalLibrary: number;
    extractionReport: number;
    total: number;
  };
}

export interface AppSettings {
  theme: ThemeMode;
  textScale: TextScale;
  preferredDialect: DialectPreference;
  speechRate: number;
  ttsVoiceURI: string;
  autoChunkLongAudio: boolean;
  showPhoneticHints: boolean;
  recordingQuality: RecordingQuality;
  dailyWordGoal: number;
  strictOfflineMode: boolean;
}

export type FavoriteKind = 'dictionary' | 'cultural' | 'translation' | 'phrase';

export interface FavoriteItem {
  id: string;
  kind: FavoriteKind;
  refId: string;
  title: string;
  subtitle: string;
  language: string;
  savedAt: string;
  collectionId?: string;
  payload?: Record<string, string>;
}

export interface Collection {
  id: string;
  name: string;
  description: string;
  createdAt: string;
}

export interface PersonalNote {
  id: string;
  title: string;
  body: string;
  tag: string;
  updatedAt: string;
}

export interface TranslationHistoryItem {
  id: string;
  direction: 'en-to-rk' | 'rk-to-en';
  sourceText: string;
  translatedText: string;
  confidenceLabel: string;
  createdAt: string;
}

export interface SearchHistoryItem {
  id: string;
  query: string;
  timestamp: string;
}

export interface TranscriptChunk {
  index: number;
  startSec: number;
  endSec: number;
  durationSec: number;
  overlapPrevSec: number;
  status: 'planned' | 'awaiting-model' | 'edited';
  text: string;
}

export interface TranscriptRecord {
  id: string;
  title: string;
  sourceType: 'microphone' | 'upload';
  fileName?: string;
  mimeType?: string;
  durationSec: number;
  dialect: DialectPreference;
  chunks: TranscriptChunk[];
  fullText: string;
  uncertainWords: string[];
  hasAudioBlob: boolean;
  audioSizeBytes: number;
  asrEngineStatus: string;
  createdAt: string;
  updatedAt: string;
}

export interface VerifiedCorrection {
  id: string;
  transcriptId: string;
  chunkIndex?: number;
  audioFileName?: string;
  startSec?: number;
  endSec?: number;
  originalDraft: string;
  verifiedText: string;
  dialect: DialectPreference;
  verifiedAt: string;
}

export interface StoredAudioBlob {
  id: string;
  blob: Blob;
  mimeType: string;
  fileName: string;
  sizeBytes: number;
  createdAt: string;
}

export interface LearningProgress {
  id: 'default';
  xp: number;
  streakDays: number;
  lastActiveDate: string;
  wordsStudiedIds: string[];
  riddlesSolvedIds: string[];
  quizzesCompleted: number;
  correctAnswers: number;
  totalAnswers: number;
  songsExploredIds: string[];
  updatedAt: string;
}

export interface RecentActivity {
  id: string;
  type: 'dictionary' | 'translate' | 'transcribe' | 'library' | 'learning' | 'lab';
  label: string;
  detail: string;
  timestamp: string;
}

export interface BackupPayload {
  app: 'RUNYANKORE STUDIO';
  developer: 'TALENT BRUICE MYSTERY NKORE';
  signature: 'Aluta Continua · The Extra Ordinary Untold';
  version: '1.0.0';
  exportedAt: string;
  settings: AppSettings;
  recentActivity: RecentActivity[];
  favorites: FavoriteItem[];
  collections: Collection[];
  notes: PersonalNote[];
  translationHistory: TranslationHistoryItem[];
  searchHistory: SearchHistoryItem[];
  transcripts: TranscriptRecord[];
  verifiedCorrections: VerifiedCorrection[];
  learningProgress: LearningProgress;
}

export interface StorageSummary {
  indexedDbStores: Record<string, number>;
  audioBlobTotalBytes: number;
  datasetTotalBytes: number;
  browserEstimateUsageBytes: number | null;
  browserEstimateQuotaBytes: number | null;
}

export interface SpeechPreviewResult {
  spoken: boolean;
  isNativeRunyankore: false;
  voiceLabel: string;
  note: string;
}
