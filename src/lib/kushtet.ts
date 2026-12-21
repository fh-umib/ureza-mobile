import type { IconName } from "@/components/UrezaIcon";

// The terms of a visit (the market card of November 19, step 2: what a visit includes, the price,
// what Urëza is not responsible for, written consent), updated on November 28 after the lawyer's
// draft of the three-party contract. Every request records the version the client agreed to
// (vizitat.kushtet_versioni, supabase/besimi.sql), so change the version whenever the text changes.

export const KUSHTET_VERSIONI = "2026-12-21";
export const CMIMI_EURO = 15;
export const CMIMI_TEKST = `${CMIMI_EURO} €`;

// Urëza's commission (art. 7 of the contract): from 15 €, 3 € to Urëza and 12 € to the Miku.
export const KOMISIONI_PERQIND = 20;
export const PJESA_E_UREZES = (CMIMI_EURO * KOMISIONI_PERQIND) / 100;
export const PJESA_E_MIKUT = CMIMI_EURO - PJESA_E_UREZES;
export const NDARJA_TEKST = `${PJESA_E_MIKUT} € për Mikun, ${PJESA_E_UREZES} € komision i Urëzës`;

// The monthly package (supabase/paketat.sql, decided on December 4): several visits from one
// request, one month long, no automatic renewal. The Miku gets 12 € for every visit, in a package
// too; the discount comes out of Urëza's part. The server sets the same prices, so change both.
export type LlojiIPaketes = "dy" | "kater";

export const PAKETAT: Record<
  LlojiIPaketes,
  { emri: string; shkurt: string; vizita: number; ditetMes: number; cmimiVizites: number; cmimiGjithsej: number }
> = {
  dy: { emri: "2 vizita në muaj", shkurt: "Çdo 2 javë", vizita: 2, ditetMes: 14, cmimiVizites: 14, cmimiGjithsej: 28 },
  kater: { emri: "4 vizita në muaj", shkurt: "Çdo javë", vizita: 4, ditetMes: 7, cmimiVizites: 13, cmimiGjithsej: 52 },
};

// The urgent visit (supabase/paketat.sql, decided on December 4): today or tomorrow, 20 €, of
// which 16 € to the Miku and 4 € to Urëza (the extra 5 € split 80/20 like the price). Never in a
// package.
export const CMIMI_URGJENT = 20;
export const PJESA_E_MIKUT_URGJENT = 16;

// The first visit (decided on 10 Dec 2026): a client's first visit, when it is a single visit and
// not urgent, costs 10 €, of which 6 € to the Miku and 4 € to Urëza; every later one the usual
// price. The server decides which visit is the first (supabase/paketat.sql): the client has no
// other visit. A package or an urgent visit keeps its own price and does not use the offer.
export const CMIMI_I_PARE = 10;
export const PJESA_E_MIKUT_E_PARE = 6;
export const VIZITA_E_PARE_TEKST = `Vizita e parë ${CMIMI_I_PARE} €`;

// The price of one visit: alone, urgent, or in a package. `ePara`: the client has no visit yet.
export function cmimiIVizites(paketa: LlojiIPaketes | null | undefined, urgjente = false, ePara = false): number {
  if (paketa) return PAKETAT[paketa].cmimiVizites;
  if (urgjente) return CMIMI_URGJENT;
  return ePara ? CMIMI_I_PARE : CMIMI_EURO;
}

// The Miku's part of a visit: 12 €, 16 € on an urgent one, 6 € on a client's first visit (10 €).
export function pjesaEMikut(v: { urgjente?: boolean; cmimi?: number }): number {
  if (v.urgjente) return PJESA_E_MIKUT_URGJENT;
  return v.cmimi === CMIMI_I_PARE ? PJESA_E_MIKUT_E_PARE : PJESA_E_MIKUT;
}

