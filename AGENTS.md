This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md

## Project: Urëza

Urëza is a mobile app (Route 3 — Startup) that lets a Kosovo diaspora family order a trusted local visitor ("Miku") to check a house, land or a parent's wellbeing (non-medical) in Kosovo.

- **One job:** turn a request from abroad into a documented local visit: GPS, live photo (camera only, never the gallery), voice recording and a clear report.
- **Roles:** Client (creates requests, approves or disputes the report), Miku (accepts, records evidence), Admin (reviews disputes, verifies Mikus). Each role has its own space.
- **Oda:** the client's chronological visit history. The report is shown in the client's language (AI-generated in the planned version).
- **UI language:** Albanian. Use only synthetic data (no real names, phone numbers or addresses).
- **Current prototype:** sign-in with Supabase Auth, a role per account (`profiles`), and one tab space per role in `src/app/(app)/` (Klient: Ballina, Pronat, Harta, Oda, Profili; Miku: Kërkesat, Puna, Harta, Profili; Admin: Paneli, Profili). Built: properties, visit requests (`/kerko-vizite`), Miku acceptance, the Miku's Kërkesat (`(app)/miku.tsx`: "Puna ime" with what the Miku has earned at 12 € per approved visit, what waits for a decision, visits done, the approval rate and the stars; the next visit to go to; and three lists: new, active, done, each done visit with its pay state; the logic in `src/lib/puna.ts`), the Miku's work page on the Puna tab (`(app)/puna.tsx`, all numbers from `permbledhjaEPunes()` in `src/lib/puna.ts`: the trust level (Miku i ri, i besuar, i shkëlqyer by approved visits and stars), earnings per month, visits on time and time on site, the star breakdown and comments, tips on what to improve, disputes with the client's reason, and every report with its pay), the client's rating of the Miku after approving (`supabase/vleresimi.sql`, `src/lib/vleresimi.ts`: 1–5 stars and an optional comment, given once through `vlereso_mikun()`; the Miku reads their own ratings without who wrote them, and sees the average on Profili), visit details (`/vizita/[id]`), evidence capture (`/deshmia/[id]`: GPS, camera-only photos, voice note), the client's approve/dispute decision, Oda, and the Admin panel (`(app)/admini.tsx`: a dashboard with key figures and a 14-day chart, disputed cases closed with a decision and a note, Miku verification, and the testers' feedback on `/testimet` from `supabase/testimet.sql`: each tester only a code U1, U2, …, the text kept as sent, followed with a state and a team note, never deleted), and trust (`supabase/besimi.sql`): only a verified Miku sees and accepts open requests, every request carries the client's written consent and the terms version, the terms screen `/kushtet` and the privacy notice `/privatesia` (from `src/lib/kushtet.ts`: 15 € per visit, 12 € to the Miku and a 20% commission of 3 € to Urëza; 48 hours to object; data kept 90 days), the Miku's work profile on Profili (company with business number, individual, student or craftsman; the contract names the legal status: Individ, Biznes individual or Shoqëri tregtare), and a three-party contract per visit (Urëza as F&T Hyseni, the Miku, the client) that follows the lawyer's draft of 27 Nov 2026 (`/kontrata/[id]`: a form with the access option and a typed signature that generates the contract as an A4 PDF with `expo-print`, with its number `Ref.: 0001/2026` and a SHA-256 hash from `expo-crypto`, shared with `expo-sharing`; template in `src/lib/kontrataPdf.ts`, the 20 articles in `src/lib/kontrata.ts`: damage by ordinary negligence follows the Law on Obligational Relationships, intent and gross negligence cannot be excluded). The Miku must accept it before accepting a visit. The lawyer's three-party rules live in `supabase/kontrata.sql`: the contract number, the visited person's own consent on a visit to a parent (the Miku records yes or no on `/deshmia/[id]`; photos and voice only after yes, a refusal sends GPS and the report only), the 48 hours to object (counted from the server's send time), and the admin's outcomes (approve, repeat free, full or partial refund, another solution). Payment in the app is not built: it needs an authorized payment provider, so in the prototype the money moves outside the app. The 90-day deletion is done by the team, not automatically yet. The draft is preliminary: the lawyer still has to confirm the entity's data, the payment model and the liability. Decisions of 28 Nov 2026 for the prototype, until the project is really sold (then decided with the lawyer): Urëza stays written as "F&T Hyseni (Flutura Hyseni dhe Tringa Hyseni)"; the parties' country of residence, address and personal number are asked on Profili ("Të dhënat për kontratë") but optional, and the contract shows them only to the other party of the visit; electronic acceptance is the account, the server time, the contract number and the SHA-256 hash (a qualified digital signature can come later); the visited person's consent is recorded by the Miku in the app, with the server's time and the GPS of the visit. The report in the client's language (`supabase/raportet.sql`, `src/lib/raporti.ts`): before sending, the Miku fills a checklist on `/deshmia/[id]` (each point fine / problem / not checked, a comment, a conclusion); the visit screen writes it in Shqip, Deutsch or English from fixed texts (the client's language from Profili, with a switch), and the Miku's comments stay in Albanian, labelled so. AI help (`supabase/ai.sql`, Edge Functions in `supabase/functions/` with their own README, hooks in `src/lib/ai.ts`, a plain first look in `src/components/NdihmaAI.tsx`): only on a tap, Claude (`claude-opus-5-5`, effort low, JSON schema output) writes a 3-sentence summary and translates the Miku's comments into the reader's language (`raporti-ai`, labelled as AI, the originals stay), turns the client's request into 1–5 Albanian points for the Miku plus what is outside a non-medical visit (`lista-ai`), and gives advice on property photos before sending (`fotot-ai`, never a block, never photos from a visit to the parents). The Anthropic key lives only in Supabase secrets. Every call reserves its highest cost against a daily limit of 4 € for the whole app (2 € Flutura + 2 € Tringa, changed only in SQL: `ai_cilesimet`), with at most 30 calls per account per day; answers are saved, so reading them again is free. AI never gives a medical opinion and never decides a dispute. The switch `ai_cilesimet.aktiv` (read by the app through `ai_eshte_aktive()`) stays off until the demo day; while it is off every AI part is hidden, and `EXPO_PUBLIC_AI_SHEMBUJ=1` in a developer's own `.env` shows fixed sample answers marked "Shembull · AI ende e fikur" (no server, no cost). The key, the deploy and switching on are done on the demo day (checklist in `supabase/functions/README.md`). The owner's own photo of a property (issue #7, step 2: `supabase/fotoja.sql`, `zgjidhFotonEPrones()` in `src/lib/kapja.ts`, `vendosFotonEPrones()` in `src/lib/dhenat.tsx`, the sheet `src/components/FotoEPronesFleta.tsx` opened from "Shto foto" on each card in Pronat): camera or gallery (the gallery is allowed here, never for the Miku's evidence), made at most 1280 px and saved again as JPEG before upload so the phone's GPS inside the file is left out; it is seen by the same people as the exact position (`mund_ta_shohe_vendin()`), and `FotoEPrones` shows it first, with the stock photos as fallback. Not built yet: the admin's map. The course task list (`index.tsx`, `/artikull/[id]`) stays as the history of the weekly tasks.
- **Docs:** README.md, HARTA.md (product map, 5 screens), EKIPI.md, BISEDAT.md, TESTIMET.md (tests with real users, U1, U2, …), PITCH.md.

