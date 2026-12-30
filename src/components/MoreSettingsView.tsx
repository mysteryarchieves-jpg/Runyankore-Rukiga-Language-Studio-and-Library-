import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookMarked,
  ChevronRight,
  Database,
  Download,
  FileText,
  GraduationCap,
  HardDrive,
  Info,
  Mic,
  Settings,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  AppSettings,
  DialectPreference,
  ExtractionAnomaly,
  ExtractionSourceInfo,
  LoadedDatasets,
  MoreSubView,
  RecordingQuality,
  StorageSummary,
  TextScale,
  ThemeMode,
} from '../types';
import { getAvailableVoices } from '../engines/pronunciation';
import { downloadTextFile, formatBytes, inspectStorage } from '../db/storage';
import { ConfirmModalState, EditorialDivider, MetaLine, SectionHeader } from './SharedUI';

interface MoreSettingsViewProps {
  subView: MoreSubView;
  onSelectSubView: (view: MoreSubView) => void;
  datasets: LoadedDatasets;
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  isOnline: boolean;
  onExportBackup: () => Promise<string>;
  onImportBackup: (jsonText: string) => Promise<void>;
  onWipeAllData: () => Promise<void>;
  onConfirmAction: (modal: ConfirmModalState) => void;
  onNotify: (text: string, tone?: 'success' | 'warning' | 'info') => void;
}

const CREATOR_PHOTOS = [
  {
    src: '/assets/aistudio/IMG-20261012-WA0030__1__55e0a924.jpg',
    caption: 'Talent Bruice Mystery Nkore — Creator & Language Preservationist',
  },
  {
    src: '/assets/aistudio/IMG-20260916-WA0017__1__b0610450.jpg',
    caption: 'Clinical & Academic Journey — MBChB',
  },
  {
    src: '/assets/aistudio/IMG-20261028-WA0081_3521ad7f.jpg',
    caption: 'Hospital practice beside anaesthesia workstation',
  },
  {
    src: '/assets/aistudio/IMG-20261026-WA0070__1__869080d1.jpg',
    caption: 'Research, documentation & study',
  },
  {
    src: '/assets/aistudio/IMG-20261012-WA0019__1__65b4bdf4.jpg',
    caption: 'Aluta Continua · The Extra Ordinary Untold',
  },
];

function renderSourceRow(src: ExtractionSourceInfo | string, idx: number) {
  if (typeof src === 'string') {
    return (
      <div key={idx} className="p-4 text-sm text-ink-light dark:text-ink-dark">
        {src}
      </div>
    );
  }
  return (
    <div key={idx} className="space-y-1 p-4">
      <div className="font-medium text-ink-light dark:text-ink-dark">
        {src.name || src.file || `Source ${idx + 1}`}
      </div>
      <MetaLine
        items={[
          src.role,
          src.pages ? `${src.pages} pages` : undefined,
          typeof src.extractedCount === 'number' ? `${src.extractedCount.toLocaleString()} extracted` : undefined,
        ]}
      />
      {src.notes && (
        <p className="text-xs leading-relaxed text-ink-muted-light dark:text-ink-muted-dark">
          {src.notes}
        </p>
      )}
    </div>
  );
}

function renderAnomalyRow(a: ExtractionAnomaly | string, idx: number) {
  if (typeof a === 'string') {
    return (
      <div key={idx} className="p-4 text-sm text-ink-light dark:text-ink-dark">
        {a}
      </div>
    );
  }
  return (
    <div key={idx} className="space-y-1 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-medium text-ink-light dark:text-ink-dark">
          {a.title || a.category || `Item ${idx + 1}`}
        </span>
        {a.severity && (
          <span className="font-mono-tech text-[11px] uppercase tracking-[0.1em] text-ochre dark:text-ochre-bright">
            {a.severity}
          </span>
        )}
      </div>
      <MetaLine items={[a.source, a.affected]} />
      <p className="text-xs leading-relaxed text-ink-muted-light dark:text-ink-muted-dark">
        {a.description || a.detail}
      </p>
    </div>
  );
}

