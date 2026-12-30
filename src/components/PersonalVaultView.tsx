import { useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Download,
  FileAudio,
  FolderPlus,
  NotebookPen,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  Collection,
  FavoriteItem,
  PersonalNote,
  TranscriptRecord,
} from '../types';
import { downloadTextFile, formatBytes } from '../db/storage';
import { ConfirmModalState, MetaLine, SectionHeader } from './SharedUI';

type VaultTab = 'favorites' | 'collections' | 'notes' | 'transcripts';

interface PersonalVaultViewProps {
  favorites: FavoriteItem[];
  collections: Collection[];
  notes: PersonalNote[];
  transcripts: TranscriptRecord[];
  onRemoveFavorite: (id: string) => void;
  onAssignFavoriteCollection: (favId: string, collectionId?: string) => void;
  onSaveCollection: (col: Collection) => void;
  onRemoveCollection: (id: string) => void;
  onSaveNote: (note: PersonalNote) => void;
  onRemoveNote: (id: string) => void;
  onOpenDictionaryEntry: (id: string) => void;
  onOpenCulturalItem: (id: string) => void;
  onOpenTranscribeTab: () => void;
  onExportBackup: () => Promise<string>;
  onImportBackup: (jsonText: string) => Promise<void>;
  onConfirmAction: (modal: ConfirmModalState) => void;
  onNotify: (text: string, tone?: 'success' | 'warning' | 'info') => void;
}

