import type { IconName } from "@/components/UrezaIcon";

import { PJESA_E_MIKUT, pjesaEMikut } from "./kushtet";
import { dataNeTekst, type Vizita } from "./vizitat";

// The Miku's work, counted from the visits they hold: which phase each visit is in, what it means
// for the Miku's pay, and the totals on Kërkesat. In the prototype the money moves outside the app
// (kushtet.ts, PAGESA_NE_PROTOTIP), so these are the amounts the Miku is owed, not payments made.

// Kërkesat is split into three lists: new requests, the Miku's tasks still to do, and the done ones.
export type FazaEPunes = "te_reja" | "aktive" | "te_kryera";

export function fazaEVizites(v: Vizita): FazaEPunes {
  if (v.statusi === "kerkuar") return "te_reja";
  if (v.statusi === "pranuar" || v.statusi === "vizita") return "aktive";
  return "te_kryera";
}

// What a sent report means for the Miku's pay (art. 7.6–7.8 and 14.5 of the contract):
//   fituar          the report was approved by the client, or by the admin after a dispute
//   ne_pritje       the client has not decided yet, or a dispute waits for the admin
//   sipas_vendimit  the admin chose a repeat, a partial refund or another solution: the amount
//                   follows the admin's note, so the app does not count it
//   pa_pagese       the client gets all the money back
export type GjendjaEPageses = "fituar" | "ne_pritje" | "sipas_vendimit" | "pa_pagese";

export const PAGESAT: Record<GjendjaEPageses, { emri: string; ikona: IconName; ngjyra: "ok" | "kujdes" | "petrol" | "gabim" }> = {
  fituar: { emri: `${PJESA_E_MIKUT} € të fituara`, ikona: "check", ngjyra: "ok" },
  ne_pritje: { emri: `${PJESA_E_MIKUT} € në pritje`, ikona: "clock", ngjyra: "kujdes" },
  sipas_vendimit: { emri: "Sipas vendimit të adminit", ikona: "doc", ngjyra: "petrol" },
  pa_pagese: { emri: "Pa pagesë (rimbursim)", ikona: "warning", ngjyra: "gabim" },
};

// The pay state of one visit with its own amount (16 € on an urgent visit, 6 € on a first visit).
export function pamjaEPageses(pagesa: GjendjaEPageses, v: { urgjente?: boolean; cmimi?: number }): (typeof PAGESAT)[GjendjaEPageses] {
  const euro = pjesaEMikut(v);
  if (pagesa === "fituar") return { ...PAGESAT.fituar, emri: `${euro} € të fituara` };
  if (pagesa === "ne_pritje") return { ...PAGESAT.ne_pritje, emri: `${euro} € në pritje` };
  return PAGESAT[pagesa];
}

// null while the visit has no report yet (new or active). It needs only the status and the
// admin's outcome, so the admin's payments list (src/lib/pagesat.ts) uses it too.
export function pagesaEVizites(v: Pick<Vizita, "statusi" | "shqyrtuarAt" | "vendimiAdminit">): GjendjaEPageses | null {
  switch (v.statusi) {
    case "miratuar":
      return "fituar";
    case "raporti_gati":
      return "ne_pritje";
    case "kundershtuar":
      if (!v.shqyrtuarAt || !v.vendimiAdminit) return "ne_pritje";
      if (v.vendimiAdminit === "miratim" || v.vendimiAdminit === "miku") return "fituar";
      if (v.vendimiAdminit === "rimbursim_plote" || v.vendimiAdminit === "klienti") return "pa_pagese";
      return "sipas_vendimit";
    default:
      return null;
  }
}

// When the pay became certain: the client's approval, or the admin's decision.
function kurUFitua(v: Vizita): string | null {
  return v.statusi === "miratuar" ? v.vendosurAt : v.shqyrtuarAt;
}

export type StatistikatEPunes = {
  teReja: number;
  aktive: number;
  teKryera: number;
  fituar: number; // euros
  fituarKeteMuaj: number; // euros
  nePritje: number; // euros
  sipasVendimit: number; // visits
  // of the reports the client has decided on: approved by the client without a dispute
  miratuarDrejt: number;
  vendosura: number;
};

