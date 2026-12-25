# URËZA — PROGRES (J5, November 4, 2026; updated December 25, 2026)

**Project:** Urëza · **Team:** Flutura Hyseni & Tringa Hyseni · **Route:** 3 — Startup

Today I connected the app to Supabase while working with an AI agent. This document shows what works, what the agent did, what I did, and the next step.

## 1. Missions

| Mission | Status | Evidence in the repo |
|---|---|---|
| **M0** — `AGENTS.md` from EKIPI, BISEDAT, HARTA | Done | Commit `434ee14`. The agent (GitHub Copilot Chat) summarized the idea correctly: the client creates a request, Miku accepts it and performs the visit, the client approves or disputes the report, approved visits are stored in Oda, with Supabase as the backend. |
| **M1** — the app reads something real from Supabase | Done | Commits `6e161c8` and `d6897c3`. The task list comes from the `tasks` table; the phone shows "Të dhëna nga Supabase (5)". |
| **M2** — the user adds something from the phone and it persists | Done | Commit `c3e1166`. The "Shto detyrë të re" form inserts a row into `tasks`; the row is still there after closing and reopening the app. |
| **M3** (challenge) — the main HARTA screen with real data | Done for screen 1 | Screen 1 (Home / My Tasks) reads, adds and changes status with real data, and the task details are read from Supabase. Code: `src/app/index.tsx`, `src/app/artikull/[id].tsx`, `supabase/tasks_update.sql`. Screen 2 (Create Request with visit type and instructions) is not built yet. |

**In class (November 4, 11:30–13:00):** M0, M1 and M2, with commits `434ee14` (12:05), `6e161c8` (12:25), `d6897c3` (12:26), `c3e1166` (12:41) and `58bb6ea` (12:53).

**Outside class (November 4, after the lesson):** M3 (the challenge), commit `3027c78` (15:27), and the documents: updates to `README.md`, `EKIPI.md` and `PITCH.md` (`d04d997` at 14:15, `18919ba` at 14:16), and this `PROGRES.md` with the M3 documentation updates (`c31a48b` at 15:28).

## 2. What works now

- The home screen loads the task list from Supabase (`src/lib/supabase.ts`, `src/app/index.tsx`), with the newest task first.
- When there is no network or no table, the app falls back to the local sample data and shows "Offline" on screen.
- The form adds a new task (title and location) and refreshes the list. If saving fails, the error is shown on screen instead of failing silently.
- The "Ndrysho statusin" button saves the status to Supabase (`update`); if saving fails, the status is rolled back and the error is shown on screen.
- The details screen reads the task from Supabase by id, so tasks added from the phone also open.
- The `tasks` table has the columns `id`, `title`, `location`, `status` (`pending` or `completed`) and `created_at`; the SQL is in `supabase/tasks.sql`, `supabase/tasks_insert.sql` and `supabase/tasks_update.sql`.

## 3. What the agent did and what I did

**The agent (Claude; Copilot Chat only for the M0 summary):**
- wrote the "Urëza" section of `AGENTS.md`, `.env.example` and the `.gitignore` rule that keeps `.env` out of Git;
- wrote the Supabase client, the SQL for the table with 5 test rows, and the RLS policies;
- changed `src/app/index.tsx` to read from Supabase, added the form with `insert` and the status saving with `update`;
- changed the details screen to read from Supabase and wrote `supabase/tasks_update.sql` (UPDATE for the `status` column only);
- updated `AGENTS.md`, `README.md` and `EKIPI.md` when the state of the project changed.

**Me:**
- created the organization and the project in Supabase, ran the SQL and created `.env` with the keys;
- installed the packages with `npx expo install` and tested every step on my phone;
- read `git diff` before every commit and committed after every working step;
- fixed the variable name in `.env` when the app reported the missing-`.env` error (it was `EXPO_PUBLIC_SUPABASE_KEY`, the code expects `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`).

**Tringa:**
- tested the app on her own phone throughout the day; we tried every step on both phones, and the phone screenshots in the submission were taken on her phone;
- continues the UI/UX work for the next step (`HARTA.md` section 9).

