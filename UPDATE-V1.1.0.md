# DayNote 1.1.0 — complete source recovery

This is the complete project, not a patch. It includes the original notebook, both
requested updates (Alt/Option + X task completion and remembered sign-in), all
source folders, package.json, package-lock.json, Prisma schema/migration, Vercel
serverless backend and configuration.

## Update the existing Vercel-connected GitHub repository

1. Preserve your current local project and .env in a safe place. If you have
   uncommitted custom changes, back them up and review the differences. Do not
   delete the existing GitHub project or Vercel project.
2. Clone your existing GitHub repository into a NEW folder, or use the existing
   complete local Git clone if it is up to date.
3. Extract every file from this archive into the repository's root (the folder
   containing .git). Replace the matching source files. This archive is flat:
   package.json must be at the repository root, NOT nested in another folder.
4. Keep your own .env file private. The ZIP contains only .env.example.
5. From that root, confirm that package.json, package-lock.json, src/, api/,
   prisma/, and server/ are present. Run:

   ```sh
   npm ci --include=dev
   npm test
   npm run build
   git status --short
   git add -A
   git diff --cached --stat
   git diff --cached --name-only
   git commit -m "Restore complete DayNote project and fix Vercel build"
   git push origin main
   ```

   Before committing, confirm that neither .env nor other private data is staged.
   Stop and fix any install/build error before proceeding.

6. On Vercel, keep your existing environment variables and database. The schema
   expects DATABASE_URL (direct) and DATABASE_URL_POOLED (pooled), as already
   configured for the existing deployment. No new migration is included; the
   existing initial migration remains unchanged.
7. Vercel settings: Framework Vite, root ./, Install Command
   npm ci --include=dev, Build Command npm run build, Output Directory dist.
   vercel.json declares these commands and preserves the API rewrites.
8. Check that your newest main-branch commit deploys successfully. If needed,
   redeploy it without the build cache.
9. Sign in once using username daynote and your existing DAYNOTE_PASSWORD.
   The trusted browser is remembered with a persistent cookie. Alt/Option + X
   toggles a task's completion in the note editor.

Do not reset or recreate your database. Export any locally unsynced notes first
if possible. Existing notes stored in the configured PostgreSQL database remain
there; the update does not replace database contents.
