# RUNYANKORE STUDIO

**The Ultimate Offline Runyankore–Rukiga Language Library, Learning & Preservation App**

**Developer & Creator:** TALENT BRUICE MYSTERY NKORE  
*Aluta Continua* · *The Extra Ordinary Untold*

---

## Install as a Free, Independent, Offline Android App (Phone Only)

You do **not** need a computer, Android Studio, a credit card, or Google Cloud billing. Because this repository is public, **GitHub Actions** builds the standalone Android `.apk` file for you for free.

### Step-by-Step Instructions (Android Phone)

1. **Push the latest files to GitHub**  
   In Google AI Studio, open the **GitHub** tab and push the changes to your `main` branch.
2. **Open Actions on GitHub**  
   Open this repository on GitHub in your phone browser and tap the **Actions** tab.
3. **Wait for the build to finish**  
   Tap **Build Android APK** and wait about **3–5 minutes** until it shows a green checkmark.  
   *(If it has not started automatically, tap **Build Android APK → Run workflow → Run workflow**.)*
4. **Download the APK**  
   Tap the completed green run, scroll down to **Artifacts**, and tap **Runyankore-Studio-Offline-APK** to download the `.zip` file.
5. **Unzip and install on Android**  
   Open your phone's **Files** app, extract the downloaded `.zip`, and tap `app-debug.apk`. If Android asks, turn on **Allow from this source** / **Install unknown apps** for your Files app, then tap **Install**.

Once installed, **RUNYANKORE STUDIO** opens directly from your home screen and keeps its local databases inside the app without needing an internet connection.

> **Lightweight APK Note:** During the GitHub build, raw source PDFs and unused chat screenshots inside `public/assets/aistudio/` are automatically excluded from the packaged app while keeping all app images and offline JSON language databases intact.

---

## What Works Completely Offline

- **Runyankore–Rukiga Dictionary:** **7,850** searchable entries (**7,516** UNESCO Runyankore–Rukiga Dictionary + **334** manual supplementary entries, with **495** usage examples and dialect markers: 7,462 shared, 360 Runyankore, 28 Rukiga).
- **Translation & Phrasebank:** **566** offline English ↔ Runyankore–Rukiga phrase pairs plus offline lexical lookup.
- **Grammar & Pronunciation Reference:** Vowels, diphthongs, consonants, sound changes, noun classes, tenses, and word-by-word orthographic breakdown.
- **Strictly Separated Cultural Library (365 items):**
  - **Runyankore–Rukiga:** 107 riddles, 65 children's songs, 11 folktales (183 items)
  - **Runyarwanda–Rufumbira:** 84 riddles, 20 children's songs, 4 folktales (108 items)
  - **Luganda:** 33 riddles, 37 children's songs, 4 folktales (74 items)
- **Personal Data & Learning:** Saved words, favourites, history, learning practice, local voice recordings, and settings stored on-device.

### Speech & Audio Honesty Notice

All cultural archive entries extracted from the source PDFs are currently **`text_only`** (no embedded native audio recordings were present in the source documents). Bundled offline neural Runyankore–Rukiga ASR (speech-to-text) and TTS (text-to-speech) voice packs are **not yet included** inside this APK; see `docs/ASR_TTS_TRAINING_PIPELINE.md` for the future offline model pipeline.
