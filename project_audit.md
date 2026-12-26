# Technical Audit: Quran Guidance AI

## 1. PROJECT IDENTITY & TYPE

### Exact Identity

- **User-facing project name:** **“Quran Guidance AI”**
- **Package name:** `quran-companion-ai`
- **Name in AI Studio metadata:** `Quran Companion AI`
- **Repository:** `MuhammadMansoor786/Quran-Guidance-AI`

Evidence:
- [README.md](./README.md)
- [package.json](./package.json)
- [metadata.json](./metadata.json)
- [index.html](./index.html)

### Repository Layout

```text
QuranGuidanceAI/
├── .env                         Node/Express environment variables
├── .gitignore
├── README.md
├── VERIFICATION_REPORT.md
├── index.html
├── metadata.json
├── package.json
├── schema.sql                   MySQL application schema
├── server.ts                    Express/Gemini web server
├── tsconfig.json
├── vite.config.ts
├── dist/                        Built frontend artifacts
├── public/
│   └── postures/                Quran prayer posture SVG assets
├── backend/
│   ├── .env                     FastAPI/database environment variables
│   ├── api_schemas.py           Pydantic request/response models
│   ├── calculations.py          Zakat/Ushr formulas
│   ├── database.py              SQLAlchemy/MySQL setup
│   ├── main.py                  FastAPI application and routes
│   ├── models.py                ORM entities and validation models
│   ├── requirements.txt
│   ├── schema.sql               MySQL schema and seed references
│   ├── quran_opinion_db.sql     phpMyAdmin database dump
│   ├── test_wirasat.py
│   ├── verify_shariah_cases.py
│   ├── wirasat.py               Inheritance calculation engine
│   └── static/
│       └── profiles/            Uploaded profile images
└── src/
    ├── App.tsx
    ├── index.css
    ├── main.tsx
    ├── types.ts
    ├── components/              Feature and UI components
    ├── context/                 Authentication, language and Quran state
    ├── data/                    Local Quran, dua, halal and guidance datasets
    └── utils/                   API, speech and recitation utilities
```

### Application Type

- **Classification:** Web application.
- **Frontend build:** React 19 + Vite.
- **Frontend entry:** [src/main.tsx](./src/main.tsx)
- **Development/build server:** Vite and the Express server.
- **Node server:** [server.ts](./server.ts)
- **FastAPI server:** [backend/main.py](./backend/main.py)
- **PWA manifest:** NOT FOUND IN CODE.
- **Service worker:** NOT FOUND IN CODE.
- **Offline app shell:** NOT FOUND IN CODE.
- **Electron:** NOT FOUND IN CODE.
- **Capacitor/Cordova:** NOT FOUND IN CODE.
- **React Native:** NOT FOUND IN CODE.
- **Hosting configuration:** NOT FOUND IN CODE; no Docker, Kubernetes, Netlify, Vercel, Firebase, or cloud deployment files were found.

### Core Problem and Intended Users

The application combines Quran memorization, recitation checking, audio listening, Islamic statistics, duas, Zakat/Ushr, Halal/Haram lookup, spiritual guidance, inheritance calculation and AI-based Quran guidance.

Evidence:
- [metadata.json](./metadata.json)
- [src/App.tsx](./src/App.tsx)

The main intended users are learners, students and Muslims seeking self-guided Islamic information, Quran practice and basic calculation support.

---

## 2. COMPLETE TECH STACK

### Programming and Markup Languages

| Language | Purpose |
|---|---|
| TypeScript | React frontend, Express server, tests and utilities |
| TSX | React UI components and providers |
| JavaScript | Node runtime and dependency ecosystem |
| Python | FastAPI backend and Shariah calculations |
| SQL | MySQL schema, migrations and seed/dump data |
| CSS | Tailwind import and custom font/scrollbar styles |
| HTML | Vite application document |
| JSON | Manifests, package metadata and configuration |
| SVG | Local prayer-position illustrations |

The counts above cover project-authored source files; dependency directories are excluded.

### Frontend

| Package | Version | Evidence |
|---|---:|---|
| React | `^19.0.1` | [package.json](./package.json) |
| React DOM | `^19.0.1` | [package.json](./package.json) |
| Vite | `^8.3.0` | [package.json](./package.json) |
| `@vitejs/plugin-react` | `^6.1.1` | [package.json](./package.json) |
| Tailwind CSS | `^4.3.3` | [package.json](./package.json) |
| `@tailwindcss/vite` | `^4.3.3` | [package.json](./package.json) |
| Lucide React | `^0.546.0` | [package.json](./package.json) |
| Motion | `^12.23.24` | [package.json](./package.json) |
| `@google/genai` | `^2.4.0` | [package.json](./package.json) |
| TypeScript | `^7.0.2` | [package.json](./package.json) |
| Express | `^4.21.2` | [package.json](./package.json) |
| dotenv | `^17.2.3` | [package.json](./package.json) |
| esbuild | `^0.25.0` | Development dependency |
| tsx | `^4.21.0` | Development/runtime TypeScript execution |
| autoprefixer | `^10.4.21` | Development dependency |
| `@types/node` | `^22.14.0` | Type definitions |
| `@types/react` | `^19.3.0` | Type definitions |
| `@types/react-dom` | `^19.3.0` | Type definitions |
| `@types/express` | `^4.17.21` | Type definitions |

