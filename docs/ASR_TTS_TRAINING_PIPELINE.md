# RUNYANKORE STUDIO — Authentic ASR & TTS Training Pipeline

**Developer & Creator:** TALENT BRUICE MYSTERY NKORE  
**Signature:** *Aluta Continua · The Extra Ordinary Untold*

> **Integrity Notice:** This repository does **not** ship fabricated WER, CER, BLEU, or MOS scores. No native Runyankore–Rukiga neural speech model pack is bundled yet. All performance metrics must be measured empirically on held-out native speaker recordings after training.

---

## 1. Why Native Data Is Non-Negotiable

Off-the-shelf multilingual speech models (Whisper, MMS, Android system English TTS) are heavily biased toward high-resource languages and misrecognize or mispronounce Runyankore–Rukiga phonology:
- **10 contrastive vowels** — 5 short (`a, e, i, o, u`) and 5 long (`aa, ee, ii, oo, uu`), plus diphthongs (`ai, ei, oi`). Vowel length changes meaning (e.g., *kubara* "to count" vs *kubaaga* "to slaughter").
- **Critical consonant rules** — `c` is always `/tʃ/`, `ny` is `/ɲ/`, `ts` occurs in Runyankore but **not** in Rukiga, `r` replaces `l` in writing, and `nr → nd` / `n(b|p) → m` nasal assimilation occurs across morpheme boundaries.
- **Agglutinative morphology & noun-class prefixes** — Elisions with apostrophes (`omwan'ogu`, `ekikyer'eki`, `n'obwengye`) and initial vowels (`o-, a-, e-`).
- **Strict language boundary** — Training data must exclude Runyarwanda–Rufumbira and Luganda unless explicitly tagged in a separate experiment. Mixing them degrades Runyankore–Rukiga accuracy.

---

## 2. Ethics, IRB & Community Consent Protocol

