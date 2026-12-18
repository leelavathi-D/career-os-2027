# Career OS 2027

Personal career-preparation dashboard (Jan–Jun 2027): roadmap, daily tracker, DSA with spaced revision, projects, weekly
assessments, interview prep, job applications, timetable, XP/badges, reminders — installable as a PWA.

**Stack:** Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · Supabase (Postgres, Auth, RLS) · Recharts · React Hook Form + Zod · Lucide.

## 1. Supabase setup (≈10 min)

1. Create a project at <https://supabase.com> (free tier is fine).
2. **SQL Editor → New query**: run, in order, the contents of
   - `supabase/migrations/0001_schema.sql` (tables, constraints, indexes, spaced-revision trigger)
   - `supabase/migrations/0002_rls.sql` (Row Level Security on every user-owned table)
   - `supabase/migrations/0003_seed.sql` (badge definitions + the seed function that gives each new account the 6-month roadmap, both projects, timetable, goals and reminder rows)
   - `supabase/migrations/0004_grants.sql` (table privileges for the `authenticated` role — without this you get "permission denied for table …")

   - `supabase/migrations/0005_topic_concepts.sql` (concepts learned under a roadmap topic)
   - `supabase/migrations/0006_english_topics.sql` (English speaking skills topics)
   - `supabase/migrations/0007_foundation_phase.sql` (**December 2026 Foundation Phase**: technologies, concepts, daily log, carry-over to January)

   (Or with the Supabase CLI: `supabase link` then `supabase db push`.)
3. **Project Settings → API Keys**: copy the **Project URL** and the **publishable key** (`sb_publishable_…`; the legacy `anon` key also works).
   Never use the `secret` / `service_role` key in this app — it isn't needed.
4. **Authentication → URL Configuration**: set *Site URL* to your Vercel URL (add `http://localhost:3000` under *Redirect URLs* for local work, plus `https://<your-app>.vercel.app/**`).
5. **Authentication → Providers → Email**: leave email+password on. Keep "Confirm email" on if you want verified accounts (recommended; the signup page then tells you to check your inbox).

### Creating your first account securely
1. Set `ALLOWED_SIGNUP_EMAILS=you@example.com` (server-only env var) so only your email can register, deploy, and sign up at `/signup`.
2. After your account exists, you can also switch off **Authentication → Sign In / Providers → "Allow new users to sign up"** in Supabase so no one else can ever create an account.
3. No passwords or keys are stored in code or in app tables; passwords live only in Supabase Auth (hashed).

## 2. Run locally

```bash
cp .env.example .env.local   # fill in NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
npm install
npm run dev                  # http://localhost:3000
```
`npm run typecheck` and `npm run build` should both pass.

## 3. Deploy to Vercel

1. Push this folder to a GitHub repo.
2. <https://vercel.com/new> → import the repo (framework auto-detected: Next.js).
3. **Environment Variables** (Production + Preview):
   | Name | Value |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | your project URL |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | publishable key |
   | `ALLOWED_SIGNUP_EMAILS` | your email (optional but recommended; server-only) |
   | `NEXT_PUBLIC_SITE_URL` | `https://<your-app>.vercel.app` (used in password-reset emails) |
4. Deploy. Then update the Supabase *Site URL / Redirect URLs* to the final domain (step 4 above).

## 4. Install on your phone (PWA)
- **Android / Chrome:** open the site → menu ⋮ → *Install app* (or use the **Install** button in the app header when shown).
- **iPhone / Safari:** Share → *Add to Home Screen*.
- **Desktop Chrome/Edge:** install icon in the address bar.

PWA service workers only run on HTTPS (Vercel) — installability can't be tested on plain `http://` except `localhost`, and the service worker is only registered in production builds (`npm run build && npm start`).

## 5. How it works
- **All data is in Supabase.** There's no mock state; localStorage is used only to remember dismissed celebration banners and to avoid duplicate reminder notifications.
- **Dashboard numbers are computed** in `src/lib/stats.ts` from saved rows (study hours = sum of daily logs; DSA solved = solved rows in the DSA tracker; streak = consecutive logged days; XP, weekly score, interview readiness formulas are documented in the UI/code).
- **Streaks never punish:** if you haven't logged today yet, yesterday's streak stays alive until midnight IST; XP is never deducted.
- **Badges** are awarded server-side from real data (`earnedAchievementKeys`) when you open the dashboard/achievements page.
- **Generic CRUD:** `src/lib/resources.ts` describes each record type once (fields, validation, filters). The same Zod schema validates the form in the browser and again in the server action (`src/app/actions.ts`), which also sets `user_id` from the verified session.
- **Dates** use Asia/Kolkata (`src/lib/date.ts`); money is shown in ₹ / LPA.

## 6. Security model
- Auth via Supabase; `src/proxy.ts` validates the session with `auth.getUser()` and redirects unauthenticated users; `(app)/layout.tsx` re-checks.
- RLS policies (`0002_rls.sql`) restrict every user-owned table to `user_id = auth.uid()`; triggers additionally stop a child row (topic, task, revision…) from pointing at another user's parent row.
- Only the publishable key reaches the browser. No service-role key exists anywhere in the project.
- **Export:** Settings → *Export my data* (JSON). **Delete:** Settings → *Delete my personal data* wipes all your rows (the empty roadmap template is re-created). To delete the login itself, remove the user under Supabase → Authentication → Users.

## 7. Known limitations (be aware)
- **Notifications** fire only while the app/tab/installed PWA is open (browser Notification API, no push server). The UI says so and never claims otherwise; reminders require granting browser permission.
- **Offline:** the app shows an offline fallback page and caches static assets, but **offline editing/queued sync is not implemented** — changes need a connection.
- UI components are hand-written in the shadcn/ui style (Tailwind + Radix-free native `<dialog>`), not generated with the shadcn CLI.
- The SQL was validated against a local Postgres-compatible engine (RLS, triggers, seed) and the app was type-checked, built and smoke-tested, but it has **not been run against your live Supabase project or deployed to Vercel** — do the signup → add record → refresh checklist below after deploying.

## 8. Post-deploy acceptance checklist
- [ ] Sign up, confirm email, log in; dashboard shows 92 topics / 0%.
- [ ] Roadmap: start → complete → reopen a topic; edit and move it to another month.
- [ ] Daily: add an entry, refresh, it persists; heatmap and streak update.
- [ ] DSA: add a solved problem → 5 revisions appear; mark one revised.
- [ ] Projects: tick milestones, progress % changes. Weekly: save an assessment. Jobs: add an application.
- [ ] Create a second account and confirm it sees none of the first account's data.
- [ ] Install to phone home screen; toggle airplane mode → offline page.

## Folder structure
```
supabase/migrations/   0001 schema · 0002 RLS · 0003 seed
public/sw.js           service worker
src/proxy.ts           session refresh + route protection
src/app/(auth)/        login, signup, forgot/reset password
src/app/(app)/         dashboard, roadmap, daily, dsa, projects, weekly, interview, jobs, timetable, achievements, settings
src/app/actions.ts     validated server actions (CRUD, revisions, tasks, prefs, delete data)
src/app/api/export/    JSON export
src/lib/               resources (schemas), stats engine, dates, Supabase clients
src/components/        UI kit, generic ResourceManager/RecordDialog, charts, shell
```