No React Router package is used. Routes are implemented as in-memory tab state through `activeTab`, not URL routes.

Evidence: [src/context/QuranContext.tsx](./src/context/QuranContext.tsx) and [src/App.tsx](./src/App.tsx).

No i18n package is used. Translation is an in-file dictionary in [src/context/LanguageContext.tsx](./src/context/LanguageContext.tsx).

No Redux, Zustand or MobX package is present. State uses React Context and component-local `useState`.

### Backend

| Package | Minimum/Declared Version | Evidence |
|---|---:|---|
| FastAPI | `>=0.110.0` | [backend/requirements.txt](./backend/requirements.txt) |
| Uvicorn | `>=0.28.0` | [backend/requirements.txt](./backend/requirements.txt) |
| SQLAlchemy | `>=2.0.28` | [backend/requirements.txt](./backend/requirements.txt) |
| PyMySQL | `>=1.1.0` | [backend/requirements.txt](./backend/requirements.txt) |
| Cryptography | `>=42.0.5` | [backend/requirements.txt](./backend/requirements.txt) |
| Pydantic | `>=2.6.4` | [backend/requirements.txt](./backend/requirements.txt) |
| Pydantic email support | `>=2.6.4` | [backend/requirements.txt](./backend/requirements.txt) |
| python-multipart | `>=0.0.9` | [backend/requirements.txt](./backend/requirements.txt) |
| Passlib with bcrypt | `>=1.7.4` | [backend/requirements.txt](./backend/requirements.txt) |
| python-jose with cryptography | `>=3.3.0` | [backend/requirements.txt](./backend/requirements.txt) |
| python-dotenv | `>=1.0.1` | [backend/requirements.txt](./backend/requirements.txt) |
| google-generativeai | `>=0.8.3` | [backend/requirements.txt](./backend/requirements.txt) |

### Database and Infrastructure

- **Database engine:** MySQL.
- **Installed/dump assumption:** MariaDB `10.4.32` in the dump.
- **Dump metadata:** MariaDB host `127.0.0.1:3307`, database `quran_opinion_db`.
- **Declared application target:** MySQL `8.0+`.
- **Character set:** `utf8mb4`.
- **Collation:** `utf8mb4_unicode_ci`.
- **ORM:** SQLAlchemy 2.x.
- **Driver:** PyMySQL.
- **Server:** Uvicorn for FastAPI.
- **Node server:** Express.
- **External AI provider:** Google Gemini.

Evidence:
- [backend/database.py](./backend/database.py)
- [backend/schema.sql](./backend/schema.sql)
- [backend/quran_opinion_db.sql](./backend/quran_opinion_db.sql)

### Stack Justification Evident in Code

- React component isolation supports the 12 tab-oriented feature modules.
- Context providers separate authentication, language and learner state.
- FastAPI Pydantic schemas provide runtime validation for Zakat/Ushr, Wirasat and AI responses.
- SQLAlchemy provides ORM relationships and MySQL persistence.
- Exact rational inheritance arithmetic uses Python `Fraction`, avoiding floating-point share accumulation.
- Express handles browser-oriented Gemini features such as audio transcription and structured JSON responses.
- FastAPI handles authentication, MySQL persistence and additional AI/database features.
- Tailwind utilities provide the responsive dark UI.

---

## 3. UI / SPOKEN LANGUAGES AND MULTILINGUAL SUPPORT

### Exact Language Count

**Three explicit UI-language modes:**

1. English — `en`
2. Urdu — `ur`
3. Roman Urdu — `roman`

Arabic is additionally used extensively as Quran/dua/prayer content, but it is **NOT a selectable UI mode**.

Evidence: [src/context/LanguageContext.tsx](./src/context/LanguageContext.tsx) and [src/components/Header.tsx](./src/components/Header.tsx).

### Translation Implementation

- Custom `translations` dictionary with one record per language.
- `t(key)` falls back to the original key if no translation exists.
- Selected language is persisted in `localStorage` under `quran_app_lang`.
- The HTML `lang` and `data-language` attributes are updated.
- Example keys:
  - `Quran Guidance AI`
  - `Recite & Check`
  - `Zakat & Ushr Calculator`
  - `Wirasat Calculator`
  - `No memorized ayahs saved yet.`
  - `Save Profile`

Evidence: [src/context/LanguageContext.tsx](./src/context/LanguageContext.tsx).

### RTL/LTR

- **No global `dir="rtl"` or dynamic `document.documentElement.dir` switching** was found.
- Arabic/Urdu passages use component-level `dir="rtl"` or `text-right`.
- Dynamic prose uses `dir="auto"` to infer direction.
- English tables and navigation are left-aligned.
- Arabic, Urdu and Quran font classes are defined in [src/index.css](./src/index.css).

---

## 4. FEATURES, PAGES, ROUTES AND APIs

### Frontend Modules and Tabs

