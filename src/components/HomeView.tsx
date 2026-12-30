import {
  BookOpen,
  Languages,
  Mic,
  ScrollText,
  FlaskConical,
  GraduationCap,
  Bookmark,
  FileCode2,
  ArrowRight,
  Clock,
  Sparkles,
} from 'lucide-react';
import type {
  CulturalItem,
  DictionaryEntry,
  LearningProgress,
  LoadedDatasets,
  MoreSubView,
  RecentActivity,
  TabId,
} from '../types';
import { getWordOfTheDay } from '../engines/learning';
import { MetaLine, SectionHeader, SynthesizedAudioButton } from './SharedUI';

export interface HomeViewProps {
  datasets: LoadedDatasets;
  progress: LearningProgress;
  recentActivity: RecentActivity[];
  speechRate: number;
  ttsVoiceURI: string;
  onNavigateTab: (tab: TabId) => void;
  onNavigateMore: (view: MoreSubView) => void;
  onOpenDictionaryEntry: (entry: DictionaryEntry) => void;
  onOpenCulturalItem: (item: CulturalItem) => void;
}

export function HomeView({
  datasets,
  progress,
  recentActivity,
  speechRate,
  ttsVoiceURI,
  onNavigateTab,
  onNavigateMore,
  onOpenDictionaryEntry,
  onOpenCulturalItem,
}: HomeViewProps) {
  const wordOfDay = getWordOfTheDay(datasets.dictionary);
  const rkItems = datasets.culturalLibrary.filter(
    (item) => item.language === 'runyankore-rukiga'
  );
  const daySeed = Math.floor(Date.now() / 86400000);
  const featuredCultural = rkItems.length > 0 ? rkItems[daySeed % rkItems.length] : null;
  const accuracy =
    progress.totalAnswers > 0
      ? Math.round((progress.correctAnswers / progress.totalAnswers) * 100)
      : null;

  const quickModules: {
    title: string;
    detail: string;
    icon: React.ComponentType<{ className?: string }>;
    action: () => void;
  }[] = [
    {
      title: 'Dictionary',
      detail: `${datasets.dictionary.length.toLocaleString()} indexed entries`,
      icon: BookOpen,
      action: () => onNavigateTab('dictionary'),
    },
    {
      title: 'Translate',
      detail: `${datasets.phrasebank.length.toLocaleString()} offline pairs EN ↔ RK`,
      icon: Languages,
      action: () => onNavigateTab('translate'),
    },
    {
      title: 'Transcribe',
      detail: 'Record, chunk & edit audio locally',
      icon: Mic,
      action: () => onNavigateTab('transcribe'),
    },
    {
      title: 'Cultural Library',
      detail: 'Separated A–I oral literature archive',
      icon: ScrollText,
      action: () => onNavigateTab('library'),
    },
    {
      title: 'Pronunciation Lab',
      detail: 'Vowels, 22 consonant slides & grammar',
      icon: FlaskConical,
      action: () => onNavigateMore('lab'),
    },
    {
      title: 'Learning Centre',
      detail: 'Daily vocab, quizzes & riddles',
      icon: GraduationCap,
      action: () => onNavigateMore('learning'),
    },
    {
      title: 'Personal Vault',
      detail: 'Saved words, notes & JSON backup',
      icon: Bookmark,
      action: () => onNavigateMore('vault'),
    },
    {
      title: 'Android & ASR Docs',
      detail: 'Architecture, pipeline & QA report',
      icon: FileCode2,
      action: () => onNavigateMore('docs'),
    },
  ];

  return (
    <div className="space-y-10">
      {/* Editorial Highlands Hero */}
      <section className="relative overflow-hidden rounded-lg border border-[var(--color-border-light)] dark:border-[var(--color-border-dark)] min-h-[300px] sm:min-h-[340px] flex items-end">
        <img
          src="/assets/aistudio/IMG_20240611_101714_702__1__0c134287.jpg"
          alt="Misty southwestern Uganda highlands"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0A1310]/95 via-[#0A1310]/65 to-[#0A1310]/25" />

        <div className="relative z-10 w-full p-6 sm:p-8 lg:p-10 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#D4A14E] mb-2">
              Runyankore–Rukiga First · Offline Digital Language Ecosystem
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-semibold tracking-tight text-[#F6F7F4] leading-[1.08]">
              RUNYANKORE STUDIO
            </h1>
            <p className="text-sm sm:text-base text-[#D7E2DC] mt-3 max-w-xl leading-relaxed">
              A complete offline library, lexicon, translator, pronunciation laboratory,
              transcription workspace, and cultural preservation archive for southwestern Uganda.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigateTab('dictionary')}
                className="min-h-[44px] px-5 rounded-md bg-[#34A882] text-[#0A1310] text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#46BC95] transition-colors"
              >
                <BookOpen className="w-4 h-4" />
                <span>Explore Dictionary</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('translate')}
                className="min-h-[44px] px-5 rounded-md border border-[#F6F7F4]/35 text-[#F6F7F4] text-sm font-medium inline-flex items-center gap-2 hover:bg-white/10 transition-colors"
              >
                <Languages className="w-4 h-4" />
                <span>Open Translator</span>
              </button>
            </div>
          </div>

          {/* Creator Signature */}
          <div className="flex items-center gap-3.5 pt-4 lg:pt-0 border-t lg:border-t-0 lg:border-l border-white/20 lg:pl-6 shrink-0">
            <img
              src="/assets/aistudio/IMG-20261012-WA0030__1__55e0a924.jpg"
              alt="TALENT BRUICE MYSTERY NKORE"
              className="w-14 h-14 rounded-md object-cover object-top border border-white/30"
            />
            <div>
              <p className="text-[10px] uppercase tracking-[0.18em] text-[#D4A14E] font-semibold">
                Developer & Creator
              </p>
              <p className="text-sm font-semibold text-[#F6F7F4] tracking-wide">
                TALENT BRUICE MYSTERY NKORE
              </p>
              <p className="font-display italic text-xs text-[#D7E2DC]">
                Aluta Continua · The Extra Ordinary Untold
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Word of the Day + Learning Progress */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-lg border border-[var(--color-border-light)] dark:border-[var(--color-border-dark)] bg-[var(--color-surface-light)] dark:bg-[var(--color-surface-dark)] p-6">
          <div className="flex items-start justify-between gap-4 pb-3 border-b border-[var(--color-border-light)] dark:border-[var(--color-border-dark)]">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--color-ochre)] dark:text-[var(--color-ochre-bright)]">
                Ekigambo ky’Eizooba · Word of the Day
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold mt-1 text-[var(--color-ink-light)] dark:text-[var(--color-ink-dark)]">
                {wordOfDay ? wordOfDay.headword : '—'}
              </h2>
            </div>
            {wordOfDay && (
              <button
                type="button"
                onClick={() => onOpenDictionaryEntry(wordOfDay)}
                className="min-h-[44px] px-3.5 rounded-md border border-[var(--color-border-light)] dark:border-[var(--color-border-dark)] text-xs font-medium inline-flex items-center gap-1.5 hover:border-[var(--color-forest)] dark:hover:border-[var(--color-forest-bright)] transition-colors shrink-0"
              >
                <span>Open entry</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {wordOfDay ? (
            <div className="mt-4 space-y-3">
              <MetaLine
                items={[
                  wordOfDay.pos,
                  wordOfDay.dialect === 'shared'
                    ? 'Shared Runyankore–Rukiga'
                    : wordOfDay.dialect === 'runyankore'
                      ? 'Runyankore'
                      : 'Rukiga',
                  wordOfDay.nounClass ? `Class ${wordOfDay.nounClass}` : undefined,
                  wordOfDay.sourceRef,
                ]}
              />
              <p className="text-base text-[var(--color-ink-light)] dark:text-[var(--color-ink-dark)] leading-relaxed">
                {wordOfDay.meaning}
              </p>
              {wordOfDay.examples && wordOfDay.examples.length > 0 && (
                <div className="pt-2 border-t border-[var(--color-border-light)]/70 dark:border-[var(--color-border-dark)]/70">
                  <p className="text-sm font-medium italic text-[var(--color-ink-light)] dark:text-[var(--color-ink-dark)]">
                    “{wordOfDay.examples[0].runyankore}”
                  </p>
                  <p className="text-xs text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)] mt-0.5">
                    {wordOfDay.examples[0].english}
                  </p>
                </div>
              )}
              <div className="pt-2">
                <SynthesizedAudioButton
                  text={wordOfDay.headword}
                  rate={speechRate}
                  voiceURI={ttsVoiceURI}
                  label="Listen (preview)"
                />
              </div>
            </div>
          ) : (
            <p className="text-sm text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)] mt-4">
              Dictionary entries are loading.
            </p>
          )}
        </div>

        {/* Local Progress Ledger */}
        <div className="lg:col-span-5 rounded-lg border border-[var(--color-border-light)] dark:border-[var(--color-border-dark)] bg-[var(--color-surface-light)] dark:bg-[var(--color-surface-dark)] p-6 flex flex-col justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--color-forest)] dark:text-[var(--color-forest-bright)]">
              Local Learning Ledger
            </p>
            <h2 className="font-display text-2xl font-semibold mt-1">
              Your Study Progress
            </h2>
            <div className="grid grid-cols-2 gap-x-6 gap-y-4 mt-5 tabular-nums">
              <div className="pt-3 border-t border-[var(--color-border-light)] dark:border-[var(--color-border-dark)]">
                <p className="text-2xl font-semibold font-display">{progress.xp}</p>
                <p className="text-xs text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)]">
                  Experience points
                </p>
              </div>
              <div className="pt-3 border-t border-[var(--color-border-light)] dark:border-[var(--color-border-dark)]">
                <p className="text-2xl font-semibold font-display">{progress.streakDays}d</p>
                <p className="text-xs text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)]">
                  Study streak
                </p>
              </div>
              <div className="pt-3 border-t border-[var(--color-border-light)] dark:border-[var(--color-border-dark)]">
                <p className="text-2xl font-semibold font-display">
                  {progress.wordsStudiedIds.length}
                </p>
                <p className="text-xs text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)]">
                  Words studied
                </p>
              </div>
              <div className="pt-3 border-t border-[var(--color-border-light)] dark:border-[var(--color-border-dark)]">
                <p className="text-2xl font-semibold font-display">
                  {accuracy !== null ? `${accuracy}%` : '—'}
                </p>
                <p className="text-xs text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)]">
                  Quiz accuracy ({progress.quizzesCompleted} done)
                </p>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigateMore('learning')}
            className="mt-6 min-h-[44px] w-full rounded-md bg-[var(--color-forest)] dark:bg-[var(--color-forest-bright)] text-white dark:text-[#0C1210] text-sm font-semibold inline-flex items-center justify-center gap-2 hover:opacity-90 transition-opacity"
          >
            <Sparkles className="w-4 h-4" />
            <span>Open Learning Centre</span>
          </button>
        </div>
      </section>

      {/* Quick-Access Module Index */}
      <section className="space-y-4">
        <SectionHeader
          eyebrow="Workspace"
          title="All Offline Modules"
          subtitle="Every dictionary, translation, study, and cultural archive tool runs locally from the bundled datasets."
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-[var(--color-border-light)] dark:bg-[var(--color-border-dark)] border border-[var(--color-border-light)] dark:border-[var(--color-border-dark)] rounded-lg overflow-hidden">
          {quickModules.map((mod) => {
            const Icon = mod.icon;
            return (
              <button
                key={mod.title}
                type="button"
                onClick={mod.action}
                className="text-left p-5 bg-[var(--color-surface-light)] dark:bg-[var(--color-surface-dark)] hover:bg-[var(--color-surface-muted-light)] dark:hover:bg-[var(--color-surface-muted-dark)] transition-colors flex flex-col gap-2 min-h-[112px]"
              >
                <div className="flex items-center justify-between w-full">
                  <Icon className="w-5 h-5 text-[var(--color-forest)] dark:text-[var(--color-forest-bright)]" />
                  <ArrowRight className="w-4 h-4 text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)]" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[var(--color-ink-light)] dark:text-[var(--color-ink-dark)]">
                    {mod.title}
                  </h3>
                  <p className="text-xs text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)] mt-0.5 leading-snug">
                    {mod.detail}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Featured Runyankore-Rukiga Cultural Item + Recent Activity */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-lg border border-[var(--color-border-light)] dark:border-[var(--color-border-dark)] bg-[var(--color-surface-light)] dark:bg-[var(--color-surface-dark)] p-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--color-ochre)] dark:text-[var(--color-ochre-bright)]">
            Featured Runyankore–Rukiga Oral Literature
          </p>
          {featuredCultural ? (
            <div className="mt-2 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-display text-2xl font-semibold">
                  {featuredCultural.title}
                </h3>
                <button
                  type="button"
                  onClick={() => onOpenCulturalItem(featuredCultural)}
                  className="min-h-[44px] px-3.5 rounded-md border border-[var(--color-border-light)] dark:border-[var(--color-border-dark)] text-xs font-medium inline-flex items-center gap-1.5 hover:border-[var(--color-forest)] shrink-0"
                >
                  <span>Read</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <MetaLine
                items={[
                  featuredCultural.localGenre,
                  featuredCultural.category,
                  featuredCultural.informant,
                  featuredCultural.location,
                ]}
              />
              <p className="text-sm text-[var(--color-ink-light)] dark:text-[var(--color-ink-dark)] line-clamp-4 whitespace-pre-line leading-relaxed">
                {featuredCultural.originalText}
              </p>
              <p className="text-sm italic text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)] line-clamp-3 whitespace-pre-line">
                {featuredCultural.englishTranslation}
              </p>
              <p className="text-[11px] text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)] pt-2 border-t border-[var(--color-border-light)] dark:border-[var(--color-border-dark)]">
                Source: {featuredCultural.source} ({featuredCultural.sourceRef}) · Strictly separated from Runyarwanda–Rufumbira and Luganda archives.
              </p>
            </div>
          ) : (
            <p className="text-sm text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)] mt-2">
              Cultural archive ready inside the Library tab.
            </p>
          )}
        </div>

        <div className="lg:col-span-5 rounded-lg border border-[var(--color-border-light)] dark:border-[var(--color-border-dark)] bg-[var(--color-surface-light)] dark:bg-[var(--color-surface-dark)] p-6">
          <div className="flex items-center gap-2 mb-3">
            <Clock className="w-4 h-4 text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)]" />
            <h3 className="text-sm font-semibold uppercase tracking-[0.14em] text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)]">
              Recent Activity
            </h3>
          </div>
          {recentActivity.length === 0 ? (
            <p className="text-sm text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)] leading-relaxed">
              Your dictionary lookups, translations, cultural reads, and practice sessions will appear here locally.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--color-border-light)] dark:divide-[var(--color-border-dark)]">
              {recentActivity.slice(0, 6).map((item) => (
                <li key={item.id} className="py-2.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-sm font-medium text-[var(--color-ink-light)] dark:text-[var(--color-ink-dark)] truncate">
                      {item.label}
                    </p>
                    <span className="text-[11px] uppercase tracking-wider text-[var(--color-ochre)] dark:text-[var(--color-ochre-bright)] shrink-0">
                      {item.type}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)] truncate mt-0.5">
                    {item.detail}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Corpus Provenance Strip */}
      <footer className="pt-6 border-t border-[var(--color-border-light)] dark:border-[var(--color-border-dark)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)]">
        <p className="tabular-nums">
          {datasets.extractionReport.totals.dictionaryEntries.toLocaleString()} dictionary entries
          <span className="mx-1.5">·</span>
          {datasets.extractionReport.totals.phrasebankPairs.toLocaleString()} phrase pairs
          <span className="mx-1.5">·</span>
          {datasets.extractionReport.totals.culturalLibraryItems.toLocaleString()} oral literature items
        </p>
        <p>
          Created by <strong className="text-[var(--color-ink-light)] dark:text-[var(--color-ink-dark)]">TALENT BRUICE MYSTERY NKORE</strong> ·{' '}
          <span className="font-display italic">Aluta Continua</span>
        </p>
      </footer>
    </div>
  );
}
