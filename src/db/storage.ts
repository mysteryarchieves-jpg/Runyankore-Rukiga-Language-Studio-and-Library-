import type {
  AppSettings,
  BackupPayload,
  Collection,
  CulturalItem,
  DictionaryEntry,
  ExtractionReport,
  FavoriteItem,
  LearningProgress,
  LoadedDatasets,
  PersonalNote,
  PhraseEntry,
  PronunciationGrammarData,
  RecentActivity,
  SearchHistoryItem,
  StorageSummary,
  StoredAudioBlob,
  TranscriptRecord,
  TranslationHistoryItem,
  VerifiedCorrection,
} from '../types';

const DB_NAME = 'runyankore_studio_db';
const DB_VERSION = 1;

const STORES = {
  favorites: 'favorites',
  collections: 'collections',
  notes: 'notes',
  translationHistory: 'translationHistory',
  searchHistory: 'searchHistory',
  transcripts: 'transcripts',
  verifiedCorrections: 'verifiedCorrections',
  learningProgress: 'learningProgress',
  audioBlobs: 'audioBlobs',
} as const;

type StoreName = (typeof STORES)[keyof typeof STORES];

const SETTINGS_KEY = 'rk_studio_settings_v1';
const RECENT_KEY = 'rk_studio_recent_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'system',
  textScale: 'md',
  preferredDialect: 'both',
  speechRate: 0.9,
  ttsVoiceURI: '',
  autoChunkLongAudio: true,
  showPhoneticHints: true,
  recordingQuality: 'voice-16k',
  dailyWordGoal: 5,
  strictOfflineMode: true,
};

export const DEFAULT_LEARNING_PROGRESS: LearningProgress = {
  id: 'default',
  xp: 0,
  streakDays: 0,
  lastActiveDate: '',
  wordsStudiedIds: [],
  riddlesSolvedIds: [],
  quizzesCompleted: 0,
  correctAnswers: 0,
  totalAnswers: 0,
  songsExploredIds: [],
  updatedAt: new Date().toISOString(),
};

let dbPromise: Promise<IDBDatabase> | null = null;
let cachedDatasets: LoadedDatasets | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable in this browser environment.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      (Object.values(STORES) as StoreName[]).forEach((name) => {
        if (!db.objectStoreNames.contains(name)) {
          db.createObjectStore(name, { keyPath: 'id' });
        }
      });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      dbPromise = null;
      reject(request.error ?? new Error('Failed to open local database.'));
    };
  });
  return dbPromise;
}

async function getAll<T>(storeName: StoreName): Promise<T[]> {
  try {
    const db = await openDb();
    return await new Promise<T[]>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as T[]) ?? []);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

async function putItem<T extends { id: string }>(storeName: StoreName, item: T): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).put(item);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function deleteItem(storeName: StoreName, id: string): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function getById<T>(storeName: StoreName, id: string): Promise<T | null> {
  try {
    const db = await openDb();
    return await new Promise<T | null>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).get(id);
      req.onsuccess = () => resolve((req.result as T | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

async function clearStore(storeName: StoreName): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

// LocalStorage helpers
export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage quota errors
  }
}

export function loadRecentActivity(): RecentActivity[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as RecentActivity[]) : [];
  } catch {
    return [];
  }
}