| Module | Tab ID | Component |
|---|---|---|
| Recite and check | `recite` | [src/components/Phase1RecitationChecker.tsx](./src/components/Phase1RecitationChecker.tsx) |
| Listen and memorize | `listen` | [src/components/Phase2AudioListening.tsx](./src/components/Phase2AudioListening.tsx) |
| Quran statistics | `stats` | [src/components/Phase3QuranStatistics.tsx](./src/components/Phase3QuranStatistics.tsx) |
| Masnoon duas | `duas` | [src/components/Phase4MasnoonDuain.tsx](./src/components/Phase4MasnoonDuain.tsx) |
| Zakat/Ushr | `zakat` | [src/components/Phase5ZakatUshrCalculator.tsx](./src/components/Phase5ZakatUshrCalculator.tsx) |
| Progress/history | `progress` | [src/components/Phase5UserDashboard.tsx](./src/components/Phase5UserDashboard.tsx) |
| Halal/Haram checker | `halal` | [src/components/Phase6HalalChecker.tsx](./src/components/Phase6HalalChecker.tsx) |
| Spiritual guidance | `guidance` | [src/components/Phase7SpiritualGuidance.tsx](./src/components/Phase7SpiritualGuidance.tsx) |
| Wirasat | `inheritance` | [src/components/Phase8InheritanceCalculator.tsx](./src/components/Phase8InheritanceCalculator.tsx) |
| Quran opinion AI | `opinion` | [src/components/PhaseQuranOpinionAI.tsx](./src/components/PhaseQuranOpinionAI.tsx) |
| AI chat dashboard | `dashboard` | [src/components/ModernChatDashboard.tsx](./src/components/ModernChatDashboard.tsx) |
| Admin dashboard | `admin` | [src/components/AdminDashboard.tsx](./src/components/AdminDashboard.tsx) |

Additional UI features:
- Authentication/sign-up page: [src/components/AuthPage.tsx](./src/components/AuthPage.tsx)
- Profile/settings modal: [src/components/Header.tsx](./src/components/Header.tsx)
- Language selector
- Client preview mode for administrators
- Chat history panel
- Memorized-ayah controls
- Dua favorites
- Copy-to-clipboard
- Browser speech synthesis
- Microphone recording
- Profile photo upload
- Dark theme
- Recitation result classification
- Quran statistics sub-tabs:
  - Surahs
  - Counting
  - Juz
  - Sajdah verses
  - Manzil
  - Facts

There is **no Qibla, prayer-times, Tasbih counter, PDF export, notifications system or PWA install feature found**.

### FastAPI Routes

| Method | Path | Authentication | Role | Purpose |
|---|---|---|---|---|
| POST | `/register` | No | None | Create account and optional profile photo |
| POST | `/login` | No | None | Email/password login and JWT issuance |
| GET | `/api/auth/me` | Bearer JWT | User | Return current profile |
| POST | `/api/auth/profile-picture` | Bearer JWT | User | Upload/replace profile photo |
| POST | `/api/recitation-history` | Bearer JWT | User | Save recitation result |
| GET | `/api/recitation-history` | Bearer JWT | User | Retrieve latest 100 records |
| GET | `/api/favorites/duas` | Bearer JWT | User | Retrieve favorite duas |
| PUT | `/api/favorites/duas/{dua_id}` | Bearer JWT | User | Add favorite dua |
| DELETE | `/api/favorites/duas/{dua_id}` | Bearer JWT | User | Remove favorite dua |
| GET | `/api/memorized-ayahs` | Bearer JWT | User | Retrieve memorized ayahs |
| PUT | `/api/memorized-ayahs/{surah_number}/{ayah_number}` | Bearer JWT | User | Mark ayah memorized |
| DELETE | `/api/memorized-ayahs/{surah_number}/{ayah_number}` | Bearer JWT | User | Remove memorized ayah |
| POST | `/chat` | Bearer JWT | User | Gemini chat with database references |
| GET | `/history/{user_id}` | Bearer JWT | Owner only | Retrieve own chat history |
| GET | `/` | No | None | Backend health/status |
| GET | `/api/admin/stats` | Bearer JWT | Admin | Dashboard totals |
| GET | `/api/admin/users` | Bearer JWT | Admin | List users |
| PATCH | `/api/admin/users/{user_id}/role` | Bearer JWT | Admin | Promote/demote user |
| DELETE | `/api/admin/users/{user_id}` | Bearer JWT | Admin | Delete user account |
| GET | `/api/admin/chats` | Bearer JWT | Admin | Review chat logs |
| GET | `/api/admin/halal-searches` | Bearer JWT | Admin | Review halal queries |
| POST | `/api/zakat-ushr` | Bearer JWT | User | Zakat/Ushr calculation |
| POST | `/api/halal-check` | Bearer JWT | User | Local or Gemini halal assessment |
| POST | `/api/wirasat` | Bearer JWT | User | Sunni inheritance calculation |
| GET | `/static/...` | No | None | Serve uploaded/static files |

Evidence: [backend/main.py](./backend/main.py).

**Total:** 24 FastAPI HTTP operation routes plus static mount.

### Express/Node Routes

| Method | Path | Authentication | Purpose |
|---|---|---|---|
| GET | `/api/health` | No | Server health and Gemini key presence |
| POST | `/api/check-recitation` | No | Transcribe and align recitation |
| POST | `/api/quran-opinion` | No | Structured Quran guidance |
| POST | `/api/halal-check` | No | Gemini/local halal lookup |
| POST | `/api/spiritual-guidance` | No | Gemini/local spiritual guidance |
| GET | `*` | No | Serve the Vite production build |

Evidence: [server.ts](./server.ts).

**Total:** 6 Express routes.

### Authentication and Security Behavior

