
# URËZA
### Connecting Kosovo's Diaspora with Home

**University:** University "Isa Boletini" Mitrovica  
**Course:** Mobile Application Development  
**Academic Year:** 2026/2027  
**Team:** Flutura Hyseni & Tringa Hyseni  
**Project Route:** 3 — Startup  
**Status:** Early-stage Expo mobile prototype

## 1. Problem and Evidence

Many Kosovo diaspora members live abroad while owning property or having family responsibilities in Kosovo. They often rely on relatives, neighbors, or workers for updates they cannot verify in person.

### Public Research

- [Haluzík (2025) — Why Brothers in Kosovo Build Identical Houses: The House as an Attempt to Adapt to Contradictions of Globalization](https://doi.org/10.1177/08883254251335981): Discusses houses in Kosovo whose owners may live abroad.
- [Dushi & Berila (2025) — Diaspora's Role in Their Home Country's Economic Development: The Case of Kosovo](https://doi.org/10.3986/AGS.12806): Examines Kosovo diaspora investments and related challenges.

These sources offer background context; they do not establish demand for Urëza.

### Our User Research

We documented three interviews with diaspora members:

- **P1 — Germany:** Waste was dumped on land without the owner's knowledge. A paid cleaning service left work unfinished, and the family spent another three days cleaning.
- **P2 — Germany:** Managing several properties and construction-related activities is costly. Some reports from workers have not reflected the real situation.
- **P3 — Sweden:** A family discovered a house burglary approximately one week after it occurred. Dealing with property damage also consumed vacation time.

**Three out of three participants described a problem with managing responsibilities in Kosovo from abroad.** This is initial qualitative evidence, not a representative market survey.

See [BISEDAT.md](BISEDAT.md) for the anonymized interview summaries.

## 2. Our Solution

**One job:** Urëza turns a request from the Kosovo diaspora into a documented local visit, supported by GPS, live photos, voice evidence, and a clear report.

The first target user is **a diaspora homeowner who needs a trusted property inspection in Kosovo**. The same workflow may support non-medical care visits for parents, with appropriate consent and privacy protections.

## 3. User Roles

- **Client:** Creates requests, views evidence and reports, and approves or disputes completed visits.
- **Miku (local visitor):** Accepts a task, completes the visit, and submits evidence.
- **Admin:** Reviews disputed submissions and supports accountability.

The prototype has real accounts (Supabase Auth). Each account chooses Klient or Miku and can switch from the profile to try both sides; Admin is given only in SQL.

## 4. Main Service Flow

1. The client creates a visit request.
2. Miku accepts the available task.
3. Miku records GPS, live camera photos (not gallery uploads), voice notes, and timestamps during the visit.
4. The client receives a report in their preferred language; AI report generation will be **simulated in the prototype**.
5. The client approves or disputes the report. Approved visits appear in **Oda**, the chronological visit history; disputes can be reviewed by an admin.

## 5. Planned MVP

**Included:**

- Property inspections and optional non-medical parent care visits
- Basic Client and Miku roles, tasks, details, and status tracking
- Task acceptance by Miku
- GPS, live photos, voice, and timestamps
- Simulated AI-generated report in the client's language
- Client approval/dispute and basic admin review
- Oda — chronological visit history

**Excluded for now:**

- Company registration, availability, and service offers
- Advanced business management
- Online payments and subscriptions
- Push notifications and a public web application
- Real backend authentication and real AI service integration
- Advanced admin dashboard
- Medical advice or healthcare services

See [HARTA.md](HARTA.md) for the five-screen flow and scope decisions.

## 6. Current Prototype

**Stack:** React Native, Expo SDK 58, TypeScript, Expo Router, and Supabase.

**Implemented and tested on the phone (November 2026):**

- Welcome screen, role choice ("Kush je ti?") and sign-in / account creation with Supabase Auth, by email or with "Vazhdo me Google" (December 2026)
- A tab space per role: Klient (Ballina, Pronat, Harta, Oda, Profili), Miku (Kërkesat, Harta, Profili), Admin (Paneli, Njerëzit, Harta, Profili)
- Properties with their exact position on a map of Kosovo
- Visit requests: property, inspection or non-medical care visit, day and instructions
- Miku accepts a request, starts the visit and records evidence: GPS, live camera photos (never the gallery) and a voice note, stored in a private Supabase Storage bucket
- The client reads the report and approves or disputes it; Oda shows every visit by month
- Profile: personal data, report language, notification choices, data download and account-deletion request
- Admin panel: a dashboard (cases waiting for a decision, key figures, requests of the last 14 days, visits per step and kind), disputed reports with the evidence and the client's reason, a decision with a note that the client and the Miku read, and Miku verification
- Row Level Security on every table, by owner and by role

**From the course weeks (still in the project):**

- Home screen with synthetic inspection tasks
- Reusable `TaskCard` (Karta e Detyrës) component
- `FlatList` with unique task IDs
- Status changes saved to Supabase (local fallback when offline)
- Dynamic `[id].tsx` task-detail screen that reads the task from Supabase
- List-to-details navigation and invalid-ID handling
- Supabase connection (`src/lib/supabase.ts`): the task list loads from a `tasks` table and falls back to local sample data when offline
- A form that adds a new task from the phone and saves it to Supabase

**Not yet implemented:** payments inside the app (the admin records the payments made outside it on `/pagesat`) and the automatic 90-day deletion.

The current data is synthetic. Urëza is not yet a live service.

## 7. Run Locally

Install Node.js and npm, and Expo Go on the phone. In the project directory run:

```bash
npm install
cp .env.example .env
```

Open `.env` and fill in `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` from your own Supabase project. The keys are never committed to Git. In the Supabase SQL Editor, run `supabase/tasks.sql`, `supabase/tasks_insert.sql` and `supabase/tasks_update.sql` to create the demo `tasks` table (synthetic data, Row Level Security enabled), then `supabase/j6-hyrja-rls.sql`. For the Urëza screens, run in this order: `pronat.sql`, `vizitat.sql`, `roli.sql`, `profili.sql`, `harta.sql`, `deshmia.sql`, `raporti.sql`, `admini.sql` (the full order, with `pagesat.sql`, `pritja.sql`, `njerezit.sql`, `paketat.sql`, `udhezimet.sql` and `niveli.sql`, is in AGENTS.md). Each file is safe to run again; until a file is run, the app shows demo data and says so. Then start the app:

```bash
npx expo start -c
```

Without a `.env` file the app stops with a message that the variables are missing.

Scan the Expo QR code on the phone. The phone and computer should normally be on the same Wi-Fi network.

### Public pages (privacy notice and terms)

`npm run faqja` builds a home page, the privacy notice and the terms into `faqja/` from the same text the app shows (`src/lib/kushtet.ts`), with no outside fonts or trackers. They are published on the `gh-pages` branch at https://fh-umib.github.io/ureza-mobile/ (the privacy notice at `/privatesia/`), the address Google Play and the Google sign-in screen link to.

### Builds for testers

`eas.json` has a `preview` profile that makes an APK testers install directly on Android, and a `production` profile for Google Play. A cloud build does not read `.env`, so the two `EXPO_PUBLIC_SUPABASE_*` values are first saved in the Expo project (the publishable key only, never a `service_role` key):

```bash
npx eas-cli@latest env:set --name EXPO_PUBLIC_SUPABASE_URL --environment preview --environment production --visibility plaintext
npx eas-cli@latest env:set --name EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY --environment preview --environment production --visibility plaintext
npx eas-cli@latest build -p android --profile preview
```

For "Vazhdo me Google", turn on the Google provider in Supabase (Authentication → Sign In / Providers) with a Google Cloud OAuth client, and add `urezamobile://**`, `exp://**` and `exps://**` to Authentication → URL Configuration → Redirect URLs. In Expo Go, test Google with `npx expo start --tunnel`: Supabase refuses a return address with a local IP (`exp://192.168.…`) and sends the browser to the Site URL instead. Through the tunnel (https) Expo Go returns to `exps://….exp.direct`, hence the third entry.

## 8. Documentation

- [IDEAS.md](IDEAS.md) — Three Week 2 app ideas and the selected startup
- [EKIPI.md](EKIPI.md) — Team, startup route, and first target user
- [BISEDAT.md](BISEDAT.md) — Three anonymized interviews
- [TESTIMET.md](TESTIMET.md) — Tests with real users and their feedback (U1, 29 Nov 2026)
- [HARTA.md](HARTA.md) — Product map, five screens, and MVP boundaries
- [PITCH.md](PITCH.md) — One-minute pitch and rehearsal checklist

## 9. Privacy and Limitations

The planned application must handle personal locations, live photos, voice recordings, and visit reports only with appropriate permission and safeguards. Parent care visits are non-medical and require the parent's consent. GPS and media provide supporting evidence, not an absolute guarantee of task quality or personal safety.

The three interviews support the existence of problems for those participants only. Pricing, willingness to pay, visitor verification, and service reliability still require testing.


## 10. AI Usage Declaration

-- AI: po — ChatGPT was used to assist with project planning,
documentation, TypeScript and React Native development, and
technical troubleshooting.

-- AI: po — Claude (Anthropic) was used in November 2026 for
`AGENTS.md`, the Supabase connection and SQL files, the add-task
form, and UI mock-up images; and later in November 2026 for the
sign-in, the role-based screens, the evidence capture, the report
decision and their SQL and RLS policies.

### AI Assistance in Code

AI helped draft, explain, and improve parts of the Expo prototype,
including:

- The home screen and task list in `src/app/index.tsx`.
- The reusable `TaskCard` component and its typed props.
- Sample task data and TypeScript definitions in `src/data/tasks.ts`.
- Dynamic task navigation and details in `src/app/artikull/[id].tsx`.
- Debugging TypeScript errors and Expo navigation issues.
- The Supabase client, SQL files and the add-task form in `src/lib/supabase.ts`, `supabase/*.sql` and `src/app/index.tsx`.

### Team Contribution

We selected the project idea, provided the product requirements,
conducted the user interviews, reviewed the suggested code,
tested the application on our phones, and made the final decisions.

AI-assisted code was reviewed and adapted during development.
The application currently uses synthetic task data.
