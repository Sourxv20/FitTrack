# FitTrack rollout

Use Node 24 and PostgreSQL. Run commands from the Git root containing `client` and `server`. The browser and API must be updated together. Existing JWT sessions end on upgrade. Users who previously signed in with a display name can sign in using their email and set a unique username under Profile.

## Local development

1. Install dependencies with `npm ci --prefix server` and `npm ci --prefix client`.
2. Keep any existing `server/.env` private. For a new installation copy `server/.env.example` to `server/.env` and point DATABASE_URL at an empty database. Start PostgreSQL separately. The example expects localhost on port 5433.
3. For an **empty database**, run `npm run db:migrate` then `npm run db:seed`. The seed refreshes built-in exercises and split templates. It creates no accounts.
4. Run `npm run dev` and open http://localhost:5173. Without mail credentials, development verification codes appear in the local server terminal. Use `npm run stop` or Ctrl+C to stop the app.
5. For a preview without a database run `npm run dev:client` and choose **Try demo account** on the login screen.

## Upgrade a populated database

1. Stop old app instances. Take a fresh PostgreSQL backup and test restoring it to an isolated database. A source archive of data files does not replace a tested database backup.
2. Inspect `server/prisma/migrations/0001_base/migration.sql` against the restored schema. Confirm the database matches the baseline and lacks a Prisma migration history before marking the baseline applied. If it differs, reconcile the differences first.
3. From `server`, on the restored copy, run `npx prisma migrate resolve --applied 0001_base` once for a matching, previously unmanaged database. Run `npm run db:deploy`. Check old users, sessions, exercises, workouts, runs and exports. Repeat on the target after the restore rehearsal succeeds. Databases already managed by these migrations only require `npm run db:deploy`.
4. The upgrade snapshots existing exercise names and categories into workout sets. This allows custom movements without putting private entries into a public catalog. Old records without timed GPS data may have no segment records. Legacy browser-only data lacks a verified owner. Export it before upgrading. The new client leaves these old keys unassigned so another account cannot inherit them.
5. Review any previously seeded demo accounts and credentials before opening access. The PostgreSQL files were removed from the index. Review remote visibility, rotate exposed credentials, and coordinate history cleanup with repository owners [using GitHub's guidance](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository).

## Hosting

- Set NODE_ENV to production, CLIENT_URL to the HTTPS origin of the app, DATABASE_URL to the intended database, OTP_SECRET to a newly generated random secret of at least 32 characters, and RESEND_API_KEY and MAIL_FROM to a verified [Resend](https://resend.com/docs/api-reference/emails/send-email) configuration. Keep these on the server. Never prefix them with VITE.
- Run `npm run build` in the Git root. Start the API with `npm --prefix server start`. Check `/api/health` for liveness and `/api/ready` for account availability. If the database is offline or missing the new tables, readiness returns 503. Without the email credentials and OTP secret, verification stays disabled. Password sign-in can continue once the database is available. Use a same-origin /api proxy. The Vercel config uses the project's existing Render hostname. Change it if you deploy a different backend. Production browser builds always use the same-origin /api proxy. VITE_API_URL only affects local development. The existing Render hostname is pinned to the live Vercel origin. Build with the whole repository available because the client imports shared GPS logic from server/src/utils.
- Production sessions use HttpOnly Secure cookies and expire after seven days. Logout revokes the active session. A password reset invalidates all sessions. Verification codes expire in ten minutes and allow five attempts.
- Test email delivery, proxy forwarding of cookies, real GPS outdoors, speaker timing and installation on a phone. Browser GPS may suspend under screen lock. The application never promises background recording.
- To roll back, use a matching frontend, backend and a tested database restore. Preserve any activities recorded after the backup first.

## Testing

`npm test` runs the server and client suites. `npm run lint` checks client sources. Run `npm run build` before `npm --prefix client run e2e`. Local Playwright uses Chrome. The CI workflow installs Chromium. For integration tests use a disposable database on localhost, set DATABASE_URL and FT_TEST_DATABASE=1, apply migrations and seed before running both suites. Test accounts are removed on completion. Never set FT_TEST_DATABASE in production.

## Data and measurement limits

- Cloud sync includes completed sessions, runs, Yo-Yo scores, routines, exercises, goals, measurements, planned workouts and field results. Concurrent edits to the same library collection prompt a choice of version. Drafts and progress photos stay in the current browser. Clearing site storage can discard pending changes. Wait for sync before clearing data or switching devices.
- A previously loaded production app can recover offline in the same signed-in tab. The service worker caches public assets. It loads the map bundle on demand. No map tiles, API responses or exports are cached by the worker.
- Private runs skip GPS persistence. Simulations are excluded from training totals. Splits interpolate recorded points within active segments. Elevation depends on device readings. Progression suggestions are optional rules based on previous sets.
- Field tests are manual browser timers. Coach mode records finish taps for named athletes within one account. Personal and team field test results appear in Field tests. The original Yo-Yo IR1 history remains separate. Protocol references include [Yo-Yo levels](https://www.topendsports.com/testing/yo-yo-intermittent-levels.htm) and the [20 metre beep test table](https://www.topendsports.com/testing/beep-table.htm).