- Password storage: **bcrypt** through Passlib.
- JWT signing algorithm: **HS256**.
- Default JWT expiry: **7 days**.
- JWT subject: numeric user ID.
- Bearer authentication: `OAuth2PasswordBearer`.
- Expired/invalid token: `401`.
- Missing admin role: `403`.
- CORS: wildcard origins, methods and headers.
- Credentials: CORS credentials enabled.
- Rate limiting: NOT FOUND IN CODE.
- CSRF protection: NOT FOUND IN CODE.
- Password registration minimum: 6 characters.
- Name minimum: 2 characters.
- Email validation: Pydantic `EmailStr`.
- SQL injection protection: SQLAlchemy ORM/parameterized operations.
- Raw SQL migration/admin statements: [backend/main.py](./backend/main.py) uses SQLAlchemy text for column migration.
- File type validation for profile photos: NOT FOUND IN CODE; any upload with a filename is accepted, and only the extension is retained.
- JWT fallback secret: code contains a development fallback, but its value is not repeated here.
- Environment variables: secret values are never exposed here.

Evidence: [backend/main.py](./backend/main.py), [backend/models.py](./backend/models.py), [backend/api_schemas.py](./backend/api_schemas.py).

---

## 5. DEEP-DIVE LOGIC AND FORMULAS

### Zakat

Implementation:
- [backend/calculations.py](./backend/calculations.py)
- [backend/api_schemas.py](./backend/api_schemas.py)
- [src/components/Phase5ZakatUshrCalculator.tsx](./src/components/Phase5ZakatUshrCalculator.tsx)

Assets:
- Cash
- Gold value
- Silver value
- Business inventory
- Investments
- Liabilities/debt

Formula:

```text
total_assets =
cash + gold_value + silver_value +
business_inventory + investments

net_wealth = total_assets - liabilities
nisab_reached = net_wealth >= nisab_threshold
zakat_due = net_wealth × 2.5% if nisab reached, else zero
```

Nisab:
- Gold standard: `87.48 grams × gold_rate_per_gram`
- Silver standard: `612.36 grams × silver_rate_per_gram`
- User may supply `current_nisab_threshold` directly.
- Gold/silver rates are user-entered.
- No live gold/silver rate API is found.
- No hardcoded per-gram currency price is used.
- Values are not rounded in the Python formula.
- The response retains floating-point values.

Edge cases:
- Negative assets/liabilities are rejected.
- Silver/gold mode requires the corresponding rate unless a direct threshold is supplied.
- Net wealth may be negative.
- If debt exceeds assets, Zakat is zero.
- If below Nisab, Zakat is zero.
- Currency is not converted or normalized by the backend.

### Ushr

Implementation: [backend/calculations.py](./backend/calculations.py).

- Rain-fed: 10%
- Irrigated: 5%
- Supports crop value and/or crop weight.
- `due_value = crop_value × rate`
- `due_weight = crop_weight × rate`

Edge cases:
- Irrigation type is mandatory.
- Pydantic requires crop value or crop weight.
- Crop name and unit are optional.

### Wirasat / Inheritance

Implementation:
- [backend/wirasat.py](./backend/wirasat.py)
- [backend/api_schemas.py](./backend/api_schemas.py)
- [src/utils/inheritanceCalculator.ts](./src/utils/inheritanceCalculator.ts)
- [src/components/Phase8InheritanceCalculator.tsx](./src/components/Phase8InheritanceCalculator.tsx)

Heirs supported:
- Husband
- Wives: maximum 4
- Mother
- Father
- Sons
- Daughters
- Full brothers
- Full sisters

Fixed shares:
- Husband: 1/4 if children exist; 1/2 otherwise
- Wives collectively: 1/8 if children exist; 1/4 otherwise
- Mother: 1/6 if children or at least two siblings exist; 1/3 otherwise
- Father: 1/6 if children exist
- One daughter: 1/2
- Multiple daughters: 2/3 collectively
- One full sister: 1/2
- Multiple full sisters: 2/3 collectively

Residue, blocking and redistribution:
- Sons and daughters receive residue in a `2:1` sons-to-daughters ratio.
- Brothers/sisters receive residue in a `2:1` brothers-to-sisters ratio.
- If father has daughters and no sons, father can receive fixed 1/6 plus residue.
- Full siblings are blocked by descendants or father.
- Father may receive residue if no fixed or residuary allocation already exhausts the estate.
- Awl: fixed shares are proportionally reduced when their sum exceeds one.
- Radd: residue is returned to eligible non-spouse fixed-share heirs.
- Spouses are excluded from Radd.
- Blocked heirs remain visible as zero-share rows.

Limitations:
- School of thought is described as Sunni in the API summary.
- Grandparents, half-siblings, maternal siblings, grandchildren and extended relatives are NOT FOUND.
- Debts and funeral expenses are mentioned in the AI guidance UI but are not deducted in the Wirasat request/formula.
- No official fiqh authority or madhhab selector is implemented.

### Halal / Haram Verification

Express local-first/fallback database:
- [src/data/halalIngredientsData.ts](./src/data/halalIngredientsData.ts)
- Verdicts: `halal`, `haram`, `mashkook`
- Lookup behavior: alias matching, E-code matching, local fallback after Gemini failure or missing key
- Sample entries:
  - E120 Carmine — haram
  - E441 Pork Gelatin — haram
  - Lard — haram
  - Ethanol — haram
  - E471 — mashkook
  - E920 — mashkook
  - E904 — mashkook
  - E300 — halal
  - Plant-based ingredients — halal

