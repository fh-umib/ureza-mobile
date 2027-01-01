
# URËZA
### Connecting Kosovo's Diaspora with Home

**University:** University "Isa Boletini" Mitrovica  
**Course:** Mobile Application Development  
**Academic Year:** 2026/2027  
**Team:** Flutura Hyseni & Tringa Hyseni  
**Project Route:** 3 — Startup  
**Status:** Working prototype in a closed test with real users (December 2026); not yet a public service  
**Watch:** [Urëza in 2 minutes (video, 21 MB)](https://github.com/fh-umib/ureza-mobile/releases/download/v1.0.0-beta.1/ureza-video-2min.mp4), one request from Germany followed to its report; the screens show fictional data  
**Try it:** [Android APK, version 1.0.0 beta 1](https://github.com/fh-umib/ureza-mobile/releases/tag/v1.0.0-beta.1) · [Privacy notice](https://fh-umib.github.io/ureza-mobile/privatesia/) · [Tests with real users](TESTIMET.md)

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

**One job:** Urëza turns a request from the Kosovo diaspora into a documented local visit, supported by GPS, live photos, an optional voice note, and a clear report.

The first target user is **a diaspora homeowner who needs a trusted property inspection in Kosovo**. The same workflow may support non-medical care visits for parents, with appropriate consent and privacy protections.

## 3. User Roles

- **Client:** Creates requests, views evidence and reports, and approves or disputes completed visits.
- **Miku (local visitor):** Accepts a task, completes the visit, and submits evidence.
- **Admin:** Reviews disputed submissions and supports accountability.

The prototype has real accounts (Supabase Auth). Each account chooses Klient or Miku and can switch from the profile to try both sides; Admin is given only in SQL.

## 4. Main Service Flow

1. The client adds a property and requests a visit: an inspection, or a non-medical visit to a parent.
2. A verified Miku accepts the contract and the request.
3. During the visit the Miku records GPS and live camera photos (never the gallery), an optional voice note, and a checklist. GPS and one photo are the minimum.
4. The client receives the report in Albanian, German or English, written from fixed texts; the Miku's own comments stay in Albanian.
5. The client has 48 hours to approve or dispute it. Approved visits stay in **Oda**, the visit history; the admin decides disputed ones.

## 5. Scope

**In the app:**

- Real accounts (email or Google) and three roles, each with its own space
- Property inspections and non-medical parent visits, with the parent's own consent
- GPS, live photos, voice note, report, approval or dispute, admin decision, Oda
- A three-party contract per visit, as a PDF, following a lawyer's preliminary draft
- Prices set by the server: 15 € per visit, 10 € for a client's first visit, 20 € urgent, monthly packages of 28 € and 52 €
- Chat between the client and the Miku of one visit, and push notifications
- The app in Albanian, German and English

**Built, but switched off:** help from real AI (a short summary of the report and the translation of the Miku's comments, a checklist from the client's request, advice on photos). The code is in `supabase/functions/`; it needs a paid API key and has a daily limit.

**Not in the app:** payments (the money moves outside it and the admin records it), the automatic 90-day deletion (the team does it by hand), a public web application, and medical advice of any kind.

[HARTA.md](HARTA.md) keeps the first five-screen plan and what was built from it.

## 6. Current Prototype

*As of December 23, 2026.*

**Stack:** React Native, Expo SDK 58, TypeScript, Expo Router, and Supabase (Auth, Postgres with Row Level Security, Storage).

| Role | Tabs | What they do |
|---|---|---|
| Klient | Ballina, Pronat, Biseda, Harta, Oda, Profili | requests visits, follows them, reads and shares the report, approves or disputes, rates the Miku |
| Miku | Kërkesat, Puna, Biseda, Harta, Profili | accepts requests, records the evidence, sees earnings and ratings |
| Admin | Paneli, Njerëzit, Harta, Profili | verifies Mikus, decides disputes, records payments; sees only disputed visits in full, the rest as numbers |

**Trust and privacy in the prototype:**

- Row Level Security on every table, by owner and by role
- Only a verified Miku sees open requests; the exact position is shown only to those who need it for the visit
- Location is read only on a tap, never in the background
- The [privacy notice and the terms](https://fh-umib.github.io/ureza-mobile/) are public and in the app

### Tested with real users

The closed test had, on December 16, **17 clients, 18 properties and 18 visit requests: 15 visits approved, 3 still open, none disputed**. Testers use an Android APK or Expo Go on iPhone. Most of them know the team, so this shows that the flow works, not that strangers would pay. On December 25 the dispute path was tried on two real phones, with a real tester as the Miku and a team member as the client: it worked to the end. Details and limits: [TESTIMET.md](TESTIMET.md).

**From the course weeks (still in the project):** the synthetic task list with `FlatList` and the reusable `TaskCard`, the dynamic `[id].tsx` details screen with invalid-ID handling, and the form that saves a new task to Supabase, with local sample data when offline.

## 7. Run Locally

Install Node.js and npm, and Expo Go on the phone. In the project directory run:

```bash
npm install
cp .env.example .env
```

Open `.env` and fill in `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` from your own Supabase project. The keys are never committed to Git. In the Supabase SQL Editor, run `supabase/tasks.sql`, `supabase/tasks_insert.sql` and `supabase/tasks_update.sql` to create the demo `tasks` table (synthetic data, Row Level Security enabled), then `supabase/j6-hyrja-rls.sql`. For the Urëza screens, run the other SQL files in the order given in [AGENTS.md](AGENTS.md), section "Data (Supabase)": some of them replace rules of earlier ones, so the order matters. Each file is safe to run again; until a file is run, the app shows demo data and says so. Then start the app:

```bash
npx expo start -c
```

Without a `.env` file the app stops with a message that the variables are missing.

Scan the Expo QR code on the phone. The phone and computer should normally be on the same Wi-Fi network.

### Public pages (privacy notice and terms)

`npm run faqja` builds a home page, the privacy notice, the terms and the two pages that the sign-in emails open (email confirmed, new password) into `faqja/` from the same text the app shows (`src/lib/kushtet.ts`), with no outside fonts or trackers. They are published on the `gh-pages` branch at https://fh-umib.github.io/ureza-mobile/ (the privacy notice at `/privatesia/`), the address Google Play and the Google sign-in screen link to.

### Builds for testers

The newest test APK is in the [GitHub Releases](https://github.com/fh-umib/ureza-mobile/releases), with its SHA-256. Download it on an Android phone, open it and allow the installation. On iPhone, testers use Expo Go by invitation.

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
- [TESTIMET.md](TESTIMET.md) — Tests with real users and what we learned (U1 to U21)
- [HARTA.md](HARTA.md) — Product map, five screens, and MVP boundaries
- [PITCH.md](PITCH.md) — The November pitch and the updated one for the defence
- [PROGRES.md](PROGRES.md) — Progress week by week
- [UDHEZUESI-I-TESTUESVE.md](UDHEZUESI-I-TESTUESVE.md) — The testers' guide (Albanian)
- [IDEJA-CHATI.md](IDEJA-CHATI.md) — Tringa's idea for the chat

## 9. Privacy and Limitations

The application handles locations, live photos, voice notes and visit reports of real testers, so each request carries the client's written consent, and photos or voice at a parent's home need the parent's own yes. Evidence is meant to be kept 90 days. Parent visits are non-medical. GPS and media support a report; they do not guarantee the quality of the work or anyone's safety.

The project documents name testers only as U1, U2, …, and demos use synthetic data.

**Still open before a real launch:** the lawyer has to confirm the entity, the payment model and the liability; payments need an authorized provider; and willingness to pay the full 15 € has not been shown yet.

## 10. AI Usage Declaration

-- AI: po — ChatGPT was used to assist with project planning,
documentation, TypeScript and React Native development, and
technical troubleshooting.

-- AI: po — Claude (Anthropic) was used from November 2026 for
`AGENTS.md`, the Supabase connection, the SQL files and their
security rules, and for a large part of the app's code, texts,
translations, tests and documents, including this update.
Each commit message says what AI helped with.

### Team Contribution

We selected the project idea, provided the product requirements,
conducted the user interviews, reviewed the suggested code,
tested the application on our phones, and made the final decisions.

Flutura works on the data, the logic and the testing; Tringa on the
interface, the design and the three languages, through pull requests
that are reviewed and tested before they are merged.
