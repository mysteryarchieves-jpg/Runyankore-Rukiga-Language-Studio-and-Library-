import type {
  DialectPreference,
  DictionaryEntry,
  PhraseEntry,
  PronunciationGrammarData,
} from '../types';

export type TranslationDirection = 'en-to-rk' | 'rk-to-en';

export interface WordLookupMatch {
  token: string;
  matchedHeadword: string;
  translation: string;
  pos: string;
  entryId: string;
  dialect: string;
  source: string;
  alternatives: string[];
  found: boolean;
}

export interface TranslationResult {
  direction: TranslationDirection;
  sourceText: string;
  translatedText: string;
  method: 'phrasebank-exact' | 'phrasebank-partial' | 'dictionary-exact' | 'word-by-word-glossary' | 'no-match';
  confidenceLabel: 'Verified phrase' | 'Exact lexicon' | 'Partial match' | 'Word-by-word draft' | 'Uncertain';
  isUncertain: boolean;
  phraseMatches: PhraseEntry[];
  wordBreakdown: WordLookupMatch[];
  grammarHints: string[];
  dialectNote?: string;
}

const EN_STOPWORDS = new Set(['the', 'a', 'an', 'to', 'of', 'in', 'on', 'is', 'are', 'am', 'be']);

function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[’`]/g, "'")
    .replace(/[?!.,;:()"]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenize(text: string): string[] {
  return normalizeText(text)
    .split(' ')
    .map((t) => t.replace(/^'+|'+$/g, ''))
    .filter(Boolean);
}

function firstMeaningClause(meaning: string): string {
  const cleaned = meaning
    .replace(/^\d+\)\s*/, '')
    .split(/\s*\d+\)\s*/)[0]
    .split(/;|\.\s/)[0]
    .replace(/^to\s+/i, 'to ')
    .trim();
  return cleaned.length > 64 ? `${cleaned.slice(0, 61)}...` : cleaned;
}

function filterByDialect(entries: DictionaryEntry[], dialect: DialectPreference): DictionaryEntry[] {
  if (dialect === 'both') return entries;
  return entries.filter((e) => e.dialect === 'shared' || e.dialect === dialect);
}

function scoreOverlap(queryTokens: string[], candidateTokens: string[]): number {
  if (!queryTokens.length || !candidateTokens.length) return 0;
  const setB = new Set(candidateTokens);
  const hits = queryTokens.filter((t) => setB.has(t)).length;
  return hits / Math.max(queryTokens.length, candidateTokens.length);
}

function collectGrammarHints(
  text: string,
  direction: TranslationDirection,
  pg?: PronunciationGrammarData
): string[] {
  const hints: string[] = [];
  const norm = normalizeText(text);

  if (direction === 'rk-to-en') {
    if (norm.includes("n'") || norm.includes('’')) {
      hints.push('Elision detected: apostrophe joins words where a vowel was dropped (e.g., na + orurimi → n’orurimi).');
    }
    if (/\b(nkahi|ryari|oha|ahabw|enki|ki)\b/.test(norm)) {
      hints.push('Question words (nkahi, ryari, oha, ki, ahabwenki) typically sit at the end of a clause.');
    }
    if (/\bti[a-z]{3,}/.test(norm)) {
      hints.push('Prefix "ti-" before a subject prefix generally marks negation in Runyankore–Rukiga.');
    }
    if (/\boku[a-z]{2,}|\bku[a-z]{2,}|\bokw[a-z]{2,}/.test(norm)) {
      hints.push('Verbs starting with ku-/oku-/kw- are infinitives ("to ...").');
    }
  } else {
    if (norm.startsWith('i am ') || norm.startsWith("i'm ")) {
      hints.push('Present continuous uses Ni- + subject prefix (e.g., Nin- for "I am ...").');
    }
    if (norm.includes('do not') || norm.includes("don't") || norm.includes('not ')) {
      hints.push('General negation attaches "ti-" before the subject prefix (or "-ta-" in negative imperatives).');
    }
    if (norm.includes('?')) {
      hints.push('Word order stays the same for questions and statements; intonation and question words carry the question.');
    }
  }

  if (pg && hints.length === 0 && norm.split(' ').length > 2) {
    hints.push('Offline translation uses verified Runyankore–Rukiga phrasebank pairs and dictionary stems; verify conjugated verb infixes manually.');
  }

  return hints.slice(0, 3);
}

/**
 * Strictly Runyankore–Rukiga offline bidirectional translation engine.
 * Never pulls from Runyarwanda–Rufumbira or Luganda records.
 */
export function translateOffline(
  sourceText: string,
  direction: TranslationDirection,
  dictionary: DictionaryEntry[],
  phrasebank: PhraseEntry[],
  dialect: DialectPreference = 'both',
  pg?: PronunciationGrammarData
): TranslationResult {
  const trimmed = sourceText.trim();
  if (!trimmed) {
    return {
      direction,
      sourceText: '',
      translatedText: '',
      method: 'no-match',
      confidenceLabel: 'Uncertain',
      isUncertain: false,
      phraseMatches: [],
      wordBreakdown: [],
      grammarHints: [],
    };
  }

  const normQuery = normalizeText(trimmed);
  const queryTokens = tokenize(trimmed);
  const scopedDict = filterByDialect(dictionary, dialect);

  // 1. Check exact phrasebank match
  const exactPhrase = phrasebank.find((p) => {
    const target = direction === 'en-to-rk' ? normalizeText(p.english) : normalizeText(p.runyankore);
    return target === normQuery;
  });

  if (exactPhrase) {
    return {
      direction,
      sourceText: trimmed,
      translatedText: direction === 'en-to-rk' ? exactPhrase.runyankore : exactPhrase.english,
      method: 'phrasebank-exact',
      confidenceLabel: 'Verified phrase',
      isUncertain: false,
      phraseMatches: [exactPhrase],
      wordBreakdown: buildWordBreakdown(trimmed, direction, scopedDict),
      grammarHints: collectGrammarHints(trimmed, direction, pg),
      dialectNote: `Source: ${exactPhrase.source}`,
    };
  }

  // 2. Check exact single dictionary entry
  if (queryTokens.length <= 3) {
    if (direction === 'rk-to-en') {
      const exactEntry =
        scopedDict.find((e) => normalizeText(e.headword) === normQuery) ??
        dictionary.find((e) => normalizeText(e.headword) === normQuery);
      if (exactEntry) {
        const alt = scopedDict
          .filter((e) => e.id !== exactEntry.id && normalizeText(e.headword) === normQuery)
          .slice(0, 3)
          .map((e) => firstMeaningClause(e.meaning));
        return {
          direction,
          sourceText: trimmed,
          translatedText: exactEntry.meaning,
          method: 'dictionary-exact',
          confidenceLabel: 'Exact lexicon',
          isUncertain: false,
          phraseMatches: findPartialPhrases(normQuery, queryTokens, direction, phrasebank),
          wordBreakdown: [
            {
              token: trimmed,
              matchedHeadword: exactEntry.headword,
              translation: exactEntry.meaning,
              pos: exactEntry.pos,
              entryId: exactEntry.id,
              dialect: exactEntry.dialect,
              source: exactEntry.source,
              alternatives: alt,
              found: true,
            },
          ],
          grammarHints: collectGrammarHints(trimmed, direction, pg),
          dialectNote:
            exactEntry.dialect === 'shared'
              ? 'Shared Runyankore–Rukiga entry'
              : `Marked ${exactEntry.dialect.toUpperCase()} in source`,
        };
      }
    } else {
      const engExact = scopedDict.filter((e) => {
        const senses = e.meaning
          .toLowerCase()
          .split(/[,;()]|\d+\)/)
          .map((s) => s.trim())
          .filter(Boolean);
        return (
          normalizeText(e.meaning) === normQuery ||
          senses.includes(normQuery) ||
          senses.includes(`to ${normQuery}`)
        );
      });
      if (engExact.length > 0) {
        const top = engExact[0];
        return {
          direction,
          sourceText: trimmed,
          translatedText: engExact.slice(0, 3).map((e) => e.headword).join(' / '),
          method: 'dictionary-exact',
          confidenceLabel: 'Exact lexicon',
          isUncertain: engExact.length > 1,
          phraseMatches: findPartialPhrases(normQuery, queryTokens, direction, phrasebank),
          wordBreakdown: [
            {
              token: trimmed,
              matchedHeadword: top.headword,
              translation: top.meaning,
              pos: top.pos,
              entryId: top.id,
              dialect: top.dialect,
              source: top.source,
              alternatives: engExact.slice(1, 5).map((e) => `${e.headword} (${e.pos})`),
              found: true,
            },
          ],
          grammarHints: collectGrammarHints(trimmed, direction, pg),
          dialectNote:
            engExact.length > 1
              ? `${engExact.length} matching Runyankore–Rukiga headwords found in dictionary.`
              : `Source: ${top.source}`,
        };
      }
    }
  }

  // 3. Partial phrasebank match
  const partialPhrases = findPartialPhrases(normQuery, queryTokens, direction, phrasebank);
  if (partialPhrases.length > 0) {
    const best = partialPhrases[0];
    const bestTarget = direction === 'en-to-rk' ? best.english : best.runyankore;
    const score = scoreOverlap(queryTokens, tokenize(bestTarget));
    if (score >= 0.55) {
      return {
        direction,
        sourceText: trimmed,
        translatedText: direction === 'en-to-rk' ? best.runyankore : best.english,
        method: 'phrasebank-partial',
        confidenceLabel: 'Partial match',
        isUncertain: score < 0.85,
        phraseMatches: partialPhrases,
        wordBreakdown: buildWordBreakdown(trimmed, direction, scopedDict),
        grammarHints: collectGrammarHints(trimmed, direction, pg),
        dialectNote: `Closest verified phrase (${Math.round(score * 100)}% word overlap) · ${best.source}`,
      };
    }
  }

  // 4. Word-by-word glossary draft
  const breakdown = buildWordBreakdown(trimmed, direction, scopedDict);
  const foundCount = breakdown.filter((b) => b.found).length;

  if (foundCount === 0) {
    return {
      direction,
      sourceText: trimmed,
      translatedText: '',
      method: 'no-match',
      confidenceLabel: 'Uncertain',
      isUncertain: true,
      phraseMatches: partialPhrases,
      wordBreakdown: breakdown,
      grammarHints: [
        'No offline match found in the Runyankore–Rukiga dictionary or phrasebank.',
        'Try base forms (e.g., infinitives starting with oku-/ku-) or shorter English keywords.',
      ],
    };
  }

  const draft = breakdown
    .map((b) => {
      if (!b.found) return `[${b.token}]`;
      return direction === 'rk-to-en' ? firstMeaningClause(b.translation) : b.matchedHeadword;
    })
    .join(' ');

  return {
    direction,
    sourceText: trimmed,
    translatedText: draft,
    method: 'word-by-word-glossary',
    confidenceLabel: 'Word-by-word draft',
    isUncertain: true,
    phraseMatches: partialPhrases,
    wordBreakdown: breakdown,
    grammarHints: [
      'Word-by-word offline glossary draft — Bantu noun-class agreement and verb tense infixes are not yet computed by a neural NMT model.',
      ...collectGrammarHints(trimmed, direction, pg),
    ].slice(0, 3),
    dialectNote: `${foundCount} of ${breakdown.length} tokens matched in Runyankore–Rukiga lexicon.`,
  };
}

function findPartialPhrases(
  normQuery: string,
  queryTokens: string[],
  direction: TranslationDirection,
  phrasebank: PhraseEntry[]
): PhraseEntry[] {
  const scored: Array<{ phrase: PhraseEntry; score: number }> = [];
  for (const p of phrasebank) {
    const candidate = direction === 'en-to-rk' ? p.english : p.runyankore;
    const normCand = normalizeText(candidate);
    if (normCand.includes(normQuery) || normQuery.includes(normCand)) {
      scored.push({ phrase: p, score: 0.72 + scoreOverlap(queryTokens, tokenize(candidate)) * 0.25 });
      continue;
    }
    const overlap = scoreOverlap(queryTokens, tokenize(candidate));
    if (overlap >= 0.34) {
      scored.push({ phrase: p, score: overlap });
    }
  }
  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map((s) => s.phrase);
}

function buildWordBreakdown(
  text: string,
  direction: TranslationDirection,
  dictionary: DictionaryEntry[]
): WordLookupMatch[] {
  const tokens = tokenize(text);
  return tokens.map((token) => {
    if (direction === 'rk-to-en') {
      // Exact headword
      let matches = dictionary.filter((e) => normalizeText(e.headword) === token);
      // Try stripping common Bantu verb/noun prefixes (ku-, oku-, ni-, ti-)
      if (matches.length === 0 && token.length > 4) {
        const stripped = token.replace(/^(oku|omu|aba|eki|ebi|oru|aka|obu|nin|noo|naa|ti|ku)/, '');
        if (stripped.length >= 3) {
          matches = dictionary.filter((e) => {
            const hw = normalizeText(e.headword);
            return hw === `oku${stripped}` || hw === `ku${stripped}` || hw === stripped || hw.endsWith(stripped);
          });
        }
      }
      if (matches.length === 0) {
        return {
          token,
          matchedHeadword: token,
          translation: 'Not found in local lexicon',
          pos: '',
          entryId: '',
          dialect: 'shared',
          source: '',
          alternatives: [],
          found: false,
        };
      }
      const primary = matches[0];
      return {
        token,
        matchedHeadword: primary.headword,
        translation: firstMeaningClause(primary.meaning),
        pos: primary.pos,
        entryId: primary.id,
        dialect: primary.dialect,
        source: primary.source,
        alternatives: matches.slice(1, 4).map((m) => `${m.headword}: ${firstMeaningClause(m.meaning)}`),
        found: true,
      };
    }

    // English -> Runyankore
    if (EN_STOPWORDS.has(token) && tokens.length > 1) {
      return {
        token,
        matchedHeadword: '(grammar)',
        translation: 'Expressed via prefix/noun-class agreement in Runyankore',
        pos: 'fx',
        entryId: '',
        dialect: 'shared',
        source: '',
        alternatives: [],
        found: false,
      };
    }

    const exact = dictionary.filter((e) => {
      const words = tokenize(e.meaning);
      return words.includes(token);
    });
    // Prefer shorter definitions that match tightly
    exact.sort((a, b) => a.meaning.length - b.meaning.length);

    if (exact.length === 0) {
      return {
        token,
        matchedHeadword: token,
        translation: 'Not found in local lexicon',
        pos: '',
        entryId: '',
        dialect: 'shared',
        source: '',
        alternatives: [],
        found: false,
      };
    }

    const primary = exact[0];
    return {
      token,
      matchedHeadword: primary.headword,
      translation: firstMeaningClause(primary.meaning),
      pos: primary.pos,
      entryId: primary.id,
      dialect: primary.dialect,
      source: primary.source,
      alternatives: exact.slice(1, 4).map((m) => m.headword),
      found: true,
    };
  });
}
