# DayNote

**Capture. Organize. Remember.**

A private personal, day-wise notebook with an original card-based interface. DayNote is designed for a single user and has no signup, login, profile, or user-management pages.

## Features

- Variable-height masonry cards, grid, list and compact layouts; inline editing and an expanded Markdown editor.
- Day-wise groups, Today/Yesterday navigation, date picker, calendar, favorites, pins, recent notes, archive, trash, and activity view.
- Unlimited user-defined domains, tabs and flags within the application storage limits; custom colors, icons, category reordering and many-to-many allocation.
- Drag notes or selected notes into sidebar categories (adds an assignment without removing others), between date groups, or onto other notes for manual ordering. The category dialog provides a touch-accessible alternative.
- Search, combined filters, command palette, keyboard shortcuts, note templates, Markdown checklists and wiki-style note links, backlinks and connections graph.
- Debounced save, IndexedDB cache, offline changes, service-worker app shell, revision-checked cloud synchronization and explicit conflict resolution.
- Note version snapshots (up to 50 per note), bulk operations, TXT/Markdown/JSON export, and full JSON backup/restore.
- Responsive light/dark/system themes and configurable timezone (Asia/Kolkata by default).

The demo contains example notes; the actual PostgreSQL workspace starts empty, with four built-in templates.

## Tech stack

React 19 + Vite, Node.js/Express, PostgreSQL (Prisma Postgres), Prisma 6, Tailwind CSS v4 with custom CSS, Lucide React, dnd-kit, Zustand, Framer Motion, IndexedDB, React Markdown with GFM. JavaScript/ES modules.

## 1. Quick local demo (no database required)

Install Node.js 22 LTS or a compatible version >=20, then extract this ZIP and open a terminal inside the `DayNote` directory.

```sh
npm ci --include=dev
```

macOS/Linux (bash/zsh):

```sh
VITE_LOCAL_ONLY=true npm run dev:web
```

Windows PowerShell:

```powershell
$env:VITE_LOCAL_ONLY="true"; npm run dev:web
```

