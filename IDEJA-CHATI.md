# Ideja: chat-i mes klientit dhe Mikut

> Vetëm ideja. Nuk ka kod këtu: e ndërton Flutura në këtë PR. Issue: #34.

## Problemi

Sot klienti dhe Miku nuk kanë si të flasin në aplikacion.

- Miku është te prona dhe nuk e gjen çelësin, ose sheh diçka që nuk e pret, dhe s'ka kë të pyesë.
- Klienti kujtohet për diçka pasi Miku e ka pranuar kërkesën dhe s'ka ku ta shkruajë.

## Ideja

Një chat për **çdo vizitë**, vetëm mes klientit dhe Mikut të asaj vizite.

- **Kur hapet:** kur Miku e pranon detyrën.
- **Kur mbyllet:** pak pas vendimit për raportin (p.sh. 48 orë pas miratimit), ose kur admini e mbyll rastin. Pas kësaj mbetet vetëm për lexim.
- **Ku shihet:** te faqja e vizitës, me një shenjë të vogël kur ka mesazhe të palexuara.
- **Çka dërgohet:** vetëm tekst i shkurtër. Pa foto, sepse dëshmitë e vizitës mbeten vetëm nga kamera, te dëshmia.

## Rregullat që duhen ruajtur

- **Kush e lexon:**
  - vetëm klienti dhe Miku i asaj vizite;
  - admini vetëm kur raporti kundërshtohet, sepse mund t'i duhet për vendimin.
- **Pa ndryshime:** mesazhet nuk ndryshohen dhe nuk fshihen nga aplikacioni.
- **Pa sekrete:** paralajmërim kur dikush shkruan diçka që duket si kod dere, fjalëkalim ose numër telefoni, njësoj si te udhëzimet e pronës.
- **Ruajtja:** pas 90 ditëve fshihet me të dhënat e tjera, siç thotë privatësia. Teksti i privatësisë duhet ta përmendë chat-in (pyetje për avokaten).
- **Gjuha:**
  - ekrani në shqip, gjermanisht dhe anglisht;
  - mesazhet mbeten siç janë shkruar;
  - përkthimi me AI mund të vijë më vonë, vetëm me prekje.
- **Njoftimi:** njoftim në telefon për mesazh të ri, me sistemin e njoftimeve (PR #35).

## Kur është gati

- [ ] Klienti dhe Miku e shohin chat-in vetëm pasi Miku e pranon vizitën.
- [ ] Askush tjetër nuk e lexon. Admini e lexon vetëm te rastet e kundërshtuara.
- [ ] Mesazhi vjen menjëherë dhe me njoftim në telefon.
- [ ] Pas mbylljes chat-i mbetet vetëm për lexim.
- [ ] Shqip, Deutsch dhe English.
- [ ] Testuar në telefon me testuesit (iPhone dhe Samsung).

---

AI: po. Claude e shkroi idenë sipas kërkesës së Tringës.
