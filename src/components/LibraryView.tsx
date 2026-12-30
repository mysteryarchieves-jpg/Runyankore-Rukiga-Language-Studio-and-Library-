import { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Bookmark,
  BookmarkCheck,
  Eye,
  EyeOff,
  BookOpen,
  Music,
  HelpCircle,
  MapPin,
  User,
  Calendar,
  FileText,
  ArrowLeft,
  ShieldAlert,
} from 'lucide-react';
import type { CulturalCategory, CulturalItem, CulturalLanguage, FavoriteItem } from '../types';
import { EditorialDivider, MetaLine, SectionHeader, SynthesizedAudioButton } from './SharedUI';

interface LibraryViewProps {
  items: CulturalItem[];
  favorites: FavoriteItem[];
  speechRate: number;
  ttsVoiceURI: string;
  initialSelectedItemId?: string | null;
  onClearInitialSelected?: () => void;
  onToggleFavorite: (item: CulturalItem) => void;
  onLogActivity: (label: string, detail: string) => void;
}

const LANGUAGES: { id: CulturalLanguage; label: string; note: string }[] = [
  {
    id: 'runyankore-rukiga',
    label: 'Runyankore–Rukiga',
    note: 'Primary library (Appendices A, D, G)',
  },
  {
    id: 'runyarwanda-rufumbira',
    label: 'Runyarwanda–Rufumbira',
    note: 'Strictly separated (Appendices B, E, H)',
  },
  {
    id: 'luganda',
    label: 'Luganda',
    note: 'Strictly separated (Appendices C, F, I)',
  },
];

const CATEGORIES: { id: CulturalCategory; label: string; icon: typeof HelpCircle }[] = [
  { id: 'riddles', label: 'Riddles', icon: HelpCircle },
  { id: 'songs', label: "Children's Songs", icon: Music },
  { id: 'folktales', label: 'Folktales', icon: BookOpen },
];

