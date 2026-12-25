# URËZA — User Tests

**Course:** Mobile Application Development  
**Project:** Urëza  
**Team:** Flutura Hyseni & Tringa Hyseni  
**Route:** 3 — Startup

## Purpose

After the interviews ([BISEDAT.md](BISEDAT.md)), we give the working prototype to real people and record what they did, what they told us and what we saw ourselves. Each test stays here as a record, so later changes can be traced back to it.

For privacy, testers are identified only as **U1, U2, …** (user 1, user 2). Their written feedback is kept as they sent it, with their name removed.

The same records live in the app for the admin: Paneli → "Feedback-u i testuesve" (`/testimet`, from `supabase/testimet.sql`). There each feedback has a state (e re, në punë, e zgjidhur) and a team note; the text itself cannot be changed or deleted. U1 is already in that file.

---

## Test 1 — 2026-11-28 to 2026-11-29 — U1

**Role in the test:** Klient (a diaspora family member abroad)  
**Who:** a colleague of the team, not a lawyer and not a team member  
**Device:** iPhone 13, Expo Go (SDK 58), through an Expo tunnel from our laptop  
**The other roles:** a team member as the Miku (a new, verified Miku account) and Flutura as Admin

### What U1 did

The full Klient flow from the test instructions:

1. Signed up as Klient with their own email.
2. Profili: report language Deutsch; country of residence filled in (synthetic).
3. Added a property with a general name.
4. Requested a **parent visit** (Vizitë te prindërit) for Friday, 4 December 2026, and accepted the terms.
5. Followed the status (Kërkuar → Pranuar → Vizita → Raporti).
6. Opened the contract and generated it as a PDF, with a typed signature.
7. Read the report in German, Albanian and English, with GPS, photos and the voice note.
8. Approved the report; the visit is in Oda.

### The contract of this visit

| | |
|---|---|
| Number | Ref.: 0003/2026 |
| Terms version | 2026-11-28 |
| Miku accepted the contract | 29 Nov, 21:03 |
| The visited person's consent (recorded by the Miku) | yes, 29 Nov, 21:03 |
| Client accepted (request) | 29 Nov, 21:00 |
| Client generated and signed the PDF | 29 Nov, 21:23 |
| Contract hash (SHA-256, in the PDF) | `D80AC66CB0EA5419825A98C8EE49F74570DCD382FC7C5E18659F518E7BBE5D2E` |
| Urëza's signature (Flutura, for F&T Hyseni) | added to the PDF on 29 Nov, 22:02 |
| SHA-256 of the countersigned PDF file | `739125ae1aaa6f57582cb0fd356fe87bd1be6517a47f5d20d015c6ca807a9be9` |

The countersigned PDF is kept locally in `docs/kontrata-0003-2026-nenshkruar.pdf`. It is **not in Git**, because it holds the real first names of the parties.

### What U1 told us (summary)

- No technical error and no step where U1 got stuck.
- Sign-up and sign-in with email: clear, nothing unnecessary asked.
- Switching the report language (German / Albanian / English) worked as expected.
- Adding a property and requesting a parent visit: intuitive.
- The contract PDF: readable and clear; the parties, the price and the articles are well presented.
- The report: GPS, photos and voice appeared as expected.
- U1 found the app ready for real users, the value for a diaspora family clear, and the trust elements (contract, evidence, dispute) present and working. U1 would recommend it.

### What we saw ourselves

1. **Getting in was the hard part, not the app.** Before U1 could open the app:
   - the web link in Safari failed (the web build does not run `expo-sqlite`);
   - Expo Go must be signed in to the same Expo account as our laptop, so we made a shared test account;
   - the tunnel link changed every time we restarted it.

   None of this reaches a real user once the app is installed as a build (TestFlight or a development build), but it cost the most time in this test.
2. **The dispute path was not really tested.** U1 writes that the dispute within 48 hours went without trouble, but at the end the only visit is *Miratuar*, and Oda shows *Kundërshtuar 0*. An admin decision keeps a disputed visit as *Kundërshtuar*, so the report was approved, not disputed, and the admin review (the 5 outcomes) was not used. **To do:** ask U1 whether they opened the dispute and then chose to approve; test the dispute and the admin decision again.
3. **The visit was done before its date.** The request was for Friday, 4 December, and the Miku documented it and the client approved it on Sunday, 29 November. The app does not stop a Miku from doing a visit early. **To decide:** allow it (earlier is often better for the client) or ask the client first.
4. **Urëza does not sign in the app.** In the PDF the client signs with a typed name, the Miku accepts with the account, and the Urëza card had only "confirmed by the platform". Flutura added Urëza's signature to the file by hand afterwards. **To decide with the lawyer:** whether the platform's confirmation is enough, or whether Urëza (the admin) should countersign in the app.