// `uid` is the Miku; new requests are the open ones every verified Miku sees.
export function statistikatEPunes(vizitat: Vizita[], uid: string | null, sot: Date = new Date()): StatistikatEPunes {
  const muaji = dataNeTekst(sot).slice(0, 7); // "2026-11"
  const s: StatistikatEPunes = {
    teReja: 0,
    aktive: 0,
    teKryera: 0,
    fituar: 0,
    fituarKeteMuaj: 0,
    nePritje: 0,
    sipasVendimit: 0,
    miratuarDrejt: 0,
    vendosura: 0,
  };
  for (const v of vizitat) {
    const faza = fazaEVizites(v);
    if (faza === "te_reja") {
      s.teReja++;
      continue;
    }
    if (!uid || v.mikuId !== uid) continue;
    if (faza === "aktive") s.aktive++;
    else s.teKryera++;

    if (v.statusi === "miratuar") s.miratuarDrejt++;
    if (v.statusi === "miratuar" || v.statusi === "kundershtuar") s.vendosura++;

    const pagesa = pagesaEVizites(v);
    if (pagesa === "fituar") {
      s.fituar += pjesaEMikut(v);
      const kur = kurUFitua(v);
      if (kur && dataNeTekst(new Date(kur)).startsWith(muaji)) s.fituarKeteMuaj += pjesaEMikut(v);
    } else if (pagesa === "ne_pritje") s.nePritje += pjesaEMikut(v);
    else if (pagesa === "sipas_vendimit") s.sipasVendimit++;
  }
  return s;
}

// "100%" or null when the client has not decided on any report yet.
export function shkallaEMiratimit(s: StatistikatEPunes): string | null {
  return s.vendosura === 0 ? null : `${Math.round((s.miratuarDrejt / s.vendosura) * 100)}%`;
}

// The Miku's next visit to go to: the active task with the earliest day (a visit already started
// comes first, since the Miku is on site).
export function vizitaERadhes(vizitat: Vizita[], uid: string | null): Vizita | null {
  if (!uid) return null;
  const aktive = vizitat.filter((v) => v.mikuId === uid && fazaEVizites(v) === "aktive");
  aktive.sort(
    (a, b) =>
      Number(b.statusi === "vizita") - Number(a.statusi === "vizita") ||
      a.data.localeCompare(b.data) ||
      a.krijuar.localeCompare(b.krijuar),
  );
  return aktive[0] ?? null;
}

// "Sot", "Nesër", "Dje", "Pas 3 ditësh", "Vonë 2 ditë" for a visit day, seen from `sot`.
export function ditaRelative(data: string, sot: Date = new Date()): string {
  const [v, m, d] = data.split("-").map(Number);
  const dita = Date.UTC(v, m - 1, d);
  const sotUtc = Date.UTC(sot.getFullYear(), sot.getMonth(), sot.getDate());
  const diff = Math.round((dita - sotUtc) / 86_400_000);
  if (diff === 0) return "Sot";
  if (diff === 1) return "Nesër";
  if (diff === -1) return "Dje";
  if (diff > 1) return `Pas ${diff} ditësh`;
  return `${-diff} ditë më parë`;
}

// The order of each list on Kërkesat: new requests with the urgent ones first, then new requests
// and active tasks by the nearest day; done visits with the latest first.
export function renditSipasFazes(vizitat: Vizita[], faza: FazaEPunes): Vizita[] {
  const lista = [...vizitat];
  if (faza === "te_kryera") return lista.sort((a, b) => b.data.localeCompare(a.data) || b.krijuar.localeCompare(a.krijuar));
  const urgjenca = (v: Vizita) => (faza === "te_reja" && v.urgjente ? 0 : 1);
  return lista.sort((a, b) => urgjenca(a) - urgjenca(b) || a.data.localeCompare(b.data) || a.krijuar.localeCompare(b.krijuar));
}

// ── The Miku's work page (src/app/(app)/puna.tsx) ─────────────────────────────────────────────
// Everything the page shows is computed here from the Miku's visits and the clients' ratings, so
// the screen only draws it.

export type MuajiIPunes = {
  viti: number;
  muaji: number; // 0–11
  emri: string; // "Nën"
  euro: number; // earned in this month (by the time the pay became certain)
  vizita: number; // reports sent in this month
};

const MUAJT_SHKURT = ["Jan", "Shk", "Mar", "Pri", "Maj", "Qer", "Kor", "Gus", "Sht", "Tet", "Nën", "Dhj"];

