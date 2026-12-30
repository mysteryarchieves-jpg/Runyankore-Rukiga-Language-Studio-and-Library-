# RUNYANKORE STUDIO — Offline-First Android Release Architecture

**Developer & Creator:** TALENT BRUICE MYSTERY NKORE  
**Signature:** *Aluta Continua · The Extra Ordinary Untold*  
**Guiding Principle:** RUNYANKORE–RUKIGA FIRST — strict linguistic separation between Runyankore–Rukiga, Runyarwanda–Rufumbira, and Luganda.

---

## 1. Strategic Architecture Overview

The current web application is built as an offline-first Progressive Web App (PWA) backed by static extracted JSON datasets (`/public/data/*.json`), `IndexedDB` (`runyankore_studio_db`), `localStorage` preferences, and a Workbox/service-worker precache.

For production Android distribution on low- and mid-tier smartphones across Uganda (including areas with intermittent or zero connectivity), two packaging paths are recommended:

| Dimension | Option A: Capacitor Wrapper (Fastest Path) | Option B: Native Kotlin + Jetpack Compose (Long-Term Target) |
|---|---|---|
| Code reuse | Reuses 95%+ of the existing React/TypeScript UI & engines | Rewrites UI in Compose; reuses JSON schemas & model assets |
| Storage engine | SQLite plugin (`@capacitor-community/sqlite`) with FTS5 | Android Room + bundled SQLite FTS5 pre-populated database |
| Audio capture | Foreground Android Service wrapping `AudioRecord` (16 kHz PCM) | Native `AudioRecord` + Foreground Service (`microphone` type) |
| ASR / TTS runtime | Native JNI bridge to `whisper.cpp` / ONNX Runtime / Piper | Direct C++ NDK JNI bindings to `whisper.cpp` & `sherpa-onnx` |
| APK base size (no speech models) | ~18–25 MB (UI + 7,850-entry DB + cultural corpus) | ~10–15 MB (UI + Room DB + cultural corpus) |
| Cold-start lookup latency | < 80 ms indexed FTS5 | < 30 ms indexed FTS5 |

---

## 2. Database & Indexing Strategy (SQLite FTS5 / Room)

The bundled dictionary (`7,850` entries), phrasebank (`566` pairs), pronunciation/grammar tables, and separated cultural library (`365` items) total ~3.08 MB uncompressed JSON, making them tiny and instant to ship inside the APK `assets/` folder.

### Recommended Schema Normalization
1. `dictionary_entries` (`id`, `headword`, `normalized_headword`, `pos`, `plural`, `noun_class`, `english_gloss`, `definition`, `example_rr`, `example_en`, `dialect` CHECK IN `('shared','runyankore','rukiga')`, `source_id`, `source_page`, `etymology`, `cross_ref`, `raw_note`).
2. `dictionary_fts` — Virtual FTS5 table using `unicode61 remove_diacritics 0` (preserving diacritics and apostrophes such as `n'`, `y'`, `kw'`, `okw'`) over `headword`, `plural`, `english_gloss`, `definition`, and `example_rr`.
3. `phrasebank_pairs` (`id`, `runyankore`, `english`, `category`, `dialect`, `source_id`, `source_page`).
4. `cultural_items` (`id`, `language` CHECK IN `('runyankore-rukiga','runyarwanda-rufumbira','luganda')`, `genre` CHECK IN `('riddle','song','folktale')`, `appendix`, `title`, `prompt_or_body`, `answer_or_translation`, `informant`, `location`, `recorded_date`, `source_page`, `audio_status`).
5. **Hard Language Isolation Rule:** All queries powering the Dictionary, Translator, Phrasebank, Word of the Day, and Learning Centre **must** include `WHERE language = 'runyankore-rukiga'` (or operate exclusively on `dictionary_entries` / `phrasebank_pairs`, which never contain Runyarwanda–Rufumbira or Luganda records).
6. User tables (separate Room/SQLite DB or preserved across dataset migrations): `favourites`, `collections`, `collection_items`, `study_notes`, `transcripts`, `verified_corrections`, `learning_progress`, `recorded_audio_blobs` (stored as files in `context.filesDir/audio/` rather than BLOB rows to keep SQLite small).

---

## 3. Modular Downloadable Language & Speech Packs

Never force users to download 100+ MB neural speech models just to look up words. Ship the core lexical/cultural database inside the APK, and distribute heavy acoustic packs as optional, versioned, checksum-verified downloads (also sideloadable via SD card / USB for zero-data communities).

### Pack Manifest Format (`pack_manifest.json`)
```json
{
  "schemaVersion": 1,
  "packId": "rr-asr-whisper-tiny-q5",
  "language": "runyankore-rukiga",
  "type": "asr",
  "version": "0.1.0-alpha",
  "engine": "whisper.cpp",
  "quantization": "q5_1",
  "sizeBytes": 32000000,
  "sha256": "<hex-checksum-verified-before-activation>",
  "dialectCoverage": ["runyankore", "rukiga"],
  "requiresMinAppVersion": "1.0.0",
  "license": "TBD-community-consent",
  "url": "https://example.org/packs/rr-asr-whisper-tiny-q5.bin"
}
```

