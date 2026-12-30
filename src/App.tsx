import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft } from 'lucide-react';
import type {
  AppSettings,
  Collection,
  CulturalItem,
  DictionaryEntry,
  FavoriteItem,
  LearningProgress,
  LoadedDatasets,
  MoreSubView,
  PersonalNote,
  RecentActivity,
  SearchHistoryItem,
  TabId,
  TranscriptRecord,
  TranslationHistoryItem,
  VerifiedCorrection,
} from './types';
import type { TranslationResult } from './engines/translator';
import {
  DEFAULT_LEARNING_PROGRESS,
  DEFAULT_SETTINGS,
  clearSearchHistory,
  exportBackupPayload,
  importBackupPayload,
  listCollections,
  listFavorites,
  listNotes,
  listSearchHistory,
  listTranscripts,
  listTranslationHistory,
  listVerifiedCorrections,
  loadAllDatasets,
  loadLearningProgress,
  loadRecentActivity,
  loadSettings,
  pushRecentActivity,
  recordSearchQuery,
  removeCollection,
  removeFavorite,
  removeNote,
  removeTranscript,
  removeTranslationHistory,
  saveCollection,
  saveFavorite,
  saveLearningProgress,
  saveNote,
  saveSettings,
  saveTranscript,
  saveTranslationHistory,
  saveVerifiedCorrection,
  wipeAllUserData,
} from './db/storage';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { usePWAInstall } from './hooks/usePWAInstall';
import { LayoutShell } from './components/LayoutShell';
import { HomeView } from './components/HomeView';
import { DictionaryView } from './components/DictionaryView';
import { TranslateView } from './components/TranslateView';
import TranscribeView from './components/TranscribeView';
import LibraryView from './components/LibraryView';
import PronunciationLabView from './components/PronunciationLabView';
import { LearningCentreView } from './components/LearningCentreView';
import { PersonalVaultView } from './components/PersonalVaultView';
import { MoreSettingsView } from './components/MoreSettingsView';
import {
  ConfirmModal,
  ConfirmModalState,
  ToastBanner,
  ToastMessage,
} from './components/SharedUI';

const TEXT_SCALE_PX: Record<AppSettings['textScale'], string> = {
  sm: '14.5px',
  md: '16px',
  lg: '17.5px',
  xl: '19px',
};

