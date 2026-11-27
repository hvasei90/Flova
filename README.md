# FlowTask — Bilingual Personal Productivity & Task Management PWA

FlowTask is a mobile-first, offline-capable Progressive Web App (PWA) for organizing tasks, planning days in both **Gregorian (English LTR)** and **Jalali / Solar Hijri (Persian RTL)** calendars, tracking real focus time, analyzing productivity habits, and generating AI-powered daily schedules via Google Gemini.

## Key Features

- **Bilingual & Full RTL/LTR Mirroring**: Switch instantly between **English (LTR)** and **Persian / فارسی (RTL)** with automatic HTML `dir` switching, logical CSS layout mirroring, localized numerals (`۰-۹` / `0-9`), and `Vazirmatn` / `Plus Jakarta Sans` typography.
- **Dual Calendar System**: Native **Jalali (Solar Hijri)** month grid and date picker in Persian mode (Saturday–Friday) and **Gregorian** calendar in English mode, stored uniformly as ISO dates.
- **Role-Based Onboarding**: Tailored workflows for students, university students, teachers, employees, managers, healthcare professionals, freelancers, business owners, and personal organization — with optional, removable starter tasks.
- **Complete Task Management**: Priorities (`Low`, `Medium`, `High`, `Urgent`), custom categories, subtasks, recurrence (`Daily`, `Weekly`), reminders, estimated duration, and AI-powered task breakdown.
- **Time Tracking (Stopwatch & Pomodoro)**: Live circular progress timer linked to tasks, persistent across reloads, automatically accumulating `actualMinutes` on tasks and logging session history.
- **Live Analytics**: Completion rates, 7-day focus trends, category breakdowns, estimated-vs-actual time accuracy, and peak focus window computed directly from IndexedDB records.
- **Server-Side Gemini AI**: Express `/api/ai/*` endpoints powered by `@google/genai` (`gemini-4-hydrogen`) for daily time-blocking, task breakdown, and habit coaching — with deterministic offline fallback when disconnected.
- **Offline-First PWA**: IndexedDB persistence, Workbox service worker caching, in-app install prompt (`beforeinstallprompt` + iOS Safari guide), offline indicator, and JSON backup export/import.

## Project Structure

```
├── public/                 # PWA icons (SVG, PNG 192/512, maskable, apple-touch-icon)
├── src/
│   ├── components/         # AppShell, OnboardingModal, TaskModal, TaskRow, LocalizedDatePicker, PWAInstallButton
│   ├── context/            # FlowTaskContext (global state, IndexedDB sync, timer, reminders)
│   ├── hooks/              # usePWAInstall, useOnlineStatus
│   ├── i18n/               # en.ts, fa.ts, index.ts
│   ├── pages/              # DashboardPage, TasksPage, CalendarPage, FocusPage, AnalyticsPage, SettingsPage
│   ├── services/           # db.ts (IndexedDB), aiService.ts, analyticsService.ts, notificationService.ts, seedData.ts
│   ├── types/              # flowtask.ts
│   ├── utils/              # jalali.ts (Gregorian <-> Jalali math & locale formatters)
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── server.ts               # Express server + Vite middleware + Gemini API routes (/api/ai/*)
├── vite.config.ts          # Vite + VitePWA Workbox & manifest configuration
├── .env.example            # Environment variable template
└── package.json
```

## Installation & Development

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   Copy `.env.example` to `.env` (or configure secrets in your hosting environment):
   ```env
   GEMINI_API_KEY="your_gemini_api_key"
   APP_URL="http://localhost:3000"
   ```

3. **Start the development server** (Express API + Vite HMR/middleware on port 3000):
   ```bash
   npm run dev
   ```

4. **Type-check & build for production**:
   ```bash
   npm run lint
   npm run build
   ```

5. **Run production server**:
   ```bash
   NODE_ENV=production npm start
   ```

## PWA Installation

- **Desktop / Android (Chrome, Edge)**: Open FlowTask and click **Install App** in the sidebar/settings or the browser address bar install icon.
- **iOS Safari**: Tap the **Share** button in Safari and select **Add to Home Screen**.

## Optional Cloud Sync Note

FlowTask runs **local-first** using IndexedDB by default, with JSON backup export and import built into **Settings**. Optional Firebase Authentication and Cloud Firestore sync can be added if you provision a Firebase project and connect a repository adapter.
