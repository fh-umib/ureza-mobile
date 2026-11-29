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

## AI Usage Declaration

-- AI: po — Claude helped organize U1's feedback into this record, compared it with the app's state in U1's screenshots, and added Urëza's signature to the contract PDF at Flutura's request.

-- Team contribution: we ran the test (Miku and Admin), U1 wrote the feedback, and we decided what to keep. AI did not invent tester statements.
