# RUNYANKORE STUDIO — Quality Assurance & Extraction Report

**Developer & Creator:** TALENT BRUICE MYSTERY NKORE  
**Signature:** *Aluta Continua · The Extra Ordinary Untold*  
**Core Principle:** RUNYANKORE–RUKIGA FIRST — strict linguistic separation across all datasets and views.

---

## 1. Extracted Corpus Totals (Exact, Verified)

All datasets were extracted directly from the four uploaded source PDFs and stored locally in `/public/data/` for full offline access without opening the original PDFs. No vocabulary, definitions, riddles, songs, folktales, or accuracy benchmarks were invented.

### A. Dictionary (`/public/data/dictionary.json` — 2,400,313 bytes)
- **Total entries:** **7,850**
  - UNESCO Dictionary (`Kavunuuzi y'Orunyankore/Rukiga omu Rungyereza`, 2009): **7,516**
  - Runyankole Manual supplementary entries (not already matched in UNESCO): **334**
- **Dialect distribution:**
  - `shared`: **7,462**
  - `runyankore` (labelled `NK` / `Nkole` / `Ankole` in source): **360**
  - `rukiga` (labelled `KG` / `Kiga` in source): **28**
- **Letter distribution (headword initial):**
  - `A`: 452 · `B`: 84 · `C`: 8 · `D`: 13 · `E`: 1,889 · `F`: 9 · `G`: 25 · `H`: 3
  - `I`: 19 · `J`: 1 · `K`: 319 · `L`: 1 · `M`: 173 · `N`: 165 · `O`: 4,440 · `P`: 16
  - `R`: 117 · `S`: 55 · `T`: 23 · `U`: 4 · `V`: 1 · `W`: 12 · `Y`: 9 · `Z`: 12

### B. Phrasebank (`/public/data/phrasebank.json` — 110,528 bytes)
- **Total Runyankore–Rukiga ↔ English pairs:** **566**
  - Curated manual/lesson dialogue pairs: **71**
  - UNESCO dictionary usage examples: **495**

### C. Pronunciation & Grammar (`/public/data/pronunciation_grammar.json` — 27,460 bytes)
- Structured vowel inventory (5 short + 5 long + 3 diphthongs), 18-letter / 21-sound consonant guide, phonological assimilation rules (`n + b/p → m`, `n + r → nd`, `n + m → mm/m`), elision rules, noun classes, verb tenses, negatives, imperatives, and cultural notes drawn from the Alphabet slides and Runyankole Manual.

### D. Cultural Library (`/public/data/cultural_library.json` — 545,087 bytes)
Strictly separated by language and Appendix A–I (all items currently marked `audioStatus: "text_only"` because the source monograph contains printed texts without audio files):

| Language Collection | Riddles | Children's Songs | Folktales | Subtotal |
|---|---|---|---|---|
| **Runyankore–Rukiga** (`runyankore-rukiga`) | **107** (Appendix A) | **65** (Appendix D) | **11** (Appendix G) | **183** |
| **Runyarwanda–Rufumbira** (`runyarwanda-rufumbira`) | **84** (Appendix B) | **20** (Appendix E) | **4** (Appendix H) | **108** |
| **Luganda** (`luganda`) | **33** (Appendix C) | **37** (Appendix F) | **4** (Appendix I) | **74** |
| **Total** | **224** | **122** | **19** | **365** |

*Strict Separation Guarantee:* Only `runyankore-rukiga` items (Appendix A riddles and Appendix D songs) are linked into the Learning Centre. Runyarwanda–Rufumbira and Luganda collections are isolated in their own tabs inside the Cultural Library and never enter the Runyankore–Rukiga dictionary, translator, or phrasebank.

---

## 2. Source Document Audit & Preserved Quirks

To stay faithful to the original documents rather than silently editing or fabricating corrections, the following verified source anomalies are preserved and logged:

### 1. *LEARN RUNYANKOLE* Alphabet Slides (109 pp., Muhoozi Denis – Kafarasi)
- Slide 2 states: *"There are ten main vowel sounds and three dipthongs in Runyankole. Five are short vowel sounds (a, e, i, o, u) and the other five are long vowel sounds (aa, ee, ii, oo, uu). The three dipthongs are combinations with (ai, ei, oi)."*
- Slide 4 preserves the author's open question mark: `"Ii as in ?"`.
- Slide 6 states: *"There are only 18 consonants of the alphabet though 21 consonant sounds exist in Runyankole."*
- PDF pp. 25 and 26 duplicate item numbering **`18.`** for both `Ts` and `V`.
- PDF p. 21 omits the `R` consonant heading; PDF pp. 22–23 clip the `S` and `Sh` headers at the top banner.
- Slide 32 (PDF p. 32) states: `"Letters X, L, and Q don't exist in Runyankole."` and `"The vowel u cannot begin words in Runyankole."`
- PDF pp. 107–108 are blank template shells containing only the heading `C. THE INITIAL VOWEL:`.