// "12 € për Mikun, 2 € për Urëzën" for a price (an urgent or a first visit changes the Miku's part).
export function ndarjaECmimit(cmimi: number): { miku: number; urezes: number; tekst: string } {
  const miku =
    cmimi === CMIMI_URGJENT ? PJESA_E_MIKUT_URGJENT : cmimi === CMIMI_I_PARE ? PJESA_E_MIKUT_E_PARE : PJESA_E_MIKUT;
  const urezes = Math.max(0, cmimi - miku);
  const tekst =
    cmimi === CMIMI_EURO
      ? NDARJA_TEKST
      : cmimi === CMIMI_URGJENT
        ? `${miku} € për Mikun, ${urezes} € komision i Urëzës (vizitë urgjente)`
        : cmimi === CMIMI_I_PARE
          ? `${miku} € për Mikun, ${urezes} € për Urëzën (vizita e parë)`
          : `${miku} € për Mikun, ${urezes} € për Urëzën (zbritja e paketës është nga pjesa e Urëzës)`;
  return { miku, urezes, tekst };
}

// The client objects to a report within this many hours of receiving it (art. 14.2).
export const AFATI_KUNDERSHTIMIT_ORE = 48;
// The data of a visit is kept this many days after it ends, unless there is a dispute (art. 13.6).
export const RUAJTJA_DITE = 90;

// In the prototype the money does not go through the app yet: it needs an authorized payment
// provider (art. 7.2 and 7.9).
export const PAGESA_NE_PROTOTIP =
  "Në prototip pagesa bëhet ende jashtë aplikacionit, deri sa Urëza të lidhet me një ofrues të autorizuar pagesash.";

// The public copy of the privacy notice and the terms (GitHub Pages, built from this file by
// scripts/faqja.mts), for Google Play, Google sign-in and anyone without the app.
export const FAQJA_PUBLIKE = "https://fh-umib.github.io/ureza-mobile/";
export const FAQJA_E_PRIVATESISE = `${FAQJA_PUBLIKE}privatesia/`;
// Where people write about their data (decided on 10 Dec 2026, until Urëza has its own address).
// Empty hides the line.
export const EMAIL_I_KONTAKTIT = "flutura.hyseni@umib.net";

export type SeksioniIKushteve = { ikona: IconName; titulli: string; pikat: string[] };