FastAPI database:
- [backend/main.py](./backend/main.py)
- Checks known E-codes and prohibited ingredients before Gemini.
- E120 -> Haram
- E441 -> Mushbooh
- E471 -> Mushbooh
- E472 -> Mushbooh
- E542 -> Mushbooh
- E631 -> Mushbooh
- E904 -> Mushbooh
- E920 -> Mushbooh
- E300 -> Halal
- Pork/lard -> Haram
- Other queries go to Gemini
- Gemini output must become `Halal`, `Haram`, or `Mushbooh / Doubtful`.

No OCR, barcode scanner or image scanner is found.

### Quran, Tafsir, Audio and Hifz

Quran text:
- Preloaded local corpus in [src/data/quranAyatData.ts](./src/data/quranAyatData.ts).
- Preloaded: Surah 1, 108, 112, 113, 114 and Ayat-ul-Kursi.
- Dynamic surahs are fetched from `api.alquran.cloud`.
- Text editions: `quran-uthmani`, `en.sahih`, `ur.jalandhry`.
- Offline fallback when the API fails returns the preloaded Surah 1 dataset.

Audio:
- Reciter definitions and EveryAyah URL generation are in [src/data/quranAyatData.ts](./src/data/quranAyatData.ts).
- Supported reciters:
  - Mishary Rashid Alafasy
  - Abdul Basit Murattal
  - Mahmoud Khalil Al-Husary
  - Muhammad Siddiq Al-Minshawi
- Audio comes from `everyayah.com`.
- Browser `SpeechSynthesisUtterance` provides Arabic/Urdu/English pronunciation for duas, spiritual guidance and AI chat.
- No downloaded Quran audio files are found.

Tafsir:
- The SQL dump contains six seeded Quran references with Ibn Kathir tafsir excerpts.
- Dynamic AI chat may include these database references.
- Additional tafsir is requested/generated by Gemini, subject to prompt guardrails.
- No complete Tafsir database is found.

Hifz tracking:
- Memorized ayahs are stored in `User_Memorized_Ayahs`.
- Unique key: user + surah + ayah.
- `review_count` starts at 1.
- `date_memorized` uses the server date.
- The frontend loads, adds and removes records through authenticated APIs.

Evidence:
- [backend/models.py](./backend/models.py)
- [src/context/QuranContext.tsx](./src/context/QuranContext.tsx)
- [src/components/Phase5UserDashboard.tsx](./src/components/Phase5UserDashboard.tsx)

### Recitation Checker

Implementation:
- [src/utils/quranArabicCompare.ts](./src/utils/quranArabicCompare.ts)
- [src/components/Phase1RecitationChecker.tsx](./src/components/Phase1RecitationChecker.tsx)
- [server.ts](./server.ts)

Steps:
1. Select a surah and ayah range.
2. Fetch or use local Quran text.
3. Record microphone audio in WebM.
4. Send audio to Gemini or use simulated text.
5. Transcribe Arabic without diacritics.
6. Normalize Arabic characters and remove harakat.
7. Perform Needleman-Wunsch-style word alignment.
8. Match with Levenshtein similarity.
9. Classify words as correct, omission, substitution or addition.
10. Return accuracy, fluency, correct/missing/incorrect/extra word counts and feedback.

If Gemini is unavailable or fails, the server:
- falls back to normalized expected text, or
- uses supplied simulated text.

### Dua Module

- Local dua dataset: [src/data/masnoonDuain.ts](./src/data/masnoonDuain.ts)
- Search and category filtering are local.
- Favorites are persisted to MySQL.
- Browser SpeechSynthesis reads Arabic.
- A Janaza prayer guide, speaker status and next/previous takbeer controls are present.
- PDF export is NOT FOUND.

### Spiritual Guidance

- Local presets: [src/data/spiritualGuidanceData.ts](./src/data/spiritualGuidanceData.ts)
- Keyword/preset matching can work locally.
- Express endpoint can call Gemini for richer context-specific guidance.
- Response includes empathy, ayah, dua, Sunnah actions and encouragement.
- Gemini failure falls back to local preset.

---

## 6. AI, MODELS AND AGENTS

### AI Providers

- Google Gemini, through both `@google/genai` and `google-generativeai`.

### Model Names

| Surface | Model | File |
|---|---|---|
| FastAPI general chat | `gemini-3.5-flash` | [backend/main.py](./backend/main.py) |
| Express recitation | `gemini-3.8-flash` | [server.ts](./server.ts) |
| Express Quran opinion | `gemini-3.8-flash` | [server.ts](./server.ts) |
| Express halal checker | `gemini-3.8-flash` | [server.ts](./server.ts) |
| Express spiritual guidance | `gemini-3.8-flash` | [server.ts](./server.ts) |

No OpenAI, Groq, HuggingFace, Ollama, LangChain, scikit-learn, embeddings or RAG framework was found.

### AI Pipeline Count

**Zero autonomous agents** are implemented.

**Six named AI/service pipelines** are present:

1. FastAPI Quran chat pipeline
   - Searches database translation/tafsir keywords.
   - Falls back to the first database verses.
   - Generates Gemini response.
   - Saves chat history.
   - File: [backend/main.py](./backend/main.py)

2. FastAPI Halal checker
   - Local code/ingredient lookup first.
   - Gemini fallback.
   - Pydantic JSON validation.
   - File: [backend/main.py](./backend/main.py)