// The last `sa` months, oldest first, with what the Miku earned and how many reports they sent.
export function punaSipasMuajve(vizitat: Vizita[], uid: string | null, sa = 6, sot: Date = new Date()): MuajiIPunes[] {
  const muajt = Array.from({ length: sa }, (_, i) => {
    const d = new Date(sot.getFullYear(), sot.getMonth() - (sa - 1) + i, 1);
    return { viti: d.getFullYear(), muaji: d.getMonth(), emri: MUAJT_SHKURT[d.getMonth()], euro: 0, vizita: 0 };
  });
  const gjej = (iso: string | null) => {
    if (!iso) return undefined;
    const d = new Date(iso);
    return muajt.find((m) => m.viti === d.getFullYear() && m.muaji === d.getMonth());
  };
  for (const v of vizitat) {
    if (!uid || v.mikuId !== uid) continue;
    const derguar = gjej(v.derguarAt);
    if (derguar) derguar.vizita++;
    if (pagesaEVizites(v) === "fituar") {
      const m = gjej(kurUFitua(v));
      if (m) m.euro += pjesaEMikut(v);
    }
  }
  return muajt;
}

// How many ratings gave 5, 4, 3, 2 and 1 stars (index 0 = 5 stars).
export function shperndarjaEYjeve(vleresimet: { yjet: number }[]): number[] {
  const n = [0, 0, 0, 0, 0];
  for (const v of vleresimet) if (v.yjet >= 1 && v.yjet <= 5) n[5 - v.yjet]++;
  return n;
}

export type Perpikmeria = {
  neDate: number; // started on the requested day
  para: number; // started before the requested day
  pas: number; // started after the requested day
  gjithsej: number; // visits with a start time
};

// Whether the Miku went on the day the client asked for (by the local day of the start time).
export function perpikmeria(vizitat: Vizita[], uid: string | null): Perpikmeria {
  const p: Perpikmeria = { neDate: 0, para: 0, pas: 0, gjithsej: 0 };
  for (const v of vizitat) {
    if (!uid || v.mikuId !== uid || !v.filluarAt) continue;
    const dita = dataNeTekst(new Date(v.filluarAt));
    p.gjithsej++;
    if (dita === v.data) p.neDate++;
    else if (dita < v.data) p.para++;
    else p.pas++;
  }
  return p;
}

// Average minutes on site (start to sending) and hours from accepting to sending, or null.
export function kohetMesatare(vizitat: Vizita[], uid: string | null): { neTerrenMin: number | null; derisaDergohetOre: number | null } {
  const neTerren: number[] = [];
  const derisa: number[] = [];
  for (const v of vizitat) {
    if (!uid || v.mikuId !== uid || !v.derguarAt) continue;
    const dergim = new Date(v.derguarAt).getTime();
    if (v.filluarAt) {
      const min = (dergim - new Date(v.filluarAt).getTime()) / 60_000;
      if (min >= 0 && min < 24 * 60) neTerren.push(min);
    }
    if (v.pranuarAt) {
      const ore = (dergim - new Date(v.pranuarAt).getTime()) / 3_600_000;
      if (ore >= 0) derisa.push(ore);
    }
  }
  const mes = (a: number[]) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : null);
  const m1 = mes(neTerren);
  const m2 = mes(derisa);
  return { neTerrenMin: m1 === null ? null : Math.round(m1), derisaDergohetOre: m2 === null ? null : Math.round(m2) };
}

// The Miku's level of trust: it grows with approved visits and good ratings (and it is the base for
// later giving a Miku harder visits, such as visits with a key).
export type NiveliIMikut = "i_ri" | "i_besuar" | "i_shkelqyer";

export const NIVELET: Record<NiveliIMikut, { emri: string; ikona: IconName; teksti: string }> = {
  i_ri: { emri: "Miku i ri", ikona: "user", teksti: "Çdo vizitë e miratuar ndërton besimin e klientëve." },
  i_besuar: { emri: "Miku i besuar", ikona: "shield", teksti: "Klientët të besojnë: raporte të miratuara dhe yje të mira." },
  i_shkelqyer: { emri: "Miku i shkëlqyer", ikona: "star", teksti: "Ndër Mikutë më të mirë të Urëzës." },
};

// What each next level asks for.
const KUSHTET_E_NIVELIT = {
  i_besuar: { miratuara: 5, yjet: 4.5 },
  i_shkelqyer: { miratuara: 20, yjet: 4.7 },
} as const;