export const KUSHTET: SeksioniIKushteve[] = [
  {
    ikona: "check",
    titulli: "Çka përfshin një vizitë",
    pikat: [
      "Një Miku i verifikuar nga ekipi i Urëzës shkon te prona në ditën e zgjedhur.",
      "Kontrollon atë që shkruan te udhëzimet: çatinë, ujin, rrymën, dyert dhe dritaret, ose si janë prindërit.",
      "Sjell dëshmi: vendndodhjen GPS te prona dhe foto të drejtpërdrejta nga kamera; një shënim zanor kur ka diçka për të shpjeguar.",
      "Vizita nuk është ekspertizë teknike, vlerësim i strukturës, certifikim i pronës ose shërbim mjekësor.",
    ],
  },
  {
    ikona: "doc",
    titulli: `Çmimi: ${CMIMI_TEKST} për vizitë`,
    pikat: [
      `Nga ${CMIMI_TEKST}: ${NDARJA_TEKST} (${KOMISIONI_PERQIND}%).`,
      `Vizita e parë e çdo klienti, kur është e vetme dhe jo urgjente: ${CMIMI_I_PARE} € (${PJESA_E_MIKUT_E_PARE} € për Mikun, ${CMIMI_I_PARE - PJESA_E_MIKUT_E_PARE} € për Urëzën). Çdo vizitë tjetër kushton ${CMIMI_TEKST}.`,
      "I njëjti çmim për inspektimin e pronës dhe për vizitën te prindërit.",
      `Paketa mujore: ${PAKETAT.dy.emri} për ${PAKETAT.dy.cmimiGjithsej} € (${PAKETAT.dy.cmimiVizites} € vizita), ose ${PAKETAT.kater.emri} për ${PAKETAT.kater.cmimiGjithsej} € (${PAKETAT.kater.cmimiVizites} € vizita). Në paketë Miku merr ${PJESA_E_MIKUT} € për vizitë; zbritja është nga pjesa e Urëzës.`,
      `Vizita urgjente, për sot ose nesër: ${CMIMI_URGJENT} € (${PJESA_E_MIKUT_URGJENT} € për Mikun, ${CMIMI_URGJENT - PJESA_E_MIKUT_URGJENT} € për Urëzën). Mikutë e shohin të parën. Nuk ka garanci që një Miku e pranon në kohë; deri atëherë anulohet falas.`,
      "Në paketë vizitat caktohen vetë nga dita e parë që zgjedh ti (çdo 2 javë ose çdo javë), për një muaj. Çdo vizitë ka kontratën e vet dhe anulohet falas veç e veç derisa ta pranojë një Miku. Paketa nuk rinovohet vetë.",
      "Kërkesa anulohet falas derisa ta pranojë një Miku. Nëse Miku nuk e kryen vizitën pa arsye, nuk paguan.",
      "Miku e merr pjesën e vet pasi të konfirmohet përfundimi i vizitës.",
      PAGESA_NE_PROTOTIP,
    ],
  },
  {
    ikona: "shield",
    titulli: "Kush e bën vizitën dhe kush përgjigjet",
    pikat: [
      "Kontrata e çdo vizite ka tri palë: ti si Klient, Miku që e kryen vizitën dhe Urëza si platformë (F&T Hyseni).",
      "Urëza nuk e bën vetë vizitën: i lidh palët, e verifikon Mikun, i ruan dëshmitë dhe i shqyrton kundërshtimet.",
      "Miku mund të jetë individ, biznes individual ose shoqëri tregtare, dhe punon i pavarur, jo si punonjës i Urëzës.",
      "Vetëm Mikutë e verifikuar nga ekipi i Urëzës i shohin dhe i pranojnë kërkesat. Verifikimi nuk është garanci e plotë për punën e tyre.",
    ],
  },
  {
    ikona: "list",
    titulli: "Raporti dhe kundërshtimi",
    pikat: [
      "Miku e dërgon raportin në aplikacion. Ti e lexon në gjuhën tënde dhe e miraton, ose e kundërshton.",
      `Kundërshtimin e dërgon brenda ${AFATI_KUNDERSHTIMIT_ORE} orëve nga marrja e raportit, me arsyen.`,
      "Admini i Urëzës i shqyrton dëshmitë dhe propozon: miratimin e raportit, përsëritjen e vizitës falas, rimbursim të plotë ose të pjesshëm, ose një zgjidhje tjetër me pajtimin e palëve.",
      "Ky shqyrtim nuk është vendim gjyqësor: ti i ruan të gjitha të drejtat ligjore.",
    ],
  },
  {
    ikona: "warning",
    titulli: "Dëmi dhe përgjegjësia",
    pikat: [
      "Miku përgjigjet për dëmin që shkakton me faj gjatë vizitës. Për pakujdesi të zakonshme vendos ligji (Ligji për Marrëdhëniet e Detyrimeve) sipas rrethanave; për dëm me qëllim ose nga pakujdesia e rëndë, përgjegjësia nuk mund të përjashtohet.",
      "Miku nuk përgjigjet për dëmet që ekzistonin para vizitës, përveç nëse i shkakton ose i përkeqëson.",
      "Urëza përgjigjet për gabimet e veta: platformën, të dhënat dhe pagesat.",
      "Miku nuk bën riparime, nuk merr asgjë nga prona dhe nuk hyn në vende të rrezikshme (p.sh. në çati).",
      "Nuk japim këshilla mjekësore: vizita te prindërit është jo mjekësore. Në rast urgjence thirr 112.",
    ],
  },
  {
    ikona: "key",
    titulli: "Pëlqimi, çelësat dhe kodet",
    pikat: [
      "Para çdo kërkese konfirmon që ke të drejtë ta lejosh hyrjen në pronë, fotografimin dhe shënimin zanor.",
      "Për vizitën te prindërit e njofton prindin paraprakisht. Pëlqimi yt nuk mjafton: Miku e pyet vetë prindin para vizitës, fotove dhe zërit, dhe e shënon në aplikacion.",
      "Nëse prindi nuk pajtohet, Miku ndalet, e respekton vendimin dhe të njofton përmes raportit.",
      "Miku e përdor çelësin ose kodin vetëm për këtë vizitë. Pas vizitës ndërroje kodin e hyrjes.",
      "Te udhëzimet e pronës shkruan kush e ka çelësin dhe kë ta thërrasë Miku në urgjencë. Mos shkruaj aty kode ose fjalëkalime.",
      "Miku nuk paguan dhe nuk riparon. Në urgjencë mund të thërrasë një mjeshtër vetëm nëse e lejon ti te udhëzimet, deri në shumën që cakton; atë e paguan ti, jashtë aplikacionit.",
    ],
  },
  {
    ikona: "pin",
    titulli: "Privatësia",
    pikat: [
      "Vendndodhja e Mikut lexohet vetëm gjatë vizitës, kur mbledh dëshmitë, kurrë në sfond.",
      "Fotot dhe zëri ruhen privatisht: i sheh vetëm ti, Miku i vizitës dhe, kur kundërshton, admini.",
      `Të dhënat e vizitës ruhen deri në ${RUAJTJA_DITE} ditë pas përfundimit, më gjatë vetëm kur ka kundërshtim, kontest ose detyrim ligjor.`,
      "Fotot merren vetëm nga kamera, jo nga galeria, që të jenë nga dita e vizitës.",
      "Më shumë te Njoftimi për privatësi.",
    ],
  },
];

