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
    muajt: MUAJT as string[],
    ditetShkurt: ["DIE", "HËN", "MAR", "MËR", "ENJ", "PRE", "SHT"] as string[],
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

  llojetEPrones: { shtepi: "Shtëpi", prindert: "Prindërit", toke: "Tokë" } as Record<"shtepi" | "prindert" | "toke", string>,

  paLidhje: {
    titulli: "Nuk u lidh me serverin",
    teksti: "Kontrollo internetin, pastaj provo përsëri.",
    provo: "Provo përsëri",
  },

  pronat: {
    kicker: "PRONAT E FAMILJES",
    titulli: "Pronat e mia",
    nentitulli: "Çdo pronë me ditarin e saj.",
    kontrolloPerseri: "Kontrollo përsëri",
    boshTitulli: "Ende nuk ke asnjë pronë",
    boshTeksti: "Shto të parën, p.sh. shtëpinë ose prindërit.",
    shtoProne: "Shto pronë",
    shtoNjeProne: "Shto një pronë",
    shtoNen: "Shtëpi, tokë, ose shtëpia e prindërve",
    detyrat: "Detyrat",
    detyratNen: "Punët që duhen bërë për pronat e tua",
    detyratEtiketa: "Detyrat: punët që duhen bërë për pronat e tua",
    gabimEmri: "Shkruaj emrin dhe vendndodhjen (të paktën 2 shkronja).",
    gabimKoordinatat: "Koordinatat nuk lexohen. Korrigjoji, ose fshiji fushën e vendndodhjes së saktë.",
    uRuajtPaVend: (gabim: string) => `Prona u ruajt, por vendndodhja e saktë jo. ${gabim}`,
    emri: "Emri",
    emriShembull: "p.sh. Shtëpia në Ferizaj",
    emriEtiketa: "Emri i pronës",
    vendndodhja: "Vendndodhja",
    lloji: "Lloji",
    ruaj: "Ruaj pronën",
    anulo: "Anulo",
    shifraProna: (n: number): string => (n === 1 ? "Pronë" : "Prona"),
    shifraMeGps: "Me GPS të saktë",
    shifraKerkojneKontroll: "Kërkojnë kontroll",
    gpsEtiketa: "Ka vendndodhje të saktë GPS",
    ndrysho: "Ndrysho",
    shtoFoto: "Shto foton e shtëpisë tënde",
    shtoFotoEtiketa: (emri: string) => `Shto foton e shtëpisë tënde për ${emri}`,
    shembull: "Tani shfaqet një shembull",
    udhezime: "Çelësi dhe urgjenca",
    udhezimeEtiketa: (emri: string) => `Udhëzimet e ${emri}: çelësi dhe urgjenca`,
    vizita: (n: number) => `${n} ${n === 1 ? "vizitë" : "vizita"}`,
    vizitaEtiketa: (n: number) => `${n} ${n === 1 ? "vizitë" : "vizita"}. Hap historinë në Odë.`,
    vizitaAktive: (statusi: string) => `Vizita: ${statusi.toLowerCase()}`,
    kerko: "Kërko vizitë",
    kerkoEtiketa: (emri: string) => `Kërko vizitë për ${emri}`,
    freskia: (dite: number | null): string =>
      dite === null ? "Pa vizitë ende" : dite <= 0 ? "Kontrolluar sot" : dite === 1 ? "Kontrolluar dje" : `Kontrolluar para ${dite} ditësh`,
  },

  oda: {
    kicker: "ODA E FAMILJES",
    titulli: "Oda",
    nentitulli: (n: number): string => (n > 0 ? `${n} vizita, me dëshmi dhe raport.` : "Historia e çdo vizite, me dëshmi."),
    boshTitulli: "Oda është ende bosh",
    boshTeksti: "Çdo vizitë që kërkon shfaqet këtu: me foto, vendndodhje, zë dhe raport.",
    kerkoEPare: "Kërko vizitën e parë",
    perVendim: (n: number): string => (n === 1 ? "Një raport pret vendimin tënd" : `${n} raporte presin vendimin tënd`),
    perVendimTeksti: "Lexoje dhe miratoje, ose kundërshtoje.",
    shikoRaportin: "Shiko raportin",
    shifraVizita: "Vizita gjithsej",
    shifraMiratuara: "Raporte të miratuara",
    shifraPranimi: "Deri te pranimi",
    kohaNenOre: "< 1 orë",
    koheOre: (n: number) => `${n} orë`,
    koheDite: (n: number) => `${n} ditë`,
    pronatETua: "Pronat e tua",
    historia: "Historia",
    filtrat: { te_gjitha: "Të gjitha", ne_proces: "Në proces", per_vendim: "Për vendim", inspektim: "Inspektim", kujdes: "Prindërit" },
    asnje: "Asnjë vizitë me këtë filtër.",
    kerkoNje: "Kërko një vizitë",
    statistikat: "Statistikat",
    gjendjaEVizitave: "Gjendja e vizitave",
    pjeset: { miratuar: "Miratuar", perVendim: "Për vendimin tënd", neProces: "Në proces", kundershtuar: "Kundërshtuar" },
    aktiviteti: "Aktiviteti, 6 muajt e fundit",
    neRruge: (dita: number, muaji: string, statusi: string) => `Vizita më ${dita} ${muaji} · ${statusi.toLowerCase()}`,
    harruar: (dite: number | null): string => (dite === null ? "Ende pa u kontrolluar" : `Pa kontroll prej ${dite} ditësh`),
    kerko: "Kërko",
    hapViziten: (emri: string) => `Hap vizitën e ${emri}`,
    rreshtiEtiketa: (lloji: string, prona: string, statusi: string) => `${lloji}, ${prona}, ${statusi}. Hap vizitën.`,
    grafiku: {
      inspektim: "Inspektim prone",
      kujdes: "Te prindërit",
      zgjedhur: (i: number, k: number) => `${i} inspektim · ${k} te prindërit`,
      ndihme: "Prek një kolonë për shifrat e muajit.",
      etiketa: (muaji: string, i: number, k: number) => `${muaji}: ${i} inspektim, ${k} te prindërit`,
    },
  },

  profili: {
    gjuha: "Gjuha",
    gjuhaNdihme: "Aplikacioni dhe raportet shfaqen në këtë gjuhë. Komentet e Mikut mbeten shqip.",
    gjuhaUNdrua: "Gjuha u ndryshua.",
  },
};

export type Tekstet = typeof sq;
