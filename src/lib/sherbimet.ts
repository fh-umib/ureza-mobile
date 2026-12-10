import type { IconName } from "@/components/UrezaIcon";

import { CMIMI_EURO, PAKETAT, type LlojiIPaketes } from "./kushtet";
import type { Lloji } from "./pronat";
import type { KontekstiIRaportit, RaportiIMikut } from "./raporti";
import { dataNeTekst, dataNgaTekst, type LlojiVizites } from "./vizitat";

// What Urëza offers, as a catalog on Ballina (the idea from TaskRabbit's "Popular Projects"): the
// client first sees what each visit is, what it includes, its price and a sample report, and only
// then fills in the request. Every service is one of the two kinds of visit (inspektim, kujdes)
// with its own suggested instructions, so the database does not change; the package is the same
// house check, several times a month (supabase/paketat.sql).

export type IdESherbimit = "shtepia" | "toka" | "prindert" | "dimri" | "stuhia" | "paketa";

export type Sherbimi = {
  id: IdESherbimit;
  titulli: string;
  nentitulli: string; // one line on the card
  lloji: LlojiVizites;
  prona: Lloji; // the stock photo, and which property fits best
  ikona: IconName;
  cmimiNga: number; // "nga 15 €"; for the package, the price of one visit in the cheaper package
  perfshin: string[];
  nukPerfshin: string[];
  udhezime: string; // suggested instructions for the Miku, the client can change them
  paketa: boolean; // opens the request with the package already chosen
};

const NUK_PERFSHIN_PRONA = [
  "Riparime, pastrim ose punë në pronë",
  "Ngjitje në çati ose në vende të rrezikshme",
  "Ekspertizë teknike ose vlerësim i pronës",
];

export const SHERBIMET: Sherbimi[] = [
  {
    id: "shtepia",
    titulli: "Kontrolli i shtëpisë",
    nentitulli: "Çati, ujë, rrymë, dyer dhe siguri",
    lloji: "inspektim",
    prona: "shtepi",
    ikona: "home",
    cmimiNga: CMIMI_EURO,
    perfshin: [
      "Kontroll i çatisë nga toka, i ujit, i rrymës, i dyerve dhe i dritareve",
      "Shenja hyrjeje me forcë ose dikush që banon pa leje",
      "Foto të drejtpërdrejta dhe GPS te prona, me shënim zanor kur duhet",
      "Raport me listë kontrolli, në gjuhën tënde",
    ],
    nukPerfshin: NUK_PERFSHIN_PRONA,
    udhezime:
      "Kontrollo shtëpinë nga jashtë dhe brenda: çatinë (nga toka), lagështinë në mure, rrymën, dyert dhe dritaret. Bëj foto nga çdo anë.",
    paketa: false,
  },
  {
    id: "toka",
    titulli: "Kontrolli i tokës",
    nentitulli: "Kufijtë, rrethoja dhe a e përdor dikush",
    lloji: "inspektim",
    prona: "toke",
    ikona: "map",
    cmimiNga: CMIMI_EURO,
    perfshin: [
      "Shikim i kufijve dhe i rrethojës",
      "A e punon ose e përdor dikush pa leje, mbeturina ose ndërtime",
      "Foto nga çdo anë dhe GPS te toka, me shënim zanor kur duhet",
      "Raport me listë kontrolli, në gjuhën tënde",
    ],
    nukPerfshin: ["Matje gjeodezike ose caktim i kufijve", "Pastrim ose punë në tokë", "Vlerësim i çmimit të tokës"],
    udhezime:
      "Ec përgjatë kufijve të tokës dhe kontrollo rrethojën. Shiko a e përdor dikush, a ka mbeturina ose ndërtime të reja. Bëj foto nga çdo kënd.",
    paketa: false,
  },
  {
    id: "prindert",
    titulli: "Vizitë te prindërit",
    nentitulli: "Shoqëri dhe si janë, jo mjekësore",
    lloji: "kujdes",
    prona: "prindert",
    ikona: "heart",
    cmimiNga: CMIMI_EURO,
    perfshin: [
      "Një vizitë miqësore: si janë, a kanë ushqim, ngrohje dhe dritë",
      "A kanë nevojë për ndihmë në gjërat e përditshme",
      "Fotot dhe zëri vetëm me pëlqimin e prindit, që Miku e pyet vetë",
      "Raport i shkurtër, në gjuhën tënde",
    ],
    nukPerfshin: [
      "Këshillë ose kujdes mjekësor, barna (në urgjencë thirret 112)",
      "Punë shtëpie ose pazar",
      "Vizitë pa dijeninë e prindit",
    ],
    udhezime:
      "Bëj një vizitë miqësore te prindërit: shiko si janë, a kanë ushqim, ngrohje dhe dritë, dhe pyeti a kanë nevojë për diçka.",
    paketa: false,
  },
  {
    id: "dimri",
    titulli: "Para dimrit",
    nentitulli: "Tubat, uji i mbyllur, ngrohja dhe dritaret",
    lloji: "inspektim",
    prona: "shtepi",
    ikona: "drop",
    cmimiNga: CMIMI_EURO,
    perfshin: [
      "A është uji i mbyllur dhe a janë tubat pa rrjedhje",
      "Dritaret dhe dyert të mbyllura mirë, pa xhama të thyer",
      "Ulluqet dhe çatia nga toka, para borës",
      "Foto, GPS dhe raport në gjuhën tënde",
    ],
    nukPerfshin: ["Shkarkim i ujit nga sistemi ose punë hidraulike", ...NUK_PERFSHIN_PRONA],
    udhezime:
      "Kontrollo shtëpinë para dimrit: a është uji i mbyllur, a rrjedhin tubat, a mbyllen mirë dritaret dhe dyert, dhe a janë ulluqet të pastra (nga toka). Bëj foto.",
    paketa: false,
  },
  {
    id: "stuhia",
    titulli: "Pas stuhisë ose reshjeve",
    nentitulli: "Çatia, lagështia, pemët dhe rrethoja",
    lloji: "inspektim",
    prona: "shtepi",
    ikona: "bolt",
    cmimiNga: CMIMI_EURO,
    perfshin: [
      "Dëmet e dukshme në çati, ulluqe dhe dritare (nga toka)",
      "Lagështi ose ujë brenda, sidomos në bodrum",
      "Pemë ose degë të rrëzuara, rrethoja dhe porta",
      "Foto, GPS dhe raport në gjuhën tënde",
    ],
    nukPerfshin: NUK_PERFSHIN_PRONA,
    udhezime:
      "Pas stuhisë: shiko çatinë dhe ulluqet nga toka, dritaret, a ka ujë brenda ose në bodrum, dhe a ka pemë ose degë të rrëzuara mbi rrethojë. Bëj foto nga çdo anë.",
    paketa: false,
  },
  {
    id: "paketa",
    titulli: "Paketa mujore",
    nentitulli: `${PAKETAT.dy.emri} ose çdo javë, me zbritje`,
    lloji: "inspektim",
    prona: "shtepi",
    ikona: "clock",
    cmimiNga: PAKETAT.kater.cmimiVizites,
    perfshin: [
      `${PAKETAT.dy.emri}: ${PAKETAT.dy.cmimiGjithsej} € (${PAKETAT.dy.cmimiVizites} € vizita)`,
      `${PAKETAT.kater.emri}, çdo javë: ${PAKETAT.kater.cmimiGjithsej} € (${PAKETAT.kater.cmimiVizites} € vizita)`,
      "Datat caktohen vetë nga dita e parë; çdo vizitë ka raportin dhe kontratën e vet",
      "Çdo vizitë anulohet falas veç e veç derisa ta pranojë një Miku",
    ],
    nukPerfshin: ["Rinovim automatik: pas një muaji e kërkon përsëri", ...NUK_PERFSHIN_PRONA],
    udhezime:
      "Kontroll i rregullt i shtëpisë: çatia (nga toka), lagështia në mure, rryma, dyert dhe dritaret, dhe oborri. Bëj foto nga çdo anë.",
    paketa: true,
  },
];