## 4. Security

- The publishable key (`sb_publishable_…`) is only in `.env`, which is not committed to Git; `.env.example` contains only the variable names.
- No secret key (`service_role`) is in the app or in the repo.
- RLS is on. The `anon` role can read, insert rows (status `pending`, title and location 1–80 characters) and change only the `status` column (`pending` or `completed`); delete is not allowed.
- All data is synthetic. Without login, anyone with the publishable key can add rows or change statuses; this is accepted for the demo only.

## 5. Problems we ran into

- A wrongly named variable in `.env`: the app stopped with the missing-`.env` error until it was fixed.
- INSERT was blocked by RLS ("new row violates row-level security policy") until `supabase/tasks_insert.sql` was run. The error was visible on screen.
- The phone showed the old bundle until we reloaded Expo Go.
- An UPDATE blocked by RLS gives no error, only 0 changed rows. So the code asks Supabase to return the changed row (`.select("id")`) and rolls the status back if none is returned.

## 6. Next step

1. Screen 2 of HARTA, "Create Request", with the visit type and instructions (new columns in the table; Tringa continues the UI/UX work, starting from her notes in `HARTA.md` section 9).
2. Login with Supabase Auth and the Client and Miku roles, so the RLS policies are per user and not for everyone.
3. Task acceptance by Miku and the visit evidence (GPS, photo, voice).

## 7. Update — after J5 (up to November 22, 2026)

The three "next steps" above are now done, apart from the Admin side.

| Step | Status | Commits |
|---|---|---|
| Login with Supabase Auth, per-user RLS on `tasks` (J6) | Done | `91f4c09`, `ff72f35`, `a06e104` |
| Packages for location, camera, audio, maps and SVG; camera-only permissions | Done | `e45cf78` |
| Keyboard only scrolls when it would cover the field | Done | `c5d9848` |
| Urëza design kit (colours, icons, hero screen) | Done | `b2c7094` |
| Properties and visits with owner RLS (`pronat`, `vizitat`, `harta`) | Done | `f04f006` |
| Roles Klient / Miku / Admin and profile settings, RLS by role | Done | `fafc8b9` |
| Visit evidence (GPS, live photo, voice) and the client's approve/dispute decision | Done | `4877542`, `91d3767` |
| Welcome, role choice, new sign-in and a tab space per role | Done | `8e0b47d` |
| ESLint set up; lint and typecheck pass | Done | `558a03f` |
| Admin panel: status counts, dispute review with a decision and a note, Miku verification | Done | `5204585` |
| Each role lands on its own home (an Admin goes straight to Paneli) | Done | `ff757c2` |
| Admin dashboard: key figures, 14-day chart, visits per step and kind | Done | this commit |
| AI report in the client's language | Not built | — |

**What works now:** a new user sees the welcome screen, chooses Klient or Miku and signs in. The client adds properties (with the position on the map), requests a visit, follows its steps on Ballina and reads the report; a Miku accepts the request, starts the visit and sends a GPS position, live photos and a voice note; the client approves or disputes, and the visit stays in Oda. I tested every screen on my phone.

**Security:** every new table has Row Level Security by owner and by role; the photos and voice notes are in a private storage bucket that only the visit's client and Miku can read; the Admin role is given only in SQL. The SQL files use example emails (`klienti@example.com`, `admini@example.com`) instead of a real address.

**Admin panel:** the admin opens on a dashboard (cases waiting for a decision, visits in total, approval rate, average time to acceptance, verified Mikus, requests of the last 14 days, visits per step and kind; numbers only), opens each disputed report with the evidence and the client's reason, and closes it with a decision ("Klienti ka të drejtë" or "Raporti qëndron") and a note that the client and the Miku read. The admin also verifies Mikus; a Miku sees their own status on Kërkesat. The SQL (`supabase/admini.sql`) was tested on a local PostgreSQL 18 with 24 checks for the admin, client and Miku roles.

**Next step:**
1. Decide whether a Miku must be verified before accepting a visit.
2. The report in the client's language (simulated AI first, as `HARTA.md` plans).
3. Consent and privacy steps for the non-medical parent visits.