3. Express recitation evaluator
   - Optional Gemini audio transcription.
   - Local Arabic alignment engine.
   - File: [server.ts](./server.ts)

4. Express Quran opinion
   - Off-topic rule filter.
   - Gemini structured response.
   - Local fallback.
   - File: [server.ts](./server.ts)

5. Express Halal checker
   - Gemini attempt.
   - Local alias/E-code lookup fallback.
   - File: [server.ts](./server.ts)

6. Express spiritual guidance
   - Gemini attempt.
   - Local keyword/preset fallback.
   - File: [server.ts](./server.ts)

### Prompt Engineering and Guardrails

FastAPI Islamic assistant prompt:
- Accuracy, humility and compassion
- Grounding in Quran, Sunnah and classical tafsir
- No invented verses/hadith/citations
- Qualify interpretations
- Avoid absolute fatwas
- Encourage qualified scholars for major personal/fiqh matters
- Match the user language

Express Quran opinion prompt:
- Zero hallucination
- Exact Surah/ayah and tafsir source
- No fatwas
- English/Urdu/Arabic response
- Required posture comparison tables
- Required structured JSON fields

Halal prompt:
- Exactly three categories
- No brand-specific declaration
- Caution around sources and processing
- Quran/Hadith references
- JSON-only output

Spiritual guidance prompt:
- Empathy first
- Quranic verse
- Arabic with full harakat
- Context-specific dua
- Sunnah practices
- Language matching
- JSON-only response

### Error Handling

- Missing FastAPI Gemini key: `503`.
- FastAPI Gemini generation failure: `502`.
- Express missing Gemini key: local fallback.
- Express Gemini failure: feature-specific local fallback.
- The Express server logs Gemini failures and continues.
- JSON parsing is implemented for all Gemini Express response types.
- Citation quality and zero-hallucination behavior are prompt-level, not verified by an external fact-checking system.

---

## 7. DATABASE SCHEMA AND LOCAL DATASETS

### Tables

#### `Users`

Evidence:
- [backend/models.py](./backend/models.py)
- [backend/schema.sql](./backend/schema.sql)

Columns:
- `id` — INT, primary key
- `name`
- `email` — unique
- `password_hash`
- `created_at`
- `profile_picture`
- `is_admin`

Relationships:
- One-to-many chat history
- One-to-many recitation history
- One-to-many activity
- One-to-many dua favorites
- One-to-many memorized ayahs

Dumped rows: **7**

#### `Quran_References`

Columns:
- `id`
- `surah_no`
- `ayat_no`
- `arabic_text`
- `translation`
- `tafsir`

Dumped rows: **6**

#### `Chat_History`

Columns:
- `id`
- `user_id` → `Users.id`, cascade delete/update
- `user_prompt`
- `ai_response`
- `timestamp`

Dumped rows: **7**

#### `Recitation_History`

Columns:
- `id`
- `user_id` → `Users.id`
- `surah_number`
- `surah_name`
- `ayah_range`
- `accuracy_score`
- `created_at`

Dumped rows: **0**; table structure exists in the dump.

#### `User_Activity`

Columns:
- `id`
- `user_id` → `Users.id`
- `activity_type`
- `query`
- `result`
- `timestamp`

Dumped rows: **0**

#### `User_Dua_Favorites`

Columns:
- `id`
- `user_id` → `Users.id`
- `dua_id`
- `created_at`
- Unique constraint: user + dua

Dumped rows: **0**

#### `User_Memorized_Ayahs`

Columns:
- `id`
- `user_id` → `Users.id`
- `surah_number`
- `ayah_number`
- `review_count`
- `date_memorized`
- Unique constraint: user + surah + ayah

Dumped rows: **0**

### Relationships

- `Users -> Chat_History`
- `Users -> Recitation_History`
- `Users -> User_Activity`
- `Users -> User_Dua_Favorites`
- `Users -> User_Memorized_Ayahs`

All foreign keys use cascade delete; chat and recitation foreign keys also use cascade update.

### Local Datasets and Assets

| File | Size | Purpose |
|---|---:|---|
| [src/data/halalIngredientsData.ts](./src/data/halalIngredientsData.ts) | 23.25 KB | Local halal ingredient/E-code lookup |
| [src/data/masnoonDuain.ts](./src/data/masnoonDuain.ts) | 48.71 KB | Duas, categories and Janaza information |
| [src/data/quranAyatData.ts](./src/data/quranAyatData.ts) | 24.78 KB | Local preloaded Quran corpus and reciter/audio URL logic |
| [src/data/quranStatistics.ts](./src/data/quranStatistics.ts) | 19.30 KB | Juz, Manzil, Sajdah and Quran facts |
| [src/data/quranSurahs.ts](./src/data/quranSurahs.ts) | 27.99 KB | Surah directory metadata |
| [src/data/spiritualGuidanceData.ts](./src/data/spiritualGuidanceData.ts) | 36.86 KB | Emotional/spiritual preset responses |
| [backend/schema.sql](./backend/schema.sql) | 7.01 KB | Application schema and six reference verses |
| [schema.sql](./schema.sql) | 6.92 KB | Duplicate top-level schema |
| [backend/quran_opinion_db.sql](./backend/quran_opinion_db.sql) | 21.65 KB | phpMyAdmin dump |

