import { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Copy,
  Trash2,
  Bookmark,
  ClipboardPaste,
  AlertTriangle,
  Share2,
} from 'lucide-react';
import type {
  DialectPreference,
  DictionaryEntry,
  PhraseEntry,
  PronunciationGrammarData,
  TranslationHistoryItem,
} from '../types';
import {
  translateOffline,
  type TranslationDirection,
  type TranslationResult,
} from '../engines/translator';
import { MetaLine, SectionHeader, SynthesizedAudioButton } from './SharedUI';

export interface TranslateViewProps {
  dictionary: DictionaryEntry[];
  phrasebank: PhraseEntry[];
  pronunciationGrammar: PronunciationGrammarData;
  preferredDialect: DialectPreference;
  speechRate: number;
  ttsVoiceURI: string;
  history: TranslationHistoryItem[];
  onSaveHistory: (item: TranslationHistoryItem) => void;
  onDeleteHistory: (id: string) => void;
  onSaveTranslationFavorite: (result: TranslationResult) => void;
  onJumpToDictionaryEntry: (entryId: string) => void;
  onNotify: (text: string, tone?: 'success' | 'warning' | 'info') => void;
}

export function TranslateView({
  dictionary,
  phrasebank,
  pronunciationGrammar,
  preferredDialect,
  speechRate,
  ttsVoiceURI,
  history,
  onSaveHistory,
  onDeleteHistory,
  onSaveTranslationFavorite,
  onJumpToDictionaryEntry,
  onNotify,
}: TranslateViewProps) {
  const [direction, setDirection] = useState<TranslationDirection>('en-to-rk');
  const [dialect, setDialect] = useState<DialectPreference>(preferredDialect);
  const [sourceText, setSourceText] = useState('');
  const [result, setResult] = useState<TranslationResult | null>(null);

  const quickExamples = useMemo(
    () =>
      direction === 'en-to-rk'
        ? ['Good morning', 'Thank you very much', 'Where are you going?', 'I want water']
        : ['Oraire ota', 'Webare munonga', 'Nooza nkahi?', 'Ninyenda amaizi'],
    [direction]
  );

  const runTranslate = (input?: string, dir?: TranslationDirection) => {
    const text = (input !== undefined ? input : sourceText).trim();
    const activeDir = dir || direction;
    if (!text) return;
    const res = translateOffline(text, activeDir, dictionary, phrasebank, dialect, pronunciationGrammar);
    setResult(res);
    onSaveHistory({
      id: `tr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      direction: activeDir,
      sourceText: text,
      translatedText: res.translatedText,
      confidenceLabel: res.confidenceLabel,
      createdAt: new Date().toISOString(),
    });
  };

  const handleSwap = () => {
    const nextDir: TranslationDirection = direction === 'en-to-rk' ? 'rk-to-en' : 'en-to-rk';
    setDirection(nextDir);
    if (result?.translatedText) {
      setSourceText(result.translatedText);
      setResult(null);
    }
  };

  const handlePaste = async () => {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip) {
        setSourceText(clip);
        onNotify('Pasted text from clipboard.', 'info');
      }
    } catch {
      onNotify('Clipboard access was unavailable. Paste directly into the text box.', 'warning');
    }
  };

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onNotify('Copied translation to clipboard.', 'success');
    } catch {
      onNotify('Could not copy automatically. Select and copy the text manually.', 'warning');
    }
  };

  const handleShare = async () => {
    if (!result) return;
    const payload = `${result.sourceText}\n→ ${result.translatedText}\n(Runyankore Studio · offline lexicon lookup)`;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Runyankore Studio Translation', text: payload });
        return;
      } catch {
        // User cancelled or share unsupported — fall through to copy
      }
    }
    handleCopy(payload);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Offline Phrasebank & Lexicon Engine"
        title="Translate"
        subtitle="Bidirectional English ↔ Runyankore–Rukiga lookup built strictly from the extracted Runyankore–Rukiga corpus. Draft word-by-word outputs are clearly marked."
      />

      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold">
            {direction === 'en-to-rk' ? 'English' : 'Runyankore–Rukiga'}
          </span>
          <button
            type="button"
            onClick={handleSwap}
            className="min-w-[44px] min-h-[44px] rounded-md border border-[var(--color-border-light)] dark:border-[var(--color-border-dark)] bg-[var(--color-surface-light)] dark:bg-[var(--color-surface-dark)] flex items-center justify-center hover:border-[var(--color-forest)]"
            aria-label="Swap translation direction"
          >
            <ArrowLeftRight className="w-4 h-4" />
          </button>
          <span className="text-sm font-semibold">
            {direction === 'en-to-rk' ? 'Runyankore–Rukiga' : 'English'}
          </span>
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)]">
          <span>Dialect preference</span>
          <select
            value={dialect}
            onChange={(e) => setDialect(e.target.value as DialectPreference)}
            className="min-h-[40px] px-2.5 rounded-md border border-[var(--color-border-light)] dark:border-[var(--color-border-dark)] bg-[var(--color-surface-light)] dark:bg-[var(--color-surface-dark)] text-[var(--color-ink-light)] dark:text-[var(--color-ink-dark)] text-xs font-medium"
          >
            <option value="both">Both (NK & KG)</option>
            <option value="runyankore">Runyankore (NK)</option>
            <option value="rukiga">Rukiga (KG)</option>
          </select>
        </label>
      </div>

      {/* Dual Pane Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-lg border border-[var(--color-border-light)] dark:border-[var(--color-border-dark)] bg-[var(--color-surface-light)] dark:bg-[var(--color-surface-dark)] p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)]">
              Source ({direction === 'en-to-rk' ? 'English' : 'Runyankore–Rukiga'})
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handlePaste}
                className="min-h-[36px] px-2.5 rounded text-xs inline-flex items-center gap-1 text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)] hover:bg-[var(--color-surface-muted-light)] dark:hover:bg-[var(--color-surface-muted-dark)]"
              >
                <ClipboardPaste className="w-3.5 h-3.5" />
                <span>Paste</span>
              </button>
              {sourceText && (
                <button
                  type="button"
                  onClick={() => {
                    setSourceText('');
                    setResult(null);
                  }}
                  className="min-h-[36px] px-2.5 rounded text-xs inline-flex items-center gap-1 text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)] hover:bg-[var(--color-surface-muted-light)] dark:hover:bg-[var(--color-surface-muted-dark)]"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear</span>
                </button>
              )}
            </div>
          </div>

          <textarea
            value={sourceText}
            onChange={(e) => setSourceText(e.target.value)}
            rows={5}
            placeholder={
              direction === 'en-to-rk'
                ? 'Type an English word or sentence...'
                : 'Handiika ekigambo ninga sentensi omu Runyankore–Rukiga...'
            }
            className="w-full resize-none bg-transparent text-base leading-relaxed focus:outline-none placeholder:text-[var(--color-ink-muted-light)]/60 dark:placeholder:text-[var(--color-ink-muted-dark)]/60"
          />

          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--color-border-light)] dark:border-[var(--color-border-dark)]">
            <div className="flex flex-wrap gap-1.5">
              {quickExamples.map((ex) => (
                <button
                  key={ex}
                  type="button"
                  onClick={() => {
                    setSourceText(ex);
                    runTranslate(ex);
                  }}
                  className="min-h-[32px] px-2.5 rounded border border-[var(--color-border-light)] dark:border-[var(--color-border-dark)] text-[11px] hover:border-[var(--color-forest)]"
                >
                  {ex}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => runTranslate()}
              disabled={!sourceText.trim()}
              className="min-h-[44px] px-5 rounded-md bg-[var(--color-forest)] dark:bg-[var(--color-forest-bright)] text-white dark:text-[#0C1210] text-sm font-semibold disabled:opacity-40 hover:opacity-90 transition-opacity"
            >
              Translate offline
            </button>
          </div>
        </div>

        <div className="rounded-lg border border-[var(--color-border-light)] dark:border-[var(--color-border-dark)] bg-[var(--color-surface-light)] dark:bg-[var(--color-surface-dark)] p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)]">
              Output ({direction === 'en-to-rk' ? 'Runyankore–Rukiga' : 'English'})
            </span>
            {result && (
              <span className="text-[11px] font-semibold text-[var(--color-ochre)] dark:text-[var(--color-ochre-bright)]">
                {result.confidenceLabel}
              </span>
            )}
          </div>

          {result ? (
            <>
              <p className="font-display text-2xl leading-snug text-[var(--color-ink-light)] dark:text-[var(--color-ink-dark)] min-h-[110px]">
                {result.translatedText}
              </p>

              {result.isUncertain && (
                <div className="flex items-start gap-2 rounded-md bg-[var(--color-ochre-soft)] dark:bg-[#2A2013] p-3 text-xs text-[var(--color-ink-light)] dark:text-[var(--color-ink-dark)]">
                  <AlertTriangle className="w-4 h-4 text-[var(--color-ochre)] dark:text-[var(--color-ochre-bright)] shrink-0 mt-0.5" />
                  <p>
                    This offline output is a lexical draft ({result.method}). It is not generated by a neural machine-translation model — verify verb inflection and noun-class agreement using the word breakdown below.
                  </p>
                </div>
              )}

              {result.dialectNote && (
                <p className="text-xs text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)]">
                  {result.dialectNote}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[var(--color-border-light)] dark:border-[var(--color-border-dark)]">
                <button
                  type="button"
                  onClick={() => handleCopy(result.translatedText)}
                  className="min-h-[44px] px-3.5 rounded-md border border-[var(--color-border-light)] dark:border-[var(--color-border-dark)] text-xs font-medium inline-flex items-center gap-1.5 hover:border-[var(--color-forest)]"
                >
                  <Copy className="w-4 h-4" />
                  <span>Copy</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSaveTranslationFavorite(result)}
                  className="min-h-[44px] px-3.5 rounded-md border border-[var(--color-border-light)] dark:border-[var(--color-border-dark)] text-xs font-medium inline-flex items-center gap-1.5 hover:border-[var(--color-forest)]"
                >
                  <Bookmark className="w-4 h-4" />
                  <span>Save</span>
                </button>
                <button
                  type="button"
                  onClick={handleShare}
                  className="min-h-[44px] px-3.5 rounded-md border border-[var(--color-border-light)] dark:border-[var(--color-border-dark)] text-xs font-medium inline-flex items-center gap-1.5 hover:border-[var(--color-forest)]"
                >
                  <Share2 className="w-4 h-4" />
                  <span>Share</span>
                </button>
                {direction === 'en-to-rk' && (
                  <SynthesizedAudioButton
                    text={result.translatedText}
                    rate={speechRate}
                    voiceURI={ttsVoiceURI}
                    label="Preview"
                    compact
                  />
                )}
              </div>
            </>
          ) : (
            <div className="flex-1 min-h-[140px] flex items-center justify-center text-sm text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)] text-center px-4">
              Enter text and choose “Translate offline” to match verified phrases and dictionary headwords.
            </div>
          )}
        </div>
      </div>

      {/* Word Breakdown + Phrasebank Matches + Grammar Hints */}
      {result && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 rounded-lg border border-[var(--color-border-light)] dark:border-[var(--color-border-dark)] bg-[var(--color-surface-light)] dark:bg-[var(--color-surface-dark)] p-5 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)]">
              Tap-Word Dictionary Breakdown
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {result.wordBreakdown.map((w, idx) => (
                <button
                  key={`${w.token}_${idx}`}
                  type="button"
                  disabled={!w.entryId}
                  onClick={() => w.entryId && onJumpToDictionaryEntry(w.entryId)}
                  className={`text-left p-3 rounded-md border transition-colors ${
                    w.found
                      ? 'border-[var(--color-border-light)] dark:border-[var(--color-border-dark)] hover:border-[var(--color-forest)] dark:hover:border-[var(--color-forest-bright)]'
                      : 'border-dashed border-[var(--color-border-light)] dark:border-[var(--color-border-dark)] opacity-75 cursor-default'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-semibold text-sm">{w.token}</span>
                    <span className="text-[11px] italic text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)]">
                      {w.found ? w.pos : 'not found'}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)] mt-1 line-clamp-2">
                    {w.found ? w.translation : 'No direct lexicon match found'}
                  </p>
                  {w.found && w.matchedHeadword && w.matchedHeadword.toLowerCase() !== w.token.toLowerCase() && (
                    <p className="text-[11px] text-[var(--color-ochre)] dark:text-[var(--color-ochre-bright)] mt-1">
                      Matched stem: {w.matchedHeadword}
                    </p>
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4">
            {result.phraseMatches.length > 0 && (
              <div className="rounded-lg border border-[var(--color-border-light)] dark:border-[var(--color-border-dark)] bg-[var(--color-surface-light)] dark:bg-[var(--color-surface-dark)] p-5 space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)]">
                  Verified Phrasebank Matches
                </h3>
                <ul className="divide-y divide-[var(--color-border-light)] dark:divide-[var(--color-border-dark)]">
                  {result.phraseMatches.slice(0, 5).map((p) => (
                    <li key={p.id} className="py-2.5 space-y-0.5">
                      <p className="text-sm font-medium">{p.runyankore}</p>
                      <p className="text-xs text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)]">
                        {p.english}
                      </p>
                      <MetaLine items={[p.category, p.source]} />
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {result.grammarHints.length > 0 && (
              <div className="rounded-lg border border-[var(--color-border-light)] dark:border-[var(--color-border-dark)] bg-[var(--color-surface-light)] dark:bg-[var(--color-surface-dark)] p-5 space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)]">
                  Grammar Notes
                </h3>
                <ul className="list-disc pl-5 text-xs text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)] space-y-1.5 leading-relaxed">
                  {result.grammarHints.map((hint, i) => (
                    <li key={i}>{hint}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}

      {/* History */}
      <section className="rounded-lg border border-[var(--color-border-light)] dark:border-[var(--color-border-dark)] bg-[var(--color-surface-light)] dark:bg-[var(--color-surface-dark)] p-5 space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)]">
          Translation History ({history.length})
        </h3>
        {history.length === 0 ? (
          <p className="text-xs text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)]">
            Saved locally on this device as you translate.
          </p>
        ) : (
          <ul className="divide-y divide-[var(--color-border-light)] dark:divide-[var(--color-border-dark)]">
            {history.slice(0, 12).map((item) => (
              <li key={item.id} className="py-3 flex items-start justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setDirection(item.direction);
                    setSourceText(item.sourceText);
                    runTranslate(item.sourceText, item.direction);
                  }}
                  className="text-left flex-1 min-w-0"
                >
                  <p className="text-sm font-medium truncate">
                    {item.sourceText} → {item.translatedText}
                  </p>
                  <MetaLine
                    items={[
                      item.direction === 'en-to-rk' ? 'EN → RK' : 'RK → EN',
                      item.confidenceLabel,
                    ]}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteHistory(item.id)}
                  aria-label="Delete translation history item"
                  className="min-w-[40px] min-h-[40px] rounded-md flex items-center justify-center text-[var(--color-ink-muted-light)] dark:text-[var(--color-ink-muted-dark)] hover:text-red-700 dark:hover:text-red-400"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