## 8. Update — after the market card (November 23 to December 2, 2026)

### 8.1 The professor's market card (November 19) and where we are

The card said **VAZHDO, 7/10**. This is what it pointed out and what we did about it.

| The card said | Status | Where |
|---|---|---|
| The main flow (request → visit → report → approval) is only on paper; the app is a task list | Done | The whole flow works on the phone, plus Oda and the Admin panel (section 7). |
| The real product is the service: who does the visit, who is responsible? | Done | Only a verified Miku sees and accepts requests (`dc9388d`); the Miku says how they work (company with business number, individual, student, craftsman) (`64eb166`); a three-party contract for every visit, following a lawyer's draft (`26ec319`, `acee858`). |
| Nobody has paid yet; without a paid visit, demand is an assumption | **Open** | The price is set (15 €: 12 € to the Miku, 3 € to Urëza), but there is no paid visit yet. The first user test (U1) was free. |
| The code is almost all from one member | Better | Since November 23: 36 commits by Tringa and 17 by Flutura. In total: 57 and 37. Tringa's 4 pull requests are merged; issue #6 (the Miku's screens) is open for her. |
| Step 1: sell 3 paid visits, set the price | Half | Price set; the visits are still to be sold. |
| Step 2: the terms on one page (what is included, price, what we are not responsible for, written consent) | Done | `/kushtet` and the privacy notice `/privatesia`; written consent on every request, saved with the terms version. |
| Step 3: build only the report (GPS, live photo, voice; the owner approves) | Done | Plus the report in the client's language (`d43333a`). |
| Before the store: location only during the visit, written consent, parent visits non-medical | Done | GPS is read only when the Miku taps; consent boxes on every request; on a visit to a parent the Miku records the person's own consent before any photo or voice. |

### 8.2 What we built

