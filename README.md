# Charanraj M — Portfolio

Modern, dark-themed personal portfolio website built with React, Vite, Tailwind CSS, and Firebase.

## Features

- **Responsive design** — Mobile-first layout with Tailwind CSS
- **Dark theme** — Full dark mode with smooth transitions via Tailwind CSS 4
- **"Ask Charan AI" Assistant** — Interactive cyberpunk floating drawer AI agent for recruiters and tech leads powered by a Vercel Serverless Function (`/api/ask-charan`) using server-only `GEMINI_API_KEY` / `OPENAI_API_KEY` with Firestore as source of truth and a grounded local fallback
- **Admin dashboard** — Full CRUD management for projects, skills, experience, education, certificates, blog posts, and contact messages, with an admin-only recent activity history
- **Firebase backend** — Real-time data with Firestore, authentication with Firebase Auth, and file storage with Firebase Storage
- **Blog** — Markdown content management with draft preview, publish/unpublish, and scheduled publishing
- **Contact form** — User-submitted messages stored in Firestore with an admin inbox, search, filtered CSV export, and separate read/reply tracking
- **Analytics** — Vercel Web Analytics for privacy-friendly pageview tracking
- **Performance** — Code splitting, lazy loading, and optimized assets
- **SEO-ready builds** — Vite builds prerender the home page, blog index, and published blog posts into crawlable HTML

## Tech Stack

- **React 19** + **Vite 8** — Build tooling
- **Tailwind CSS 4** — Styling with custom dark theme variables
- **Firebase** — Auth, Firestore, Storage (modular SDK)
- **Framer Motion 13** — Animations and gesture-based drag interactions
- **React Router 7** — Client-side routing
- **Lucide React** — Icon library
- **Vercel Analytics** — Privacy-friendly analytics
- **Oxlint** — Linting
- **TypeScript contracts** — Shared domain interfaces with runtime normalization and validation

## Getting Started

### Prerequisites

- Node.js 20+
- npm or yarn
- A Firebase project

### Installation

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd charanraj-portfolio
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create `.env` from `.env.example`:
   ```bash
   cp .env.example .env
   ```

4. Add your Firebase credentials to `.env`:
   ```
   VITE_FIREBASE_API_KEY=your-api-key
   VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=your-project-id
   VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
   VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
   VITE_FIREBASE_APP_ID=1:123456789:web:abc123
   ```

5. Start the dev server:
   ```bash
   npm run dev
   ```

6. Open `http://localhost:5173`

### Production build

`npm run build` creates the Vite bundle and then runs `scripts/prerender.mjs`. When
`VITE_FIREBASE_PROJECT_ID` (or `FIREBASE_PROJECT_ID`) is available, the prerender
step reads public portfolio content and writes static HTML for `/`, `/blog`, and
each published `/blog/:id` route. If Firebase is unavailable during a build, it
still emits crawlable fallback shells and the client application loads normally.

Shared portfolio contracts live in `src/domain/types.ts`; the corresponding
runtime normalizers and contact validation are in `src/domain/portfolio.js`.
Run `npm run typecheck` to validate the TypeScript contracts.

## Admin Setup

1. Create a Firebase user for admin access.
2. Set the `admin` custom claim on the user:
   ```bash
   node scripts/set-admin-claim.js <UID>
   ```
3. Visit `/admin/login` to access the dashboard.
4. The admin dashboard supports:
   - Full CRUD for projects, skills, experience, education, certificates, blog posts
   - Drag-and-drop reordering (via Framer Motion) for all sortable collections
   - Contact message inbox with search, read/unread/starred/archived and needs-reply/replied filters, bulk follow-up actions, and CSV export of the current filtered results
   - Settings management (hero, about, social links, resume URL)

## Scheduled blog publishing

The admin blog editor can preview posts and schedule publication in the admin's local timezone. Scheduled times are stored in Firestore as UTC timestamps; a Firebase scheduled function checks for due posts every minute, publishes them, and records the publication in the admin activity history. Scheduled posts remain private until published.

The scheduled function requires Firebase Functions and Cloud Scheduler, which require the Blaze billing plan. Install the Functions dependencies and deploy its code, the updated Firestore rules, and the scheduled-post index:

```bash
npm --prefix functions ci
firebase deploy --only functions,firestore:rules,firestore:indexes
```

To cancel a scheduled post, change its status to Draft in the admin blog editor. The public blog and sitemap include only posts whose status is `published`.

### Contact submissions and serverless API

The public contact form writes through the Firebase client SDK and does not require a Firebase service-account secret or Vercel environment variable. Firestore rules allow unauthenticated creates only for validated contact-message fields; public reads, updates, and deletes remain denied. Deploy the Firestore rules before using the form.

