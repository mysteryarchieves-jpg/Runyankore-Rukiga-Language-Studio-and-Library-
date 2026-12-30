import { useEffect, useMemo, useState } from 'react';
import {
  Search,
  X,
  Bookmark,
  BookmarkCheck,
  ChevronLeft,
  ChevronRight,
  History,
  Trash2,
} from 'lucide-react';
import type {
  Dialect,
  DictionaryEntry,
  FavoriteItem,
  SearchHistoryItem,
} from '../types';
import { analyzeRunyankorePronunciation } from '../engines/pronunciation';
import { MetaLine, SectionHeader, SynthesizedAudioButton } from './SharedUI';

export interface DictionaryViewProps {
  entries: DictionaryEntry[];
  favorites: FavoriteItem[];
  searchHistory: SearchHistoryItem[];
  speechRate: number;
  ttsVoiceURI: string;
  showPhoneticHints: boolean;
  initialSelectedId?: string | null;
  onClearInitialSelected?: () => void;
  onRecordSearch: (query: string) => void;
  onClearSearchHistory: () => void;
  onToggleFavorite: (entry: DictionaryEntry) => void;
  onLogActivity: (label: string, detail: string) => void;
}

const PAGE_SIZE = 36;
const DIALECT_FILTERS: { id: 'all' | Dialect; label: string }[] = [
  { id: 'all', label: 'All dialects' },
  { id: 'shared', label: 'Shared NK/KG' },
  { id: 'runyankore', label: 'Runyankore (NK)' },
  { id: 'rukiga', label: 'Rukiga (KG)' },
];