export type NiveliITanishem = {
  niveli: NiveliIMikut;
  // the next level and how far the Miku is (null at the top)
  tjetri: { niveli: NiveliIMikut; miratuara: number; synimi: number; yjetSynimi: number } | null;
};

// `miratuara` = visits whose pay is earned; `mesYjet` = average stars (null without ratings);
// `humbura` = disputes that ended in a full refund, which keep a Miku from the top level.
export function niveliIMikut(miratuara: number, mesYjet: number | null, humbura: number): NiveliITanishem {
  const yjet = mesYjet ?? 0;
  const arrin = (k: { miratuara: number; yjet: number }) => miratuara >= k.miratuara && yjet >= k.yjet;
  if (arrin(KUSHTET_E_NIVELIT.i_shkelqyer) && humbura === 0) return { niveli: "i_shkelqyer", tjetri: null };
  if (arrin(KUSHTET_E_NIVELIT.i_besuar)) {
    const k = KUSHTET_E_NIVELIT.i_shkelqyer;
    return { niveli: "i_besuar", tjetri: { niveli: "i_shkelqyer", miratuara, synimi: k.miratuara, yjetSynimi: k.yjet } };
  }
  const k = KUSHTET_E_NIVELIT.i_besuar;
  return { niveli: "i_ri", tjetri: { niveli: "i_besuar", miratuara, synimi: k.miratuara, yjetSynimi: k.yjet } };
}

export type Keshilla = { ikona: IconName; titulli: string; teksti: string; toni: "mire" | "kujdes" | "info" };

export type PermbledhjaEPunes = {
  statistikat: StatistikatEPunes;
  muajt: MuajiIPunes[];
  yjet: number[]; // 5 → 1
  mesYjet: number | null;
  vleresime: number;
  perpikmeria: Perpikmeria;
  kohet: { neTerrenMin: number | null; derisaDergohetOre: number | null };
  llojet: { inspektim: number; kujdes: number }; // reports sent, by kind
  kundershtime: { vizitaId: string; data: string; arsyeja: string | null; vendimi: Vizita["vendimiAdminit"]; pagesa: GjendjaEPageses | null; urgjente: boolean }[];
  niveli: NiveliITanishem;
  keshillat: Keshilla[];
  // every visit with a report, latest first, with its pay state (the list of payments) and the
  // money the admin recorded as handed over (supabase/pagesat.sql), null while it is not
  pagesat: { vizita: Vizita; pagesa: GjendjaEPageses; marre: Marrje | null }[];
  marre: number; // euros the Miku has received, as the admin recorded them
  paMarre: number; // euros earned (approved) but not handed over yet
};

// The Miku's pay as the admin recorded it after handing it over (outside the app, cash or bank).
export type Marrje = { shuma: number; paguarMe: string };