### Safe Download & Activation Flow
1. Download to `context.filesDir/packs/.staging/<packId>.part` using HTTP range requests so rural connections can resume interrupted downloads.
2. Verify exact byte length and SHA-256 checksum on device before moving into `context.filesDir/packs/<packId>/`.
3. Keep the previous verified pack until the new pack passes a 2-second offline self-test inference; roll back automatically on error.
4. Support **Import Local Pack (.zip / .bin)** via Android Storage Access Framework (`ACTION_OPEN_DOCUMENT`) so teachers and community centres can distribute packs offline over Bluetooth/Nearby Share/USB.

---

## 4. Background Audio Recording Service

To support long recordings, voice-note imports, and uninterrupted dictation on Android 10–15:

- Use a dedicated `LifecycleService` declared with `android:foregroundServiceType="microphone"` and `FOREGROUND_SERVICE_MICROPHONE` permission.
- Capture mono PCM at **16,000 Hz, 16-bit signed LE** (`ENCODING_PCM_16BIT`) — the canonical training/inference format for Whisper and Piper/VITS datasets.
- Stream audio into rolling WAV chunk files (e.g., 30-second segments with 2-second overlap) inside `filesDir/recordings/<sessionId>/` so a phone call or battery loss never destroys a 30-minute interview.
- Use `AudioFocusRequest` to pause gracefully on incoming calls and resume on focus regain.
- Display a minimal persistent notification (`Recording Runyankore audio — Pause / Stop`).
- Handle imported media (`.m4a`, `.mp3`, `.ogg`, `.opus`, `.wav`, WhatsApp voice notes) offline using `MediaExtractor` + `MediaCodec` (or bundled minimal FFmpeg binary) downmixed and resampled to 16 kHz mono WAV before chunked decoding.

---

## 5. Offline Inference Runtime Targets

| Capability | Recommended On-Device Engine | Notes |
|---|---|---|
| Speech-to-Text (ASR) | `whisper.cpp` (Q5_1 / Q8_0) or `sherpa-onnx` int8 | Fine-tuned exclusively on verified Runyankore–Rukiga audio; supports Ankole & Kigezi dialects |
| Voice Activity Detection | Silero VAD (ONNX, ~1.8 MB) | Chunks long speech cleanly and skips silence to save battery |
| Text-to-Speech (TTS) | Piper / VITS ONNX (`sherpa-onnx` TTS) | Trained on consented native Ankole/Kigezi speaker studio recordings; **never** silently substitute English TTS |
| Dictionary & Search | SQLite FTS5 | Completely offline, deterministic, zero network dependency |
| Phrase/Rule Translation | Local phrasebank + morphological analyzer + optional quantized NMT pack | Uses verified 566-pair corpus and 7,850-entry lexicon; transparently flags out-of-vocabulary constructions |

---

## 6. Battery, Memory & Storage Budgets

- **RAM ceiling:** Target ≤ 350 MB peak during ASR decoding so 3–4 GB RAM Android phones stay responsive. Run inference on a bounded worker thread pool (`min(2, availableCores - 1)`).
- **Thermal / battery control:** Provide **Battery Saver** vs **Balanced** vs **High Accuracy** decoding profiles in Settings; default to `tiny`/`base` quantized ASR on devices with `< 4 GB` RAM.
- **Storage hygiene:** Expose exact byte usage per store (Lexicon DB, Cultural Corpus, Speech Packs, User Recordings, Vault Backups) with one-tap deletion of raw audio clips while keeping verified text transcripts.
- **App-side backup:** Export/import versioned JSON Vault backups (favourites, collections, notes, verified corrections, learning stats) so learners never lose progress when switching phones.

---

## 7. Security, Privacy & Play Store Signing

- **Zero mandatory cloud telemetry:** Core app makes zero outbound requests when Strict Offline Mode is enabled.
- **Explicit microphone & storage consent:** Request `RECORD_AUDIO` only when the user taps Record; never record in the background without an active user-initiated session.
- **Human Correction Loop consent:** Any audio+text pair saved for future ASR training stays strictly **on-device** unless the user explicitly exports a bundle and shares it.
- **Keystore & Play App Signing:**
  - Generate an upload keystore outside version control (`keytool -genkeypair -v -keystore runyankore-upload.jks -keyalg RSA -keysize 2048 -validity 10000 -alias runyankore-studio`).
  - Store passwords in CI secrets or local `keystore.properties` (gitignored); never commit keys.
  - Enable Play App Signing, ship an Android App Bundle (`.aab`), and use **Play Asset Delivery** (`on-demand` asset packs) if hosting speech models directly on Google Play.
- **Play Store metadata & Data Safety:** Declare audio collection accurately (processed locally on device; no data shared with third parties), cite original linguistic sources (UNESCO/Makerere 2009, Mushengyezi 2013, Muhoozi Denis, Annie Mbarara / Peace Corps), and credit **TALENT BRUICE MYSTERY NKORE** (*Aluta Continua · The Extra Ordinary Untold*).
