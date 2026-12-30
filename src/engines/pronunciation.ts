import type { SpeechPreviewResult } from '../types';

export interface PhoneticAnalysis {
  word: string;
  syllables: string[];
  syllableDisplay: string;
  ipaApprox: string;
  englishGuide: string;
  features: {
    longVowels: string[];
    diphthongs: string[];
    digraphs: string[];
    soundChanges: string[];
    elisionPresent: boolean;
    dialectHints: string[];
  };
  warnings: string[];
}

const DIGRAPHS = ['nyw', 'tsy', 'nsh', 'ngy', 'mbw', 'ndw', 'nkw', 'ny', 'sh', 'ts', 'ky', 'gy', 'rw', 'mw', 'bw', 'cw', 'dw', 'fw', 'gw', 'hw', 'jw', 'kw', 'nw', 'pw', 'sw', 'tw', 'zw', 'nd', 'mb', 'mp', 'nk', 'ng', 'nt', 'ns', 'nj'];

const IPA_MAP: Array<[string, string]> = [
  ['nyw', 'ɲw'],
  ['tsy', 'tsj'],
  ['nsh', 'nʃ'],
  ['ngy', 'nɟ'],
  ['ny', 'ɲ'],
  ['sh', 'ʃ'],
  ['ts', 'ts'],
  ['ky', 'c'],
  ['gy', 'ɟ'],
  ['aa', 'aː'],
  ['ee', 'eː'],
  ['ii', 'iː'],
  ['oo', 'oː'],
  ['uu', 'uː'],
  ['ai', 'aj'],
  ['ei', 'ej'],
  ['oi', 'oj'],
  ['c', 'tʃ'],
  ['j', 'dʒ'],
  ['r', 'ɾ'],
  ['y', 'j'],
  ['b', 'β'],
];

const GUIDE_MAP: Array<[string, string]> = [
  ['aa', 'ah (long)'],
  ['ee', 'eh (long)'],
  ['ii', 'ee (long)'],
  ['oo', 'oh (long)'],
  ['uu', 'oo (long)'],
  ['ai', 'eye'],
  ['ei', 'ay'],
  ['oi', 'oy'],
  ['ny', 'ny (canyon)'],
  ['sh', 'sh (shop)'],
  ['ts', 'ts (its)'],
  ['ky', 'chy (soft)'],
  ['gy', 'j-y (soft)'],
  ['c', 'ch'],
  ['r', 'r (soft tap)'],
];

function isVowel(ch: string): boolean {
  return 'aeiou'.includes(ch.toLowerCase());
}

/**
 * Splits a Runyankore–Rukiga word into open CV/V/NCV syllables respecting
 * long vowels (aa/ee/ii/oo/uu), diphthongs (ai/ei/oi), and prenasalized clusters.
 */
export function splitRunyankoreSyllables(rawWord: string): string[] {
  const word = rawWord.trim();
  if (!word) return [];

  const tokens: string[] = [];
  let current = '';
  const lower = word.toLowerCase();

  for (let i = 0; i < word.length; i++) {
    const ch = word[i];
    const lch = lower[i];
    const next = lower[i + 1] ?? '';

    if (ch === "'" || ch === '’' || ch === '-' || ch === ' ') {
      if (current) tokens.push(current);
      if (ch === "'" || ch === '’') {
        tokens[tokens.length - 1] = `${tokens[tokens.length - 1] ?? ''}'`;
      }
      current = '';
      continue;
    }

    current += ch;

    if (isVowel(lch)) {
      // Keep double vowels together (aa, ee, ii, oo, uu)
      if (next === lch) {
        continue;
      }
      // Keep diphthongs together (ai, ei, oi) when not followed by another vowel that forms a double
      const pair = lch + next;
      if ((pair === 'ai' || pair === 'ei' || pair === 'oi') && lower[i + 2] !== next) {
        continue;
      }
      // Break syllable after vowel nucleus unless apostrophe follows
      if (next && next !== "'" && next !== '’') {
        tokens.push(current);
        current = '';
      }
    }
  }

  if (current) tokens.push(current);
  return tokens.filter(Boolean);
}

/**
 * Rule-based Runyankore–Rukiga Grapheme-to-Phoneme (G2P) analyzer grounded in
 * the extracted Alphabet PDF and Peace Corps Manual rules.
 */
