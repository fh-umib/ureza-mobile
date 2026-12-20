import { CMIMI_EURO, CMIMI_I_PARE, PAKETAT } from "@/lib/kushtet";
import type { IdESherbimit } from "@/lib/sherbimet";
import type { LlojiVizites, Statusi } from "@/lib/vizitat";

// The app's texts in Albanian, the source language. German (de.ts) and English (en.ts) have the
// same keys, so a missing translation is a type error, not an empty label. A text that depends on
// a number or a name is a function. The language is the one the person chose on Profili.

const DITET = ["e diel", "e hënë", "e martë", "e mërkurë", "e enjte", "e premte", "e shtunë"];
const MUAJT = ["janar", "shkurt", "mars", "prill", "maj", "qershor", "korrik", "gusht", "shtator", "tetor", "nëntor", "dhjetor"];

export const sq = {
  data: {
    // "20 nëntor"
    shkurt: (d: Date) => `${d.getDate()} ${MUAJT[d.getMonth()]}`,
    // "e enjte, 20 nëntor 2026"
    plote: (d: Date) => `${DITET[d.getDay()]}, ${d.getDate()} ${MUAJT[d.getMonth()]} ${d.getFullYear()}`,
  },

  tabs: {
    ballina: "Ballina",
    kerkesat: "Kërkesat",
    puna: "Puna",
    paneli: "Paneli",
    njerezit: "Njerëzit",
    pronat: "Pronat",
    harta: "Harta",
    oda: "Oda",
    profili: "Profili",
    teReja: (n: number) => `${n} ${n === 1 ? "kërkesë e re" : "kërkesa të reja"}`,
  },

  statuset: {
    kerkuar: "Kërkuar",
    pranuar: "Pranuar",
    vizita: "Në vizitë",
    raporti_gati: "Raporti gati",
    miratuar: "Miratuar",
    kundershtuar: "Kundërshtuar",
  } as Record<Statusi, string>,

  hapat: ["Kërkuar", "Pranuar", "Vizita", "Raporti"],
  hapiNga: (i: number, n: number, emri: string) => `Hapi ${i} nga ${n}: ${emri}`,

  llojet: {
    inspektim: "Inspektim prone",
    kujdes: "Vizitë te prindërit",
  } as Record<LlojiVizites, string>,

  sherbimet: {
    shtepia: { titulli: "Kontrolli i shtëpisë", nentitulli: "Çati, ujë, rrymë, dyer dhe siguri" },
    toka: { titulli: "Kontrolli i tokës", nentitulli: "Kufijtë, rrethoja dhe a e përdor dikush" },
    prindert: { titulli: "Vizitë te prindërit", nentitulli: "Shoqëri dhe si janë, jo mjekësore" },
    dimri: { titulli: "Para dimrit", nentitulli: "Tubat, uji i mbyllur, ngrohja dhe dritaret" },
    stuhia: { titulli: "Pas stuhisë ose reshjeve", nentitulli: "Çatia, lagështia, pemët dhe rrethoja" },
    paketa: { titulli: "Paketa mujore", nentitulli: `${PAKETAT.dy.emri} ose çdo javë, me zbritje` },
  } as Record<IdESherbimit, { titulli: string; nentitulli: string }>,

  cmimi: {
    perVizite: `${CMIMI_EURO} € për vizitë`,
    vizitaEPare: `Vizita e parë ${CMIMI_I_PARE} €`,
    nga: "nga",
    kurseni: "Kurseni",
  },

  ballina: {
    kicker: "AFËR, EDHE KUR JE LARG",
    pershendetja: (ora: number): string => (ora < 12 ? "Mirëmëngjes" : ora < 18 ? "Mirëdita" : "Mirëmbrëma"),
    vizitaERadhes: (data: string) => `Vizita e radhës: ${data}.`,
    paVizite: "Çka po ndodh me pronat dhe familjen tënde.",
    shifraProna: "Prona",
    shifraNeProces: "Në proces",
    shifraRaporte: "Raporte",
    raportiGati: "Raporti është gati",
    raportePresin: (n: number) => `${n} raporte presin vendimin tënd`,
    raportiGatiTeksti: "Shiko dëshmitë, pastaj mirato ose kundërshto.",
    raportiGatiEtiketa: "Raporti është gati. Hap vizitën për ta miratuar ose kundërshtuar.",
    vizitaEFundit: "VIZITA E FUNDIT",
    prona: "Prona",
    hapDetajet: "Hap detajet e vizitës.",
    shikoDetajet: "Shiko detajet e vizitës",
    filloKetu: "FILLO KËTU",
    endeNukKeVizita: "Ende nuk ke vizita",
    zgjidhMePoshte: "Zgjidh më poshtë çka të shohë Miku: pronën ose prindërit.",
    caTeKontrollojme: "Çka të kontrollojmë?",
    pronatEMia: "Pronat e mia",
    teGjitha: "Të gjitha",
    shtoProne: "Shto pronë",
    shtoNjeProne: "Shto një pronë",
    shtoNen: "Shtëpi, tokë ose prindërit",
    hapPronen: "Hap pronën",
    hapPronenEtiketa: (emri: string, vendi: string) => `${emri}, ${vendi}. Hap pronën te Pronat.`,
    mikuIVerifikuar: "Miku i verifikuar",
    besimiTeksti: "GPS, foto të drejtpërdrejta dhe zë. Lexo kushtet dhe pëlqimin.",
    besimiEtiketa: "Kushtet e vizitës: çmimi, përgjegjësia dhe pëlqimi",
    sherbimiEtiketa: (titulli: string, nentitulli: string, cmimi: number, kursen: number) =>
      `${titulli}. ${nentitulli}. Nga ${cmimi} euro${kursen > 0 ? `, kurseni deri ${kursen} euro për vizitë` : ""}. Shiko shërbimin.`,
    siFunksionon: "SI FUNKSIONON URËZA",
    hapatEUres: [
      { titulli: "Kërkon", teksti: "Zgjedh pronën dhe ditën" },
      { titulli: "Miku shkon", teksti: "GPS, foto dhe zë" },
      { titulli: "Ti vendos", teksti: "Miraton raportin" },
    ],
    caNdodh: {
      kerkuar: () => "Kërkesa u dërgua. Pret që një Miku ta pranojë.",
      pranuar: (miku: string | null) => (miku ? `${miku} e pranoi kërkesën.` : "Një Miku e pranoi kërkesën."),
      vizita: () => "Miku është te prona tani.",
      raporti_gati: () => "Raporti është gati. Shiko dëshmitë dhe vendos.",
      miratuar: () => "E miratove raportin.",
      kundershtuar: () => "E kundërshtove raportin. Admini e shqyrton.",
    } as Record<Statusi, (miku: string | null) => string>,
  },

  profili: {
    gjuha: "Gjuha",
    gjuhaNdihme: "Aplikacioni dhe raportet shfaqen në këtë gjuhë. Komentet e Mikut mbeten shqip.",
    gjuhaUNdrua: "Gjuha u ndryshua.",
  },
};

export type Tekstet = typeof sq;