No:
- CSV file
- JSON Quran dataset
- audio asset
- machine-learning model
- embedding index
- complete Hadith database
- complete Tafsir dataset
- complete Quran dataset

Profile images:
- 8 files in [backend/static/profiles](./backend/static/profiles), totaling approximately 2.14 MB.

Posture SVG files:
- [public/postures](./public/postures)
- 6 files; approximately 16 KB total.

---

## 8. ONLINE VS OFFLINE AUDIT

### External URLs and Calls

| Dependency | Purpose | File |
|---|---|---|
| Google Gemini API | AI chat, recitation, halal and guidance | [backend/main.py](./backend/main.py), [server.ts](./server.ts) |
| `https://api.alquran.cloud` | Dynamic Quran surah text/translations | [src/data/quranAyatData.ts](./src/data/quranAyatData.ts) |
| `https://everyayah.com` | Quran MP3 audio | [src/data/quranAyatData.ts](./src/data/quranAyatData.ts) |
| Google Fonts CSS | Quran/Arabic/Urdu fonts | [index.html](./index.html) |
| `http://127.0.0.1:8000` | FastAPI backend | [src/utils/api.ts](./src/utils/api.ts) |
| Port `3000`/`PORT` | Express server | [server.ts](./server.ts) |
| MySQL host/port | Database | [backend/database.py](./backend/database.py) |

No other external HTTP calls were found.

### Feature Classification

| Feature | Classification | External Dependency | Local Fallback |
|---|---|---|---|
| Recite & Check | Hybrid | Gemini audio API, microphone | Local Arabic alignment and simulated/expected text |
| Listen & Memorize | Hybrid | EveryAyah audio, alquran.cloud text | Preloaded surahs; audio not local |
| Quran Statistics | 100% Offline | None | Local TypeScript datasets |
| Masnoon Duain | 100% Offline | None for content; browser speech synthesis is local/browser-provided | Full local dua data |
| Zakat & Ushr | Hybrid | FastAPI/MySQL | NOT FOUND for a complete offline calculator |
| Halal/Haram | Hybrid | Gemini optional, FastAPI optional | Large local ingredient/E-code dataset |
| Spiritual Guidance | Hybrid | Gemini | Local preset keyword matching |
| Wirasat | Hybrid | FastAPI optional | Frontend server/AI fallback; deterministic utility exists |
| Quran Opinion AI | Hybrid | Gemini, FastAPI/Express | Local fallback rules and sample verses |
| AI Chat Dashboard | Hybrid | FastAPI and Gemini | NOT FOUND |
| My Progress & History | Hybrid | FastAPI/MySQL | Browser preferences; memorized/favorite server state unavailable offline |
| Admin Panel | Online-Required | FastAPI/MySQL | NOT FOUND |
| Authentication | Online-Required | FastAPI/MySQL | NOT FOUND |
| Google Fonts | Hybrid | Google Fonts CDN | Browser fallback fonts |

### Top-Level Module Calculation

The 12 navigable modules are used as the requested denominator:

- 100% Offline: **2** — Quran Statistics, Masnoon Duain
- Hybrid: **9** — Recite & Check, Listen & Memorize, Zakat & Ushr, Halal/Haram, Spiritual Guidance, Wirasat, Quran Opinion AI, AI Chat Dashboard, Progress & History
- Online-Required: **1** — Admin Panel

Math:
- Offline: `2 / 12 × 100 = 16.67%`
- Hybrid: `9 / 12 × 100 = 75.00%`
- Online-required: `1 / 12 × 100 = 8.33%`
- Sum: `100%`

Feature dependency estimate:
- Local-only modules: 2
- Modules with any external dependency: 10
- Overall external/dependency exposure: `10 / 12 × 100 = 83.33%`
- Overall fully offline module coverage: `2 / 12 × 100 = 16.67%`

These percentages are module-level classifications, not runtime uptime or network-byte measurements.

---

## 9. TESTING, VERIFICATION AND CODE QUALITY

### Test Files

| File | Test Count | What It Verifies |
|---|---:|---|
| [src/utils/quranArabicCompare.test.ts](./src/utils/quranArabicCompare.test.ts) | 6 | Diacritic removal, Arabic normalization, string similarity, perfect recitation, omission detection and substitution detection |
| [backend/test_wirasat.py](./backend/test_wirasat.py) | 9 | Inheritance residuary shares, Awl, Radd, blocking, father/daughter distributions, invalid requests, Nisab, Zakat and Ushr |
| [backend/verify_shariah_cases.py](./backend/verify_shariah_cases.py) | 8 report cases | Zakat, rain-fed Ushr, irrigated Ushr, two Wirasat scenarios and E120/E471/E300 verification |

No dedicated:
- React Testing Library suite
- Jest suite
- Vitest suite
- Playwright suite
- Cypress suite
- API integration suite
- Security suite
- Load-testing suite
- Database migration test suite

### Verification Report

[VERIFICATION_REPORT.md](./VERIFICATION_REPORT.md) records **8/8 passed**.

### Security Observations

Positive:
- bcrypt password hashing
- JWT expiry
- Server-side admin-role dependency
- Pydantic input constraints
- SQLAlchemy ORM
- Unique database constraints
- Cascade deletes
- `.gitignore` includes `.env`
- Session verification endpoint
- 401 logout behavior