export function analyzeRunyankorePronunciation(input: string): PhoneticAnalysis {
  const word = input.trim();
  const lower = word.toLowerCase();
  const syllables = splitRunyankoreSyllables(word);

  // Build approximate IPA
  let ipa = '';
  let i = 0;
  while (i < lower.length) {
    let matched = false;
    for (const [graph, phone] of IPA_MAP) {
      if (lower.startsWith(graph, i)) {
        // 'b' is hard [b] after 'm'
        if (graph === 'b' && i > 0 && lower[i - 1] === 'm') {
          ipa += 'b';
        } else {
          ipa += phone;
        }
        i += graph.length;
        matched = true;
        break;
      }
    }
    if (!matched) {
      const ch = lower[i];
      if (ch === "'" || ch === '’') {
        ipa += 'ː';
      } else if (ch === '-') {
        ipa += '.';
      } else {
        ipa += ch;
      }
      i++;
    }
  }

  // Approximate phonetic guide syllables
  const guideParts = syllables.map((syl) => {
    let g = syl.toLowerCase();
    for (const [graph, hint] of GUIDE_MAP) {
      if (g.includes(graph)) {
        g = g.replace(new RegExp(graph, 'g'), hint.split(' ')[0]);
      }
    }
    return g;
  });

  // Linguistic feature detection
  const longVowels = Array.from(new Set(lower.match(/(aa|ee|ii|oo|uu)/g) ?? []));
  const diphthongs = Array.from(new Set(lower.match(/(ai|ei|oi)/g) ?? []));
  const digraphs = DIGRAPHS.filter((d) => lower.includes(d));
  const soundChanges: string[] = [];
  const dialectHints: string[] = [];
  const warnings: string[] = [];

  if (lower.includes('mb') || lower.includes('mp')) {
    soundChanges.push('Nasal assimilation: n + b/p → mb/mp (e.g. ni-n-baaga → nimbaaga).');
  }
  if (lower.includes('nd')) {
    soundChanges.push('After n, r becomes d (e.g. ni-n-reeba → nindeeba).');
  }
  if (lower.includes('mm') || lower.includes('nn')) {
    soundChanges.push('Double mm/nn only occur when pronoun n- precedes a stem or pronoun starting with m/n.');
  }
  if (lower.includes('b') && !lower.includes('mb')) {
    soundChanges.push('Soft b [β] occurs between vowels; hard [b] only after m.');
  }
  if (lower.includes('c')) {
    soundChanges.push('c is always pronounced like English "ch" (never "s" or "k").');
  }
  if (lower.includes('ts')) {
    dialectHints.push('Contains "ts" (as in "its") — documented as occurring in Runyankore and absent in Rukiga.');
  }
  if (lower.includes('ky') || lower.includes('gy')) {
    dialectHints.push('Palatalized ky/gy (soft ch/j-like sound before i/y) varies slightly across Ankole and Kigezi.');
  }
  if (lower.startsWith('u') && lower.length > 1) {
    warnings.push('Native Runyankore words normally do not begin with vowel "u" (source grammar note).');
  }
  if (/[xlq]/.test(lower)) {
    warnings.push('Letters X, L, and Q are absent from standard Runyankore orthography (often loanwords or spelling variants; L is written as R).');
  }

  const elisionPresent = word.includes("'") || word.includes('’');
  if (elisionPresent) {
    soundChanges.push('Elision apostrophe marks a dropped vowel across word boundaries (e.g. omwan’ogu, n’orurimi).');
  }

  return {
    word,
    syllables,
    syllableDisplay: syllables.join(' · '),
    ipaApprox: `/${ipa}/`,
    englishGuide: guideParts.join('-'),
    features: {
      longVowels,
      diphthongs,
      digraphs: digraphs.slice(0, 6),
      soundChanges,
      elisionPresent,
      dialectHints,
    },
    warnings,
  };
}

export function getAvailableVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  return window.speechSynthesis.getVoices() ?? [];
}

/**
 * Honest device SpeechSynthesis preview wrapper.
 * NEVER disguises an English/system voice as native Runyankore–Rukiga TTS.
 */
export function speakSynthesizedPreview(
  text: string,
  options?: { rate?: number; voiceURI?: string }
): SpeechPreviewResult {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return {
      spoken: false,
      isNativeRunyankore: false,
      voiceLabel: 'Unavailable',
      note: 'Browser speech synthesis is unavailable on this device. Use the IPA and syllable breakdown above until a native Runyankore–Rukiga neural TTS pack is installed.',
    };
  }

  const clean = text.trim();
  if (!clean) {
    return {
      spoken: false,
      isNativeRunyankore: false,
      voiceLabel: 'None',
      note: 'Nothing to preview.',
    };
  }

  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(clean);
    const voices = window.speechSynthesis.getVoices();
    const chosen = options?.voiceURI
      ? voices.find((v) => v.voiceURI === options.voiceURI)
      : voices.find((v) => v.lang.toLowerCase().startsWith('sw')) ??
        voices.find((v) => v.lang.toLowerCase().startsWith('en-ug')) ??
        voices.find((v) => v.lang.toLowerCase().startsWith('en-gb')) ??
        voices[0];

    if (chosen) {
      utter.voice = chosen;
      utter.lang = chosen.lang;
    } else {
      utter.lang = 'en-GB';
    }

    utter.rate = Math.min(1.5, Math.max(0.55, options?.rate ?? 0.9));
    utter.pitch = 1;
    window.speechSynthesis.speak(utter);

    const voiceLabel = chosen ? `${chosen.name} (${chosen.lang})` : 'System default voice';
    return {
      spoken: true,
      isNativeRunyankore: false,
      voiceLabel,
      note: `Synthesized preview using ${voiceLabel}. This is NOT native Runyankore–Rukiga audio; a trained Runyankore–Rukiga neural TTS model pack and native recordings are required for authentic pronunciation.`,
    };
  } catch {
    return {
      spoken: false,
      isNativeRunyankore: false,
      voiceLabel: 'Error',
      note: 'Could not start device speech preview.',
    };
  }
}

export function stopSpeechPreview(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}
