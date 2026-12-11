<div align="center">
  <img src="./public/icon.svg" alt="LearnPlay logo" width="96" />
  <h1>LearnPlay</h1>
  <p><strong>Turn university lecture slides into short, playable lessons.</strong></p>
  <p dir="rtl">حوّل شرائح محاضراتك إلى دروس قصيرة وتفاعلية.</p>
  <p>
    <strong>Arabic · English</strong>
    &nbsp;|&nbsp;
    <strong>Offline-first · Installable PWA</strong>
  </p>
</div>

[![GitHub stars](https://img.shields.io/github/stars/fxrg/LearnPlay?style=for-the-badge&logo=github)](https://github.com/fxrg/LearnPlay/stargazers)
[![GitHub forks](https://img.shields.io/github/forks/fxrg/LearnPlay?style=for-the-badge&logo=github)](https://github.com/fxrg/LearnPlay/network/members)
[![GitHub issues](https://img.shields.io/github/issues/fxrg/LearnPlay?style=for-the-badge&logo=github)](https://github.com/fxrg/LearnPlay/issues)
[![Last commit](https://img.shields.io/github/last-commit/fxrg/LearnPlay?style=for-the-badge&logo=git)](https://github.com/fxrg/LearnPlay/commits)
![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-Offline--first-5A0FC8?style=for-the-badge&logo=pwa&logoColor=white)

LearnPlay (working title: SlideQuest) is a bilingual study app that turns text-based PDF and PowerPoint lectures into a personal learning path. Parsing and question generation happen locally in your browser using deterministic rules—no AI service or processing server is involved.

[العربية](#العربية) · [English](#english)

## العربية

LearnPlay تطبيق مذاكرة يحوّل ملفات المحاضرات إلى دروس قصيرة وتفاعلية. استخراج النصوص وتوليد الأسئلة يتمان داخل المتصفح دون إرسال الملفات إلى خادم معالجة أو استخدام الذكاء الاصطناعي.

### المميزات

- رفع ملفات PDF وPPTX، معاينة الأسئلة الناتجة، ثم حفظها ضمن مواد ووحدات.
- ستة أنواع من التمارين: بطاقات تعليمية، اختيار من متعدد، أكمل الفراغ، صح أو خطأ، توصيل، وترتيب.
- تقدم الدروس ومراجعة متباعدة للأسئلة.
- واجهة عربية وإنجليزية تدعم RTL وLTR.
- وضع ضيف والعمل دون اتصال؛ تسجيل Google ومزامنة Firebase اختياريان.
- تطبيق PWA قابل للتثبيت، ويطلب موافقتك قبل تطبيق التحديث.

### الخصوصية والبيانات

- ملفات PDF وPPTX الأصلية تُعالج في المتصفح ولا تُرفع.
- المواد والنصوص المستخرجة والأسئلة تُحفظ محليًا في IndexedDB.
- Firebase Authentication للحسابات؛ وFirestore للتقدم والإعدادات وحالة المراجعة فقط.
- المزامنة عند تسجيل الدخول وإنهاء الدرس، وليس بعد كل إجابة.
- عند اختيار **مشاركة**، يُنشأ رابط مضغوط يحتوي على بيانات المادة ليستوردها المستلم. لا تشارك موادًا لا تملك صلاحية مشاركتها.

### التشغيل

المتطلبات: Node.js 20 LTS وnpm.

```bash
npm install
```

أنشئ `.env.local` من ملف النموذج:

```powershell
Copy-Item .env.example .env.local
```

ثم شغّل:

```bash
npm run dev
```

يمكن ترك إعدادات Firebase فارغة لاستخدام التطبيق كضيف.

### إعداد Firebase (اختياري)

1. أنشئ مشروع Firebase وسجّل تطبيق Web.
2. فعّل Google من Authentication، وأضف نطاق التطبيق إلى Authorized domains.
3. أنشئ قاعدة Cloud Firestore.
4. انسخ إعدادات تطبيق Web إلى `.env.local`.
5. انشر القواعد الموجودة في [`firestore.rules`](./firestore.rules) من تبويب **Rules** في Firestore.

يدعم التطبيق ملفات `.pdf` و`.pptx` بحد أقصى 50 MB. الحد الأقصى لملف PDF هو 300 صفحة. لا يدعم ملفات `.ppt` القديمة أو ملفات PDF المصورة التي لا تحتوي على نص قابل للاستخراج.

---

## English

## What you can do

- Import **PDF** and **PPTX** lecture files and preview generated questions before saving.
- Study with flashcards, multiple choice, fill-in-the-blank, true/false, matching, and ordering questions.
- Build courses from multiple modules, track lesson progress, and revisit questions using spaced review.
- Use the app in Arabic or English, with RTL and LTR layouts.
- Keep studying offline as a guest. Google sign-in and cloud sync are optional.
- Install the app as a PWA and receive an update prompt before a new version is applied.

## Privacy and data

| Data | Where it is kept |
| --- | --- |
| Original PDF/PPTX files | Processed in the browser; not uploaded |
| Courses, parsed slide text, lessons, and questions | Local IndexedDB |
| Account | Firebase Authentication |
| Progress, preferences, and question review state | Cloud Firestore, when signed in |

Firestore stores progress and review identifiers/state—not slide text, question text, or uploaded files. Progress sync runs at sign-in and lesson completion, not after every answer.

**Sharing is separate from sync:** choosing Share creates a compressed URL fragment containing the course bundle. Anyone you send that link to can import its content, so only share material you have permission to share.

## Get started

### Requirements

- Node.js 20 LTS (Node.js 18+ is supported by the current Vite toolchain)
- npm

### Install and run

```bash
npm install
```

```powershell
Copy-Item .env.example .env.local
```

Start the app:

```bash
npm run dev
```

Open the local URL printed by Vite. Firebase variables may be left blank for guest/offline mode.

### Configure Firebase (optional)

1. Create a Firebase project and register a **Web app**.
2. In **Authentication**, enable the Google provider and add your development/production domains to Authorized domains.
3. Create a **Cloud Firestore** database.
4. Copy the Web app values into `.env.local`.
5. In Firestore **Rules**, publish the rules from [`firestore.rules`](./firestore.rules).

```dotenv
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
VITE_FIREBASE_MEASUREMENT_ID=
```

`VITE_FIREBASE_MEASUREMENT_ID` is optional. `.env.local` is git-ignored; for deployments, configure these `VITE_` variables in your hosting provider. These are browser configuration values, not a substitute for secure Firestore rules.

### Firestore data shape

```text
users/{uid}                 # XP, gems, hearts, streak, completed lessons, preferences
users/{uid}/review/{moduleId} # Question IDs and Leitner review state only
```

Rules allow each authenticated user to access only their own user document and review documents. Course and lesson paths are not permitted.

## File support

- Supported: `.pdf` and `.pptx`
- Maximum file size: **50 MB**
- Maximum PDF length: **300 pages**
- Scanned/image-only PDFs, encrypted files, and legacy `.ppt` files are not supported. Use a text-based PDF or re-export the presentation as `.pptx` or PDF.

## Development commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Type-check and create a production build |
| `npm run preview` | Preview the production build locally |
| `npm run typecheck` | Run TypeScript checks |
| `npm run lint` | Run ESLint on `src` and `tests` |
| `npm test` | Run the Vitest suite |
| `npm run test:watch` | Run Vitest in watch mode |

## Project structure

```text
src/
  app/          # App shell, error boundary, PWA update prompt
  components/   # HUD, course map, question views, and shared UI
  core/
    parsing/    # PDF/PPTX extraction and slide normalization
    generation/ # Deterministic question and curriculum generation
    game/       # Hearts, streaks, combos, and review rules
  i18n/         # Arabic and English translations
  pages/        # Upload, course map, lesson, exam, and summary screens
  services/     # IndexedDB, Firebase sync, sharing, and audio
  stores/       # Zustand application state
  types/        # Curriculum and progress models
tests/          # Unit tests and parser fixtures
```

## Tech stack

React 18 · TypeScript · Vite · Tailwind CSS · Zustand · IndexedDB (`idb`) · Firebase Authentication · Cloud Firestore · PDF.js · JSZip · i18next · Vitest · Vite PWA

---

<p align="center">Made for focused study—one slide, one lesson, one step at a time.</p>