// The privacy notice (art. 13.8 of the contract): who processes which data, why, for how long,
// and the rights of the people concerned. Opened from Kushtet and Profili.
export const PRIVATESIA: SeksioniIKushteve[] = [
  {
    ikona: "shield",
    titulli: "Kush i përpunon të dhënat",
    pikat: [
      "Kontrolluesi i të dhënave është Urëza, e administruar nga F&T Hyseni (Flutura Hyseni dhe Tringa Hyseni).",
      "Miku i përpunon të dhënat e vizitës vetëm për ta kryer atë, sipas udhëzimeve të Urëzës dhe të klientit.",
      "Të dhënat ruhen te Supabase (baza e të dhënave dhe skedarët), në një qendër të dhënash në Irlandë (Bashkimi Evropian), me qasje vetëm për palët e vizitës.",
      "Admini i Urëzës sheh, për pagesat, vetëm numrin e kontratës, datën, llojin dhe gjendjen e vizitës dhe emrat e klientit e të Mikut; kurrë raportin ose fotot. Për kërkesat që presin një Mik sheh vetëm llojin, qytetin dhe datën.",
      "Për të ndjekur punën, admini sheh listën e klientëve dhe të Mikut: emrin, rolin, datën e regjistrimit, numrin e pronave e të vizitave, yjet mesatare të Mikut, ditën e aktivitetit të fundit dhe nëse ke kërkuar fshirjen. Jo vendin e pronës, raportet, fotot, komentet ose të dhënat e kontratës.",
    ],
  },
  {
    ikona: "star",
    titulli: "Ndihma me AI",
    pikat: [
      "Disa pjesë i ndihmon AI-ja Claude e Anthropic (SHBA), vetëm kur shtypet butoni: përmbledhja e raportit dhe përkthimi i komenteve të Mikut, kërkesa jote si listë për Mikun, dhe këshilla për fotot e pronës.",
      "AI-së i dërgohet vetëm teksti i raportit ose i kërkesës, dhe fotot e pronës. Fotot e vizitave te prindërit nuk i dërgohen kurrë. Emri, kontakti dhe GPS-i nuk i dërgohen.",
      "AI-ja nuk vendos asgjë: nuk jep mendim mjekësor, nuk vendos për kundërshtimet dhe nuk e ndalon dërgimin. Çdo tekst i saj shënohet si i AI-së dhe origjinali i Mikut mbetet.",
      "Sipas kushteve komerciale të Anthropic, këto të dhëna nuk përdoren për të trajnuar modelet e saj.",
    ],
  },
  {
    ikona: "list",
    titulli: "Cilat të dhëna",
    pikat: [
      "Emri, roli dhe kontakti i llogarisë; për Mikun edhe lloji i punës dhe, kur ka, numri i biznesit.",
      "Kur hyn me Google: Google na jep emrin, email-in dhe foton e profilit, dhe i ruan Supabase te llogaria. Aplikacioni përdor vetëm emrin dhe email-in. Fjalëkalimi i Google-it nuk vjen kurrë te Urëza.",
      "Opsionale, për kontratën: shteti i vendbanimit, adresa dhe numri personal. I sheh vetëm pala tjetër e vizitës.",
      "Emri i pronës, qyteti dhe, kur e vendos ti, pozicioni në hartë dhe një foto e pronës. Fotoja dhe pozicioni shihen vetëm nga ti, nga Miku që e pranon vizitën dhe nga admini kur ka kundërshtim.",
      "Udhëzimet e pronës, kur i shkruan: kush e ka çelësin, një kontakt për urgjencë (emri dhe telefoni), shuma që lejon për urgjencë dhe shënimet. I shohin të njëjtët njerëz si pozicionin.",
      "Gjatë vizitës: koordinatat GPS, fotot, shënimi zanor dhe raporti.",
      "Biseda e vizitës: mesazhet mes klientit dhe Mikut. I lexojnë vetëm ata të dy, dhe admini vetëm kur raporti kundërshtohet. Fshihen bashkë me të dhënat e vizitës.",
      "Njoftimet, kur i lejon: një kod i telefonit që na lejon t'i dërgojmë. Njoftimi kalon përmes Expo (SHBA) dhe Apple ose Google, dhe thotë vetëm llojin e vizitës dhe datën; kurrë vendin, emrin ose tekstin e mesazhit. Kodi hiqet kur del nga llogaria.",
      "Pëlqimet: i yti me kërkesën, i Mikut me kontratën, dhe i personit që vizitohet.",
      "Pagesat: shuma, mënyra (cash, bankë) dhe data, të shënuara nga Urëza sepse në prototip paratë lëvizin jashtë aplikacionit. Klienti sheh pagesën dhe rimbursimin e vet, Miku pagesën e vet.",
    ],
  },
  {
    ikona: "check",
    titulli: "Pse",
    pikat: [
      "Për ta kryer dhe dokumentuar vizitën (kontrata ndërmjet palëve).",
      "Për fotot dhe zërin në vizitën te prindërit: pëlqimi i veçantë i personit që vizitohet.",
      "Për t'i shqyrtuar kundërshtimet dhe për detyrimet ligjore (p.sh. dokumentet financiare).",
      "Të dhënat nuk publikohen, nuk shiten dhe nuk përdoren për reklama.",
    ],
  },
  {
    ikona: "clock",
    titulli: "Sa kohë",
    pikat: [
      `Të dhënat e vizitës: deri në ${RUAJTJA_DITE} ditë pas përfundimit, përveç kur ka kundërshtim, kontest ose detyrim ligjor për ruajtje më të gjatë.`,
      "Dokumentet financiare: sipas afateve të ligjit.",
      "Në prototip fshirja pas 90 ditëve bëhet nga ekipi, jo ende automatikisht.",
    ],
  },
  {
    ikona: "user",
    titulli: "Të drejtat e tua",
    pikat: [
      "Qasje: te Profili shkarkon profilin, pronat, vizitat dhe mesazhet në një skedar.",
      "Fshirje: te Profili kërkon fshirjen e llogarisë; ekipi i fshin të dhënat, përveç atyre që ligji kërkon të ruhen.",
      "Korrigjim: emrin dhe të dhënat e punës i ndryshon vetë te Profili.",
      "Ta tërheqësh pëlqimin për fotot dhe zërin, për vizitat e ardhshme.",
      "Të ankohesh te Agjencia për Informim dhe Privatësi e Kosovës.",
      "Nëse jeton në Bashkimin Evropian, ke edhe të drejtat e GDPR-së (Rregullorja e BE-së 2016/679): qasje, korrigjim, fshirje, kufizim, transferim të të dhënave dhe kundërshtim. Mund të ankohesh edhe te autoriteti për mbrojtjen e të dhënave në shtetin ku jeton.",
      ...(EMAIL_I_KONTAKTIT
        ? [`Për çdo pyetje ose kërkesë për të dhënat e tua shkruaj në ${EMAIL_I_KONTAKTIT}. Përgjigjemi brenda 30 ditëve.`]
        : []),
    ],
  },
];