export function pushRecentActivity(
  entry: Omit<RecentActivity, 'id' | 'timestamp'>
): RecentActivity[] {
  const current = loadRecentActivity();
  const next: RecentActivity[] = [
    {
      ...entry,
      id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
    },
    ...current.filter((item) => !(item.type === entry.type && item.label === entry.label)),
  ].slice(0, 12);
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

// Dataset loader with byte-size tracking & in-memory cache
async function fetchJsonWithSize<T>(url: string): Promise<{ data: T; bytes: number }> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Could not load offline dataset ${url} (HTTP ${res.status})`);
  }
  const text = await res.text();
  const bytes = new Blob([text]).size;
  return { data: JSON.parse(text) as T, bytes };
}

export async function loadAllDatasets(
  onProgress?: (label: string, percent: number) => void
): Promise<LoadedDatasets> {
  if (cachedDatasets) {
    onProgress?.('Offline library ready', 100);
    return cachedDatasets;
  }

  onProgress?.('Loading pronunciation & grammar...', 15);
  const pg = await fetchJsonWithSize<PronunciationGrammarData>('/data/pronunciation_grammar.json');

  onProgress?.('Loading phrasebank & extraction audit...', 35);
  const [pb, er] = await Promise.all([
    fetchJsonWithSize<PhraseEntry[]>('/data/phrasebank.json'),
    fetchJsonWithSize<ExtractionReport>('/data/extraction_report.json'),
  ]);

  onProgress?.('Loading oral cultural archive...', 60);
  const cl = await fetchJsonWithSize<CulturalItem[]>('/data/cultural_library.json');

  onProgress?.('Loading complete Runyankore–Rukiga dictionary...', 85);
  const dict = await fetchJsonWithSize<DictionaryEntry[]>('/data/dictionary.json');

  const loaded: LoadedDatasets = {
    dictionary: dict.data,
    phrasebank: pb.data,
    pronunciationGrammar: pg.data,
    culturalLibrary: cl.data,
    extractionReport: er.data,
    sizesBytes: {
      dictionary: dict.bytes,
      phrasebank: pb.bytes,
      pronunciationGrammar: pg.bytes,
      culturalLibrary: cl.bytes,
      extractionReport: er.bytes,
      total: dict.bytes + pb.bytes + pg.bytes + cl.bytes + er.bytes,
    },
  };

  cachedDatasets = loaded;
  onProgress?.('Offline library ready', 100);
  return loaded;
}

export function getCachedDatasets(): LoadedDatasets | null {
  return cachedDatasets;
}

// CRUD wrappers
export const listFavorites = () => getAll<FavoriteItem>(STORES.favorites);
export const saveFavorite = (item: FavoriteItem) => putItem(STORES.favorites, item);
export const removeFavorite = (id: string) => deleteItem(STORES.favorites, id);

export const listCollections = () => getAll<Collection>(STORES.collections);
export const saveCollection = (item: Collection) => putItem(STORES.collections, item);
export const removeCollection = (id: string) => deleteItem(STORES.collections, id);

export const listNotes = () => getAll<PersonalNote>(STORES.notes);
export const saveNote = (item: PersonalNote) => putItem(STORES.notes, item);
export const removeNote = (id: string) => deleteItem(STORES.notes, id);

export async function listTranslationHistory(): Promise<TranslationHistoryItem[]> {
  const items = await getAll<TranslationHistoryItem>(STORES.translationHistory);
  return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
export const saveTranslationHistory = (item: TranslationHistoryItem) =>
  putItem(STORES.translationHistory, item);
export const removeTranslationHistory = (id: string) =>
  deleteItem(STORES.translationHistory, id);

export async function listSearchHistory(): Promise<SearchHistoryItem[]> {
  const items = await getAll<SearchHistoryItem>(STORES.searchHistory);
  return items.sort((a, b) => b.timestamp.localeCompare(a.timestamp)).slice(0, 25);
}
export async function recordSearchQuery(query: string): Promise<SearchHistoryItem[]> {
  const clean = query.trim();
  if (!clean) return listSearchHistory();
  const existing = await getAll<SearchHistoryItem>(STORES.searchHistory);
  const dup = existing.find((item) => item.query.toLowerCase() === clean.toLowerCase());
  if (dup) {
    await putItem(STORES.searchHistory, { ...dup, timestamp: new Date().toISOString() });
  } else {
    await putItem(STORES.searchHistory, {
      id: `srch_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      query: clean,
      timestamp: new Date().toISOString(),
    });
  }
  return listSearchHistory();
}
export const clearSearchHistory = () => clearStore(STORES.searchHistory);

export async function listTranscripts(): Promise<TranscriptRecord[]> {
  const items = await getAll<TranscriptRecord>(STORES.transcripts);
  return items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}
export const saveTranscript = (item: TranscriptRecord) => putItem(STORES.transcripts, item);
export async function removeTranscript(id: string): Promise<void> {
  await deleteItem(STORES.transcripts, id);
  await deleteItem(STORES.audioBlobs, id);
}

export async function listVerifiedCorrections(): Promise<VerifiedCorrection[]> {
  const items = await getAll<VerifiedCorrection>(STORES.verifiedCorrections);
  return items.sort((a, b) => b.verifiedAt.localeCompare(a.verifiedAt));
}
export const saveVerifiedCorrection = (item: VerifiedCorrection) =>
  putItem(STORES.verifiedCorrections, item);

export const saveAudioBlob = (item: StoredAudioBlob) => putItem(STORES.audioBlobs, item);
export const getAudioBlob = (id: string) => getById<StoredAudioBlob>(STORES.audioBlobs, id);

export async function loadLearningProgress(): Promise<LearningProgress> {
  const existing = await getById<LearningProgress>(STORES.learningProgress, 'default');
  return existing ? { ...DEFAULT_LEARNING_PROGRESS, ...existing } : { ...DEFAULT_LEARNING_PROGRESS };
}
export const saveLearningProgress = (progress: LearningProgress) =>
  putItem(STORES.learningProgress, progress);