Open [http://localhost:5173](http://localhost:5173). The demo stores notes in browser IndexedDB, not in PostgreSQL. It uses a separate cache from the real workspace. Export a backup before clearing browser data. Stop the dev server with Ctrl+C. Demo mode is intentionally disabled in production builds.

## 2. Connect Prisma Postgres

1. For a new deployment, add a Prisma Postgres database using the Vercel integration or Prisma Console. For the existing DayNote deployment, reuse your existing database; do not create another one.
2. Copy the direct PostgreSQL connection string (the existing direct DATABASE_URL, or POSTGRES_URL if that is the direct connection variable in your integration) and the pooled DATABASE_URL_POOLED string. Both must connect to the same database. Preserve any SSL options.
3. Copy `.env.example` to `.env` (PowerShell: `Copy-Item .env.example .env`; macOS/Linux: `cp .env.example .env`).
4. Enter your actual values in the new `.env` file. Never commit the file or copy credentials into frontend code.

```dotenv
DATABASE_URL="postgresql://USER:PASSWORD@DIRECT_HOST/DB?sslmode=require"
DATABASE_URL_POOLED="postgresql://USER:PASSWORD@POOLER_HOST/DB?sslmode=require"
DAYNOTE_PASSWORD="your-unique-long-random-password"
PORT=3001
```

Use a randomly generated password of at least 20 characters. The production API refuses to start serving private data if the password is absent, short, or the example placeholder.

Run from the project root:

```sh
npm ci --include=dev
npx prisma generate
npm run db:migrate
npm run dev
```

The application starts on `http://localhost:5173`. Vite proxies `/api` to the Express server on loopback port 3001. If your browser requests credentials, the username is **daynote** and password is your `DAYNOTE_PASSWORD`. After the first successful unlock, a signed, HTTP-only cookie remembers that browser for up to one year and renews near expiration. Clearing cookies, changing the password, private browsing or using a different browser can require another unlock. If you ran the demo in this terminal earlier, unset `VITE_LOCAL_ONLY` (PowerShell: `Remove-Item Env:VITE_LOCAL_ONLY`; bash: `unset VITE_LOCAL_ONLY`).

## 3. Deploy to Vercel

1. Run `npm run db:migrate` from your own machine with the correct Prisma Postgres URLs configured, before a first deployment. If the existing initial migration was already applied, no new migration is required by this update. Only run migrations against your intended DayNote database.
2. For an existing deployment, merge these complete source files into the existing GitHub repository and push to its production branch. For a new deployment, create a private repository. Commit this directory including `package-lock.json`. Don't commit `.env`, `node_modules`, or local note exports.
3. Import the repository into Vercel. Select **Vite** or use the included `vercel.json`, with project root set to the directory containing package.json.
4. In Project Settings → Environment Variables, add `DATABASE_URL`, `DATABASE_URL_POOLED`, and `DAYNOTE_PASSWORD`, scoped to the necessary environment(s). If you use a preview deployment, use a separate database to avoid overwriting production.
5. Deploy. Vercel runs `npm ci --include=dev` and `npm run build`. The included lockfile is required. The static React build goes to `dist`; `api/index.js` is the serverless Express entry point. The rewrite sends `/api/*` to it.
6. Visit the new HTTPS URL. Unlock the API via the browser credential dialog using username **daynote** and the password set in Vercel. If the app reports unauthorized access, click **Unlock** to open the browser's native challenge. There is no custom sign-in page.
7. Test creating and editing a note, reload the site and check the note from a second authorized browser. The sync indicator should say **Synced** after a successful save.

Vercel and Prisma Postgres free-tier limits and available private-deployment controls can change. This app does not need a paid AI API, public uploads, or a continuously running backend server. If Vercel Deployment Protection is available to you, enable it for the entire deployment in addition to the API password. Without it, the public frontend consists only of the static UI shell (no notes or secrets); all database reads and mutations require the password. Use HTTPS in deployment; never use HTTP Basic authentication over public unencrypted HTTP. On a shared device, avoid leaving browser credentials or note cache available to others.

## Architecture

```text
DayNote/
  src/
    components/        Sidebar, NoteCard, calendar/activity/graph, common UI
    App.jsx            Navigation, cards, drag/drop, dialogs
    store.js           Zustand, IndexedDB and cloud sync
    styles.css         Original responsive design
  shared/model.js      Validation schemas, note and category helpers
  server/
    app.js             Express, access protection and REST endpoints
    db.js              Prisma client
    workspace.js       Atomic read/write and optimistic revisions
    dev.js             Loopback-only local development API
  api/index.js         Vercel serverless adapter
  prisma/
    schema.prisma      Normalized relational schema
    migrations/        Checked-in SQL migration
  public/sw.js         Production offline shell cache
  tests/               Model, API protection and Playwright UI tests
  vercel.json
  .env.example
```

### Database

The three category types share one `Category` table with a `CategoryKind` discriminator (domain, tab, flag). `NoteCategory` is a join table with composite primary key (noteId, categoryId). This is equivalent to maintaining separate many-to-many tables, without repeating category code. The same note ID appears when opening any associated category.

Other models: Note, Workspace (settings and revision), NoteVersion, NoteLink, Template. Cascading relationships do not delete a note when its category is deleted.

### API design

This personal notebook uses a revisioned workspace resource, not dozens of separate endpoints. Operations are instant in the browser and then sent as one validated atomic revision. This simplifies complete offline replay and avoids inconsistent cross-category edits.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/health | Authenticated health check |
| GET | /api/unlock | Native browser authentication then redirect |
| GET | /api/workspace | Fetch notes, categories, templates, settings, revision |
| PUT | /api/workspace | Atomically persist a validated workspace and expected base revision |

`PUT` accepts `{ "baseRevision": 0, "workspace": { ... } }`. On revision conflict, HTTP 409 includes the current cloud revision and workspace. The user decides whether to export local edits, keep local, or use cloud; it does not silently overwrite cloud data.

The snapshot approach is appropriate for a modest single-user text notebook, not an enterprise database or real-time collaboration. Full snapshots are limited by serverless request/response sizes as well as the app's 8 MB parser limit. Keep a compact workspace (a few MB), export backups and archive/export older notes as needed. History stores a prior editing snapshot at most once per five-minute window, not every keystroke.

### Offline and privacy

After loading the app once, IndexedDB keeps notes and pending changes in the current browser. The production service worker caches the application shell only; API calls are never cached by it. An offline edit syncs when connectivity returns. A newer cloud revision produces an explicit conflict dialog. For best results keep the tab open until Synced, or reopen it later to sync pending edits. IndexedDB is not an encrypted vault and can be cleared by the browser/user. Use a trusted device and keep backup exports.

The API uses HTTP Basic authentication for initial unlock, followed by a signed persistent session cookie on the trusted browser, same-origin JSON writes, parameterized Prisma operations, Zod validation, and no raw HTML rendering. External Markdown images are displayed as text to avoid exposing network activity. Consider Vercel Deployment Protection and platform rate-limit rules for an Internet-facing deployment. No claims of audited security are made.

## Tests

```sh
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

The Playwright tests use the local-only demo automatically. If Chromium is already installed, set `CHROMIUM_PATH` to the actual executable. Close any existing web server on port 5173 before running e2e tests to prevent mixing demo and cloud modes.

For a cloud smoke test, use a disposable PostgreSQL database and validate the actual deployment separately. Credentials and deployment are not included in this source package.

## Keyboard shortcuts

| Shortcut | Action |
|---|---|
| N | New note outside form fields |
| Ctrl / Cmd + K | Command palette |
| Ctrl / Cmd + Alt + N | Quick capture |
| Alt / Option + X | Complete or reopen selected text or current task line |
| Escape | Close editor/dialog |

### Backup and recovery

Settings → Export complete backup downloads notes, categories, relationships, versions, templates and settings as JSON. Settings → Restore from backup validates and previews the file, and requires confirmation before replacing the current workspace. Export the current workspace before restoring.

Developed and maintained by Biplab.

### Verification

Verification of the combined source: the npm CI lockfile dry-run, Prisma generation, Vite production build and all 16 Node tests passed. The production build used the project’s previously installed dependencies; a fresh registry installation was not tested. Browser tests could not launch because Chromium was unavailable in the recovery environment. Live cloud deployment must be verified on your own Vercel deployment.

An optional integration harness is included in `tests/postgres.integration.js`; after migrating an empty disposable database, set `DAYNOTE_TEST_DATABASE=true` and run `node tests/postgres.integration.js` with the test database environment variables. Never run against your real notebook.