export function DictionaryView({
  entries,
  favorites,
  searchHistory,
  speechRate,
  ttsVoiceURI,
  showPhoneticHints,
  initialSelectedId,
  onClearInitialSelected,
  onRecordSearch,
  onClearSearchHistory,
  onToggleFavorite,
  onLogActivity,
}: DictionaryViewProps) {
  const [query, setQuery] = useState('');
  const [dialectFilter, setDialectFilter] = useState<'all' | Dialect>('all');
  const [letterFilter, setLetterFilter] = useState<string>('ALL');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<DictionaryEntry | null>(null);
  const [showHistory, setShowHistory] = useState(false);

  const favIds = useMemo(() => {
    const s = new Set<string>();
    for (const f of favorites) {
      if (f.kind === 'dictionary') s.add(f.refId);
    }
    return s;
  }, [favorites]);

  const availableLetters = useMemo(() => {
    const set = new Set<string>();
    for (const e of entries) {
      if (e.letter) set.add(e.letter.toUpperCase());
    }
    return Array.from(set).sort();
  }, [entries]);

  useEffect(() => {
    if (!initialSelectedId) return;
    const match = entries.find((e) => e.id === initialSelectedId);
    if (match) {
      setSelected(match);
      onClearInitialSelected?.();
    }
  }, [initialSelectedId, entries, onClearInitialSelected]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list: DictionaryEntry[] = [];
    for (const entry of entries) {
      if (dialectFilter !== 'all' && entry.dialect !== dialectFilter) continue;
      if (letterFilter !== 'ALL' && entry.letter.toUpperCase() !== letterFilter) continue;
      if (q) {
        const hw = entry.headword.toLowerCase();
        const mn = entry.meaning.toLowerCase();
        const add = entry.additionalMeanings?.join(' ').toLowerCase() || '';
        const pl = entry.plural?.toLowerCase() || '';
        const sg = entry.singular?.toLowerCase() || '';
        const vr = entry.variant?.toLowerCase() || '';
        if (
          !hw.includes(q) &&
          !mn.includes(q) &&
          !add.includes(q) &&
          !pl.includes(q) &&
          !sg.includes(q) &&
          !vr.includes(q)
        ) {
          continue;
        }
      }
      list.push(entry);
    }
    if (q) {
      list.sort((a, b) => {
        const ah = a.headword.toLowerCase();
        const bh = b.headword.toLowerCase();
        const aExact = ah === q ? 0 : ah.startsWith(q) ? 1 : 2;
        const bExact = bh === q ? 0 : bh.startsWith(q) ? 1 : 2;
        if (aExact !== bExact) return aExact - bExact;
        return ah.localeCompare(bh);
      });
    }
    return list;
  }, [entries, query, dialectFilter, letterFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const selectedAnalysis = useMemo(() => {
    if (!selected) return null;
    return analyzeRunyankorePronunciation(selected.headword);
  }, [selected]);

  const relatedEntries = useMemo(() => {
    if (!selected) return [];
    const stem = selected.headword.toLowerCase().replace(/^oku|^okw|^omu|^aba|^eki|^ebi|^oru|^aka|^obu/, '');
    if (stem.length < 3) return [];
    const out: DictionaryEntry[] = [];
    for (const e of entries) {
      if (e.id === selected.id) continue;
      if (e.headword.toLowerCase().includes(stem)) {
        out.push(e);
        if (out.length >= 8) break;
      }
    }
    return out;
  }, [selected, entries]);

  const handleSelectEntry = (entry: DictionaryEntry) => {
    setSelected(entry);
    onLogActivity(entry.headword, entry.meaning.slice(0, 80));
  };

  const handleSubmitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      onRecordSearch(query.trim());
    }
    setPage(1);
    setShowHistory(false);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Offline Runyankore–Rukiga Lexicon"
        title="Dictionary"
        subtitle={`${entries.length.toLocaleString()} indexed entries extracted from Kavunuuzi (UNESCO/Makerere 2009) and supplementary manual tables.`}
      />

      {/* Search & Filters */}
      <div className="space-y-3">
        <form onSubmit={handleSubmitSearch} className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search Runyankore–Rukiga headword, plural, or English meaning..."
              className="w-full min-h-[44px] pl-10 pr-10 rounded-md border border-[var(--color-border-light)] dark:border-[var(--color-border-dark)] bg-[var(--color-surface-light)] dark:bg-[var(--color-surface-dark)] text-sm focus:outline-none focus:border-[var(--color-forest)] dark:focus:border-[var(--color-forest-bright)]"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setPage(1);
                }}
                aria-label="Clear search"
                className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[40px] min-h-[40px] flex items-center justify-center text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => setShowHistory((v) => !v)}
            className="min-h-[44px] px-4 rounded-md border border-[var(--color-border-light)] dark:border-[var(--color-border-dark)] bg-[var(--color-surface-light)] dark:bg-[var(--color-surface-dark)] text-sm font-medium inline-flex items-center justify-center gap-2 hover:bg-[var(--color-surface-muted-light)] dark:hover:bg-[var(--color-surface-muted-dark)]"
          >
            <History className="w-4 h-4" />
            <span>History ({searchHistory.length})</span>
          </button>
        </form>

        {showHistory && (
          <div className="rounded-md border border-[var(--color-border-light)] dark:border-[var(--color-border-dark)] bg-[var(--color-surface-light)] dark:bg-[var(--color-surface-dark)] p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)]">
                Recent lookups
              </span>
              {searchHistory.length > 0 && (
                <button
                  type="button"
                  onClick={onClearSearchHistory}
                  className="text-xs text-[var(--color-ochre)] dark:text-[var(--color-ochre-bright)] inline-flex items-center gap-1 min-h-[32px] px-2 hover:underline"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear</span>
                </button>
              )}
            </div>
            {searchHistory.length === 0 ? (
              <p className="text-xs text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)]">
                No recent search queries yet.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {searchHistory.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setQuery(item.query);
                      setPage(1);
                      setShowHistory(false);
                    }}
                    className="min-h-[36px] px-3 rounded-md border border-[var(--color-border-light)] dark:border-[var(--color-border-dark)] text-xs hover:border-[var(--color-forest)]"
                  >
                    {item.query}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Dialect Filter Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1 border-b border-[var(--color-border-light)] dark:border-[var(--color-border-dark)]">
            {DIALECT_FILTERS.map((f) => {
              const active = dialectFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    setDialectFilter(f.id);
                    setPage(1);
                  }}
                  className={`min-h-[40px] px-3 text-xs font-medium border-b-2 -mb-px transition-colors ${
                    active
                      ? 'border-[var(--color-forest)] dark:border-[var(--color-forest-bright)] text-[var(--color-forest)] dark:text-[var(--color-forest-bright)]'
                      : 'border-transparent text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)] hover:text-[var(--color-ink-light)] dark:hover:text-[var(--color-ink-dark)]'
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
          <p className="text-xs tabular-nums text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)]">
            {filtered.length.toLocaleString()} matching {filtered.length === 1 ? 'entry' : 'entries'}
          </p>
        </div>

        {/* A-Z Jump Strip */}
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-1">
          <button
            type="button"
            onClick={() => {
              setLetterFilter('ALL');
              setPage(1);
            }}
            className={`min-w-[40px] min-h-[36px] px-2 rounded text-xs font-semibold shrink-0 transition-colors ${
              letterFilter === 'ALL'
                ? 'bg-[var(--color-forest)] dark:bg-[var(--color-forest-bright)] text-white dark:text-[#0C1210]'
                : 'text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)] hover:bg-[var(--color-surface-muted-light)] dark:hover:bg-[var(--color-surface-muted-dark)]'
            }`}
          >
            ALL
          </button>
          {availableLetters.map((ltr) => (
            <button
              key={ltr}
              type="button"
              onClick={() => {
                setLetterFilter(ltr);
                setPage(1);
              }}
              className={`min-w-[34px] min-h-[36px] px-1.5 rounded text-xs font-semibold shrink-0 transition-colors ${
                letterFilter === ltr
                  ? 'bg-[var(--color-forest)] dark:bg-[var(--color-forest-bright)] text-white dark:text-[#0C1210]'
                  : 'text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)] hover:bg-[var(--color-surface-muted-light)] dark:hover:bg-[var(--color-surface-muted-dark)]'
              }`}
            >
              {ltr}
            </button>
          ))}
        </div>
      </div>

      {/* Split Results + Detail */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-3">
          {pageItems.length === 0 ? (
            <div className="rounded-lg border border-[var(--color-border-light)] dark:border-[var(--color-border-dark)] bg-[var(--color-surface-light)] dark:bg-[var(--color-surface-dark)] p-8 text-center">
              <p className="text-sm font-medium">No dictionary entries matched your filters.</p>
              <p className="text-xs text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)] mt-1">
                Try clearing the letter filter or searching a partial stem.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--color-border-light)] dark:divide-[var(--color-border-dark)] border border-[var(--color-border-light)] dark:border-[var(--color-border-dark)] rounded-lg overflow-hidden bg-[var(--color-surface-light)] dark:bg-[var(--color-surface-dark)]">
              {pageItems.map((entry) => {
                const isActive = selected?.id === entry.id;
                const isFav = favIds.has(entry.id);
                return (
                  <li key={entry.id}>
                    <button
                      type="button"
                      onClick={() => handleSelectEntry(entry)}
                      className={`w-full text-left px-4 py-3.5 transition-colors flex items-start justify-between gap-3 ${
                        isActive
                          ? 'bg-[var(--color-forest-soft)] dark:bg-[#163026]'
                          : 'hover:bg-[var(--color-surface-muted-light)] dark:hover:bg-[var(--color-surface-muted-dark)]'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline flex-wrap gap-x-2 gap-y-0.5">
                          <span className="font-display text-lg font-semibold text-[var(--color-ink-light)] dark:text-[var(--color-ink-dark)]">
                            {entry.headword}
                            {entry.homograph ? (
                              <sub className="text-[11px] font-sans ml-0.5 text-[var(--color-ochre)] dark:text-[var(--color-ochre-bright)]">
                                {entry.homograph}
                              </sub>
                            ) : null}
                          </span>
                          <span className="text-xs italic text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)]">
                            {entry.pos}
                          </span>
                          {entry.dialect !== 'shared' && (
                            <span className="text-[11px] uppercase tracking-wider font-semibold text-[var(--color-ochre)] dark:text-[var(--color-ochre-bright)]">
                              {entry.dialect === 'runyankore' ? 'NK' : 'KG'}
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)] line-clamp-2 mt-0.5">
                          {entry.meaning}
                        </p>
                      </div>
                      {isFav && (
                        <BookmarkCheck className="w-4 h-4 text-[var(--color-forest)] dark:text-[var(--color-forest-bright)] shrink-0 mt-1" />
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="min-h-[44px] px-3.5 rounded-md border border-[var(--color-border-light)] dark:border-[var(--color-border-dark)] text-sm font-medium inline-flex items-center gap-1 disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Prev</span>
              </button>
              <span className="text-xs tabular-nums text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)]">
                Page {safePage} of {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="min-h-[44px] px-3.5 rounded-md border border-[var(--color-border-light)] dark:border-[var(--color-border-dark)] text-sm font-medium inline-flex items-center gap-1 disabled:opacity-40"
              >
                <span>Next</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Rich Detail Panel */}
        <div className="lg:col-span-5 lg:sticky lg:top-6">
          {selected ? (
            <article className="rounded-lg border border-[var(--color-border-light)] dark:border-[var(--color-border-dark)] bg-[var(--color-surface-light)] dark:bg-[var(--color-surface-dark)] p-6 space-y-5">
              <div className="flex items-start justify-between gap-3 pb-4 border-b border-[var(--color-border-light)] dark:border-[var(--color-border-dark)]">
                <div className="min-w-0">
                  <h3 className="font-display text-3xl font-semibold break-words">
                    {selected.headword}
                    {selected.homograph ? (
                      <sub className="text-sm font-sans ml-1 text-[var(--color-ochre)] dark:text-[var(--color-ochre-bright)]">
                        {selected.homograph}
                      </sub>
                    ) : null}
                  </h3>
                  <MetaLine
                    className="mt-1"
                    items={[
                      selected.pos,
                      selected.dialect === 'shared'
                        ? 'Shared NK/KG'
                        : selected.dialect === 'runyankore'
                          ? 'Runyankore (NK)'
                          : 'Rukiga (KG)',
                      selected.nounClass ? `Class ${selected.nounClass}` : undefined,
                    ]}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => onToggleFavorite(selected)}
                  className="min-w-[44px] min-h-[44px] rounded-md border border-[var(--color-border-light)] dark:border-[var(--color-border-dark)] flex items-center justify-center hover:border-[var(--color-forest)] shrink-0"
                  aria-label={favIds.has(selected.id) ? 'Remove from favorites' : 'Save to favorites'}
                >
                  {favIds.has(selected.id) ? (
                    <BookmarkCheck className="w-5 h-5 text-[var(--color-forest)] dark:text-[var(--color-forest-bright)]" />
                  ) : (
                    <Bookmark className="w-5 h-5" />
                  )}
                </button>
              </div>

              <div className="space-y-2">
                <h4 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)]">
                  Definition
                </h4>
                <p className="text-base leading-relaxed text-[var(--color-ink-light)] dark:text-[var(--color-ink-dark)]">
                  {selected.meaning}
                </p>
                {selected.additionalMeanings && selected.additionalMeanings.length > 0 && (
                  <ul className="list-disc pl-5 text-sm text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)] space-y-1">
                    {selected.additionalMeanings.map((m, i) => (
                      <li key={i}>{m}</li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Grammar / Lexical Metadata */}
              {(selected.singular ||
                selected.plural ||
                selected.variant ||
                selected.etymology ||
                selected.usage ||
                selected.note) && (
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm pt-3 border-t border-[var(--color-border-light)] dark:border-[var(--color-border-dark)]">
                  {selected.singular && (
                    <div>
                      <dt className="text-[11px] uppercase tracking-wider text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)]">
                        Singular
                      </dt>
                      <dd className="font-medium mt-0.5">{selected.singular}</dd>
                    </div>
                  )}
                  {selected.plural && (
                    <div>
                      <dt className="text-[11px] uppercase tracking-wider text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)]">
                        Plural
                      </dt>
                      <dd className="font-medium mt-0.5">{selected.plural}</dd>
                    </div>
                  )}
                  {selected.variant && (
                    <div>
                      <dt className="text-[11px] uppercase tracking-wider text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)]">
                        Variant
                      </dt>
                      <dd className="font-medium mt-0.5">{selected.variant}</dd>
                    </div>
                  )}
                  {selected.usage && (
                    <div>
                      <dt className="text-[11px] uppercase tracking-wider text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)]">
                        Usage
                      </dt>
                      <dd className="font-medium mt-0.5">{selected.usage}</dd>
                    </div>
                  )}
                  {selected.etymology && (
                    <div className="sm:col-span-2">
                      <dt className="text-[11px] uppercase tracking-wider text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)]">
                        Etymology
                      </dt>
                      <dd className="mt-0.5">{selected.etymology}</dd>
                    </div>
                  )}
                  {selected.note && (
                    <div className="sm:col-span-2">
                      <dt className="text-[11px] uppercase tracking-wider text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)]">
                        Source Note
                      </dt>
                      <dd className="mt-0.5">{selected.note}</dd>
                    </div>
                  )}
                </dl>
              )}

              {/* Examples */}
              {selected.examples && selected.examples.length > 0 && (
                <div className="pt-3 border-t border-[var(--color-border-light)] dark:border-[var(--color-border-dark)] space-y-2.5">
                  <h4 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)]">
                    Examples
                  </h4>
                  {selected.examples.map((ex, i) => (
                    <div key={i} className="space-y-0.5">
                      <p className="text-sm font-medium italic">“{ex.runyankore}”</p>
                      <p className="text-xs text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)]">
                        {ex.english}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {/* Phonetic Breakdown & Synthesized Preview */}
              {showPhoneticHints && selectedAnalysis && (
                <div className="pt-3 border-t border-[var(--color-border-light)] dark:border-[var(--color-border-dark)] space-y-2.5">
                  <h4 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)]">
                    Rule-Based Pronunciation Breakdown
                  </h4>
                  <div className="font-mono-tech text-sm space-y-1 bg-[var(--color-surface-muted-light)] dark:bg-[var(--color-surface-muted-dark)] rounded-md p-3">
                    <p>
                      <span className="text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)]">Syllables:</span>{' '}
                      {selectedAnalysis.syllableDisplay}
                    </p>
                    <p>
                      <span className="text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)]">IPA approx:</span>{' '}
                      {selectedAnalysis.ipaApprox}
                    </p>
                    <p className="font-sans text-xs text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)] pt-1">
                      {selectedAnalysis.englishGuide}
                    </p>
                  </div>
                  {selected.pronunciationNote && (
                    <p className="text-xs text-[var(--color-ochre)] dark:text-[var(--color-ochre-bright)]">
                      Source pronunciation key: {selected.pronunciationNote}
                    </p>
                  )}
                  <SynthesizedAudioButton
                    text={selected.headword}
                    rate={speechRate}
                    voiceURI={ttsVoiceURI}
                    label="Synthesized preview"
                  />
                </div>
              )}

              {/* Cross References & Related */}
              {selected.crossRefs && selected.crossRefs.length > 0 && (
                <div className="pt-3 border-t border-[var(--color-border-light)] dark:border-[var(--color-border-dark)] space-y-2">
                  <h4 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)]">
                    Cross-References
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {selected.crossRefs.map((ref, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setQuery(ref);
                          setLetterFilter('ALL');
                          setPage(1);
                        }}
                        className="min-h-[34px] px-2.5 rounded border border-[var(--color-border-light)] dark:border-[var(--color-border-dark)] text-xs font-medium hover:border-[var(--color-forest)]"
                      >
                        {ref}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {relatedEntries.length > 0 && (
                <div className="pt-3 border-t border-[var(--color-border-light)] dark:border-[var(--color-border-dark)] space-y-2">
                  <h4 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)]">
                    Related Words
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {relatedEntries.map((rel) => (
                      <button
                        key={rel.id}
                        type="button"
                        onClick={() => handleSelectEntry(rel)}
                        className="min-h-[34px] px-2.5 rounded border border-[var(--color-border-light)] dark:border-[var(--color-border-dark)] text-xs hover:border-[var(--color-forest)]"
                      >
                        {rel.headword}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <p className="pt-3 border-t border-[var(--color-border-light)] dark:border-[var(--color-border-dark)] text-[11px] text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)]">
                Attribution: {selected.source} ({selected.sourceRef})
              </p>
            </article>
          ) : (
            <div className="rounded-lg border border-dashed border-[var(--color-border-light)] dark:border-[var(--color-border-dark)] p-8 text-center">
              <p className="font-display text-xl text-[var(--color-ink-light)] dark:text-[var(--color-ink-dark)]">
                Select an entry
              </p>
              <p className="text-xs text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)] mt-1.5 leading-relaxed">
                Tap any word to view full definitions, noun class, examples, dialect marker,
                rule-based syllable breakdown, source reference, and related entries.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