### Limits of this test

- One tester, who knows the team: the feedback is likely kinder than a stranger's.
- U1 tested in one evening, with one visit, on iPhone only (no Android).
- It shows that the flow works end to end. It does not show demand or willingness to pay 15 €.

### Original feedback (Albanian, as sent, name removed)

> Përshëndetje Flutura,
>
> Faleminderit për mundësinë për të testuar Urëzën. Më poshtë po e përmbledh eksperiencën time në rolin e Klientit.
>
> **Përmbledhje e përgjithshme**  
> E kalova të gjithë rrjedhën e përcaktuar: regjistrimi si Klient, konfigurimi i profilit (përfshirë gjuhën e raportit), shtimi i pronës, kërkesa për vizitë, ndjekja e statusit, shqyrtimi i kontratës në PDF, përpunimi i raportit (GPS, foto, zë), procesi i kundërshtimit, dhe historiku në Odë. Nuk hasa asnjë gabim teknik apo bllokim në asnjërë nga hapat.
>
> **Vlerësime sipas funksionalitetit**
> - Regjistrimi dhe hyrja me email: proces i qartë dhe pa kërkesa të panevojshme.
> - Ndërrimi i gjuhës së raportit (gjermanisht / shqip / anglisht): funksionoi saktësisht siç pritej.
> - Krijimi i pronës dhe kërkesa për vizitë (lloji "Vizitë te prindërit"): rrjedhë intuitive, pa konfuzion në hapat.
> - Kontrata në format PDF: lexueshme dhe e qartë, me palët, çmimin dhe nenet të paraqitura mirë.
> - Raporti i vizitës: dëshmitë (GPS, foto, incizim zëri) u shfaqën saktësisht siç pritej.
> - Procesi i kundërshtimit brenda afatit 48-orësh: u krye pa vështirësi.
>
> **Përshtypje përfundimtare**  
> Aplikacioni lën një përshtypje solide dhe të gatshme për përdorues realë: rrjedha e përdoruesit është logjike, ndikimi për një familje në diasporë është i qartë, dhe elementet kyce të besueshmërisë (kontrata, dëshmitë, mundësia e kundërshtimit) janë të pranishme dhe funksionale. Do ta rekomandoja pa hezitim.
>
> **Të dhëna të testimit**  
> Pajisja: iPhone 13
>
> Jam në dispozicion për çdo pyetje shtesë ose për të dërguar screenshot-e nga ndonjë ekran specifik nëse nevojitet.
>
> Më respekt,  
> U1

---

## Test 2 — closed test, from 2026-12-11 — U2 to U21