// Storage inspection
export async function inspectStorage(): Promise<StorageSummary> {
  const [
    favorites,
    collections,
    notes,
    translationHistory,
    searchHistory,
    transcripts,
    verifiedCorrections,
    learningProgress,
    audioBlobs,
  ] = await Promise.all([
    getAll<FavoriteItem>(STORES.favorites),
    getAll<Collection>(STORES.collections),
    getAll<PersonalNote>(STORES.notes),
    getAll<TranslationHistoryItem>(STORES.translationHistory),
    getAll<SearchHistoryItem>(STORES.searchHistory),
    getAll<TranscriptRecord>(STORES.transcripts),
    getAll<VerifiedCorrection>(STORES.verifiedCorrections),
    getAll<LearningProgress>(STORES.learningProgress),
    getAll<StoredAudioBlob>(STORES.audioBlobs),
  ]);

  let browserEstimateUsageBytes: number | null = null;
  let browserEstimateQuotaBytes: number | null = null;
  if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
    try {
      const est = await navigator.storage.estimate();
      browserEstimateUsageBytes = typeof est.usage === 'number' ? est.usage : null;
      browserEstimateQuotaBytes = typeof est.quota === 'number' ? est.quota : null;
    } catch {
      // ignore
    }
  }

  return {
    indexedDbStores: {
      favorites: favorites.length,
      collections: collections.length,
      notes: notes.length,
      translationHistory: translationHistory.length,
      searchHistory: searchHistory.length,
      transcripts: transcripts.length,
      verifiedCorrections: verifiedCorrections.length,
      learningProgress: learningProgress.length,
      audioBlobs: audioBlobs.length,
    },
    audioBlobTotalBytes: audioBlobs.reduce((sum, item) => sum + (item.sizeBytes || item.blob?.size || 0), 0),
    datasetTotalBytes: cachedDatasets?.sizesBytes.total ?? 0,
    browserEstimateUsageBytes,
    browserEstimateQuotaBytes,
  };
}

// Backup & Restore (text records + settings; raw audio blobs remain device-local)
export async function exportBackupPayload(): Promise<BackupPayload> {
  const [
    favorites,
    collections,
    notes,
    translationHistory,
    searchHistory,
    transcripts,
    verifiedCorrections,
    learningProgress,
  ] = await Promise.all([
    listFavorites(),
    listCollections(),
    listNotes(),
    listTranslationHistory(),
    listSearchHistory(),
    listTranscripts(),
    listVerifiedCorrections(),
    loadLearningProgress(),
  ]);

  return {
    app: 'RUNYANKORE STUDIO',
    developer: 'TALENT BRUICE MYSTERY NKORE',
    signature: 'Aluta Continua · The Extra Ordinary Untold',
    version: '1.0.0',
    exportedAt: new Date().toISOString(),
    settings: loadSettings(),
    recentActivity: loadRecentActivity(),
    favorites,
    collections,
    notes,
    translationHistory,
    searchHistory,
    transcripts,
    verifiedCorrections,
    learningProgress,
  };
}

export async function importBackupPayload(rawJson: string): Promise<{ restoredCount: number }> {
  const parsed = JSON.parse(rawJson) as Partial<BackupPayload>;
  if (!parsed || typeof parsed !== 'object' || parsed.app !== 'RUNYANKORE STUDIO') {
    throw new Error('Invalid backup file. Select a JSON backup exported from RUNYANKORE STUDIO.');
  }

  let restoredCount = 0;

  if (parsed.settings) {
    saveSettings({ ...DEFAULT_SETTINGS, ...parsed.settings });
  }
  if (Array.isArray(parsed.recentActivity)) {
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(parsed.recentActivity.slice(0, 12)));
    } catch {
      // ignore
    }
  }

  if (Array.isArray(parsed.favorites)) {
    for (const item of parsed.favorites) {
      if (item?.id) {
        await saveFavorite(item);
        restoredCount++;
      }
    }
  }
  if (Array.isArray(parsed.collections)) {
    for (const item of parsed.collections) {
      if (item?.id) {
        await saveCollection(item);
        restoredCount++;
      }
    }
  }
  if (Array.isArray(parsed.notes)) {
    for (const item of parsed.notes) {
      if (item?.id) {
        await saveNote(item);
        restoredCount++;
      }
    }
  }
  if (Array.isArray(parsed.translationHistory)) {
    for (const item of parsed.translationHistory) {
      if (item?.id) {
        await saveTranslationHistory(item);
        restoredCount++;
      }
    }
  }
  if (Array.isArray(parsed.searchHistory)) {
    for (const item of parsed.searchHistory) {
      if (item?.id) {
        await putItem(STORES.searchHistory, item);
        restoredCount++;
      }
    }
  }
  if (Array.isArray(parsed.transcripts)) {
    for (const item of parsed.transcripts) {
      if (item?.id) {
        await saveTranscript({ ...item, hasAudioBlob: false });
        restoredCount++;
      }
    }
  }
  if (Array.isArray(parsed.verifiedCorrections)) {
    for (const item of parsed.verifiedCorrections) {
      if (item?.id) {
        await saveVerifiedCorrection(item);
        restoredCount++;
      }
    }
  }
  if (parsed.learningProgress) {
    await saveLearningProgress({ ...DEFAULT_LEARNING_PROGRESS, ...parsed.learningProgress, id: 'default' });
    restoredCount++;
  }

  return { restoredCount };
}

export async function wipeAllUserData(): Promise<void> {
  await Promise.all((Object.values(STORES) as StoreName[]).map((store) => clearStore(store)));
  try {
    localStorage.removeItem(SETTINGS_KEY);
    localStorage.removeItem(RECENT_KEY);
  } catch {
    // ignore
  }
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function downloadTextFile(filename: string, content: string, mimeType = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