export function PersonalVaultView({
  favorites,
  collections,
  notes,
  transcripts,
  onRemoveFavorite,
  onAssignFavoriteCollection,
  onSaveCollection,
  onRemoveCollection,
  onSaveNote,
  onRemoveNote,
  onOpenDictionaryEntry,
  onOpenCulturalItem,
  onOpenTranscribeTab,
  onExportBackup,
  onImportBackup,
  onConfirmAction,
  onNotify,
}: PersonalVaultViewProps) {
  const [tab, setTab] = useState<VaultTab>('favorites');
  const [favFilter, setFavFilter] = useState<'all' | 'dictionary' | 'cultural' | 'translation'>('all');
  const [colFilter, setColFilter] = useState<string>('all');

  // Collection form
  const [colName, setColName] = useState('');
  const [colDesc, setColDesc] = useState('');

  // Note form
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteTag, setNoteTag] = useState('Vocabulary');
  const [noteBody, setNoteBody] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filteredFavorites = useMemo(() => {
    return favorites.filter((f) => {
      if (favFilter !== 'all' && f.kind !== favFilter) return false;
      if (colFilter !== 'all' && f.collectionId !== colFilter) return false;
      return true;
    });
  }, [favorites, favFilter, colFilter]);

  const handleCreateCollection = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = colName.trim();
    if (!trimmed) return;
    onSaveCollection({
      id: `col-${Date.now()}`,
      name: trimmed,
      description: colDesc.trim(),
      createdAt: new Date().toISOString(),
    });
    setColName('');
    setColDesc('');
    onNotify(`Collection "${trimmed}" created locally.`, 'success');
  };

  const handleSaveNoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim() && !noteBody.trim()) return;
    onSaveNote({
      id: editingNoteId ?? `note-${Date.now()}`,
      title: noteTitle.trim() || 'Untitled study note',
      body: noteBody.trim(),
      tag: noteTag.trim() || 'General',
      updatedAt: new Date().toISOString(),
    });
    setEditingNoteId(null);
    setNoteTitle('');
    setNoteBody('');
    setNoteTag('Vocabulary');
    onNotify(editingNoteId ? 'Note updated.' : 'Note saved locally.', 'success');
  };

  const handleExport = async () => {
    const json = await onExportBackup();
    const dateStamp = new Date().toISOString().slice(0, 10);
    downloadTextFile(`runyankore-studio-backup-${dateStamp}.json`, json, 'application/json');
    onNotify('Local backup JSON exported.', 'success');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      await onImportBackup(text);
      onNotify('Backup restored to local storage.', 'success');
    } catch {
      onNotify('Could not restore backup — invalid JSON format.', 'warning');
    } finally {
      e.target.value = '';
    }
  };

  const tabs: Array<{ id: VaultTab; label: string; count: number }> = [
    { id: 'favorites', label: 'Favourites', count: favorites.length },
    { id: 'collections', label: 'Collections', count: collections.length },
    { id: 'notes', label: 'Study notes', count: notes.length },
    { id: 'transcripts', label: 'Transcripts', count: transcripts.length },
  ];

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Personal Language Library"
        title="Your Local Vault"
        subtitle="Saved dictionary headwords, oral literature favourites, translations, custom collections, personal notes, and local transcript records — stored on this device."
        action={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex min-h-[44px] items-center gap-1.5 border border-border-light px-3 text-sm font-medium text-ink-light hover:bg-surface-muted-light dark:border-border-dark dark:text-ink-dark dark:hover:bg-surface-muted-dark"
            >
              <Download className="h-4 w-4" />
              Export JSON
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[44px] items-center gap-1.5 bg-forest px-3 text-sm font-medium text-white dark:bg-forest-bright dark:text-canvas-dark"
            >
              <Upload className="h-4 w-4" />
              Import JSON
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={handleImportFile}
            />
          </div>
        }
      />

      {/* Tabs */}
      <div className="flex gap-1 overflow-x-auto border-b border-border-light no-scrollbar dark:border-border-dark">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`min-h-[44px] shrink-0 border-b-2 px-4 text-sm font-medium transition ${
              tab === t.id
                ? 'border-forest text-forest dark:border-forest-bright dark:text-forest-bright'
                : 'border-transparent text-ink-muted-light hover:text-ink-light dark:text-ink-muted-dark dark:hover:text-ink-dark'
            }`}
          >
            {t.label}{' '}
            <span className="font-mono-tech tabular-nums text-xs opacity-75">({t.count})</span>
          </button>
        ))}
      </div>

      {tab === 'favorites' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={favFilter}
              onChange={(e) =>
                setFavFilter(e.target.value as 'all' | 'dictionary' | 'cultural' | 'translation')
              }
              className="min-h-[44px] border border-border-light bg-surface-light px-3 text-sm text-ink-light dark:border-border-dark dark:bg-surface-dark dark:text-ink-dark"
            >
              <option value="all">All kinds ({favorites.length})</option>
              <option value="dictionary">Dictionary words</option>
              <option value="cultural">Cultural items</option>
              <option value="translation">Saved translations</option>
            </select>
            <select
              value={colFilter}
              onChange={(e) => setColFilter(e.target.value)}
              className="min-h-[44px] border border-border-light bg-surface-light px-3 text-sm text-ink-light dark:border-border-dark dark:bg-surface-dark dark:text-ink-dark"
            >
              <option value="all">All collections</option>
              {collections.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {filteredFavorites.length === 0 ? (
            <div className="border border-dashed border-border-light bg-surface-light p-8 text-center dark:border-border-dark dark:bg-surface-dark">
              <Bookmark className="mx-auto h-6 w-6 text-ink-muted-light dark:text-ink-muted-dark" />
              <p className="mt-2 text-sm text-ink-muted-light dark:text-ink-muted-dark">
                No saved items match this filter yet. Bookmark dictionary entries, translations, or
                cultural library texts to build your offline collection.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border-light border border-border-light bg-surface-light dark:divide-border-dark dark:border-border-dark dark:bg-surface-dark">
              {filteredFavorites.map((fav) => (
                <div
                  key={fav.id}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <button
                      type="button"
                      onClick={() => {
                        if (fav.kind === 'dictionary') onOpenDictionaryEntry(fav.refId);
                        else if (fav.kind === 'cultural') onOpenCulturalItem(fav.refId);
                      }}
                      className="text-left font-display text-xl font-medium text-ink-light hover:text-forest dark:text-ink-dark dark:hover:text-forest-bright"
                    >
                      {fav.title}
                    </button>
                    <p className="text-sm text-ink-muted-light dark:text-ink-muted-dark">
                      {fav.subtitle}
                    </p>
                    <MetaLine
                      items={[
                        fav.kind,
                        fav.language,
                        new Date(fav.savedAt).toLocaleDateString(),
                      ]}
                    />
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {collections.length > 0 && (
                      <select
                        value={fav.collectionId ?? ''}
                        onChange={(e) =>
                          onAssignFavoriteCollection(fav.id, e.target.value || undefined)
                        }
                        aria-label="Assign collection"
                        className="min-h-[44px] border border-border-light bg-canvas-light px-2.5 text-xs text-ink-light dark:border-border-dark dark:bg-canvas-dark dark:text-ink-dark"
                      >
                        <option value="">No collection</option>
                        {collections.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    )}
                    <button
                      type="button"
                      onClick={() => onRemoveFavorite(fav.id)}
                      aria-label={`Remove ${fav.title}`}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center border border-border-light text-ink-muted-light hover:text-ochre dark:border-border-dark dark:text-ink-muted-dark dark:hover:text-ochre-bright"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'collections' && (
        <div className="space-y-6">
          <form
            onSubmit={handleCreateCollection}
            className="grid gap-3 border border-border-light bg-surface-light p-5 sm:grid-cols-3 dark:border-border-dark dark:bg-surface-dark"
          >
            <input
              type="text"
              value={colName}
              onChange={(e) => setColName(e.target.value)}
              placeholder="Collection name (e.g. Clinic phrases)"
              className="min-h-[44px] border border-border-light bg-canvas-light px-3 text-sm text-ink-light dark:border-border-dark dark:bg-canvas-dark dark:text-ink-dark"
            />
            <input
              type="text"
              value={colDesc}
              onChange={(e) => setColDesc(e.target.value)}
              placeholder="Short description (optional)"
              className="min-h-[44px] border border-border-light bg-canvas-light px-3 text-sm text-ink-light dark:border-border-dark dark:bg-canvas-dark dark:text-ink-dark"
            />
            <button
              type="submit"
              className="inline-flex min-h-[44px] items-center justify-center gap-2 bg-forest px-4 text-sm font-medium text-white dark:bg-forest-bright dark:text-canvas-dark"
            >
              <FolderPlus className="h-4 w-4" />
              Create collection
            </button>
          </form>

          {collections.length === 0 ? (
            <p className="text-sm text-ink-muted-light dark:text-ink-muted-dark">
              No collections yet. Create folders to group your favourite vocabulary and folktales.
            </p>
          ) : (
            <div className="divide-y divide-border-light border border-border-light bg-surface-light dark:divide-border-dark dark:border-border-dark dark:bg-surface-dark">
              {collections.map((col) => {
                const count = favorites.filter((f) => f.collectionId === col.id).length;
                return (
                  <div
                    key={col.id}
                    className="flex items-center justify-between gap-4 p-4"
                  >
                    <div>
                      <div className="font-medium text-ink-light dark:text-ink-dark">
                        {col.name}
                      </div>
                      <MetaLine
                        items={[
                          col.description || undefined,
                          `${count} saved item${count === 1 ? '' : 's'}`,
                        ]}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onConfirmAction({
                          open: true,
                          title: `Delete "${col.name}"?`,
                          body: 'Saved favourites inside this collection will remain in your vault without a folder.',
                          confirmLabel: 'Delete',
                          destructive: true,
                          onConfirm: () => onRemoveCollection(col.id),
                        })
                      }
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center border border-border-light text-ink-muted-light hover:text-ochre dark:border-border-dark dark:text-ink-muted-dark dark:hover:text-ochre-bright"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === 'notes' && (
        <div className="space-y-6">
          <form
            onSubmit={handleSaveNoteSubmit}
            className="space-y-3 border border-border-light bg-surface-light p-5 dark:border-border-dark dark:bg-surface-dark"
          >
            <div className="grid gap-3 sm:grid-cols-3">
              <input
                type="text"
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
                placeholder="Note title"
                className="min-h-[44px] border border-border-light bg-canvas-light px-3 text-sm text-ink-light sm:col-span-2 dark:border-border-dark dark:bg-canvas-dark dark:text-ink-dark"
              />
              <input
                type="text"
                value={noteTag}
                onChange={(e) => setNoteTag(e.target.value)}
                placeholder="Topic tag"
                className="min-h-[44px] border border-border-light bg-canvas-light px-3 text-sm text-ink-light dark:border-border-dark dark:bg-canvas-dark dark:text-ink-dark"
              />
            </div>
            <textarea
              rows={4}
              value={noteBody}
              onChange={(e) => setNoteBody(e.target.value)}
              placeholder="Write grammar observations, dialect differences, or personal practice sentences…"
              className="w-full border border-border-light bg-canvas-light p-3 text-sm text-ink-light dark:border-border-dark dark:bg-canvas-dark dark:text-ink-dark"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                className="inline-flex min-h-[44px] items-center gap-2 bg-forest px-4 text-sm font-medium text-white dark:bg-forest-bright dark:text-canvas-dark"
              >
                <NotebookPen className="h-4 w-4" />
                {editingNoteId ? 'Update note' : 'Save note'}
              </button>
              {editingNoteId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingNoteId(null);
                    setNoteTitle('');
                    setNoteBody('');
                    setNoteTag('Vocabulary');
                  }}
                  className="inline-flex min-h-[44px] items-center border border-border-light px-3.5 text-sm text-ink-light dark:border-border-dark dark:text-ink-dark"
                >
                  Cancel edit
                </button>
              )}
            </div>
          </form>

          {notes.length === 0 ? (
            <p className="text-sm text-ink-muted-light dark:text-ink-muted-dark">
              No personal study notes yet.
            </p>
          ) : (
            <div className="divide-y divide-border-light border border-border-light bg-surface-light dark:divide-border-dark dark:border-border-dark dark:bg-surface-dark">
              {notes.map((n) => (
                <div key={n.id} className="space-y-2 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="font-display text-xl text-ink-light dark:text-ink-dark">
                        {n.title}
                      </div>
                      <MetaLine items={[n.tag, new Date(n.updatedAt).toLocaleString()]} />
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingNoteId(n.id);
                          setNoteTitle(n.title);
                          setNoteTag(n.tag);
                          setNoteBody(n.body);
                        }}
                        className="min-h-[44px] border border-border-light px-3 text-xs font-medium text-ink-light dark:border-border-dark dark:text-ink-dark"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveNote(n.id)}
                        aria-label={`Delete ${n.title}`}
                        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center border border-border-light text-ink-muted-light hover:text-ochre dark:border-border-dark dark:text-ink-muted-dark dark:hover:text-ochre-bright"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink-light dark:text-ink-dark">
                    {n.body}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'transcripts' && (
        <div className="space-y-4">
          {transcripts.length === 0 ? (
            <div className="border border-dashed border-border-light bg-surface-light p-8 text-center dark:border-border-dark dark:bg-surface-dark">
              <FileAudio className="mx-auto h-6 w-6 text-ink-muted-light dark:text-ink-muted-dark" />
              <p className="mt-2 text-sm text-ink-muted-light dark:text-ink-muted-dark">
                No audio sessions saved yet. Record or import voice notes inside the Transcribe
                studio.
              </p>
              <button
                type="button"
                onClick={onOpenTranscribeTab}
                className="mt-4 inline-flex min-h-[44px] items-center bg-forest px-4 text-sm font-medium text-white dark:bg-forest-bright dark:text-canvas-dark"
              >
                Open Transcribe Studio
              </button>
            </div>
          ) : (
            <div className="divide-y divide-border-light border border-border-light bg-surface-light dark:divide-border-dark dark:border-border-dark dark:bg-surface-dark">
              {transcripts.map((tr) => (
                <div
                  key={tr.id}
                  className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-ink-light dark:text-ink-dark">{tr.title}</div>
                    <MetaLine
                      items={[
                        tr.sourceType,
                        `${Math.round(tr.durationSec)}s`,
                        `${tr.chunks.length} chunk${tr.chunks.length === 1 ? '' : 's'}`,
                        tr.hasAudioBlob ? formatBytes(tr.audioSizeBytes) : 'no audio blob',
                        new Date(tr.updatedAt).toLocaleDateString(),
                      ]}
                    />
                    {tr.fullText && (
                      <p className="mt-1 line-clamp-2 text-sm text-ink-muted-light dark:text-ink-muted-dark">
                        {tr.fullText}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={onOpenTranscribeTab}
                    className="inline-flex min-h-[44px] shrink-0 items-center border border-border-light px-3 text-sm text-ink-light dark:border-border-dark dark:text-ink-dark"
                  >
                    Manage in Transcribe
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