export function MoreSettingsView({
  subView,
  onSelectSubView,
  datasets,
  settings,
  onUpdateSettings,
  isOnline,
  onExportBackup,
  onImportBackup,
  onWipeAllData,
  onConfirmAction,
  onNotify,
}: MoreSettingsViewProps) {
  const [storageInfo, setStorageInfo] = useState<StorageSummary | null>(null);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

  useEffect(() => {
    setVoices(getAvailableVoices());
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const handler = () => setVoices(getAvailableVoices());
      window.speechSynthesis.onvoiceschanged = handler;
      return () => {
        window.speechSynthesis.onvoiceschanged = null;
      };
    }
    return undefined;
  }, []);

  useEffect(() => {
    if (subView === 'settings') {
      inspectStorage()
        .then(setStorageInfo)
        .catch(() => setStorageInfo(null));
    }
  }, [subView]);

  const handleExport = async () => {
    const json = await onExportBackup();
    const dateStamp = new Date().toISOString().slice(0, 10);
    downloadTextFile(`runyankore-studio-backup-${dateStamp}.json`, json, 'application/json');
    onNotify('Backup exported successfully.', 'success');
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      await onImportBackup(text);
      onNotify('Backup imported to IndexedDB.', 'success');
    } catch {
      onNotify('Invalid backup file.', 'warning');
    } finally {
      e.target.value = '';
    }
  };

  const menuItems: Array<{
    id: MoreSubView;
    title: string;
    desc: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      id: 'lab',
      title: 'Pronunciation & Alphabet Lab',
      desc: '10 vowels, 3 diphthongs, 18 consonant letters, noun classes, tenses & grammar',
      icon: Mic,
    },
    {
      id: 'learning',
      title: 'Learning & Practice Centre',
      desc: 'Daily words, quizzes, matching, spelling, sentence builder, riddles & songs',
      icon: GraduationCap,
    },
    {
      id: 'vault',
      title: 'Personal Vault',
      desc: 'Favourites, collections, personal study notes, transcripts & backups',
      icon: BookMarked,
    },
    {
      id: 'qa',
      title: 'QA & Extraction Report',
      desc: 'Verified PDF source totals, dialect breakdown, gaps & source discrepancies',
      icon: AlertTriangle,
    },
    {
      id: 'docs',
      title: 'Android Build & Model Docs',
      desc: 'Offline Android architecture, Whisper/TTS training plan & evaluation guide',
      icon: FileText,
    },
    {
      id: 'settings',
      title: 'Settings & Storage Inspector',
      desc: 'Theme, text scale, dialect preference, TTS preview voice, offline mode & storage',
      icon: Settings,
    },
    {
      id: 'about',
      title: 'About & Developer',
      desc: 'TALENT BRUICE MYSTERY NKORE · Aluta Continua · The Extra Ordinary Untold',
      icon: Info,
    },
  ];

  if (subView === 'menu') {
    return (
      <div className="space-y-8">
        <SectionHeader
          eyebrow="Ecosystem & Tools"
          title="More Modules"
          subtitle="Explore the alphabet laboratory, structured practice drills, personal vault, source QA report, Android documentation, offline storage controls, and developer tribute."
        />

        <div className="divide-y divide-border-light border border-border-light bg-surface-light dark:divide-border-dark dark:border-border-dark dark:bg-surface-dark">
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSubView(item.id)}
                className="flex min-h-[72px] w-full items-center gap-4 px-5 py-4 text-left transition hover:bg-surface-muted-light dark:hover:bg-surface-muted-dark"
              >
                <Icon className="h-5 w-5 shrink-0 text-forest dark:text-forest-bright" />
                <div className="min-w-0 flex-1">
                  <div className="text-base font-medium text-ink-light dark:text-ink-dark">
                    {item.title}
                  </div>
                  <div className="mt-0.5 text-sm text-ink-muted-light dark:text-ink-muted-dark">
                    {item.desc}
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-ink-muted-light dark:text-ink-muted-dark" />
              </button>
            );
          })}
        </div>

        <div className="border border-border-light bg-surface-light p-5 dark:border-border-dark dark:bg-surface-dark">
          <div className="text-xs uppercase tracking-[0.14em] text-ochre dark:text-ochre-bright">
            Creator & Signature
          </div>
          <div className="font-display mt-1 text-2xl text-ink-light dark:text-ink-dark">
            TALENT BRUICE MYSTERY NKORE
          </div>
          <p className="mt-1 text-sm italic text-ink-muted-light dark:text-ink-muted-dark">
            Aluta Continua · The Extra Ordinary Untold
          </p>
        </div>
      </div>
    );
  }

  if (subView === 'qa') {
    const report = datasets.extractionReport;
    const letters = Object.entries(report.dictionaryByLetter).sort(([a], [b]) => a.localeCompare(b));
    const dialects = Object.entries(report.dictionaryByDialect);

    return (
      <div className="space-y-8">
        <SectionHeader
          eyebrow="Transparent Data Audit"
          title="QA & Extraction Report"
          subtitle="Every dataset count, dialect label, and PDF extraction anomaly preserved openly — with zero invented words, definitions, or accuracy numbers."
          action={
            <button
              type="button"
              onClick={() => onSelectSubView('menu')}
              className="inline-flex min-h-[44px] items-center border border-border-light px-3.5 text-sm text-ink-light dark:border-border-dark dark:text-ink-dark"
            >
              Back to More
            </button>
          }
        />

        <div className="grid grid-cols-2 gap-px border border-border-light bg-border-light sm:grid-cols-3 lg:grid-cols-6 dark:border-border-dark dark:bg-border-dark">
          {[
            { label: 'Dictionary', val: report.totals.dictionaryEntries },
            { label: 'UNESCO', val: report.totals.unescoEntries },
            { label: 'Manual', val: report.totals.manualSupplementaryEntries },
            { label: 'Examples', val: report.totals.dictionaryExamples },
            { label: 'Phrasebank', val: report.totals.phrasebankPairs },
            { label: 'Oral Library', val: report.totals.culturalLibraryItems },
          ].map((stat) => (
            <div key={stat.label} className="bg-surface-light p-4 dark:bg-surface-dark">
              <div className="text-[11px] uppercase tracking-[0.12em] text-ink-muted-light dark:text-ink-muted-dark">
                {stat.label}
              </div>
              <div className="font-mono-tech tabular-nums mt-1 text-xl font-semibold text-ink-light dark:text-ink-dark">
                {stat.val.toLocaleString()}
              </div>
            </div>
          ))}
        </div>

        <div className="space-y-3">
          <h3 className="text-xs font-medium uppercase tracking-[0.14em] text-ink-muted-light dark:text-ink-muted-dark">
            Dictionary by dialect marker
          </h3>
          <div className="grid gap-px border border-border-light bg-border-light sm:grid-cols-3 dark:border-border-dark dark:bg-border-dark">
            {dialects.map(([d, n]) => (
              <div key={d} className="bg-surface-light p-4 dark:bg-surface-dark">
                <div className="text-xs uppercase tracking-[0.1em] text-ink-muted-light dark:text-ink-muted-dark">
                  {d}
                </div>
                <div className="font-mono-tech tabular-nums mt-1 text-lg font-semibold text-forest dark:text-forest-bright">
                  {n.toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <h3 className="text-xs font-medium uppercase tracking-[0.14em] text-ink-muted-light dark:text-ink-muted-dark">
            Headword counts by initial letter
          </h3>
          <div className="grid grid-cols-4 gap-px border border-border-light bg-border-light sm:grid-cols-6 lg:grid-cols-8 dark:border-border-dark dark:bg-border-dark">
            {letters.map(([letter, count]) => (
              <div key={letter} className="bg-surface-light p-2.5 text-center dark:bg-surface-dark">
                <div className="font-display text-sm font-semibold text-ink-light dark:text-ink-dark">
                  {letter}
                </div>
                <div className="font-mono-tech tabular-nums text-xs text-ink-muted-light dark:text-ink-muted-dark">
                  {count}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <h3 className="text-xs font-medium uppercase tracking-[0.14em] text-ink-muted-light dark:text-ink-muted-dark">
            Known source quirks & extraction gaps
          </h3>
          <div className="divide-y divide-border-light border border-border-light bg-surface-light text-sm dark:divide-border-dark dark:border-border-dark dark:bg-surface-dark">
            <div className="p-4">
              <strong className="text-ink-light dark:text-ink-dark">
                Alphabet PDF vs Manual discrepancy:
              </strong>{' '}
              <span className="text-ink-muted-light dark:text-ink-muted-dark">
                Alphabet slide 32 writes “Letters X, L, and Q don’t exist in Runyankole.” The
                Runyankole Manual (p.24) writes “X, I, and Q” (source typo) and notes “Ts” does not
                occur in Rukiga.
              </span>
            </div>
            <div className="p-4">
              <strong className="text-ink-light dark:text-ink-dark">
                Manual Chapter 6 missing:
              </strong>{' '}
              <span className="text-ink-muted-light dark:text-ink-muted-dark">
                Page 96 of the source manual contains the placeholder “Chapter 6?????” with no
                authored text.
              </span>
            </div>
            <div className="p-4">
              <strong className="text-ink-light dark:text-ink-dark">
                UNESCO two-column gaps & bleed:
              </strong>{' '}
              <span className="text-ink-muted-light dark:text-ink-muted-dark">
                Known right-column gaps include <span className="font-mono-tech">akabanda</span>{' '}
                (p.2) and <span className="font-mono-tech">okububuura</span> (p.122). Occasional
                column bleed preserved transparently on <span className="font-mono-tech">akaanya</span>,{' '}
                <span className="font-mono-tech">akaanya-bwanya</span>, and{' '}
                <span className="font-mono-tech">n’enki</span> (which also contains stray text
                “Ahimbisibwe Daisy”). Pages 204–206 appear before P in the source PDF; Q/V/X sections
                are absent and L holds only <span className="font-mono-tech">lita</span>.
              </span>
            </div>
            <div className="p-4">
              <strong className="text-ink-light dark:text-ink-dark">
                Oral Literature Appendices A–I:
              </strong>{' '}
              <span className="text-ink-muted-light dark:text-ink-muted-dark">
                Strictly separated: Runyankore–Rukiga (107 riddles / 65 songs / 11 folktales),
                Runyarwanda–Rufumbira (84 / 20 / 4), Luganda (33 / 37 / 4). All 365 items are text
                only — original fieldwork audio tapes were not included in the PDF.
              </span>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <h3 className="text-xs font-medium uppercase tracking-[0.14em] text-ink-muted-light dark:text-ink-muted-dark">
            Source inventory ({report.sources.length})
          </h3>
          <div className="divide-y divide-border-light border border-border-light bg-surface-light dark:divide-border-dark dark:border-border-dark dark:bg-surface-dark">
            {report.sources.map((s, idx) => renderSourceRow(s, idx))}
          </div>
        </div>

        {report.anomalies.length > 0 && (
          <div className="space-y-3">
            <h3 className="text-xs font-medium uppercase tracking-[0.14em] text-ink-muted-light dark:text-ink-muted-dark">
              Automated extraction anomalies ({report.anomalies.length})
            </h3>
            <div className="divide-y divide-border-light border border-border-light bg-surface-light dark:divide-border-dark dark:border-border-dark dark:bg-surface-dark">
              {report.anomalies.map((a, idx) => renderAnomalyRow(a, idx))}
            </div>
          </div>
        )}
      </div>
    );
  }

  if (subView === 'docs') {
    const docFiles = [
      {
        path: 'docs/ANDROID_ARCHITECTURE.md',
        title: 'Offline-First Android Architecture',
        desc: 'Kotlin/Jetpack Compose or Capacitor wrapper blueprint, SQLite FTS5 indexing, Room persistence, audio pack downloader, and foreground recording service.',
      },
      {
        path: 'docs/ASR_TTS_TRAINING_PIPELINE.md',
        title: 'Runyankore–Rukiga ASR & TTS Training Pipeline',
        desc: 'Data collection ethics, native-speaker recording protocol, Whisper fine-tuning for Ankole/Kiga accents, Piper/VITS TTS voice synthesis, and ONNX quantization.',
      },
      {
        path: 'docs/train_whisper_runyankore.py',
        title: 'Whisper Fine-Tuning Script (Starter)',
        desc: 'Reproducible Hugging Face Seq2Seq training script configured for Runyankore–Rukiga transcripts exported from this app’s Human Correction Loop.',
      },
      {
        path: 'docs/evaluate_wer.py',
        title: 'WER / CER Evaluation Script',
        desc: 'Real jiwer-based Word & Character Error Rate evaluator stratified by Runyankore, Rukiga, and noisy/clean recording tiers.',
      },
      {
        path: 'docs/QA_REPORT.md',
        title: 'Complete Quality Assurance Report',
        desc: 'Full breakdown of implemented offline capabilities vs missing production neural speech packs, plus every source PDF quirk and gap.',
      },
    ];

    return (
      <div className="space-y-8">
        <SectionHeader
          eyebrow="Engineering & Release Documentation"
          title="Android Build & Model Packs"
          subtitle="Honest technical roadmap for graduating Runyankore Studio from this offline-first PWA to a native Android release with trained Runyankore–Rukiga speech models."
          action={
            <button
              type="button"
              onClick={() => onSelectSubView('menu')}
              className="inline-flex min-h-[44px] items-center border border-border-light px-3.5 text-sm text-ink-light dark:border-border-dark dark:text-ink-dark"
            >
              Back to More
            </button>
          }
        />

        <div className="border border-ochre/40 bg-ochre-soft/60 p-5 text-sm leading-relaxed text-ink-light dark:border-ochre-bright/40 dark:bg-surface-dark dark:text-ink-dark">
          <strong>Production Speech Pack Status:</strong> Native Runyankore–Rukiga neural ASR
          (Whisper/Conformer ONNX) and native neural TTS (Piper/VITS ONNX) model weights are{' '}
          <strong>not bundled</strong> in this web build because no authentic Runyankore–Rukiga
          speaker audio corpus was provided. Device Web Speech TTS is strictly labelled as a
          non-native synthesized preview.
        </div>

        <div className="divide-y divide-border-light border border-border-light bg-surface-light dark:divide-border-dark dark:border-border-dark dark:bg-surface-dark">
          {docFiles.map((d) => (
            <div key={d.path} className="space-y-1 p-5">
              <div className="font-mono-tech text-xs text-forest dark:text-forest-bright">
                {d.path}
              </div>
              <div className="font-display text-xl text-ink-light dark:text-ink-dark">
                {d.title}
              </div>
              <p className="text-sm text-ink-muted-light dark:text-ink-muted-dark">{d.desc}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (subView === 'settings') {
    return (
      <div className="space-y-8">
        <SectionHeader
          eyebrow="Preferences & Local Storage"
          title="Settings & Resource Manager"
          subtitle="All settings persist offline in local storage. Inspect dataset sizes, IndexedDB records, audio blobs, and missing production speech packs."
          action={
            <button
              type="button"
              onClick={() => onSelectSubView('menu')}
              className="inline-flex min-h-[44px] items-center border border-border-light px-3.5 text-sm text-ink-light dark:border-border-dark dark:text-ink-dark"
            >
              Back to More
            </button>
          }
        />

        {/* Appearance & Language */}
        <div className="divide-y divide-border-light border border-border-light bg-surface-light dark:divide-border-dark dark:border-border-dark dark:bg-surface-dark">
          <div className="flex flex-col gap-2 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="font-medium text-ink-light dark:text-ink-dark">Theme</div>
              <div className="text-sm text-ink-muted-light dark:text-ink-muted-dark">
                Follow device setting or lock high-contrast light/dark mode
              </div>
            </div>
            <select
              value={settings.theme}
              onChange={(e) => onUpdateSettings({ theme: e.target.value as ThemeMode })}
              className="min-h-[44px] border border-border-light bg-canvas-light px-3 text-sm text-ink-light dark:border-border-dark dark:bg-canvas-dark dark:text-ink-dark"
            >
              <option value="system">System default</option>
              <option value="light">Light editorial</option>
              <option value="dark">Dark studio</option>
            </select>
          </div>

          <div className="flex flex-col gap-2 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="font-medium text-ink-light dark:text-ink-dark">Reading text size</div>
              <div className="text-sm text-ink-muted-light dark:text-ink-muted-dark">
                Adjust global typography scale for long folktales and definitions
              </div>
            </div>
            <select
              value={settings.textScale}
              onChange={(e) => onUpdateSettings({ textScale: e.target.value as TextScale })}
              className="min-h-[44px] border border-border-light bg-canvas-light px-3 text-sm text-ink-light dark:border-border-dark dark:bg-canvas-dark dark:text-ink-dark"
            >
              <option value="sm">Compact</option>
              <option value="md">Standard</option>
              <option value="lg">Large</option>
              <option value="xl">Extra large</option>
            </select>
          </div>

          <div className="flex flex-col gap-2 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="font-medium text-ink-light dark:text-ink-dark">Preferred dialect</div>
              <div className="text-sm text-ink-muted-light dark:text-ink-muted-dark">
                Prioritizes Ankole (Runyankore), Kigezi (Rukiga), or both equally
              </div>
            </div>
            <select
              value={settings.preferredDialect}
              onChange={(e) =>
                onUpdateSettings({ preferredDialect: e.target.value as DialectPreference })
              }
              className="min-h-[44px] border border-border-light bg-canvas-light px-3 text-sm text-ink-light dark:border-border-dark dark:bg-canvas-dark dark:text-ink-dark"
            >
              <option value="both">Both (Runyankore–Rukiga)</option>
              <option value="runyankore">Runyankore (NK / Ankole)</option>
              <option value="rukiga">Rukiga (KG / Kigezi)</option>
            </select>
          </div>

          <div className="flex flex-col gap-2 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="font-medium text-ink-light dark:text-ink-dark">
                Synthesized preview rate ({settings.speechRate.toFixed(1)}×)
              </div>
              <div className="text-sm text-ink-muted-light dark:text-ink-muted-dark">
                Controls playback speed of device Web Speech fallback preview
              </div>
            </div>
            <input
              type="range"
              min="0.6"
              max="1.3"
              step="0.1"
              value={settings.speechRate}
              onChange={(e) => onUpdateSettings({ speechRate: parseFloat(e.target.value) })}
              className="h-11 w-48 accent-forest"
            />
          </div>

          <div className="flex flex-col gap-2 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="font-medium text-ink-light dark:text-ink-dark">
                Fallback preview voice
              </div>
              <div className="text-sm text-ink-muted-light dark:text-ink-muted-dark">
                Device TTS voices only — none are native Runyankore–Rukiga voices
              </div>
            </div>
            <select
              value={settings.ttsVoiceURI}
              onChange={(e) => onUpdateSettings({ ttsVoiceURI: e.target.value })}
              className="min-h-[44px] max-w-xs border border-border-light bg-canvas-light px-3 text-sm text-ink-light dark:border-border-dark dark:bg-canvas-dark dark:text-ink-dark"
            >
              <option value="">Browser default</option>
              {voices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name} ({v.lang})
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-2 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="font-medium text-ink-light dark:text-ink-dark">Recording profile</div>
              <div className="text-sm text-ink-muted-light dark:text-ink-muted-dark">
                Used for local microphone capture in Transcribe Studio
              </div>
            </div>
            <select
              value={settings.recordingQuality}
              onChange={(e) =>
                onUpdateSettings({ recordingQuality: e.target.value as RecordingQuality })
              }
              className="min-h-[44px] border border-border-light bg-canvas-light px-3 text-sm text-ink-light dark:border-border-dark dark:bg-canvas-dark dark:text-ink-dark"
            >
              <option value="voice-16k">Voice 16 kHz (compact ASR)</option>
              <option value="balanced-32k">Balanced 32 kHz</option>
              <option value="studio-48k">Studio 48 kHz (field archival)</option>
            </select>
          </div>

          <div className="flex flex-col gap-2 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="font-medium text-ink-light dark:text-ink-dark">Daily word goal</div>
              <div className="text-sm text-ink-muted-light dark:text-ink-muted-dark">
                Target words surfaced each day in Learning Centre
              </div>
            </div>
            <select
              value={settings.dailyWordGoal}
              onChange={(e) => onUpdateSettings({ dailyWordGoal: Number(e.target.value) })}
              className="min-h-[44px] border border-border-light bg-canvas-light px-3 text-sm text-ink-light dark:border-border-dark dark:bg-canvas-dark dark:text-ink-dark"
            >
              {[5, 8, 10, 12, 15].map((n) => (
                <option key={n} value={n}>
                  {n} words / day
                </option>
              ))}
            </select>
          </div>

          <label className="flex min-h-[64px] cursor-pointer items-center justify-between gap-4 p-5">
            <div>
              <div className="font-medium text-ink-light dark:text-ink-dark">
                Auto-chunk long audio
              </div>
              <div className="text-sm text-ink-muted-light dark:text-ink-muted-dark">
                Splits long recordings into overlapping segments for future ASR decoding
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.autoChunkLongAudio}
              onChange={(e) => onUpdateSettings({ autoChunkLongAudio: e.target.checked })}
              className="h-5 w-5 accent-forest"
            />
          </label>

          <label className="flex min-h-[64px] cursor-pointer items-center justify-between gap-4 p-5">
            <div>
              <div className="font-medium text-ink-light dark:text-ink-dark">
                Show phonetic hints in dictionary
              </div>
              <div className="text-sm text-ink-muted-light dark:text-ink-muted-dark">
                Displays syllable splits and rule-based pronunciation hints under headwords
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.showPhoneticHints}
              onChange={(e) => onUpdateSettings({ showPhoneticHints: e.target.checked })}
              className="h-5 w-5 accent-forest"
            />
          </label>

          <label className="flex min-h-[64px] cursor-pointer items-center justify-between gap-4 p-5">
            <div>
              <div className="font-medium text-ink-light dark:text-ink-dark">Strict offline mode</div>
              <div className="text-sm text-ink-muted-light dark:text-ink-muted-dark">
                Displays offline lock badge even when network connectivity is detected (current
                network: {isOnline ? 'online' : 'offline'})
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.strictOfflineMode}
              onChange={(e) => onUpdateSettings({ strictOfflineMode: e.target.checked })}
              className="h-5 w-5 accent-forest"
            />
          </label>
        </div>

        {/* Storage Inspector */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-ink-muted-light dark:text-ink-muted-dark">
            <HardDrive className="h-4 w-4" />
            Offline Storage Inspector
          </div>

          <div className="grid gap-px border border-border-light bg-border-light sm:grid-cols-2 lg:grid-cols-3 dark:border-border-dark dark:bg-border-dark">
            <div className="bg-surface-light p-4 dark:bg-surface-dark">
              <div className="text-xs text-ink-muted-light dark:text-ink-muted-dark">
                Dictionary JSON
              </div>
              <div className="font-mono-tech tabular-nums mt-1 text-lg font-semibold text-ink-light dark:text-ink-dark">
                {formatBytes(datasets.sizesBytes.dictionary)}
              </div>
            </div>
            <div className="bg-surface-light p-4 dark:bg-surface-dark">
              <div className="text-xs text-ink-muted-light dark:text-ink-muted-dark">
                Cultural Library JSON
              </div>
              <div className="font-mono-tech tabular-nums mt-1 text-lg font-semibold text-ink-light dark:text-ink-dark">
                {formatBytes(datasets.sizesBytes.culturalLibrary)}
              </div>
            </div>
            <div className="bg-surface-light p-4 dark:bg-surface-dark">
              <div className="text-xs text-ink-muted-light dark:text-ink-muted-dark">
                Phrasebank & Grammar
              </div>
              <div className="font-mono-tech tabular-nums mt-1 text-lg font-semibold text-ink-light dark:text-ink-dark">
                {formatBytes(
                  datasets.sizesBytes.phrasebank +
                    datasets.sizesBytes.pronunciationGrammar +
                    datasets.sizesBytes.extractionReport,
                )}
              </div>
            </div>
            <div className="bg-surface-light p-4 dark:bg-surface-dark">
              <div className="text-xs text-ink-muted-light dark:text-ink-muted-dark">
                Total Language Corpus
              </div>
              <div className="font-mono-tech tabular-nums mt-1 text-lg font-semibold text-forest dark:text-forest-bright">
                {formatBytes(datasets.sizesBytes.total)}
              </div>
            </div>
            <div className="bg-surface-light p-4 dark:bg-surface-dark">
              <div className="text-xs text-ink-muted-light dark:text-ink-muted-dark">
                Stored Audio Blobs
              </div>
              <div className="font-mono-tech tabular-nums mt-1 text-lg font-semibold text-ink-light dark:text-ink-dark">
                {storageInfo ? formatBytes(storageInfo.audioBlobTotalBytes) : 'Checking…'}
              </div>
            </div>
            <div className="bg-surface-light p-4 dark:bg-surface-dark">
              <div className="text-xs text-ink-muted-light dark:text-ink-muted-dark">
                Production ASR / TTS Packs
              </div>
              <div className="font-mono-tech mt-1 text-sm font-medium text-ochre dark:text-ochre-bright">
                Not installed
              </div>
            </div>
          </div>

          {storageInfo && (
            <div className="border border-border-light bg-surface-light p-5 dark:border-border-dark dark:bg-surface-dark">
              <div className="flex items-center gap-2 text-xs uppercase tracking-[0.12em] text-ink-muted-light dark:text-ink-muted-dark">
                <Database className="h-3.5 w-3.5" />
                IndexedDB record counts (runyankore_studio_db)
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                {Object.entries(storageInfo.indexedDbStores).map(([store, count]) => (
                  <div key={store} className="flex items-center justify-between gap-2 border-b border-border-light pb-1.5 dark:border-border-dark">
                    <span className="truncate text-ink-muted-light dark:text-ink-muted-dark">
                      {store}
                    </span>
                    <span className="font-mono-tech tabular-nums font-medium text-ink-light dark:text-ink-dark">
                      {count}
                    </span>
                  </div>
                ))}
              </div>
              {storageInfo.browserEstimateUsageBytes !== null &&
                storageInfo.browserEstimateQuotaBytes !== null && (
                  <p className="font-mono-tech mt-3 text-xs text-ink-muted-light dark:text-ink-muted-dark">
                    Browser estimate: {formatBytes(storageInfo.browserEstimateUsageBytes)} used of{' '}
                    {formatBytes(storageInfo.browserEstimateQuotaBytes)} quota
                  </p>
                )}
            </div>
          )}
        </div>

        {/* Backup & Reset */}
        <div className="flex flex-wrap gap-3 border-t border-border-light pt-6 dark:border-border-dark">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex min-h-[44px] items-center gap-2 border border-border-light px-4 text-sm font-medium text-ink-light hover:bg-surface-muted-light dark:border-border-dark dark:text-ink-dark dark:hover:bg-surface-muted-dark"
          >
            <Download className="h-4 w-4" />
            Export full JSON backup
          </button>
          <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 border border-border-light px-4 text-sm font-medium text-ink-light hover:bg-surface-muted-light dark:border-border-dark dark:text-ink-dark dark:hover:bg-surface-muted-dark">
            <Upload className="h-4 w-4" />
            Restore JSON backup
            <input type="file" accept="application/json,.json" className="hidden" onChange={handleImport} />
          </label>
          <button
            type="button"
            onClick={() =>
              onConfirmAction({
                open: true,
                title: 'Erase all local user data?',
                body: 'This permanently deletes your favourites, collections, study notes, audio recordings, transcripts, and learning progress from this device. The bundled dictionary and cultural library remain intact.',
                confirmLabel: 'Erase user data',
                destructive: true,
                onConfirm: async () => {
                  await onWipeAllData();
                  inspectStorage().then(setStorageInfo).catch(() => undefined);
                },
              })
            }
            className="inline-flex min-h-[44px] items-center gap-2 border border-ochre/60 px-4 text-sm font-medium text-ochre hover:bg-ochre-soft dark:border-ochre-bright/60 dark:text-ochre-bright dark:hover:bg-surface-muted-dark"
          >
            <Trash2 className="h-4 w-4" />
            Erase user data
          </button>
        </div>
      </div>
    );
  }

  // subView === 'about'
  return (
    <div className="space-y-8">
      <SectionHeader
        eyebrow="Project Identity & Credits"
        title="About Runyankore Studio"
        subtitle="Built around one unwavering principle: Runyankore–Rukiga first — preserving our language, oral heritage, and scholarship in a genuinely offline digital home."
        action={
          <button
            type="button"
            onClick={() => onSelectSubView('menu')}
            className="inline-flex min-h-[44px] items-center border border-border-light px-3.5 text-sm text-ink-light dark:border-border-dark dark:text-ink-dark"
          >
            Back to More
          </button>
        }
      />

      <div className="grid gap-8 border border-border-light bg-surface-light p-6 md:grid-cols-12 dark:border-border-dark dark:bg-surface-dark">
        <div className="md:col-span-5">
          <img
            src="/assets/aistudio/IMG-20261012-WA0030__1__55e0a924.jpg"
            alt="Talent Bruice Mystery Nkore"
            className="aspect-[4/5] w-full object-cover object-top"
          />
        </div>
        <div className="flex flex-col justify-center space-y-4 md:col-span-7">
          <div className="text-xs font-medium uppercase tracking-[0.16em] text-ochre dark:text-ochre-bright">
            Developer & Creator
          </div>
          <h3 className="font-display text-3xl font-semibold tracking-tight text-ink-light sm:text-4xl dark:text-ink-dark">
            TALENT BRUICE MYSTERY NKORE
          </h3>
          <p className="font-display text-xl italic text-forest dark:text-forest-bright">
            Aluta Continua · The Extra Ordinary Untold
          </p>
          <p className="text-sm leading-relaxed text-ink-muted-light dark:text-ink-muted-dark">
            Runyankore Studio brings together {datasets.dictionary.length.toLocaleString()} extracted
            Runyankore–Rukiga dictionary entries, {datasets.phrasebank.length.toLocaleString()}{' '}
            phrase pairs, complete alphabet & grammar documentation, and{' '}
            {datasets.culturalLibrary.length.toLocaleString()} strictly separated oral literature
            records from southwestern and central Uganda.
          </p>
          <div className="flex items-center gap-2 pt-2 text-xs text-ink-muted-light dark:text-ink-muted-dark">
            <ShieldCheck className="h-4 w-4 text-forest dark:text-forest-bright" />
            <span>Offline-first PWA · Strict linguistic separation · Zero invented vocabulary</span>
          </div>
        </div>
      </div>

      <EditorialDivider />

      <div className="space-y-4">
        <h3 className="text-xs font-medium uppercase tracking-[0.14em] text-ink-muted-light dark:text-ink-muted-dark">
          Creator Gallery
        </h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CREATOR_PHOTOS.slice(1).map((photo) => (
            <figure
              key={photo.src}
              className="border border-border-light bg-surface-light dark:border-border-dark dark:bg-surface-dark"
            >
              <img
                src={photo.src}
                alt={photo.caption}
                loading="lazy"
                className="aspect-[4/5] w-full object-cover object-top"
              />
              <figcaption className="p-3 text-xs leading-snug text-ink-muted-light dark:text-ink-muted-dark">
                {photo.caption}
              </figcaption>
            </figure>
          ))}
        </div>
      </div>

      <div className="space-y-2 border-t border-border-light pt-6 text-xs leading-relaxed text-ink-muted-light dark:border-border-dark dark:text-ink-muted-dark">
        <p>
          <strong>Primary linguistic & cultural sources:</strong>{' '}
          <em>Kavunuuzi y’Orunyankore/Rukiga omu Rungyereza</em> (Makerere University & UNESCO
          Nairobi, 2009); <em>Learn Runyankole</em> (Muhoozi Denis – Kafarasi);{' '}
          <em>Runyankole Manual</em> (Annie Mbarara / Catherine & Henry Kabwayo); and{' '}
          <em>Oral Literature for Children</em> (Aaron Mushengyezi, Rodopi, 2013).
        </p>
      </div>
    </div>
  );
}