export default function App() {
  const isOnline = useOnlineStatus();
  const { canInstall, promptInstall } = usePWAInstall();

  const [loading, setLoading] = useState(true);
  const [loadLabel, setLoadLabel] = useState('Initializing offline language corpus…');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [datasets, setDatasets] = useState<LoadedDatasets | null>(null);

  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [activeMoreView, setActiveMoreView] = useState<MoreSubView>('menu');

  const [selectedDictId, setSelectedDictId] = useState<string | undefined>(undefined);
  const [selectedCulturalId, setSelectedCulturalId] = useState<string | undefined>(undefined);

  // Local persisted state
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [recentActivity, setRecentActivity] = useState<RecentActivity[]>(() => loadRecentActivity());
  const [favorites, setFavorites] = useState<FavoriteItem[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [notes, setNotes] = useState<PersonalNote[]>([]);
  const [translationHistory, setTranslationHistory] = useState<TranslationHistoryItem[]>([]);
  const [searchHistory, setSearchHistory] = useState<SearchHistoryItem[]>([]);
  const [transcripts, setTranscripts] = useState<TranscriptRecord[]>([]);
  const [corrections, setCorrections] = useState<VerifiedCorrection[]>([]);
  const [progress, setProgress] = useState<LearningProgress>(DEFAULT_LEARNING_PROGRESS);

  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [confirmModal, setConfirmModal] = useState<ConfirmModalState | null>(null);

  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false,
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const listener = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    mq.addEventListener('change', listener);
    return () => mq.removeEventListener('change', listener);
  }, []);

  const isDark =
    settings.theme === 'dark' || (settings.theme === 'system' && systemPrefersDark);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', isDark);
    root.style.fontSize = TEXT_SCALE_PX[settings.textScale];
  }, [isDark, settings.textScale]);

  const notify = useCallback(
    (text: string, tone: ToastMessage['tone'] = 'info') => {
      setToast({ id: Date.now(), text, tone });
    },
    [],
  );

  const hydrateUserStores = useCallback(async () => {
    const [
      favs,
      cols,
      nts,
      tHist,
      sHist,
      trList,
      corrList,
      prog,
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
    setFavorites(favs);
    setCollections(cols);
    setNotes(nts);
    setTranslationHistory(tHist);
    setSearchHistory(sHist);
    setTranscripts(trList);
    setCorrections(corrList);
    setProgress(prog);
    setSettings(loadSettings());
    setRecentActivity(loadRecentActivity());
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await loadAllDatasets((label) => {
          if (!cancelled) setLoadLabel(label);
        });
        if (cancelled) return;
        setDatasets(data);
        await hydrateUserStores();
        setLoading(false);
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err instanceof Error
              ? err.message
              : 'Failed to load offline Runyankore–Rukiga data files.',
          );
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [hydrateUserStores]);

  const handleUpdateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next);
      return next;
    });
  }, []);

  const handleToggleTheme = useCallback(() => {
    handleUpdateSettings({ theme: isDark ? 'light' : 'dark' });
  }, [handleUpdateSettings, isDark]);

  const handleLogActivity = useCallback(
    (entry: Omit<RecentActivity, 'id' | 'timestamp'>) => {
      setRecentActivity(pushRecentActivity(entry));
    },
    [],
  );

  const handleSelectTab = useCallback((tab: TabId) => {
    setActiveTab(tab);
    if (tab === 'more') setActiveMoreView('menu');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleSelectMoreSubView = useCallback((view: MoreSubView) => {
    setActiveTab('more');
    setActiveMoreView(view);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleOpenDictionaryEntry = useCallback((id: string) => {
    setSelectedDictId(id);
    setActiveTab('dictionary');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleOpenCulturalItem = useCallback((id: string) => {
    setSelectedCulturalId(id);
    setActiveTab('library');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleToggleFavorite = useCallback(
    async (item: FavoriteItem) => {
      const exists = favorites.some((f) => f.id === item.id);
      if (exists) {
        await removeFavorite(item.id);
        setFavorites((prev) => prev.filter((f) => f.id !== item.id));
        notify(`Removed "${item.title}" from vault.`, 'info');
      } else {
        await saveFavorite(item);
        setFavorites((prev) => [item, ...prev.filter((f) => f.id !== item.id)]);
        notify(`Saved "${item.title}" to vault.`, 'success');
      }
    },
    [favorites, notify],
  );

  const handleRemoveFavoriteById = useCallback(
    async (id: string) => {
      await removeFavorite(id);
      setFavorites((prev) => prev.filter((f) => f.id !== id));
    },
    [],
  );

  const handleAssignCollection = useCallback(
    async (favId: string, collectionId?: string) => {
      const target = favorites.find((f) => f.id === favId);
      if (!target) return;
      const updated = { ...target, collectionId };
      await saveFavorite(updated);
      setFavorites((prev) => prev.map((f) => (f.id === favId ? updated : f)));
    },
    [favorites],
  );

  const handleSaveCollection = useCallback(async (col: Collection) => {
    await saveCollection(col);
    setCollections((prev) => [col, ...prev.filter((c) => c.id !== col.id)]);
  }, []);

  const handleRemoveCollection = useCallback(async (id: string) => {
    await removeCollection(id);
    setCollections((prev) => prev.filter((c) => c.id !== id));
    setFavorites((prev) =>
      prev.map((f) => (f.collectionId === id ? { ...f, collectionId: undefined } : f)),
    );
  }, []);

  const handleSaveNote = useCallback(async (note: PersonalNote) => {
    await saveNote(note);
    setNotes((prev) => [note, ...prev.filter((n) => n.id !== note.id)]);
  }, []);

  const handleRemoveNote = useCallback(async (id: string) => {
    await removeNote(id);
    setNotes((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const handleRecordSearch = useCallback(async (query: string) => {
    const trimmed = query.trim();
    if (!trimmed) return;
    await recordSearchQuery(trimmed);
    setSearchHistory(await listSearchHistory());
  }, []);

  const handleClearSearchHistory = useCallback(async () => {
    await clearSearchHistory();
    setSearchHistory([]);
  }, []);

  const handleSaveTranslationHistory = useCallback(async (item: TranslationHistoryItem) => {
    await saveTranslationHistory(item);
    setTranslationHistory((prev) => [item, ...prev.filter((h) => h.id !== item.id)]);
  }, []);

  const handleDeleteTranslationHistory = useCallback(async (id: string) => {
    await removeTranslationHistory(id);
    setTranslationHistory((prev) => prev.filter((h) => h.id !== id));
  }, []);

  const handleSaveTranscript = useCallback(async (rec: TranscriptRecord) => {
    await saveTranscript(rec);
    setTranscripts((prev) => [rec, ...prev.filter((t) => t.id !== rec.id)]);
  }, []);

  const handleDeleteTranscript = useCallback(async (id: string) => {
    await removeTranscript(id);
    setTranscripts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const handleSaveCorrection = useCallback(async (corr: VerifiedCorrection) => {
    await saveVerifiedCorrection(corr);
    setCorrections((prev) => [corr, ...prev.filter((c) => c.id !== corr.id)]);
  }, []);

  const handleUpdateProgress = useCallback(async (next: LearningProgress) => {
    setProgress(next);
    await saveLearningProgress(next);
  }, []);

  const handleExportBackup = useCallback(async () => {
    const payload = await exportBackupPayload();
    return JSON.stringify(payload, null, 2);
  }, []);

  const handleImportBackup = useCallback(
    async (jsonText: string) => {
      await importBackupPayload(jsonText);
      await hydrateUserStores();
    },
    [hydrateUserStores],
  );

  const handleWipeAllData = useCallback(async () => {
    await wipeAllUserData();
    setFavorites([]);
    setCollections([]);
    setNotes([]);
    setTranslationHistory([]);
    setSearchHistory([]);
    setTranscripts([]);
    setCorrections([]);
    setProgress(DEFAULT_LEARNING_PROGRESS);
    setSettings(DEFAULT_SETTINGS);
    setRecentActivity([]);
    notify('All local user data erased.', 'success');
  }, [notify]);

  const handleInstallApp = useCallback(async () => {
    const accepted = await promptInstall();
    if (accepted) notify('Runyankore Studio installed for offline use.', 'success');
  }, [promptInstall, notify]);

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-canvas-light px-6 text-center text-ink-light dark:bg-canvas-dark dark:text-ink-dark">
        <div className="max-w-sm space-y-4">
          <img
            src="/icon.svg"
            alt="Runyankore Studio emblem"
            className="mx-auto h-16 w-16"
          />
          <h1 className="font-display text-3xl font-semibold tracking-tight">
            RUNYANKORE STUDIO
          </h1>
          <p className="text-xs uppercase tracking-[0.16em] text-ochre dark:text-ochre-bright">
            Runyankore–Rukiga First
          </p>
          <p className="text-sm text-ink-muted-light dark:text-ink-muted-dark">{loadLabel}</p>
          <p className="pt-4 text-xs text-ink-muted-light dark:text-ink-muted-dark">
            Created by TALENT BRUICE MYSTERY NKORE · Aluta Continua
          </p>
        </div>
      </div>
    );
  }

  if (loadError || !datasets) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-canvas-light px-6 text-center text-ink-light dark:bg-canvas-dark dark:text-ink-dark">
        <div className="max-w-md space-y-3 border border-border-light bg-surface-light p-6 dark:border-border-dark dark:bg-surface-dark">
          <h1 className="font-display text-2xl font-semibold">Unable to load offline corpus</h1>
          <p className="text-sm text-ink-muted-light dark:text-ink-muted-dark">
            {loadError || 'Required local data files in /data/ were missing.'}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="min-h-[44px] bg-forest px-4 text-sm font-medium text-white dark:bg-forest-bright dark:text-canvas-dark"
          >
            Retry loading
          </button>
        </div>
      </div>
    );
  }

  return (
    <LayoutShell
      activeTab={activeTab}
      activeMoreView={activeMoreView}
      onSelectTab={handleSelectTab}
      onSelectMoreSubView={handleSelectMoreSubView}
      isOnline={isOnline}
      strictOfflineMode={settings.strictOfflineMode}
      isDark={isDark}
      onToggleTheme={handleToggleTheme}
      canInstall={canInstall}
      onInstallApp={handleInstallApp}
    >
      {activeTab === 'home' && (
        <HomeView
          datasets={datasets}
          progress={progress}
          recentActivity={recentActivity}
          speechRate={settings.speechRate}
          ttsVoiceURI={settings.ttsVoiceURI}
          onNavigateTab={handleSelectTab}
          onNavigateMore={handleSelectMoreSubView}
          onOpenDictionaryEntry={(entry: DictionaryEntry) => handleOpenDictionaryEntry(entry.id)}
          onOpenCulturalItem={(item: CulturalItem) => handleOpenCulturalItem(item.id)}
        />
      )}

      {activeTab === 'dictionary' && (
        <DictionaryView
          entries={datasets.dictionary}
          favorites={favorites}
          searchHistory={searchHistory}
          speechRate={settings.speechRate}
          ttsVoiceURI={settings.ttsVoiceURI}
          showPhoneticHints={settings.showPhoneticHints}
          initialSelectedId={selectedDictId}
          onClearInitialSelected={() => setSelectedDictId(undefined)}
          onRecordSearch={handleRecordSearch}
          onClearSearchHistory={handleClearSearchHistory}
          onToggleFavorite={(entry: DictionaryEntry) => {
            void handleToggleFavorite({
              id: `dict_${entry.id}`,
              kind: 'dictionary',
              refId: entry.id,
              title: entry.headword,
              subtitle: entry.meaning,
              language: entry.dialect,
              savedAt: new Date().toISOString(),
              payload: { pos: entry.pos, source: entry.source },
            });
          }}
          onLogActivity={(label: string, detail: string) =>
            handleLogActivity({ type: 'dictionary', label, detail })
          }
        />
      )}

      {activeTab === 'translate' && (
        <TranslateView
          dictionary={datasets.dictionary}
          phrasebank={datasets.phrasebank}
          pronunciationGrammar={datasets.pronunciationGrammar}
          preferredDialect={settings.preferredDialect}
          speechRate={settings.speechRate}
          ttsVoiceURI={settings.ttsVoiceURI}
          history={translationHistory}
          onSaveHistory={handleSaveTranslationHistory}
          onDeleteHistory={handleDeleteTranslationHistory}
          onSaveTranslationFavorite={(result: TranslationResult) => {
            void handleToggleFavorite({
              id: `trans_${result.direction}_${result.sourceText.trim().toLowerCase().slice(0, 48)}`,
              kind: 'translation',
              refId: `${result.direction}:${result.sourceText.trim()}`,
              title: result.sourceText,
              subtitle: result.translatedText,
              language: result.direction === 'en-to-rk' ? 'runyankore-rukiga' : 'english',
              savedAt: new Date().toISOString(),
              payload: {
                direction: result.direction,
                method: result.method,
                confidenceLabel: result.confidenceLabel,
              },
            });
          }}
          onJumpToDictionaryEntry={handleOpenDictionaryEntry}
          onNotify={notify}
        />
      )}

      {activeTab === 'transcribe' && (
        <TranscribeView
          transcripts={transcripts}
          corrections={corrections}
          preferredDialect={settings.preferredDialect}
          recordingQuality={settings.recordingQuality}
          autoChunkLongAudio={settings.autoChunkLongAudio}
          onSaveTranscript={handleSaveTranscript}
          onDeleteTranscript={handleDeleteTranscript}
          onSaveCorrection={handleSaveCorrection}
          onConfirmAction={setConfirmModal}
          onNotify={notify}
        />
      )}

      {activeTab === 'library' && (
        <LibraryView
          items={datasets.culturalLibrary}
          favorites={favorites}
          speechRate={settings.speechRate}
          ttsVoiceURI={settings.ttsVoiceURI}
          initialSelectedItemId={selectedCulturalId}
          onClearInitialSelected={() => setSelectedCulturalId(undefined)}
          onToggleFavorite={(item: CulturalItem) => {
            void handleToggleFavorite({
              id: `cult_${item.id}`,
              kind: 'cultural',
              refId: item.id,
              title: item.title,
              subtitle: item.englishTitle || item.englishTranslation.slice(0, 100),
              language: item.language,
              savedAt: new Date().toISOString(),
              payload: {
                category: item.category,
                localGenre: item.localGenre,
                source: item.source,
                sourceRef: item.sourceRef,
              },
            });
          }}
          onLogActivity={(label: string, detail: string) =>
            handleLogActivity({ type: 'library', label, detail })
          }
        />
      )}

      {activeTab === 'more' && (
        <div className="space-y-6">
          {(activeMoreView === 'lab' ||
            activeMoreView === 'learning' ||
            activeMoreView === 'vault') && (
            <button
              type="button"
              onClick={() => setActiveMoreView('menu')}
              className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-ink-muted-light hover:text-ink-light dark:text-ink-muted-dark dark:hover:text-ink-dark"
            >
              <ChevronLeft className="h-4 w-4" />
              Back to More
            </button>
          )}

          {activeMoreView === 'lab' && (
            <PronunciationLabView
              data={datasets.pronunciationGrammar}
              speechRate={settings.speechRate}
              ttsVoiceURI={settings.ttsVoiceURI}
            />
          )}

          {activeMoreView === 'learning' && (
            <LearningCentreView
              dictionary={datasets.dictionary}
              phrasebank={datasets.phrasebank}
              culturalLibrary={datasets.culturalLibrary}
              pronunciationGrammar={datasets.pronunciationGrammar}
              progress={progress}
              dailyWordGoal={settings.dailyWordGoal}
              speechRate={settings.speechRate}
              ttsVoiceURI={settings.ttsVoiceURI}
              onUpdateProgress={handleUpdateProgress}
              onOpenDictionaryEntry={handleOpenDictionaryEntry}
              onOpenCulturalItem={handleOpenCulturalItem}
              onNotify={notify}
            />
          )}

          {activeMoreView === 'vault' && (
            <PersonalVaultView
              favorites={favorites}
              collections={collections}
              notes={notes}
              transcripts={transcripts}
              onRemoveFavorite={handleRemoveFavoriteById}
              onAssignFavoriteCollection={handleAssignCollection}
              onSaveCollection={handleSaveCollection}
              onRemoveCollection={handleRemoveCollection}
              onSaveNote={handleSaveNote}
              onRemoveNote={handleRemoveNote}
              onOpenDictionaryEntry={handleOpenDictionaryEntry}
              onOpenCulturalItem={handleOpenCulturalItem}
              onOpenTranscribeTab={() => handleSelectTab('transcribe')}
              onExportBackup={handleExportBackup}
              onImportBackup={handleImportBackup}
              onConfirmAction={setConfirmModal}
              onNotify={notify}
            />
          )}

          {(activeMoreView === 'menu' ||
            activeMoreView === 'qa' ||
            activeMoreView === 'docs' ||
            activeMoreView === 'settings' ||
            activeMoreView === 'about') && (
            <MoreSettingsView
              subView={activeMoreView}
              onSelectSubView={setActiveMoreView}
              datasets={datasets}
              settings={settings}
              onUpdateSettings={handleUpdateSettings}
              isOnline={isOnline}
              onExportBackup={handleExportBackup}
              onImportBackup={handleImportBackup}
              onWipeAllData={handleWipeAllData}
              onConfirmAction={setConfirmModal}
              onNotify={notify}
            />
          )}
        </div>
      )}

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
      <ConfirmModal modal={confirmModal} onClose={() => setConfirmModal(null)} />
    </LayoutShell>
  );
}
