import { useMemo, useState } from 'react';
import { Volume2, BookOpen, Languages, AlertCircle, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import type { PronunciationGrammarData } from '../types';
import { analyzeRunyankorePronunciation } from '../engines/pronunciation';
import { EditorialDivider, MetaLine, SectionHeader, SynthesizedAudioButton } from './SharedUI';

interface PronunciationLabViewProps {
  data: PronunciationGrammarData;
  speechRate: number;
  ttsVoiceURI: string;
}

type LabTab = 'analyzer' | 'vowels' | 'consonants' | 'rules' | 'grammar';
type GrammarTab =
  | 'nounClasses'
  | 'tenses'
  | 'modifiedStems'
  | 'suffixes'
  | 'verbs'
  | 'calendar'
  | 'notes'
  | 'exercises';

export default function PronunciationLabView({
  data,
  speechRate,
  ttsVoiceURI,
}: PronunciationLabViewProps) {
  const [activeTab, setActiveTab] = useState<LabTab>('analyzer');
  const [grammarTab, setGrammarTab] = useState<GrammarTab>('nounClasses');
  const [wordInput, setWordInput] = useState('Okushemererwa');
  const [revealedExercises, setRevealedExercises] = useState<Record<string, boolean>>({});

  const analysis = useMemo(
    () => analyzeRunyankorePronunciation(wordInput),
    [wordInput]
  );

  const toggleExercise = (id: string) => {
    setRevealedExercises((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Alphabet, Phonetics & Grammar"
        title="Pronunciation Lab"
        subtitle="Explore the Runyankore–Rukiga sound system, interactive G2P syllable analyzer, morphophonemic sound changes, and full grammar reference tables."
      />

      {/* Sound system overview figures */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-border-light bg-surface-light p-4 dark:border-border-dark dark:bg-surface-dark">
          <p className="font-display text-2xl font-bold text-forest dark:text-forest-bright tabular-nums">
            {data.overview.vowelCount}
          </p>
          <p className="text-xs text-ink-muted-light dark:text-ink-muted-dark">
            Vowels ({data.overview.shortVowelsCount} short · {data.overview.longVowelsCount} long)
          </p>
        </div>
        <div className="rounded-xl border border-border-light bg-surface-light p-4 dark:border-border-dark dark:bg-surface-dark">
          <p className="font-display text-2xl font-bold text-forest dark:text-forest-bright tabular-nums">
            {data.overview.diphthongsCount}
          </p>
          <p className="text-xs text-ink-muted-light dark:text-ink-muted-dark">
            Diphthongs (ai, ei, oi)
          </p>
        </div>
        <div className="rounded-xl border border-border-light bg-surface-light p-4 dark:border-border-dark dark:bg-surface-dark">
          <p className="font-display text-2xl font-bold text-forest dark:text-forest-bright tabular-nums">
            {data.overview.consonantLettersCount} / {data.overview.consonantSoundsCount}
          </p>
          <p className="text-xs text-ink-muted-light dark:text-ink-muted-dark">
            Letters / Consonant Sounds
          </p>
        </div>
        <div className="rounded-xl border border-border-light bg-surface-light p-4 dark:border-border-dark dark:bg-surface-dark">
          <p className="font-display text-2xl font-bold text-ochre dark:text-ochre-bright">
            {data.overview.absentLetters.join(', ')}
          </p>
          <p className="text-xs text-ink-muted-light dark:text-ink-muted-dark">
            Absent letters (see QA note)
          </p>
        </div>
      </div>

      {/* Main lab navigation */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'analyzer', label: 'G2P Analyzer', icon: Volume2 },
            { id: 'vowels', label: 'Vowels & Diphthongs', icon: Languages },
            { id: 'consonants', label: `Consonants (${data.consonants.length})`, icon: BookOpen },
            { id: 'rules', label: 'Rules & NK vs KG', icon: AlertCircle },
            { id: 'grammar', label: 'Grammar Reference', icon: BookOpen },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg border px-3.5 text-sm font-medium transition-colors ${
                active
                  ? 'border-forest bg-forest text-white dark:border-forest-bright dark:bg-forest-bright dark:text-canvas-dark'
                  : 'border-border-light bg-surface-light text-ink-light hover:border-forest/50 dark:border-border-dark dark:bg-surface-dark dark:text-ink-dark'
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Analyzer tab */}
      {activeTab === 'analyzer' && (
        <section className="space-y-5 rounded-xl border border-border-light bg-surface-light p-5 sm:p-6 dark:border-border-dark dark:bg-surface-dark">
          <div className="space-y-2">
            <label
              htmlFor="g2p-input"
              className="block text-sm font-semibold text-ink-light dark:text-ink-dark"
            >
              Enter any Runyankore–Rukiga word or phrase
            </label>
            <input
              id="g2p-input"
              type="text"
              value={wordInput}
              onChange={(e) => setWordInput(e.target.value)}
              placeholder="e.g. Okushemererwa, Ekitookye, Endamutsyo"
              className="min-h-[48px] w-full rounded-lg border border-border-light bg-canvas-light px-4 font-display text-lg text-ink-light focus:border-forest focus:outline-none dark:border-border-dark dark:bg-canvas-dark dark:text-ink-dark"
            />
            <div className="flex flex-wrap gap-2 pt-1">
              {['Okushemererwa', 'Endamutsyo', 'Ekitookye', 'Ninkunda', 'Eizooba', 'Omushomesa'].map(
                (sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => setWordInput(sample)}
                    className="min-h-[36px] rounded-md border border-border-light px-2.5 text-xs text-ink-muted-light hover:border-forest hover:text-forest dark:border-border-dark dark:text-ink-muted-dark dark:hover:text-forest-bright"
                  >
                    {sample}
                  </button>
                )
              )}
            </div>
          </div>

          <EditorialDivider />

          {analysis && wordInput.trim() ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-lg border border-border-light bg-canvas-light p-4 dark:border-border-dark dark:bg-canvas-dark">
                  <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted-light dark:text-ink-muted-dark">
                    Syllable Breakdown
                  </p>
                  <p className="mt-1.5 font-display text-xl font-semibold text-forest dark:text-forest-bright">
                    {analysis.syllableDisplay}
                  </p>
                </div>
                <div className="rounded-lg border border-border-light bg-canvas-light p-4 dark:border-border-dark dark:bg-canvas-dark">
                  <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted-light dark:text-ink-muted-dark">
                    Estimated IPA (G2P Heuristic)
                  </p>
                  <p className="mt-1.5 font-mono-tech text-base text-ink-light dark:text-ink-dark">
                    {analysis.ipaApprox}
                  </p>
                </div>
              </div>

              <div className="rounded-lg border border-border-light bg-canvas-light p-4 dark:border-border-dark dark:bg-canvas-dark">
                <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted-light dark:text-ink-muted-dark">
                  Plain Pronunciation Guide
                </p>
                <p className="mt-1 text-sm text-ink-light dark:text-ink-dark">{analysis.englishGuide}</p>
              </div>

              {(() => {
                const notes = [
                  ...analysis.features.soundChanges,
                  ...analysis.features.dialectHints,
                  ...analysis.warnings,
                ];
                return notes.length > 0 ? (
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted-light dark:text-ink-muted-dark">
                      Active Phonetic Rules
                    </p>
                    <ul className="space-y-1 text-sm text-ink-muted-light dark:text-ink-muted-dark">
                      {notes.map((n, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-forest dark:text-forest-bright" />
                          <span>{n}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null;
              })()}

              <div className="pt-1">
                <SynthesizedAudioButton
                  text={wordInput.trim()}
                  rate={speechRate}
                  voiceURI={ttsVoiceURI}
                  label="Synthesized preview"
                />
              </div>
            </div>
          ) : (
            <p className="text-sm text-ink-muted-light dark:text-ink-muted-dark">
              Type a word above to inspect its syllables and rule-based phonetic transcription.
            </p>
          )}
        </section>
      )}

      {/* Vowels & Diphthongs */}
      {activeTab === 'vowels' && (
        <div className="space-y-6">
          {(
            [
              { title: 'Short Vowels', items: data.vowels.short },
              { title: 'Long Vowels (doubled = held longer)', items: data.vowels.long },
              { title: 'Diphthongs', items: data.vowels.diphthongs },
            ] as const
          ).map((group) => (
            <section
              key={group.title}
              className="rounded-xl border border-border-light bg-surface-light p-5 dark:border-border-dark dark:bg-surface-dark"
            >
              <h2 className="mb-4 font-display text-lg font-semibold text-ink-light dark:text-ink-dark">
                {group.title}
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {group.items.map((v) => (
                  <div
                    key={v.grapheme}
                    className="rounded-lg border border-border-light bg-canvas-light p-4 dark:border-border-dark dark:bg-canvas-dark"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-display text-2xl font-bold text-forest dark:text-forest-bright">
                        {v.grapheme}
                      </span>
                      <span className="font-mono-tech text-xs text-ink-muted-light dark:text-ink-muted-dark">
                        /{v.ipa}/
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-ink-muted-light dark:text-ink-muted-dark">
                      {v.guide}
                    </p>
                    <EditorialDivider className="my-2.5" />
                    <p className="font-medium text-ink-light dark:text-ink-dark">{v.example}</p>
                    <p className="font-mono-tech text-xs text-forest dark:text-forest-bright">
                      {v.syllables}
                    </p>
                    <p className="mt-0.5 text-xs text-ink-muted-light dark:text-ink-muted-dark">
                      {v.meaning}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Consonants */}
      {activeTab === 'consonants' && (
        <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {data.consonants.map((c) => (
            <div
              key={c.id}
              className="rounded-xl border border-border-light bg-surface-light p-5 dark:border-border-dark dark:bg-surface-dark"
            >
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="font-display text-xl font-bold text-forest dark:text-forest-bright">
                  {c.letter}
                </h3>
                <span className="font-mono-tech text-xs text-ink-muted-light dark:text-ink-muted-dark">
                  /{c.ipa}/
                </span>
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-light dark:text-ink-dark">
                {c.rule}
              </p>
              {c.examples.length > 0 && (
                <div className="mt-3 divide-y divide-border-light border-t border-border-light dark:divide-border-dark dark:border-border-dark">
                  {c.examples.map((ex, i) => (
                    <div key={i} className="flex items-baseline justify-between gap-2 py-2 text-xs">
                      <div>
                        <span className="font-semibold text-ink-light dark:text-ink-dark">
                          {ex.word}
                        </span>
                        {ex.breakdown && (
                          <span className="ml-2 font-mono-tech text-ink-muted-light dark:text-ink-muted-dark">
                            {ex.breakdown}
                          </span>
                        )}
                      </div>
                      <span className="text-right text-ink-muted-light dark:text-ink-muted-dark">
                        {ex.meaning}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </section>
      )}

      {/* Rules & NK vs KG */}
      {activeTab === 'rules' && (
        <div className="space-y-6">
          <section className="rounded-xl border border-border-light bg-surface-light p-5 dark:border-border-dark dark:bg-surface-dark">
            <h2 className="mb-3 font-display text-lg font-semibold text-ink-light dark:text-ink-dark">
              Sound Changes (Morphophonemics)
            </h2>
            <div className="divide-y divide-border-light dark:divide-border-dark">
              {data.soundChanges.map((sc, i) => (
                <div key={i} className="py-3">
                  <p className="font-semibold text-forest dark:text-forest-bright">{sc.rule}</p>
                  <p className="mt-0.5 text-sm text-ink-light dark:text-ink-dark">
                    {sc.explanation}
                  </p>
                  <p className="mt-1 font-mono-tech text-xs text-ink-muted-light dark:text-ink-muted-dark">
                    Example: {sc.example}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-border-light bg-surface-light p-5 dark:border-border-dark dark:bg-surface-dark">
            <h2 className="mb-3 font-display text-lg font-semibold text-ink-light dark:text-ink-dark">
              Elision &amp; Apostrophe Rules
            </h2>
            <div className="divide-y divide-border-light dark:divide-border-dark">
              {data.elisionRules.map((er, i) => (
                <div key={i} className="py-3">
                  <p className="font-semibold text-ink-light dark:text-ink-dark">{er.rule}</p>
                  <p className="mt-0.5 text-sm text-ink-muted-light dark:text-ink-muted-dark">
                    {er.explanation}
                  </p>
                  <ul className="mt-1.5 space-y-0.5 font-mono-tech text-xs text-forest dark:text-forest-bright">
                    {er.examples.map((ex, j) => (
                      <li key={j}>{ex}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <section className="rounded-xl border border-border-light bg-surface-light p-5 dark:border-border-dark dark:bg-surface-dark">
              <h2 className="mb-3 font-display text-lg font-semibold text-ink-light dark:text-ink-dark">
                Dialect Notes (Runyankore vs Rukiga)
              </h2>
              <div className="space-y-3">
                {data.dialectNotes.map((dn, i) => (
                  <div key={i}>
                    <p className="text-sm font-semibold text-forest dark:text-forest-bright">
                      {dn.topic}
                    </p>
                    <p className="text-sm text-ink-muted-light dark:text-ink-muted-dark">
                      {dn.detail}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-xl border border-border-light bg-surface-light p-5 dark:border-border-dark dark:bg-surface-dark">
              <h2 className="mb-3 font-display text-lg font-semibold text-ink-light dark:text-ink-dark">
                Common Mistakes to Avoid
              </h2>
              <div className="space-y-3">
                {data.commonMistakes.map((cm, i) => (
                  <div key={i} className="rounded-lg border border-border-light bg-canvas-light p-3 dark:border-border-dark dark:bg-canvas-dark">
                    <p className="text-xs font-medium text-ochre dark:text-ochre-bright">
                      {cm.mistake}
                    </p>
                    <p className="mt-1 text-sm text-ink-light dark:text-ink-dark">
                      {cm.correction}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </div>
          <p className="text-xs text-ink-muted-light dark:text-ink-muted-dark">
            {data.overview.absentNote}
          </p>
        </div>
      )}

      {/* Grammar reference */}
      {activeTab === 'grammar' && (
        <section className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'nounClasses', label: 'Noun Classes' },
                { id: 'tenses', label: 'Tenses' },
                { id: 'modifiedStems', label: 'Modified Stems' },
                { id: 'suffixes', label: 'Suffixes & Questions' },
                { id: 'verbs', label: 'To Have & Derivatives' },
                { id: 'calendar', label: 'Numbers & Calendar' },
                { id: 'notes', label: 'Cultural Notes' },
                { id: 'exercises', label: 'Exercises' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setGrammarTab(t.id)}
                className={`min-h-[40px] rounded-lg border px-3 text-xs font-semibold transition-colors ${
                  grammarTab === t.id
                    ? 'border-forest bg-forest-soft text-forest dark:border-forest-bright dark:bg-forest-bright/15 dark:text-forest-bright'
                    : 'border-border-light bg-surface-light text-ink-muted-light hover:text-ink-light dark:border-border-dark dark:bg-surface-dark dark:text-ink-muted-dark'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="rounded-xl border border-border-light bg-surface-light p-5 dark:border-border-dark dark:bg-surface-dark">
            {grammarTab === 'nounClasses' && (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-xs">
                  <thead className="border-b border-border-light text-ink-muted-light dark:border-border-dark dark:text-ink-muted-dark">
                    <tr>
                      <th className="py-2 pr-3 font-semibold">Class</th>
                      <th className="py-2 pr-3 font-semibold">Prefix (sg/pl)</th>
                      <th className="py-2 pr-3 font-semibold">Subject (sg/pl)</th>
                      <th className="py-2 pr-3 font-semibold">Copula (sg/pl)</th>
                      <th className="py-2 pr-3 font-semibold">Emphatic (sg/pl)</th>
                      <th className="py-2 pr-3 font-semibold">Of (sg/pl)</th>
                      <th className="py-2 font-semibold">Mine (sg/pl)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-light dark:divide-border-dark">
                    {data.grammar.nounClasses.map((row) => (
                      <tr key={row.className}>
                        <td className="py-2.5 pr-3 font-semibold text-forest dark:text-forest-bright">
                          {row.className}
                        </td>
                        <td className="py-2.5 pr-3 font-mono-tech">
                          {row.sgPrefix} / {row.plPrefix}
                        </td>
                        <td className="py-2.5 pr-3 font-mono-tech">
                          {row.spSg} / {row.spPl}
                        </td>
                        <td className="py-2.5 pr-3 font-mono-tech">
                          {row.copSg} / {row.copPl}
                        </td>
                        <td className="py-2.5 pr-3 font-mono-tech">
                          {row.emphSg} / {row.emphPl}
                        </td>
                        <td className="py-2.5 pr-3 font-mono-tech">
                          {row.ofSg} / {row.ofPl}
                        </td>
                        <td className="py-2.5 font-mono-tech">
                          {row.mineSg}
                          {row.minePl ? ` / ${row.minePl}` : ''}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {grammarTab === 'tenses' && (
              <div className="divide-y divide-border-light dark:divide-border-dark">
                {data.grammar.tenses.map((t) => (
                  <div key={t.name} className="py-3">
                    <p className="font-semibold text-forest dark:text-forest-bright">{t.name}</p>
                    <MetaLine
                      className="mt-1"
                      items={[`Formula: ${t.formula}`, `Negative: ${t.negative}`]}
                    />
                    <p className="mt-1 text-sm text-ink-light dark:text-ink-dark">{t.example}</p>
                  </div>
                ))}
              </div>
            )}

            {grammarTab === 'modifiedStems' && (
              <div className="divide-y divide-border-light dark:divide-border-dark">
                {data.grammar.modifiedStemRules.map((r, i) => (
                  <div key={i} className="py-3">
                    <p className="font-semibold text-ink-light dark:text-ink-dark">{r.pattern}</p>
                    <p className="mt-0.5 text-sm text-ink-muted-light dark:text-ink-muted-dark">
                      {r.rule}
                    </p>
                    <p className="mt-1 font-mono-tech text-xs text-forest dark:text-forest-bright">
                      {r.examples}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {grammarTab === 'suffixes' && (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div>
                  <h3 className="mb-2 font-display text-base font-semibold text-ink-light dark:text-ink-dark">
                    Adverbial Suffixes
                  </h3>
                  <div className="divide-y divide-border-light dark:divide-border-dark">
                    {data.grammar.adverbialSuffixes.map((s) => (
                      <div key={s.suffix} className="py-2.5 text-sm">
                        <span className="font-mono-tech font-semibold text-forest dark:text-forest-bright">
                          {s.suffix}
                        </span>{' '}
                        — {s.meaning}
                        <p className="mt-0.5 text-xs text-ink-muted-light dark:text-ink-muted-dark">
                          {s.example}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <h3 className="mb-2 font-display text-base font-semibold text-ink-light dark:text-ink-dark">
                    Interrogatives
                  </h3>
                  <div className="divide-y divide-border-light dark:divide-border-dark">
                    {data.grammar.interrogatives.map((q) => (
                      <div key={q.word} className="flex justify-between py-2.5 text-sm">
                        <span className="font-semibold text-ink-light dark:text-ink-dark">
                          {q.word}
                        </span>
                        <span className="text-ink-muted-light dark:text-ink-muted-dark">
                          {q.english}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {grammarTab === 'verbs' && (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div>
                  <h3 className="mb-2 font-display text-base font-semibold text-ink-light dark:text-ink-dark">
                    Verb &ldquo;To Have&rdquo; (-ine)
                  </h3>
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-border-light text-ink-muted-light dark:border-border-dark dark:text-ink-muted-dark">
                      <tr>
                        <th className="py-2">Person</th>
                        <th className="py-2">Affirmative</th>
                        <th className="py-2">Negative</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-light dark:divide-border-dark">
                      {data.grammar.verbToHave.map((v) => (
                        <tr key={v.person}>
                          <td className="py-2">{v.person}</td>
                          <td className="py-2 font-mono-tech text-forest dark:text-forest-bright">
                            {v.aff}
                          </td>
                          <td className="py-2 font-mono-tech text-ochre dark:text-ochre-bright">
                            {v.neg}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div>
                  <h3 className="mb-2 font-display text-base font-semibold text-ink-light dark:text-ink-dark">
                    Verb Derivatives
                  </h3>
                  <div className="divide-y divide-border-light dark:divide-border-dark">
                    {data.grammar.verbDerivatives.map((d) => (
                      <div key={d.form} className="py-2.5 text-sm">
                        <p className="font-semibold text-forest dark:text-forest-bright">{d.form}</p>
                        <p className="text-xs text-ink-muted-light dark:text-ink-muted-dark">
                          {d.rule}
                        </p>
                        <p className="mt-0.5 font-mono-tech text-xs">{d.example}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {grammarTab === 'calendar' && (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                <div>
                  <h3 className="mb-2 font-display text-base font-semibold">Numbers</h3>
                  <div className="max-h-80 divide-y divide-border-light overflow-y-auto text-xs dark:divide-border-dark">
                    {data.grammar.numbers.map((num) => (
                      <div key={num.n} className="flex justify-between py-1.5">
                        <span className="font-mono-tech text-ink-muted-light dark:text-ink-muted-dark tabular-nums">
                          {num.n}
                        </span>
                        <span className="font-medium text-ink-light dark:text-ink-dark">
                          {num.word}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <h3 className="mb-2 font-display text-base font-semibold">Days of the Week</h3>
                  <div className="divide-y divide-border-light text-xs dark:divide-border-dark">
                    {data.grammar.daysOfWeek.map((day) => (
                      <div key={day.english} className="flex justify-between py-2">
                        <span className="text-ink-muted-light dark:text-ink-muted-dark">
                          {day.english}
                        </span>
                        <span className="font-medium text-ink-light dark:text-ink-dark">
                          {day.runyankore}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <h3 className="mb-2 font-display text-base font-semibold">Months</h3>
                  <div className="divide-y divide-border-light text-xs dark:divide-border-dark">
                    {data.grammar.months.map((m) => (
                      <div key={m.english} className="flex justify-between py-2">
                        <span className="text-ink-muted-light dark:text-ink-muted-dark">
                          {m.english}
                        </span>
                        <span className="font-medium text-ink-light dark:text-ink-dark">
                          {m.runyankore}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {grammarTab === 'notes' && (
              <div className="space-y-4">
                {data.grammar.culturalNotes.map((note, i) => (
                  <div key={i} className="border-b border-border-light pb-4 last:border-b-0 last:pb-0 dark:border-border-dark">
                    <h3 className="font-display text-base font-semibold text-forest dark:text-forest-bright">
                      {note.title}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-ink-muted-light dark:text-ink-muted-dark">
                      {note.body}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {grammarTab === 'exercises' && (
              <div className="space-y-3">
                {data.grammar.exercises.map((ex) => {
                  const shown = !!revealedExercises[ex.id];
                  return (
                    <div
                      key={ex.id}
                      className="rounded-lg border border-border-light bg-canvas-light p-4 dark:border-border-dark dark:bg-canvas-dark"
                    >
                      <p className="text-sm font-medium text-ink-light dark:text-ink-dark">
                        {ex.prompt}
                      </p>
                      <MetaLine className="mt-1" items={[ex.source]} />
                      <button
                        type="button"
                        onClick={() => toggleExercise(ex.id)}
                        className="mt-2.5 inline-flex min-h-[38px] items-center gap-1.5 text-xs font-semibold text-forest hover:underline dark:text-forest-bright"
                      >
                        {shown ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                        {shown ? 'Hide answer' : 'Show answer'}
                      </button>
                      {shown && (
                        <p className="mt-1.5 rounded bg-forest-soft/70 p-2.5 text-sm font-medium text-forest dark:bg-forest-bright/15 dark:text-forest-bright">
                          {ex.answer}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