### Data (Supabase)

- Backend is Supabase. The client lives in `src/lib/supabase.ts`; it reads `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` from `.env`.
- `.env` is never committed (see `.gitignore`); `.env.example` shows the variable names. Never put a `service_role` key in the app.
- Row Level Security is always on. The `tasks` table started as an `anon` demo (`supabase/tasks.sql`, `tasks_insert.sql`, `tasks_update.sql`); since J6 (`supabase/j6-hyrja-rls.sql`) each signed-in user sees only their own rows.
- The Urëza tables have per-user and per-role policies. Run the SQL files in this order: `pronat.sql`, `vizitat.sql`, `roli.sql`, `profili.sql`, `harta.sql`, `deshmia.sql` (also creates the private `deshmite` storage bucket), `raporti.sql`, `admini.sql`, `besimi.sql` (replaces two policies of `roli.sql`, so run it again after `roli.sql`), `raportet.sql` (replaces the send policy of `deshmia.sql`, so run it again after `deshmia.sql`), `kontrata.sql` (always last: it replaces policies and functions of `deshmia.sql`, `raporti.sql`, `admini.sql`, `besimi.sql` and `raportet.sql`, so run it again after any of them). `testimet.sql` (the testers' feedback, admin only) can run any time after `roli.sql`. `vleresimi.sql` (the client's rating of the Miku) can run any time after `raporti.sql`. `ai.sql` (the AI budget, usage log and saved AI answers) can run any time after `raportet.sql`. `fotoja.sql` (the owner's photo of a property: table `pronat_foto` and the private bucket `pronat`) can run any time after `harta.sql`. Every file is safe to run again.
- An admin reads only disputed visits (and their property, position and evidence); the dashboard is numbers only, from `treguesit_e_panelit()`. Admin writes go through `shqyrto_rastin()` and `verifiko_mikun()`, never direct updates; the Miku records the visited person's consent only through `shenoj_pelqimin()`. Until a file is run, the app falls back to demo data on the phone and says so.
- The Admin role is given by hand in SQL (see the end of `supabase/roli.sql`), never from the app.
- `supabase/functions/` is Deno code (Edge Functions), kept out of the app's `tsc` and lint. The AI tables are written only by those functions (service role); the app only reads them. Never put the Anthropic key in the app or `.env`.

### Working rules

- Commit after every step that works, and read the diff before committing.
- Test on the phone (Expo Go, SDK 58), not only in code.
- Declare AI use in commit messages: `-- AI: po — what it helped with`.