| Step | Who | Commits |
|---|---|---|
| Ballina, Oda and Pronat redesigned (figures, 6-month chart, property cards) | Flutura | `754ba57`, `5b23b77`, `9dd1950` |
| Trust after the card: terms and 15 € price, written consent, only verified Mikus take requests | Flutura | `dc9388d` |
| The Miku's work profile and a contract per visit as a PDF (typed signature, verification code) | Flutura | `64eb166`, `5542061`, `5d8b35b` |
| Harta and Profili redesigned (issue #2, PR #3) | Tringa | `0975840` … `3d997c4` |
| Welcome screen, night-sky header with the bridge, tab bar, Oda, Pronat and Ballina redesign | Tringa | `64ed554` … `21a70a9` |
| Figtree font, trust order on the visit screen, haptics | Tringa | `089c998`, `8c0735d`, `7f7fb88` |
| Shared components: buttons, toasts, skeletons, empty states, colour tokens (PR #4) | Tringa | `95774f1`, `a7c739a`, `540a4ca`, `f496279` |
| The Miku's first steps, from sign-up to the first visit (PR #5) | Tringa | `d7e6689` … `efbe7ed` |
| The report in the client's language: the Miku's checklist, written in Shqip, Deutsch or English | Flutura | `d43333a`, `0eac8f4` |
| The three-party contract after the lawyer's draft: contract number, SHA-256 hash, 48 hours to object, the visited person's consent, the admin's five outcomes, 90-day retention | Flutura | `26ec319`, `72c3f39`, `acee858` |
| The first test with a real user (U1) and the testers' feedback in the Admin panel | Flutura | `21df60b`, `816f152` |
| The Miku's work: earnings (12 € per approved visit), the next visit, new / active / done lists, and the client's star rating | Flutura | `a2af7ca` |

### 8.3 The lawyer and the first real user

- **The lawyer** sent a preliminary draft of the three-party contract (Urëza, the Miku, the client) on November 27. The app follows it. It is still a draft: the entity's data, the payment model and the liability must be confirmed before real use. Our decisions for the prototype (November 28) are in `AGENTS.md`.
- **U1, the first real user** (November 28–29, iPhone 13), went through the whole client flow: account, report language, property, a visit to a parent, the contract, the report and Oda. All three parties signed the contract. The feedback was all positive. What we saw ourselves is in `TESTIMET.md`:
  - getting into the app was the hard part (the Expo Go account, the tunnel link);
  - the dispute was not really tested;
  - the visit was done before the requested date;
  - Urëza does not sign inside the app.

### 8.4 Security

- New tables, each with Row Level Security:
  - `vleresimet`: the client's rating of the Miku, written only through `vlereso_mikun()`. The Miku sees the stars but not who gave them.
  - `testimet`: admin only, never deleted, testers named only U1, U2, ….
- Each new SQL file was tested on a local PGlite database before it was run in Supabase:
  - `kontrata.sql`;
  - `testimet.sql` (17 checks);
  - `vleresimi.sql` (23 checks).
- The contract PDFs with real names stay only on the laptop and are not in Git.

### 8.5 Next step

1. **Sell 3 paid visits** in Mitrovica at 15 €, with the money outside the app, and record who paid and what they said in `TESTIMET.md`. This is the main open point from the card.
2. Test the dispute and the admin's decision with a real user (U2).
3. Tringa: the Miku's screens (issue #6).
4. Ask the lawyer to confirm the payment model and Urëza's signature, then decide on a payment provider.

## 9. Update — the closed test and the first release (December 3 to 25, 2026)

### 9.1 What we built and fixed

| Step | Who | Where |
|---|---|---|
| The service catalogue, a sample report, the monthly package, the urgent visit, the report as a PDF | Flutura (logic, first look), Tringa (design) | `933c594`, `8293d04`, PR #21, #22 |
| The admin's payments, the requests without a Miku, the map and the list of people | Flutura (data, first look), Tringa (design) | `f27f2f2`, `a37a10e`, PR #18 |
| Help from real AI, with a daily limit; built and switched off | Flutura (functions), Tringa (view) | `61c8a8d`, PR #14 |
| The professor's brand: colours, fonts, logo, welcome screen, illustrations | Tringa and Flutura | PR #24, #26, #28, `c356453` |
| The public privacy page, and "Vazhdo me Google" | Flutura | `62734bc`, `0717d3d` |
| The app in Albanian, German and English | Tringa | PR #33, #37, #40 |
| Notifications, and the chat of a visit (Tringa's idea) | Tringa and Flutura | PR #35, #36, `67690a6` |
| Fixes from the testers: no voice note needed, the microphone, iPhone access | Flutura and Tringa | `554c73a`, PR #31, `1eb0b41` |
| Server errors in clear words, "no internet" and refused permissions | Flutura and Tringa | PR #39, #40, #41, #43 |
| Google Play material: five screenshots, icon and graphic | Tringa | `marka/store/`, PR #42 |

### 9.2 What we tested

- **The closed test:** on December 16, 17 clients and 18 visit requests, 15 of them approved. The three worst findings and their fixes are in [TESTIMET.md](TESTIMET.md).
- **Robustness (December 23):** no internet, refused permissions, empty and wrong fields, on an Android emulator: no crash.
- **The dispute (December 25):** on two real phones, with a real tester as the Miku and a team member as the client. It worked to the end.
- **The first public test APK (December 25):** [Urëza 1.0.0 beta 1](https://github.com/fh-umib/ureza-mobile/releases/tag/v1.0.0-beta.1).

### 9.3 What is still open

1. We do not know how many people who do not know us would pay 15 €. Most testers know the team.
2. The live robustness test in class, on December 30.
3. The store listing and the build on Google Play, by January 6.
4. The lawyer has to confirm the entity, the payments and the liability before real use.

## 10. AI usage declaration

-- AI: po — Claude (Anthropic) helped with `AGENTS.md`, the Supabase client, the SQL, the RLS policies and the forms; GitHub Copilot Chat summarized the project from `AGENTS.md`. After November 22, Claude also helped with the terms and the contract (following the lawyer's draft), the SQL tests on PGlite, the report in the client's language, the Miku's work and rating, and this update; Tringa used Claude for her redesign, as each of her commits says. We read the changes, tested them on our phones and decided what to commit.
