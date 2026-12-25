
# URËZA — Week 4: One-Minute Pitch

**Course:** Mobile Application Development  
**University:** University "Isa Boletini" Mitrovica  
**Team:** Flutura Hyseni & Tringa Hyseni  
**Route:** 3 — Startup  
**Presentation:** November 3, 2026

*Sections 1 to 5 are the pitch of November 3, 2026, kept as it was given. The updated pitch for the defence is in [section 6](#6-updated-pitch-for-the-defence--december-2026).*

## 1. The Five Pitch Elements

### Who

Kosovo diaspora members who own properties or have elderly parents in Kosovo but live abroad.

### Problem

They cannot regularly check their properties, verify completed work, or stay informed about important situations in Kosovo.

### Evidence

We interviewed three diaspora members, and all three described real problems:

- P1 spent three additional days cleaning land after a paid service left the work unfinished.
- P2 experienced inaccurate reports from workers managing his properties.
- P3 learned about a burglary at her house approximately one week after the incident.

These interviews demonstrate problems experienced by our participants, but broader market demand still requires validation.

### One Job

Urëza turns a request from the Kosovo diaspora into a documented local visit, supported by GPS, live photos, voice evidence, and a clear report.

### What We Need

Our initial pilot target is:

- 5 diaspora families with real property inspection needs.
- 3 trustworthy local visitors (Miku).
- Feedback from both sides to evaluate trust, usability, and service reliability.

The pilot is planned; participants have not yet been confirmed.

---

## 2. One-Minute Pitch — Albanian

### Flutura — Part 1

Përshëndetje! Ne jemi Flutura dhe Tringa, dhe projekti ynë quhet Urëza.

Urëza u shërben njerëzve të diasporës që kanë prona ose prindër në Kosovë, por jetojnë jashtë.

Intervistuam tre persona dhe të tre kishin probleme konkrete: njëri humbi tri ditë duke pastruar tokën pas një pune të papërfunduar, tjetri mori raporte të pasakta nga punëtorët, ndërsa një familje mësoi për vjedhjen e shtëpisë rreth një javë më vonë.

### Tringa — Part 2

Urëza bën një punë: e kthen një kërkesë nga larg në një vizitë të dokumentuar me dëshmi.

Klienti krijon kërkesën, Miku e pranon dhe regjistron GPS, foto live dhe zë.

Në versionin e planifikuar, klienti merr një raport në gjuhën e vet, me ndihmën e AI-së, dhe mund ta miratojë ose kundërshtojë.

Aktualisht kemi prototipin me listën dhe detajet e detyrave.

Për pilotin na duhen pesë familje nga diaspora dhe tre vizitorë lokalë të besueshëm.

---

## 3. Prototype Status

### Already Implemented

- Task list using `FlatList`.
- Reusable `TaskCard` (Karta e Detyrës) component.
- Local task status updates using `useState`.
- Dynamic task details with Expo Router.
- Navigation between the task list and details.
- Handling of invalid task IDs.

### Planned MVP

- Client request creation.
- Task acceptance by Miku.
- Property inspections and non-medical parent care visits.
- GPS, live camera photos, voice recordings, and timestamps.
- AI-generated reports in the client's language (simulated initially).
- Client approval or dispute of reports.
- Basic admin dispute review.
- Oda — chronological visit history.

The current prototype uses synthetic data. The remaining features are planned and are not yet functional.

---

## 4. Presentation Preparation

### Rehearsals

- [x] First rehearsal — November 3, 2026, started at 13:10. Duration: 50 seconds.
- [ ] Second rehearsal — Not held; only one rehearsal took place before the presentation.
- [x] Both team members can explain their sections without reading.
- [x] The presentation includes all five required elements.
- [x] The Expo application opens successfully on the phone.
- [x] The task list and dynamic task details work during the demonstration.

**Presentation target:** Approximately one minute.

### Pilot Plan

**Target participants:**
- 5 Kosovo diaspora families.
- 3 trusted local visitors.

**Pilot objective:**

Test whether a documented local property inspection can provide useful and trustworthy information to people managing responsibilities from abroad.

**What we want to learn:**

1. Can clients create and understand an inspection request?
2. Can local visitors understand and complete assigned tasks?
3. Are GPS, live photographs, and voice evidence sufficient for clients to review the visit?
4. Can clients clearly approve or dispute a submitted report?
5. What should be improved before developing a real service?

**Pilot status (November 3):** Planned — not yet started.  
**Update, December 23:** the pilot became the closed test described in section 6 and in [TESTIMET.md](TESTIMET.md).

---

## 5. AI Usage Declaration

-- AI: po — ChatGPT helped structure the five pitch elements, draft the presentation text, improve the wording, and organize the pilot plan.

-- Team contribution: We developed the Urëza idea, conducted three real interviews, provided the participant experiences, defined the target users, selected the pilot size, and reviewed the final project direction.

---

## 6. Updated Pitch for the Defence — December 2026

### What changed since November

| November 3 | December 23 |
|---|---|
| Three interviews | A closed test: 17 clients, 18 visit requests, 15 visits approved, 3 open, none disputed (admin panel, December 16) |
| A task list with sample data | The whole flow with real accounts: request, contract, visit, report, decision |
| AI report "planned" | The report in three languages from fixed texts; the real AI is built but switched off |
| Pilot planned | Android APK and iPhone (Expo Go) in the testers' hands |

### Albanian text (about one minute)

**Flutura**

Përshëndetje! Ne jemi Flutura dhe Tringa, dhe projekti ynë quhet Urëza.

Urëza është për njerëzit e diasporës që kanë shtëpi, tokë ose prindër në Kosovë, por jetojnë jashtë. Në intervistat tona, një familje mësoi për vjedhjen e shtëpisë rreth një javë më vonë.

Urëza bën një punë: e kthen një kërkesë nga larg në një vizitë të dokumentuar.

**Tringa**

Klienti kërkon vizitën. Një Mik i verifikuar shkon në vend dhe dërgon GPS-in dhe fotot e bëra aty për aty. Klienti e lexon raportin në gjuhën e vet dhe e miraton ose e kundërshton.

E provuam me 17 klientë. Nga 18 kërkesa, 15 vizita u miratuan.

**Flutura**

Shumica e testuesve na njohin, prandaj ende nuk e dimë sa njerëz të panjohur do të paguanin 15 euro. Ky është hapi ynë i radhës. Faleminderit!

### What we do not claim

- The report is written from fixed texts, not by AI; the AI help is built but switched off.
- The dispute was tried once on real phones (December 25), but as an arranged test with a team member as the client. iPhone was tested only through Expo Go.
- It cannot be sold yet: the lawyer has to confirm the entity, the payments and the liability first.

-- AI: po — Claude (Anthropic) drafted section 6 from the project's documents and test numbers.