**Goal (from the professor's plan):** a closed test with at least 12 testers by 16 December, then a beta with one real paid visit by 23 December.  
**Status on 16 December (from the admin panel, Njerëzit):** **17 real clients** signed up between 11 and 15 December and are active. Together they added **18 properties** and made **18 visit requests**. **15 visits were approved** by the client, **3 are still open** and **0 were disputed**. One client already came back for a second visit. The panel also counts 5 Miku accounts. (The panel shows 20 client accounts in all: these 17, U1 from Test 1, Flutura's own test account, and one account that never made a request.)

### How the testers get the app

Unlike Test 1, no laptop or tunnel is needed any more:

- **Samsung / Android:** an installable APK (EAS Build, `preview` profile), sent as a link and a QR code. It takes new versions by itself from the EAS Update channel `testuesit`.
- **iPhone:** Expo Go, opening the same update channel by QR code. Each iPhone tester is first invited to the Expo organization **Urëza** as *Viewer*, then signs in to Expo Go with that account.

### Who is testing

The numbers are each client's own, as the admin panel shows them on 16 December.

| Code | Role | Device | Properties | Requests | Approved | State |
|---|---|---|---|---|---|---|
| U2 | Miku, and brings the first clients | Samsung | – | – | – | documented a visit; reported the voice problem (below) |
| U3 | Klient | Samsung | 1 | 1 | 1 | done |
| U4 | Klient | iPhone | 1 | 1 | 0 | visit open |
| U5 | Klient | iPhone | 1 | 1 | 1 | done |
| U6 | Klient | Samsung | 1 | 1 | 1 | done |
| U7 | Klient | iPhone | 1 | 1 | 0 | visit open |
| U8 | Klient, and looks at the whole project | iPhone | 1 | 1 | 0 | visit open |
| U9 | Klient | iPhone | 1 | 1 | 1 | done |
| U10 | Klient | iPhone | 1 | 1 | 1 | done |
| U11 | Klient | iPhone | 1 | 1 | 1 | done |
| U12 | Klient | Samsung | 1 | 1 | 1 | done |
| U13 | Klient | Samsung | 1 | 1 | 1 | done |
| U14 | Klient | Samsung | 2 | 1 | 1 | done |
| U15 | Klient | iPhone | 1 | 1 | 1 | done |
| U16 | Klient | Samsung | 1 | 1 | 1 | done |
| U17 | Klient | iPhone | 1 | 1 | 1 | done |
| U18 | Klient | Samsung | 1 | 1 | 1 | done |
| U19 | Klient, came back for a second visit | iPhone | 1 | 2 | 2 | done |
| U20 | Miku, 3 visits asked by her family abroad | iPhone | – | – | – | in the app as Miku |
| U21 | Miku, the visit asked by her mother | iPhone | – | – | – | in the app as Miku |

In total: 17 clients (10 on iPhone, 7 on Samsung) and 3 of the 5 Miku accounts. One more invited client has not opened the app yet.

### What we saw ourselves (so far)

1. **iPhone testers got "403" in Expo Go.** On a real iPhone, Expo Go opens a project only for a signed-in Expo account that is a member of the project's owner; the iOS simulator opened it even signed out, so it was not a valid check. **Fixed on 12 Dec:** the project moved to the Expo organization *Urëza*, and each iPhone tester is invited there as *Viewer* (U4 confirmed it opens).
2. **An invitation goes to whichever account is signed in** when the link is opened, not to the address it was sent to. Three of our own invitations were lost this way. In the instructions we now say: create the Expo account with the same email, then accept.
3. **Wrong addresses are common.** Five of the addresses we first got were wrong (a missing or extra letter, a missing number, "gamil.com"). We cancelled those invitations and sent new ones.
4. **U2 could not send a report without a voice note.** The voice note became optional on 11 Dec in the app and in `supabase/deshmia.sql`, but:
   - U2 had an older APK, from before that change and without the update channel, so it never received it (the screen still said *"Duhen GPS, të paktën një foto, shënimi zanor dhe raporti"*);
   - the new rule had not yet been run in Supabase, so the server would have refused the report anyway.

   **Fixed on 12 Dec without a new build:** we ran the new `deshmia_e_plote()` in Supabase (check: `zeri_opsional`) and sent U2 the latest APK, which takes updates by itself. **Lesson:** after changing a rule in a `.sql` file, run it in Supabase the same day; and every tester must have the APK with the update channel.
5. **The microphone permission was refused on U2's phone** ("Urëza nuk e ka lejen për mikrofonin"). With the voice note optional this no longer blocks a visit; the real cause was found on 21 December (#31): the build itself left the microphone permission out (`expo-image-picker` with `microphonePermission: false`), so no setting on the phone could turn it on. It is fixed in the code and reaches the testers with the next APK.

### The three worst findings, and their fixes

What stopped a tester completely, and the commit that fixed it.

| # | What happened | Who | Fix |
|---|---|---|---|
| 1 | The report could not be sent without a voice note, so a finished visit stayed stuck | U2, Samsung | [`554c73a`](https://github.com/fh-umib/ureza-mobile/commit/554c73a): GPS and one photo are enough, in the app and in the server's rule |
| 2 | The microphone never worked in the installed app: the build itself left its permission out | U2, Samsung | [`af0ba4b`](https://github.com/fh-umib/ureza-mobile/commit/af0ba4b): the permission is back; [`3a432d0`](https://github.com/fh-umib/ureza-mobile/commit/3a432d0): a button opens the phone's settings when it was refused |
| 3 | iPhone testers could not open the app at all ("403" in Expo Go) | iPhone testers; U4 confirmed the fix | [`1eb0b41`](https://github.com/fh-umib/ureza-mobile/commit/1eb0b41): the project moved to an Expo organization where testers are invited |

Fixes 1 and 3 already reached the testers. Fix 2 is in the code and in the newest APK, but most Samsung testers still have the older one (U2 installed the new one on 25 December, see Test 3).

### Limits of this test (so far)

- Most testers know the team or each other, and several clients are the family of a Miku who visits them: the feedback is likely kinder than a stranger's, and it does not yet show demand from people who do not know us.
- The 10 iPhone clients use Expo Go, which is not how a real user would install Urëza.
- No visit was disputed by 16 December. The dispute path was tried on 25 December, in Test 3.
- Of the first 12 clients only one pays (10 €, the first visit); the other test visits are free. Two clients say they would pay 15 € (see Feedback below), but nobody has paid that price yet.

### Feedback

**Would they pay 15 €? (25 December).** U2 sent our question to two clients who had tried Urëza: "A do të paguanit 15 € për një vizitë të tillë te shtëpia juaj në Kosovë? Pse po, ose pse jo?" We told them that a "no" helps too and that the answer may be shown without their name. Their answers, as sent:

> Po patjeter qe do te ishte pergjigjja “PO” pasi qe e provova ishte nje ide teper ndihmuese. Mua personalisht me ka pelqyer pa mas . Ide e qelluar!

> Nese familiart skishin pas kohë apo mundësi, gjithqysh PO. Aplikacioni është shumë ide e mirë(shpejt, foto të bashkangjitur e gjithat të përshkruar) dhe qmimet jon super.

**What this shows:** both answers we received say yes. The second gives the condition: when the family in Kosovo has no time or no possibility. **What it does not show:** a payment. They were asked by the Miku, whom they know, so a stranger could answer differently.

The other answers are added here, as sent and with the name removed, when each tester writes back (where they got stuck, what they liked and would change, the phone model).

---

## Robustness check — 2026-12-23

**Goal (the professor's third criterion):** without internet, with refused permissions and with empty or wrong fields, the app says what happened and does not crash.  
**How:** our own check, not a real user. An Android 15 emulator, a release build of the app, a test copy of the database and fictional data only.

| Tried | What the app did |
|---|---|
| Sign in with a wrong email or password | Says that the email or password is wrong |
| Sign in without internet | "Nuk ka lidhje me internetin." |
| Open the app without internet, already signed in | Says it could not reach the server, with the button "Provo përsëri" |
| Send a visit request with empty fields | The button stays off and the missing part is named |
| Send a request without internet | Says it was not sent, saves nothing and keeps everything that was written |
| Refuse GPS, camera and microphone | Each one is explained; the visit cannot be sent without GPS and a photo |
| Take the GPS without internet | Nothing is saved silently: a message, then the next try works |
| Send a photo when the connection is gone, or drops halfway | Nothing is saved silently: a message; with the connection back, a new photo is sent |
| Sign in with empty fields, or with a wrong email and no password | "Shkruaj email-in dhe fjalëkalimin." |
| Add a property with empty fields | Asks for the name and the place (at least 2 letters) |
| Dispute a report without a reason | Asks for at least 10 characters |
| The admin closes a dispute with nothing chosen, then without internet | Asks for a decision; then says it was not sent, and the next try works |

**Crashes: 0.** The whole dispute path worked, from the client's reason to the admin's decision, seen by the client. Two days later it was tried on two real phones: see Test 3.

What we found and what happened with it:

- **Technical errors of the server appeared in English** (for example "duplicate key value violates unique constraint"). Fixed: people now read a clear sentence in Albanian, German or English.
- **After the admin's decision, the home screen still said that the admin is reviewing the case.** Fixed: it now shows the decision.
- **Without internet, a signed-in user sees the title "Kush je ti?"** above the message about the connection. Fixed ([#40](https://github.com/fh-umib/ureza-mobile/pull/40)): the title now says that there is no connection.
- **GPS and camera have no button to the phone's settings after a refusal**; the microphone has one. Fixed ([#40](https://github.com/fh-umib/ureza-mobile/pull/40)): after the second refusal both have it, and we checked that allowing it there works.
- **After the connection came back, the lists needed a second "Provo përsëri".** Fixed: one tap loads everything.
- **When a photo could not be sent without internet, the message did not mention the connection.** Fixed: it now says to check the internet.
- **On Android the "Shto" tile for a new photo was cut at the bottom.** Fixed ([#42](https://github.com/fh-umib/ureza-mobile/pull/42)): checked on 24 December in the same emulator with no photo, one photo and three photos.
- **On the iPhone the selected house stood to the right of its circle on the map.** Fixed: checked in the iPhone simulator.

Not covered here: iPhone, a real phone, and a slow connection.

---

## Test 3 — 2026-12-25 — the dispute, on two real phones

**Goal:** try the one path no real tester had used yet: the client disputes a report, the admin decides, and both sides see the decision.  
**Who:** a real tester as the Miku, on an Android phone with the installed app. Flutura as the client and then as the admin, on an iPhone with Expo Go.  
**Data:** a property made for the test ("Shtepia e testit") and an arranged dispute.

| Time | What happened | Seen on the phone |
|---|---|---|
| 17:27 | The Miku accepted the request | The client got the notification "Një Miku e pranoi" |
| 17:35 | The Miku sent the report with a live photo | The client got "Raporti është gati", with the 48 hours to decide |
| 17:37 | The client disputed it: "Oborri nuk po shihet ne foto" | The Miku got "Raporti u kundërshtua" in the same minute |
| 17:38 | The admin opened Paneli | The case was first on the screen, under "Presin vendimin tënd" |
| 17:38 | The admin closed it: "Vizita përsëritet falas", with a note | From 17:39 the Miku read the client's reason, the decision and the note, on the visit and on Puna |
| 17:41 | The client opened the visit | The client read that the admin had reviewed the case |

**Result:** the whole path worked, from the acceptance to the decision, in under 15 minutes. All three notifications arrived.

What we found:

- **After the decision, the card of the chat still said "Pyet ose shto diçka",** although the chat closes with the case. Fixed: the card now says that the chat is closed and can only be read.
- **The Miku's pay after the decision was not clear in two places.** On Puna the label "Sipas vendimit të adminit" was cut off, and the visit still said "Pas miratimit". Fixed: the label can take two lines, and the visit names the admin's decision.
- **The decision itself sends no notification.** The client and the Miku see it when they open the app. Noted, not changed.

**Limits:** the dispute was arranged, and a team member was the client. It shows that the path works, not how an unhappy client would feel about the decision. The visit was done one day before its date.

**The same evening, a second visit with the final APK** (build `6b83e27b`), the same Miku and the same client:

| Time | What happened | Seen on the phone |
|---|---|---|
| 18:00 | The Miku sent the report and wrote in the chat | The client got both notifications, "Raporti është gati" and "Mesazh i ri nga Miku" |
| 18:01 | The client opened Ballina, read the message and answered | The new message was counted on Ballina and on the Biseda tab |
| 18:02 | The client approved the report and gave 5 stars with a comment | "Raporti u miratua", and the rating saved with its time |

The Miku reported no problem. Not confirmed separately: what the app said without internet.

**The published version on a real phone:** later that evening U2 installed the APK of the release [v1.0.0-beta.1](https://github.com/fh-umib/ureza-mobile/releases/tag/v1.0.0-beta.1) over the old version on a **Samsung Galaxy A55**. U2 wrote that the installation succeeded, that the app opened normally and that there was no problem while using it.

**The admin panel on 25 December:** 25 visits in total, 6 in progress, 18 of 19 reports approved, 21 client accounts and 5 verified Mikus. These numbers include our own test accounts.

---

## AI Usage Declaration

-- AI: po — Claude helped organize U1's feedback into this record, compared it with the app's state in U1's screenshots, and added Urëza's signature to the contract PDF at Flutura's request.

-- AI: po — for Test 2, Claude invited the iPhone testers in the Expo organization at Flutura's request, found why U2 could not send without a voice note (old APK and the rule not yet run in Supabase), and wrote this record from what we saw; the numbers per client come from the admin panel's screenshots of 16 December.

-- Team contribution: we ran the test (Miku and Admin), U1 wrote the feedback, and we decided what to keep. AI did not invent tester statements.

-- AI: po — Claude ran the robustness check of 23 December on an emulator, fixed two of the findings and wrote the table of the three worst findings from this diary.