### 2. *Runyankole Manual* (123 pp., Annie Mbarara; combining Catherine / Bishop Stuart PTC notes & Henry Kabwayo / Makioki Language Services for Peace Corps USA)
- p. 24 prints `"Letters X, I, and Q don't exist in Runyankole."` — a documented source typo contrasting with Slide 32's `"X, L, and Q"`.
- p. 24 explicitly documents dialect separation: `"Ts – as in its and does not occur in Rukiga language"`.
- p. 96 ends with `"Chapter 6?????"` — Chapter 6 is missing from the source PDF.
- Verbatim source typos preserved for scholarly traceability:
  - `Nkunda` listed under "You love" (p. 28)
  - Duplicate `Kw-iba` entry appearing in the row for `-gyenda` ("To go") (p. 28)
  - `Ekitookey` (p. 31)
  - `Ku-nura` glossed as `"to eat at/to eat in"` (p. 34)
  - `Petering` (p. 36)
  - `Tandya` glossed as `"he doesn't eat bread"` (p. 38)
  - `makumi abiri` written for numeral **50** in the cultural note (p. 52; Personal Notes p. 18 gives `makumi ataano`)
  - `Makumi ataana` / shortened numeral note (p. 52)
  - `Near future = -rya-` stated in Appendix A summary (p. 85, juxtaposed directly with `Far future tense = SP + rya + VS`)
  - `Embwa | Dig` (p. 116)

### 3. *Kavunuuzi y'Orunyankore/Rukiga omu Rungyereza* — UNESCO Dictionary (213 pp., 2009, Makerere Univ. Institute of Languages & UNESCO Nairobi Office)
- PDF pp. 204–206 contain misplaced entries (`orwoya` through `omwizi`, plus `oraire gye`–`oruturuturu`) positioned immediately before section `P`.
- No dedicated `Q`, `V`, or `X` letter sections exist; section `L` contains a single entry (`lita`).
- Stray personal name `"Ahimbisibwe Daisy"` appears embedded inside the entry for `n'enki` (book p. 80 / PDF p. 82).
- Minor two-column PDF extraction gaps noted in source layout: `akabanda` (book p. 2, right column) and `okububuura` (book p. 122, right column).
- Occasional two-column text bleed preserved verbatim in affected source snippets (`akaanya`, `akaanya-bwanya`, `n'enki`).

### 4. *Oral Literature for Children* (353 pp., Aaron Mushengyezi, 2013, Rodopi, Cross/Cultures 154)
- Appendices A–I cleanly separated across languages and genres (book pages: A p. 113, B p. 123, C p. 130, D p. 132, E p. 176, F p. 187, G p. 211, H p. 250, I p. 282).
- In Appendix A (Joy Kamatenesi's set), split numbering entries `JK #16–17` (Runyankore line / English translation) and `JK #24–25` (Runyankore line / English translation) were merged into single riddle records.
- Appendix B divider heading on book p. 122 contains the source typo `"RUFUMBIRI"`.
- Appendix H item 4 (book p. 270) prints a leading dot: `".4. Umugani wa Bwengye"`.
- Appendix G item 2 (`Abaana Abanagirwe Ishebo`, book p. 217) lacks a `Rec:` attribution line and is labelled `informant: "Unattributed in source Appendix"`.

---

## 3. Verification Matrix: Implemented Offline Features vs. Pending Native Assets

| Feature | Status | Details |
|---|---|---|
| Complete 7,850-entry Dictionary & Search | **Implemented (Offline)** | Indexed client-side over UNESCO + Manual data with dialect badges & source attribution |
| 566-pair Phrasebank & Local Translator | **Implemented (Offline)** | Exact phrase, fuzzy match, and token-by-token dictionary glossing with OOV transparency |
| Pronunciation & Grammar Lab | **Implemented (Offline)** | Syllable/IPA heuristic guide, phonological rules, noun classes, tenses, local self-recording |
| Strictly Separated Cultural Library (365 items) | **Implemented (Offline)** | Separate tabs for Runyankore–Rukiga (A/D/G), Runyarwanda–Rufumbira (B/E/H), Luganda (C/F/I) |
| Learning Centre (Exercises & Daily Vocab) | **Implemented (Offline)** | Word of the Day, quizzes, matching, sentence builder, spelling, A/D riddles & songs, local stats |
| Personal Vault & JSON Backup | **Implemented (Offline)** | Favourites, collections, study notes, transcript history, export/import backup |
| Local Audio Recording & Waveform Studio | **Implemented (Offline)** | `MediaRecorder` live mic recording, pause/resume, audio file import, local clip playback |
| PWA Install & Offline App Shell | **Implemented (Offline)** | Service worker caching, manifest, light/dark themes, text scaling, online/offline indicator |
| Native Runyankore–Rukiga Neural ASR Model Pack | **Pending Native Audio** | Disclosed honestly in UI; fine-tuning script provided at `/docs/train_whisper_runyankore.py` |
| Native Runyankore–Rukiga Neural TTS Voice Pack | **Pending Native Audio** | Disclosed honestly in UI; English device voices are never disguised as native Runyankore speech |
| Cultural Oral-Performance Audio Recordings | **Pending Field Audio** | All 365 cultural items are honestly labelled `text_only` until recorded with performer consent |
| Native Android APK / Play Asset Delivery Build | **Documented** | Architecture and release checklist provided at `/docs/ANDROID_ARCHITECTURE.md` |