export default function LibraryView({
  items,
  favorites,
  speechRate,
  ttsVoiceURI,
  initialSelectedItemId,
  onClearInitialSelected,
  onToggleFavorite,
  onLogActivity,
}: LibraryViewProps) {
  const [language, setLanguage] = useState<CulturalLanguage>('runyankore-rukiga');
  const [category, setCategory] = useState<CulturalCategory>('riddles');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [revealAnswer, setRevealAnswer] = useState(false);

  const favoriteIds = useMemo(
    () => new Set(favorites.filter((f) => f.kind === 'cultural').map((f) => f.refId)),
    [favorites]
  );

  // Jump directly when navigated from HomeView
  useEffect(() => {
    if (!initialSelectedItemId) return;
    const match = items.find((item) => item.id === initialSelectedItemId);
    if (match) {
      setLanguage(match.language);
      setCategory(match.category);
      setSelectedId(match.id);
      setRevealAnswer(false);
    }
    onClearInitialSelected?.();
  }, [initialSelectedItemId, items, onClearInitialSelected]);

  const countsByLang = useMemo(() => {
    const out: Record<CulturalLanguage, Record<CulturalCategory, number>> = {
      'runyankore-rukiga': { riddles: 0, songs: 0, folktales: 0 },
      'runyarwanda-rufumbira': { riddles: 0, songs: 0, folktales: 0 },
      luganda: { riddles: 0, songs: 0, folktales: 0 },
    };
    for (const item of items) {
      out[item.language][item.category] += 1;
    }
    return out;
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (item.language !== language || item.category !== category) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        (item.englishTitle && item.englishTitle.toLowerCase().includes(q)) ||
        item.originalText.toLowerCase().includes(q) ||
        item.englishTranslation.toLowerCase().includes(q) ||
        (item.answerOriginal && item.answerOriginal.toLowerCase().includes(q)) ||
        (item.answerEnglish && item.answerEnglish.toLowerCase().includes(q)) ||
        item.informant.toLowerCase().includes(q)
      );
    });
  }, [items, language, category, query]);

  const activeItem = useMemo(() => {
    if (!selectedId) return null;
    return filteredItems.find((i) => i.id === selectedId) ?? items.find((i) => i.id === selectedId) ?? null;
  }, [selectedId, filteredItems, items]);

  const handleSelectItem = (item: CulturalItem) => {
    setSelectedId(item.id);
    setRevealAnswer(false);
    onLogActivity('Opened oral literature', `${item.title} (${item.language})`);
  };

  const activeLangMeta = LANGUAGES.find((l) => l.id === language)!;

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Oral Literature Archive · Mushengyezi (2013)"
        title="Cultural Library"
        subtitle="Complete bilingual riddles, children's songs, and folktales with strict linguistic separation across Appendices A–I."
      />

      {/* Strict language switcher */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {LANGUAGES.map((lang) => {
          const total =
            countsByLang[lang.id].riddles +
            countsByLang[lang.id].songs +
            countsByLang[lang.id].folktales;
          const active = language === lang.id;
          return (
            <button
              key={lang.id}
              type="button"
              onClick={() => {
                setLanguage(lang.id);
                setSelectedId(null);
                setRevealAnswer(false);
              }}
              className={`min-h-[60px] rounded-xl border p-3.5 text-left transition-colors ${
                active
                  ? 'border-forest bg-forest text-white dark:border-forest-bright dark:bg-forest-bright dark:text-canvas-dark'
                  : 'border-border-light bg-surface-light text-ink-light hover:border-forest/50 dark:border-border-dark dark:bg-surface-dark dark:text-ink-dark'
              }`}
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-display text-sm font-semibold">{lang.label}</span>
                <span className="font-mono-tech text-xs opacity-80 tabular-nums">{total}</span>
              </div>
              <p
                className={`mt-0.5 text-xs ${
                  active ? 'text-white/80 dark:text-canvas-dark/80' : 'text-ink-muted-light dark:text-ink-muted-dark'
                }`}
              >
                {lang.note}
              </p>
            </button>
          );
        })}
      </div>

      {/* Separation notice when browsing non-Runyankore–Rukiga */}
      {language !== 'runyankore-rukiga' && (
        <div className="flex items-start gap-3 rounded-xl border border-ochre/40 bg-ochre-soft/70 p-3.5 text-sm dark:border-ochre-bright/30 dark:bg-ochre-bright/10">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-ochre dark:text-ochre-bright" />
          <p className="text-ink-light dark:text-ink-dark">
            Viewing separated <strong>{activeLangMeta.label}</strong> section. Material here is
            never mixed into the Runyankore–Rukiga dictionary, translator, phrasebank, or learning
            drills.
          </p>
        </div>
      )}

      {/* Category tabs + search */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const active = category === cat.id;
            const count = countsByLang[language][cat.id];
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setCategory(cat.id);
                  setSelectedId(null);
                  setRevealAnswer(false);
                }}
                className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg border px-3.5 text-sm font-medium transition-colors ${
                  active
                    ? 'border-forest bg-forest-soft text-forest dark:border-forest-bright dark:bg-forest-bright/15 dark:text-forest-bright'
                    : 'border-border-light bg-surface-light text-ink-light hover:border-forest/40 dark:border-border-dark dark:bg-surface-dark dark:text-ink-dark'
                }`}
              >
                <Icon className="h-4 w-4" />
                {cat.label}
                <span className="font-mono-tech text-xs opacity-75 tabular-nums">({count})</span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted-light dark:text-ink-muted-dark" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search title, text, or informant…"
            className="min-h-[44px] w-full rounded-lg border border-border-light bg-surface-light pl-9 pr-3 text-sm text-ink-light focus:border-forest focus:outline-none dark:border-border-dark dark:bg-surface-dark dark:text-ink-dark"
          />
        </div>
      </div>

      {/* Master-detail grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div
          className={`space-y-2 lg:col-span-5 ${activeItem ? 'hidden lg:block' : 'block'}`}
        >
          <p className="text-xs font-medium text-ink-muted-light dark:text-ink-muted-dark">
            Showing {filteredItems.length} item{filteredItems.length === 1 ? '' : 's'} · Text only
            (no field audio bundled)
          </p>
          <div className="max-h-[65vh] divide-y divide-border-light overflow-y-auto rounded-xl border border-border-light bg-surface-light dark:divide-border-dark dark:border-border-dark dark:bg-surface-dark">
            {filteredItems.length === 0 ? (
              <p className="p-6 text-sm text-ink-muted-light dark:text-ink-muted-dark">
                No entries match your search in this section.
              </p>
            ) : (
              filteredItems.map((item) => {
                const isSelected = activeItem?.id === item.id;
                const isFav = favoriteIds.has(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectItem(item)}
                    className={`w-full p-4 text-left transition-colors ${
                      isSelected
                        ? 'bg-forest-soft/80 dark:bg-forest-bright/15'
                        : 'hover:bg-surface-muted-light/60 dark:hover:bg-surface-muted-dark/50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-display text-sm font-semibold text-ink-light dark:text-ink-dark">
                        {item.title}
                      </span>
                      {isFav && (
                        <BookmarkCheck className="h-4 w-4 shrink-0 text-forest dark:text-forest-bright" />
                      )}
                    </div>
                    {item.englishTitle && (
                      <p className="mt-0.5 text-xs text-ink-muted-light dark:text-ink-muted-dark">
                        {item.englishTitle}
                      </p>
                    )}
                    <p className="mt-1 line-clamp-2 text-xs text-ink-muted-light dark:text-ink-muted-dark">
                      {item.originalText}
                    </p>
                    <MetaLine
                      className="mt-1.5"
                      items={[item.localGenre, item.informant, item.sourceRef]}
                    />
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Detail reader */}
        <article
          className={`lg:col-span-7 ${activeItem ? 'block' : 'hidden lg:block'}`}
        >
          {!activeItem ? (
            <div className="rounded-xl border border-border-light bg-surface-light p-10 text-center dark:border-border-dark dark:bg-surface-dark">
              <BookOpen className="mx-auto mb-3 h-8 w-8 text-ink-muted-light dark:text-ink-muted-dark" />
              <p className="font-display text-lg font-medium text-ink-light dark:text-ink-dark">
                Select an entry to read
              </p>
              <p className="mt-1 text-sm text-ink-muted-light dark:text-ink-muted-dark">
                Includes original text, English translation, source attribution, and riddle answer
                reveal.
              </p>
            </div>
          ) : (
            <div className="space-y-5 rounded-xl border border-border-light bg-surface-light p-5 sm:p-6 dark:border-border-dark dark:bg-surface-dark">
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-forest lg:hidden dark:text-forest-bright"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to list
              </button>

              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-forest dark:text-forest-bright">
                    {activeItem.language === 'runyankore-rukiga'
                      ? 'Runyankore–Rukiga'
                      : activeItem.language === 'runyarwanda-rufumbira'
                        ? 'Runyarwanda–Rufumbira'
                        : 'Luganda'}{' '}
                    · {activeItem.localGenre}
                  </p>
                  <h2 className="font-display text-2xl font-bold leading-tight text-ink-light dark:text-ink-dark">
                    {activeItem.title}
                  </h2>
                  {activeItem.englishTitle && (
                    <p className="text-base text-ink-muted-light dark:text-ink-muted-dark">
                      {activeItem.englishTitle}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onToggleFavorite(activeItem)}
                  aria-label={
                    favoriteIds.has(activeItem.id) ? 'Remove from favorites' : 'Save to favorites'
                  }
                  className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg border border-border-light text-forest hover:bg-forest-soft dark:border-border-dark dark:text-forest-bright dark:hover:bg-forest-bright/15"
                >
                  {favoriteIds.has(activeItem.id) ? (
                    <BookmarkCheck className="h-5 w-5" />
                  ) : (
                    <Bookmark className="h-5 w-5" />
                  )}
                </button>
              </div>

              {activeItem.openingFormula && (
                <div className="rounded-lg border border-border-light bg-canvas-light p-3 text-sm italic text-ink-muted-light dark:border-border-dark dark:bg-canvas-dark dark:text-ink-muted-dark">
                  Opening formula: {activeItem.openingFormula}
                </div>
              )}

              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted-light dark:text-ink-muted-dark">
                  Original Text
                </h3>
                <p className="whitespace-pre-line font-sans text-base leading-relaxed text-ink-light dark:text-ink-dark">
                  {activeItem.originalText}
                </p>
                <div className="pt-1">
                  <SynthesizedAudioButton
                    text={activeItem.originalText.slice(0, 260)}
                    rate={speechRate}
                    voiceURI={ttsVoiceURI}
                    label="Synthesized preview"
                  />
                </div>
              </div>

              <EditorialDivider />

              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted-light dark:text-ink-muted-dark">
                  English Translation
                </h3>
                <p className="whitespace-pre-line text-sm leading-relaxed text-ink-muted-light dark:text-ink-muted-dark">
                  {activeItem.englishTranslation}
                </p>
              </div>

              {activeItem.category === 'riddles' &&
                (activeItem.answerOriginal || activeItem.answerEnglish) && (
                  <>
                    <EditorialDivider />
                    <div className="space-y-3">
                      <button
                        type="button"
                        onClick={() => setRevealAnswer((v) => !v)}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-forest px-4 text-sm font-semibold text-white hover:bg-forest/90 dark:bg-forest-bright dark:text-canvas-dark"
                      >
                        {revealAnswer ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                        {revealAnswer ? 'Hide Answer' : 'Reveal Riddle Answer'}
                      </button>

                      {revealAnswer && (
                        <div className="rounded-lg border border-forest/30 bg-forest-soft/70 p-4 dark:border-forest-bright/30 dark:bg-forest-bright/10">
                          {activeItem.answerOriginal && (
                            <p className="font-display text-lg font-semibold text-ink-light dark:text-ink-dark">
                              {activeItem.answerOriginal}
                            </p>
                          )}
                          {activeItem.answerEnglish && (
                            <p className="mt-1 text-sm text-ink-muted-light dark:text-ink-muted-dark">
                              {activeItem.answerEnglish}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </>
                )}

              {activeItem.culturalNotes && (
                <>
                  <EditorialDivider />
                  <div className="space-y-1.5">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted-light dark:text-ink-muted-dark">
                      Cultural Notes
                    </h3>
                    <p className="text-sm leading-relaxed text-ink-muted-light dark:text-ink-muted-dark">
                      {activeItem.culturalNotes}
                    </p>
                  </div>
                </>
              )}

              <EditorialDivider />

              {/* Full source attribution */}
              <div className="grid grid-cols-1 gap-2.5 text-xs text-ink-muted-light sm:grid-cols-2 dark:text-ink-muted-dark">
                <div className="flex items-start gap-2">
                  <User className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>
                    <strong className="text-ink-light dark:text-ink-dark">Informant:</strong>{' '}
                    {activeItem.informant}
                    {activeItem.informantCode ? ` (${activeItem.informantCode})` : ''}
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>
                    <strong className="text-ink-light dark:text-ink-dark">Location:</strong>{' '}
                    {activeItem.location || 'Not recorded'}
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <Calendar className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>
                    <strong className="text-ink-light dark:text-ink-dark">Date:</strong>{' '}
                    {activeItem.date || 'Not recorded'}
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>
                    <strong className="text-ink-light dark:text-ink-dark">Source:</strong>{' '}
                    {activeItem.source} · {activeItem.sourceRef}
                  </span>
                </div>
              </div>
              <p className="text-xs italic text-ink-muted-light dark:text-ink-muted-dark">
                Collector: {activeItem.collector} · Audio status: Text only (no authentic field
                recording bundled in this archive).
              </p>
            </div>
          )}
        </article>
      </div>
    </div>
  );
}