The AI assistant uses the serverless `/api/ask-charan` route. Configure its server-only API keys in Vercel. That endpoint limits request size and conversation history and applies a best-effort in-memory limit of 10 requests per IP and 80 total per warm instance per 10 minutes, with a separate 24-call provider budget; in-memory limits can reset across serverless instances or cold starts.

## Firebase Security

Firestore and Storage rules are configured in:

- `firestore.rules` — Defines read/write access:
  - Public collections (projects, skills, experience, education, certificates, currentWork, blogPosts) are readable by everyone
  - Admin-only write access via `isAdmin()` custom claim check
  - `adminActivity` is readable by admins and append-only; content mutations and their activity entries are committed together
  - `contactMessages` allows only tightly validated public submissions; reading and managing messages remain admin-only
  - `currentWork` has a single active item enforced via rules
- `storage.rules` — Admin-only file uploads, public reads

Deploy rules and indexes:
```bash
firebase deploy --only firestore:rules,firestore:indexes,storage:rules
# or
firebase deploy
```

## Analytics

Vercel Web Analytics is integrated at the application root (`src/main.jsx`) to track page views across client-side navigation. It is privacy-friendly — no cookies or personal data collection.

## Search metadata

The home, blog, and published blog-post routes update their page title, description, canonical URL, social metadata, and structured data in the browser. `/robots.txt` excludes the admin area and points crawlers to `/api/sitemap`, which lists the home page, blog index, and published Firestore posts. The sitemap endpoint uses `VITE_FIREBASE_PROJECT_ID` or `FIREBASE_PROJECT_ID`, and adds `VITE_FIREBASE_API_KEY` to Firestore REST requests when configured; these are the same Firebase client settings used by the frontend.

If the production domain changes, update the site URL in `index.html`, `src/hooks/usePageMetadata.js`, `api/sitemap.js`, and `public/robots.txt`. Route metadata is client-rendered; reliable social previews and indexing by crawlers that do not execute JavaScript still require prerendering or server-side rendering.

## Deployment

Firebase hosting and rules are configured via `firebase.json`, `.firebaserc`, `firestore.rules`, and `storage.rules`.

Build and deploy:
```bash
npm run build
firebase deploy
```

## License

Private project. All rights reserved.

### Reproducible development and verification

Use Node.js 24 and `npm ci` (all unit and browser-test dependencies are in the lockfile).
Run `npm run lint`, `npm run typecheck`, `npm test`, `npx playwright install chromium`,
`npm run test:e2e`, and `npm run build`. The browser smoke tests use a local site without
production credentials; authenticated admin write journeys need a separate test Firebase project.
Public reads share a short in-memory cache; successful admin mutations invalidate it.
Project details resolve at `/projects/:id` and have route-specific metadata, generated sitemap
entries, and build-time prerendered pages when public data is available.

Contact requests retain the existing Firestore access rules and validation, with client-side
duplicate-submit protection, a honeypot, and a cooldown. Client checks are not a server-enforced
rate limit: enable Firebase App Check enforcement after validating legitimate traffic, or move
contact writes to a rate-limited trusted server endpoint before disabling direct client writes.
Deploy security rules deliberately after emulator validation; source changes do not deploy rules.

### Admin extensions

Deploy the updated Firestore and Storage rules before using case studies, gallery uploads,
section configuration and PDF resume uploads. The media library uses the existing Firebase
Storage bucket under `portfolioMedia/` (Storage must be enabled and may require billing).
Existing image URLs remain supported; uploads remain private-write/public-read.
Content backup downloads versioned JSON and restores up to 400 documents atomically by merging
matching IDs. It does not contain messages, credentials, activity history, or binary media;
download a new backup before restoring, and protect backups that include unpublished drafts.
Custom Vercel Analytics events contain only event names and optional project IDs; metrics require
custom-event support on the deployment. Browser link checks report CORS failures as unverified,
not proven broken. No live backend changes are performed by these commits.

### Ask Charan AI configuration

Set server-only `GEMINI_API_KEY` / `OPENAI_API_KEY` and optionally `GEMINI_MODEL` /
`OPENAI_MODEL` in the deployment. No provider call is made without a configured key.
The server reads public Firestore data with a 60-second successful-context cache; client-provided
profile claims are never used as authoritative server context. Timeouts, capped input/output,
per-IP and per-instance budgets and data-only fallback reduce abuse and avoid fabricated defaults.
The budgets are best-effort per serverless instance, not durable across instances. Configure a
provider quota/budget and a distributed rate limiter or edge rate limit for stronger enforcement.
Provider API credentials and live availability were not exercised by local tests.