// Everything the work page shows. `vleresimet` are the Miku's own ratings; `marrjet` the pay the
// admin recorded as handed over, by visit id.
export function permbledhjaEPunes(
  vizitat: Vizita[],
  uid: string | null,
  vleresimet: { yjet: number; komenti: string | null }[],
  marrjet: ReadonlyMap<string, Marrje> = new Map(),
  sot: Date = new Date(),
): PermbledhjaEPunes {
  const timet = vizitat.filter((v) => uid !== null && v.mikuId === uid);
  const statistikat = statistikatEPunes(timet, uid, sot);
  const mesYjet = vleresimet.length ? vleresimet.reduce((s, v) => s + v.yjet, 0) / vleresimet.length : null;
  const p = perpikmeria(timet, uid);
  const kohet = kohetMesatare(timet, uid);
  const meRaport = timet.filter((v) => fazaEVizites(v) === "te_kryera");
  const kundershtime = meRaport
    .filter((v) => v.statusi === "kundershtuar")
    .sort((a, b) => b.data.localeCompare(a.data))
    .map((v) => ({ vizitaId: v.id, data: v.data, arsyeja: v.arsyeja, vendimi: v.vendimiAdminit, pagesa: pagesaEVizites(v), urgjente: v.urgjente }));
  const humbura = kundershtime.filter((k) => k.pagesa === "pa_pagese").length;
  const miratuara = meRaport.filter((v) => pagesaEVizites(v) === "fituar").length;

  const keshillat: Keshilla[] = [];
  if (meRaport.length === 0) {
    keshillat.push({
      ikona: "list",
      titulli: "Fillo me vizitën e parë",
      teksti: "Prano një kërkesë te Kërkesat. Pas raportit të parë këtu shfaqen shifrat dhe këshillat për punën tënde.",
      toni: "info",
    });
  }
  if (mesYjet !== null && vleresimet.length >= 3 && mesYjet >= 4.5) {
    keshillat.push({
      ikona: "star",
      titulli: "Klientët janë shumë të kënaqur",
      teksti: `Mesatarja jote është ${mesYjet.toFixed(1).replace(".", ",")} yje. Vazhdo kështu: foto të qarta dhe raport i plotë.`,
      toni: "mire",
    });
  } else if (mesYjet !== null && mesYjet < 4) {
    keshillat.push({
      ikona: "star",
      titulli: "Yjet mund të rriten",
      teksti: "Lexo komentet e klientëve më poshtë. Shpesh ndihmon një foto më shumë nga afër dhe një përfundim më i qartë në raport.",
      toni: "kujdes",
    });
  }
  if (kundershtime.length > 0) {
    keshillat.push({
      ikona: "warning",
      titulli: kundershtime.length === 1 ? "1 raport u kundërshtua" : `${kundershtime.length} raporte u kundërshtuan`,
      teksti: "Lexo arsyet e klientit më poshtë, që të mos përsëriten në vizitën e radhës.",
      toni: "kujdes",
    });
  }
  if (p.para > 0) {
    keshillat.push({
      ikona: "clock",
      titulli: "Vizita para datës së kërkuar",
      teksti: `${p.para === 1 ? "1 vizitë u bë" : `${p.para} vizita u bënë`} para ditës që kërkoi klienti. Shko në datën e kërkuar, ose pyete klientin më parë.`,
      toni: "kujdes",
    });
  }
  if (p.pas > 0) {
    keshillat.push({
      ikona: "clock",
      titulli: "Vizita me vonesë",
      teksti: `${p.pas === 1 ? "1 vizitë u bë" : `${p.pas} vizita u bënë`} pas ditës së kërkuar. Klienti pret në atë ditë: nëse s'mundesh, mos e prano kërkesën.`,
      toni: "kujdes",
    });
  }
  if (kohet.neTerrenMin !== null && kohet.neTerrenMin < 10) {
    keshillat.push({
      ikona: "camera",
      titulli: "Vizitat janë shumë të shkurtra",
      teksti: `Mesatarisht ${kohet.neTerrenMin} minuta në vend. Merr kohë për çdo pikë që kërkoi klienti: ai e sheh orën e fillimit dhe të dërgimit.`,
      toni: "kujdes",
    });
  }
  if (statistikat.nePritje > 0) {
    keshillat.push({
      ikona: "clock",
      titulli: `${statistikat.nePritje} € presin vendimin`,
      teksti: "Klienti ka 48 orë për ta kundërshtuar raportin. Pas miratimit, shuma kalon te të fituarat.",
      toni: "info",
    });
  }
  if (meRaport.length > 0 && keshillat.every((k) => k.toni !== "kujdes")) {
    keshillat.push({
      ikona: "check",
      titulli: "Puna jote është në rregull",
      teksti: "Vizitat në kohë dhe pa kundërshtime. Kështu rritet niveli yt te klientët.",
      toni: "mire",
    });
  }

  return {
    statistikat,
    muajt: punaSipasMuajve(timet, uid, 6, sot),
    yjet: shperndarjaEYjeve(vleresimet),
    mesYjet,
    vleresime: vleresimet.length,
    perpikmeria: p,
    kohet,
    llojet: {
      inspektim: meRaport.filter((v) => v.lloji === "inspektim").length,
      kujdes: meRaport.filter((v) => v.lloji === "kujdes").length,
    },
    kundershtime,
    niveli: niveliIMikut(miratuara, mesYjet, humbura),
    keshillat,
    pagesat: [...meRaport]
      .sort((a, b) => (b.derguarAt ?? b.data).localeCompare(a.derguarAt ?? a.data))
      .map((v) => ({ vizita: v, pagesa: pagesaEVizites(v) ?? "ne_pritje", marre: marrjet.get(v.id) ?? null })),
    marre: meRaport.reduce((s, v) => s + (marrjet.get(v.id)?.shuma ?? 0), 0),
    paMarre: meRaport.filter((v) => pagesaEVizites(v) === "fituar" && !marrjet.has(v.id)).reduce((s, v) => s + pjesaEMikut(v), 0),
  };
}