Concerns/limitations:
- CORS allows all origins.
- No rate limiting.
- No CSRF protection.
- JWT fallback secret is hardcoded in source; environment configuration should override it.
- Profile photo upload does not validate MIME type or file size.
- The SQLAlchemy engine is MySQL-only even though verification uses SQLite.
- Express APIs are unauthenticated.
- FastAPI and Express expose separate implementations of some features.
- No API key rotation or secret-management system.
- `.env.example` is NOT FOUND.
- No automated frontend route testing.
- No formal linter script beyond `tsc --noEmit`.

---

## 10. 100% OFFLINE CONVERSION REQUIREMENTS

### Gemini AI

Required local replacement:
- A local LLM or deterministic question-routing engine.
- Bundled prompt templates and local Islamic reference data.
- Optional local embeddings and vector index.
- Guardrails against fabricated citations.

Cannot be fully offline until replacing:
- Quran opinion assistant
- FastAPI chat
- Gemini recitation transcription
- AI halal analysis
- AI spiritual guidance

### Quran Text and Translations

Required local assets:
- Complete 114-surah Arabic text
- English translation
- Urdu translation
- Roman Urdu/English transliteration
- Ayah metadata
- Word-by-word data
- Offline API-compatible in-memory/indexed database

Current preloaded corpus covers only limited surahs. It is insufficient for complete offline Quran access.

### Tafsir

Required local content:
- Verified Tafsir dataset
- Surah/ayah index
- Source attribution
- Classical and modern tafsir licensing metadata

The current database has only six seeded references.

### Quran Audio

Required local assets:
- Audio for the supported reciters
- 114 surahs or individual ayah MP3 files
- Audio manifest and metadata
- Storage and compression strategy

Current external provider: EveryAyah.

### Quran Fonts

Bundle locally:
- Amiri Quran
- Amiri
- Noto Naskh Arabic
- Noto Nastaliq Urdu
- Inter

Current provider is Google Fonts.

### Halal/Haram Dataset

Required:
- Expandable E-number database
- Ingredient aliases
- Plant/animal source data
- Certification data
- Product and manufacturer lookup
- Attribution and update mechanism
- Administrative review for contentious rulings

Current local data is only a TypeScript dataset.

### Gold/Silver Prices

Required:
- Local/manual nisab threshold entry
- An update mechanism
- A clear timestamp and currency
- No internet dependency

Current implementation already allows direct threshold or manually entered metal rates.

### Zakat/Ushr

Required:
- Offline Pydantic/TypeScript or bundled calculator engine
- Local session storage or SQLite/IndexedDB
- Clear currency/date handling
- Optional server synchronization

Current Zakat/Ushr endpoint is FastAPI-dependent.

### Wirasat

Required:
- Bundled Python/JavaScript inheritance engine
- Expanded heir model
- Madhhab/fiqh configuration
- Debt/funeral-expense deductions
- Exact rational/fixed-point arithmetic
- Offline help and scholarly disclaimer

The current backend requires FastAPI/MySQL even though a frontend utility exists.

### Authentication and Accounts

Required:
- Local SQLite/IndexedDB account store
- Password hashing
- Offline session management
- Optional local-only account recovery
- Sync strategy for later network availability

### Database

Required:
- Bundled SQLite or IndexedDB
- Local schema migration strategy
- Offline chat/history/favorites/memorization persistence
- Sync with MySQL if reconnected

### Browser Speech

Browser speech synthesis is already largely offline/browser-dependent, but voice availability and quality vary by device and operating system.

---

## 11. HIDDEN HIGHLIGHTS AND UNIQUE SELLING POINTS

### Strong Technical Highlights

1. **Dual backend architecture**
   - Express provides browser-oriented Gemini features.
   - FastAPI provides authentication, MySQL persistence and Pydantic schemas.

2. **Exact inheritance arithmetic**
   - Uses Python `Fraction`, not floating-point fractions.
   - Implements Awl and Radd.

3. **Local recitation alignment engine**
   - Uses character normalization.
   - Uses Levenshtein similarity.
   - Uses dynamic-programming/Needleman-Wunsch-style alignment.
   - Falls back when Gemini is unavailable.

4. **Local-first AI feature fallbacks**
   - Spiritual guidance has local presets.
   - Halal checking has local E-code/ingredient lookup.
   - Quran text has preloaded surahs.

5. **Server-side role-based administration**
   - Admin dependency check is enforced in FastAPI.
   - Admin cannot remove their own role or delete themselves.

6. **Comprehensive learner tracking**
   - Memorized ayahs
   - Recitation history
   - Dua favorites
   - Revision progress UI
   - User activity

7. **Multi-language UI**
   - English
   - Urdu
   - Roman Urdu
   - Extensive Arabic content

8. **Granular RTL handling**
   - Component-level RTL for Arabic and Urdu rather than a site-wide layout switch.

9. **Dual Halal datasets**
   - Express contains a detailed scientific/fiqh-oriented TypeScript dataset.
   - FastAPI contains a smaller conservative server-side dataset.

10. **Prayer posture visual aids**
    - Local SVG assets for correct/incorrect Qiyam, Ruku and Sujood.

11. **No third-party state-management dependency**
    - React Context and local component state keep the architecture simple.

12. **Verification automation**
    - A dedicated script writes an 8-case Shariah verification report.
    - The report confirms Zakat, Ushr, Wirasat and three halal cases pass.