### Isolated backend and authenticated browser tests

With Node 24, Java 25, and Playwright Chromium installed, run `npm run test:emulator`.
It starts Auth, Firestore and Storage emulators for the fictitious project
`demo-portfolio-e2e`, checks anonymous versus admin access and uploads, then exercises
admin sign-in, project preview/create, project details and contact submission on desktop/mobile.
The Vite emulator flag is restricted to development, localhost and the demo project; production
builds cannot use it. No production credentials or data are involved.

### Admin workspace v2

The admin workspace adds:
- Private content drafts for the six generic CRUD collections; blog drafts continue
  to use the existing blog workflow. Draft payloads and historical snapshots are
  stored in admin-only Firestore collections. Publication and draft removal are
  atomic; draft edits detect intervening changes to an existing record.
- Content history saves the previous document on ordinary audited content
  updates/deletes, and restoring a revision creates another pre-restore snapshot.
  It begins with new edits after deployment. Bulk reorder, backup restores and
  legacy scheduler writes do not create per-document versions.
- A new project draft can be scheduled through the draft list. Deploy the
  separate `publishScheduledProjectDrafts` function to enable background
  publication; it uses an allowlisted project schema and a transaction. Billing
  and Cloud Scheduler are required, just as for the existing blog scheduler.
  Existing project draft edits and other collections are manually published.
- Search loads up to 200 records per collection for the current admin page and
  does not persist a local search index. Media organization changes display
  metadata, not Storage paths; scans search content, drafts and historical
  snapshots and report possible references without deleting media.
- Notifications are in-app: unread messages, live checks and on-demand link
  review. Account security shows the current Firebase session and best-effort
  records from successful admin logins; global session revocation is not included.
- Dashboard contact trends derive from actual Firestore messages. Visitor and
  project analytics still depend on Vercel; the dashboard optionally imports a
  manually prepared aggregate JSON report (shown only on that page).
- Draft text is private, but uploaded asset URLs use the existing public-readable
  portfolio media bucket; don't upload confidential material to it. History,
  drafts and other private workspace data are excluded from the public data
  backup; keep separate secure backups if needed.

Deploy updated Firestore rules before deploying the admin UI.
If using scheduled projects, deploy the new function with
`firebase deploy --only functions:publishScheduledProjectDrafts`. Deploy the
existing blog scheduler separately if needed. The new scheduler has no composite
index requirement. Review production billing and permissions first.

### Ask Charan AI v2

The assistant retains the existing portfolio chat drawer and uses published
portfolio content as its primary source. Recruiter fact questions, technology
matching, recommendations and local fallback are deterministic. Technology
matching recognizes explicit named technologies and checks visible skill names
and project tags; it does not infer proficiency, years of experience, unrecognized
requirements, or candidate suitability. Recommendations rank matching tags.

The assistant supports **Ask**, **Match job**, and **Find projects**. Job
descriptions are bounded and processed without calling Gemini or OpenAI.
Questions that need synthesis may be sent to the configured provider with only
a small selection of relevant public facts. Responses must be JSON with valid
evidence IDs and supported numeric claims; links are derived from the trusted
portfolio data, not from model output. This is not a guarantee of semantic
accuracy of provider-generated statements. Invalid outputs fall back to
the evidence-based local response. No API keys or private admin drafts are
sent to the client or included in prompts. Avoid entering sensitive information.

Open **Admin → Ask Charan AI** to save private knowledge drafts, publish or
unpublish approved FAQs and an explicitly reviewed resume-text summary,
preview local draft answers, and run local accuracy checks. The summary is
associated with the current HTTPS resume URL; changing that URL disables the
old summary until re-published. The summary is not automatically extracted from
a PDF; review it manually (including when a resume file changes at the same URL).
The public knowledge document is intentionally readable by visitors after
publication; do not include private material. Drafts are admin-only. Knowledge
documents are not included in the current JSON content backup.

Deploy the updated Firestore rules before using the admin knowledge page.
The server and public client cache successful public reads for up to 60 seconds,
so changes to published facts or visibility can take that long to propagate.
Existing provider environment variables remain server-only and optional.
Provider requests use a shared per-instance budget, concurrency cap,
short timeouts, and cooldowns for throttling. Per-IP and per-instance rate
limits are best-effort in-memory, not a distributed abuse-prevention service.
Analytics uses fixed topic names, not raw questions or job descriptions; live
analytics are subject to the configured Vercel plan. No production services
are required for unit or emulator tests.