export function gjejSherbimin(id: string | undefined): Sherbimi | null {
  return SHERBIMET.find((s) => s.id === id) ?? null;
}

// The days of a package from its first day: every 2 weeks (2 visits) or every week (4 visits).
// The server does the same (kerko_paketen()).
export function datatEPaketes(dataEPare: string, paketa: LlojiIPaketes): string[] {
  const p = PAKETAT[paketa];
  const d0 = dataNgaTekst(dataEPare);
  return Array.from({ length: p.vizita }, (_, i) =>
    dataNeTekst(new Date(d0.getFullYear(), d0.getMonth(), d0.getDate() + i * p.ditetMes)),
  );
}

// ---------------------------------------------------------------------------------------------
// The sample report (idea from the US home-watch services: show a sample before the first
// payment). Fictional data only, written with the same code as a real report (shkruajRaportin).

export const RAPORTI_SHEMBULL: Record<LlojiVizites, { raporti: RaportiIMikut; konteksti: KontekstiIRaportit }> = {
  inspektim: {
    raporti: {
      pikat: [
        { id: "cati", gjendja: "mire", koment: "" },
        { id: "uji", gjendja: "problem", koment: "Njollë e vogël lagështie në murin e bodrumit, afër dritares." },
        { id: "rryma", gjendja: "mire", koment: "" },
        { id: "dyert", gjendja: "mire", koment: "Të gjitha të mbyllura, bravat në rregull." },
        { id: "oborri", gjendja: "mire", koment: "Bari i lartë te porta e pasme." },
        { id: "siguria", gjendja: "mire", koment: "" },
      ],
      perfundimi: "vemendje",
      shenimi: "Shtëpia është në rregull. Lagështia në bodrum duhet parë nga një mjeshtër para dimrit.",
    },
    konteksti: {
      lloji: "inspektim",
      pronaEmri: "Shtëpia shembull",
      mikuEmri: "Miku i verifikuar",
      koha: "2026-11-28T10:40:00",
      fotot: 6,
      zeriSekonda: 52,
      kaGps: true,
    },
  },
  kujdes: {
    raporti: {
      pikat: [
        { id: "disponimi", gjendja: "mire", koment: "Ishin në humor të mirë dhe folëm për familjen." },
        { id: "ushqimi", gjendja: "mire", koment: "" },
        { id: "ngrohja", gjendja: "mire", koment: "" },
        { id: "pastertia", gjendja: "mire", koment: "" },
        { id: "shtepia", gjendja: "problem", koment: "Qilimi te shkallët rrëshqet pak." },
        { id: "nevojat", gjendja: "mire", koment: "Kërkuan bukë dhe qumësht për të shtunën." },
      ],
      perfundimi: "mire",
      shenimi: "Prindërit janë mirë. Qilimin te shkallët do ta rregulloja për siguri.",
    },
    konteksti: {
      lloji: "kujdes",
      pronaEmri: "Prindërit shembull",
      mikuEmri: "Miku i verifikuar",
      koha: "2026-11-28T16:10:00",
      fotot: 2,
      zeriSekonda: 40,
      kaGps: true,
    },
  },
};