Before recording any speaker:
1. Obtain written or recorded **informed consent** in the speaker's preferred language (Runyankore–Rukiga or English), specifying whether recordings may be used for (a) offline educational playback, (b) open/community ASR/TTS training, or (c) both.
2. Record **attribution preferences** (named credit vs anonymized speaker ID such as `ANK-F-014` or `KIG-M-027`).
3. Maintain a **revocation registry** so any contributor can withdraw their audio segments from future training releases.
4. For cultural texts (riddles, children's songs, folktales), respect community permissions documented in Aaron Mushengyezi (2013) and obtain fresh performer consent before recording audio editions.

---

## 3. Recording & Corpus Design Standards

### Technical Specifications
| Parameter | ASR Training Audio | TTS Single/Multi-Speaker Studio Audio |
|---|---|---|
| Container / codec | Uncompressed WAV (PCM) | Uncompressed WAV (PCM) |
| Sample rate | **16,000 Hz** | **22,050 Hz** or **24,000 Hz** |
| Channels | Mono (1 ch) | Mono (1 ch) |
| Bit depth | 16-bit signed LE | 16-bit or 24-bit signed LE |
| Peak normalization | -1 dBFS max, no clipping | -3 dBFS max, consistent LUFS (-20 ± 1) |
| Segment duration | 2–25 seconds per utterance | 2–12 seconds per sentence |
| Noise floor | Mixed: quiet rooms + natural moderate noise | Quiet treated room (< -45 dBFS noise floor) |

### Speaker & Dialect Balancing
- Collect balanced **gender**, **age** (youth, adult, elder), and **dialect** representation across:
  - **Runyankore (Ankole):** Mbarara, Bushenyi, Ntungamo, Kiruhura, Ibanda, Isingiro, Rwampara.
  - **Rukiga (Kigezi):** Kabale, Rubanda, Rukiga, Kanungu, Rukungiri.
- Ensure **zero speaker overlap** between `train`, `validation`, and `test` splits.
- Include both **read speech** (drawn from the verified `7,850`-entry dictionary, `566`-pair phrasebank, and Appendix A/D/G Runyankore–Rukiga cultural texts) and **spontaneous conversational speech**.
- Keep a dedicated **noisy test subset** (market, outdoor, phone-mic voice notes) separate from the clean test subset so real-world robustness is measured honestly.

---

## 4. Exporting the App's Human Correction Loop

Inside **RUNYANKORE STUDIO → Transcribe**, users can edit decoded text and save verified entries to IndexedDB (`verified_corrections` store).

### Standard JSONL Manifest Schema
Each exported line represents one verified utterance:
```json
{
  "id": "corr-2026-0001",
  "audio_path": "wavs/corr-2026-0001.wav",
  "text": "Oraire gye maama?",
  "dialect": "runyankore",
  "speaker_id": "ANK-F-003",
  "condition": "clean",
  "duration_sec": 2.4,
  "verified_by": "native_reviewer",
  "consent_training": true
}
```

### Pre-Training Quality Checklist
1. Filter strictly to `consent_training == true` and verified Runyankore–Rukiga items.
2. Normalize Unicode to NFC and standardize apostrophe characters (`'` straight apostrophe U+0027) while **preserving** orthography, double vowels, and hyphenation.
3. Convert all `.webm`/`.m4a`/`.ogg`/`.opus` browser or phone recordings to canonical WAV:
   ```bash
   ffmpeg -i input.webm -ar 16000 -ac 1 -sample_fmt s16 output.wav
   ```
4. Reject clips shorter than 0.5 s, longer than 30 s, silent (RMS < -50 dBFS), or heavily clipped (> 1% samples at ±32767).
5. Double-check that Runyarwanda–Rufumbira (`Appendix B/E/H`) and Luganda (`Appendix C/F/I`) texts are **not** included in the Runyankore–Rukiga manifest.

---

## 5. ASR Fine-Tuning & Quantization (Whisper)

1. Start from an open multilingual checkpoint such as `openai/whisper-small` or `openai/whisper-medium` (or `whisper-tiny` for lowest-RAM phones).
2. Run the reproducible starter script `/docs/train_whisper_runyankore.py`:
   ```bash
   pip install torch transformers datasets accelerate evaluate jiwer soundfile librosa
   python docs/train_whisper_runyankore.py \
     --train_manifest data/train.jsonl \
     --eval_manifest data/val.jsonl \
     --base_model openai/whisper-small \
     --output_dir checkpoints/whisper-small-rr
   ```
   > **Note on Language Token:** Whisper does not ship a native `runyankore` (`nyn`/`cgg`) language ID token. Configure a consistent proxy token (documented in `README` of the model pack) or fine-tune with a fixed prompt prefix / LoRA adapter, and keep it identical between training and inference.
3. Evaluate strictly on held-out native speakers using `/docs/evaluate_wer.py` (stratified by dialect and audio condition).
4. Quantize for offline Android deployment:
   - **whisper.cpp:** Convert Hugging Face checkpoint to GGML and quantize with `./quantize ggml-model.bin ggml-model-q5_1.bin q5_1`.
   - **CTranslate2 / faster-whisper (desktop/server validation):** `ct2-transformers-converter --model checkpoints/whisper-small-rr --output_dir ct2-rr --quantization int8`.
   - **ONNX Runtime / sherpa-onnx:** Export encoder/decoder to ONNX and apply dynamic `int8` quantization.

---

## 6. Offline TTS Training Pipeline (Piper / VITS)

1. Collect clean studio recordings (22.05 kHz mono WAV) from a consenting native Runyankore speaker and (optionally) a second consenting native Rukiga speaker so dialect voice switching is authentic.
2. Prepare a pipe-delimited LJSpeech-style `metadata.csv`:
   ```text
   utt_0001|Oraire ota sebo?|Oraire ota sebo?
   utt_0002|Ninkunda kushoma ekitabo ky'Orunyankore.|Ninkunda kushoma ekitabo ky'Orunyankore.
   ```
3. Prefer **character-level** or a dedicated **Runyankore–Rukiga grapheme-to-phoneme (G2P)** mapping rather than an English `espeak-ng` voice. Ensure long vowels (`aa, ee, ii, oo, uu`), `c` (`/tʃ/`), `ny` (`/ɲ/`), `sh` (`/ʃ/`), and `ts` (Runyankore) map distinctly.
4. Train a VITS model with Piper (`piper-train`) starting from a phonetically compatible Bantu checkpoint if license permits, or from scratch once sufficient hours of single-speaker clean audio are recorded.
5. Export to ONNX (`piper_train.export_onnx`) and package `model.onnx` + `model.onnx.json` + checksum manifest for offline Android playback via `sherpa-onnx`.
6. Evaluate TTS with blind native-speaker **Mean Opinion Score (MOS)** listening tests for intelligibility, vowel length accuracy, and naturalness — publish only measured results.
