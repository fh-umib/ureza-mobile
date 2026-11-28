import { CryptoDigestAlgorithm, digestStringAsync } from "expo-crypto";

import {
  DEKLARATA_E_KLIENTIT,
  DEKLARATA_E_MIKUT,
  KONTRATA_VERSIONI,
  LIGJET,
  PALA_UREZA,
  nenetEKontrates,
  numriIKontrates,
  paleMiku,
  type DhenatEKontrates,
} from "./kontrata";
import { CMIMI_TEKST, NDARJA_TEKST, PAGESA_NE_PROTOTIP } from "./kushtet";
import { dataEPlote, dataMeOre, titulliIVizites } from "./vizitat";

// The three-party contract as an A4 PDF (expo-print turns this HTML into the file). The contract
// screen collects the options and the typed signature; the text of the articles is in kontrata.ts.
// The last block is the electronic evidence of art. 19.4: the unique number, the version, the time
// and the SHA-256 hash of everything the contract says.

export type Hyrja = "jashte" | "i_afermi" | "kuti_me_kod" | "celesi";

export const HYRJET: { vlera: Hyrja; emri: string; pershkrimi: string }[] = [
  { vlera: "jashte", emri: "Vetëm nga jashtë", pershkrimi: "Miku nuk hyn brenda" },
  { vlera: "i_afermi", emri: "E hap i afërmi", pershkrimi: "Një i afërm ose prindi e hap derën" },
  { vlera: "kuti_me_kod", emri: "Kuti me kod", pershkrimi: "Kodi jepet vetëm për këtë vizitë; klienti e ndërron pas saj" },
  { vlera: "celesi", emri: "Çelësi te Miku", pershkrimi: "Merret dhe kthehet sipas marrëveshjes, me foto dhe orë" },
];

export type Zgjedhjet = {
  hyrja: Hyrja;
  fotoParaFillimit: boolean; // photos of the state of the property before starting
  shenime: string;
};

export type Nenshkrimi = {
  roli: "klient" | "miku";
  emriIPlote: string;
  vendi: string;
  kur: Date;
};

function esc(t: string): string {
  return t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

// The SHA-256 of the contract's content, in hex. Any change to any word gives another hash, so a
// copy can be compared with the one Urëza keeps. "A1B2-C3D4" is its short form for the screen.
export async function hashIKontrates(permbajtja: string): Promise<string> {
  return (await digestStringAsync(CryptoDigestAlgorithm.SHA256, permbajtja)).toUpperCase();
}

export function kodiIShkurter(hash: string): string {
  return `${hash.slice(0, 4)}-${hash.slice(4, 8)}`;
}

export async function htmlIKontrates(
  d: DhenatEKontrates,
  z: Zgjedhjet,
  n: Nenshkrimi,
): Promise<{ html: string; hash: string; numri: string }> {
  const numri = numriIKontrates(d);
  const nenet = nenetEKontrates(d);
  const hyrja = HYRJET.find((h) => h.vlera === z.hyrja);
  const kushtet: [string, string][] = [
    ["Hyrja në pronë", `${hyrja?.emri ?? z.hyrja}: ${hyrja?.pershkrimi ?? ""}`],
    ["Çmimi", `${CMIMI_TEKST} për vizitën e kryer (${NDARJA_TEKST})`],
    ["Pagesa", PAGESA_NE_PROTOTIP],
    [
      "Gjendja para fillimit",
      z.fotoParaFillimit
        ? "Miku bën foto të gjendjes para se të fillojë, që çdo dëm i vjetër të dallohet."
        : "Pa foto të veçanta para fillimit.",
    ],
  ];
  if (z.shenime.trim()) kushtet.push(["Shënime shtesë", z.shenime.trim()]);

  const klientiPranoi = d.pelqimiAt ? dataMeOre(d.pelqimiAt) : null;
  const mikuPranoi = d.kontrataPranuarAt ? dataMeOre(d.kontrataPranuarAt) : null;
  const gjeneruar = dataMeOre(n.kur.toISOString());
  const pranimi = (kur: string | null) =>
    kur ? `Pranoi në Urëza më ${kur}, nga llogaria e vet e hyrë me email` : "Ende pa pranim në Urëza";

  // everything that makes up the contract goes into the hash: the data, the options, the
  // signature, the articles and the version
  const hash = await hashIKontrates(
    JSON.stringify([numri, d, z, { ...n, kur: n.kur.toISOString() }, nenet, KONTRATA_VERSIONI]),
  );

  const pala = (
    roli: string,
    emriPales: string,
    deklarata: string | null,
    imet: string,
    nenshkruar: boolean,
  ) => `
    <div class="nenshkrim">
      <div class="nenshkrimRoli">${roli}</div>
      <div class="nenshkrimEmri">${esc(emriPales)}</div>
      ${deklarata ? `<div class="deklarata">“${esc(deklarata)}”</div>` : ""}
      ${
        nenshkruar
          ? `<div class="firma">${esc(n.emriIPlote)}</div>
             <div class="vija"></div>
             <div class="imet">Nënshkruar digjitalisht më ${esc(gjeneruar)}, ${esc(n.vendi)}</div>`
          : `<div class="firmaBosh"></div><div class="vija"></div>`
      }
      <div class="imet">${esc(imet)}</div>
    </div>`;

  const html = `<!DOCTYPE html>
<html lang="sq"><head><meta charset="utf-8" />
<style>
  @page { size: A4; margin: 28px 32px; }
  * { box-sizing: border-box; }
  html, body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { font-family: -apple-system, "Helvetica Neue", Helvetica, Arial, sans-serif; color: #173C48; font-size: 11px; line-height: 1.5; margin: 0; }
  .krye { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid #175568; padding-bottom: 12px; }
  .marka { display: flex; align-items: center; gap: 10px; }
  .logo { width: 38px; height: 38px; border-radius: 10px; background: #173F4E; display: flex; align-items: center; justify-content: center; }
  .emriMarkes { font-size: 20px; font-weight: 800; color: #173F4E; }
  .moto { font-size: 9px; letter-spacing: 1.6px; color: #17695A; font-weight: 700; }
  .nr { text-align: right; font-size: 10px; color: #4A626E; }
  .nr b { display: block; font-size: 13px; color: #173C48; }
  .baza { font-size: 9.5px; color: #4A626E; margin: 12px 0 0; }
  h1 { font-size: 17px; margin: 10px 0 2px; letter-spacing: 0.4px; }
  .nen { color: #4A626E; margin: 0 0 12px; }
  table { width: 100%; border-collapse: collapse; margin: 6px 0 12px; }
  td { padding: 5px 8px; border-bottom: 1px solid #E3EAF0; vertical-align: top; }
  td.e { width: 28%; color: #4A626E; font-weight: 600; }
  .seksion { font-size: 10px; letter-spacing: 1.5px; font-weight: 800; color: #17695A; margin-top: 12px; }
  .neni { margin: 8px 0 0; page-break-inside: avoid; }
  .neni h3 { font-size: 12px; margin: 0 0 2px; }
  .neni p { margin: 1px 0; }
  .nenshkrimet { display: flex; gap: 12px; margin-top: 16px; page-break-inside: avoid; }
  .nenshkrim { flex: 1; border: 1px solid #D3DEE4; border-radius: 10px; padding: 10px; }
  .nenshkrimRoli { font-size: 9px; letter-spacing: 1.4px; font-weight: 800; color: #17695A; }
  .nenshkrimEmri { font-weight: 700; margin-bottom: 4px; font-size: 10.5px; }
  .deklarata { font-size: 9px; color: #4A626E; font-style: italic; margin-bottom: 6px; }
  .firma { font-family: "Snell Roundhand", "Brush Script MT", "Segoe Script", cursive; font-size: 22px; color: #175568; min-height: 30px; }
  .firmaBosh { min-height: 30px; }
  .vija { border-top: 1px solid #7C949F; margin: 2px 0 6px; }
  .imet { font-size: 9px; color: #4A626E; }
  .evidenca { margin-top: 16px; border: 1px solid #D3DEE4; border-radius: 10px; padding: 10px 12px; page-break-inside: avoid; }
  .evidenca td { border-bottom: none; padding: 2px 6px; font-size: 10px; }
  .hash { font-family: Menlo, Courier, monospace; font-size: 9.5px; word-break: break-all; color: #173C48; font-weight: 700; }
  .shenim { background: #FFF2DE; color: #8A5210; border-radius: 8px; padding: 8px 10px; margin-top: 12px; font-size: 9.5px; }
</style></head>
<body>
  <div class="krye">
    <div class="marka">
      <div class="logo">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#8CE0CB" stroke-width="2" stroke-linecap="round"><path d="M3 17c3-6 15-6 18 0"/><path d="M7 13v6M12 11v8M17 13v6M2 19h20"/></svg>
      </div>
      <div><div class="emriMarkes">Urëza</div><div class="moto">AFËR, EDHE KUR JE LARG</div></div>
    </div>
    <div class="nr">NUMRI I KONTRATËS<b>Ref.: ${esc(numri)}</b>Data e lidhjes: ${esc(dataEPlote((d.krijuarAt ?? n.kur.toISOString()).slice(0, 10)))}<br/>Versioni: online, ${esc(dataEPlote(KONTRATA_VERSIONI))}</div>
  </div>

  <p class="baza">Bazuar në ${esc(LIGJET)}, palët lidhin këtë:</p>
  <h1>KONTRATË TREPALËSHE PËR OFRIMIN DHE REALIZIMIN E SHËRBIMEVE PËRMES PLATFORMËS URËZA</h1>
  <p class="nen">${esc(titulliIVizites(d.lloji))} · ${esc(d.pronaEmri)}, ${esc(d.pronaVendi)} · ${esc(dataEPlote(d.data))}</p>

  <div class="seksion">PALËT</div>
  <table>
    <tr><td class="e">Urëza – platforma</td><td>${esc(PALA_UREZA)}</td></tr>
    <tr><td class="e">Miku – punëkryesi</td><td>${esc(paleMiku(d))}${d.mikuVerifikuarAt ? " · i verifikuar nga Urëza" : ""}</td></tr>
    <tr><td class="e">Klienti – urdhërdhënësi</td><td>${esc(d.klientiEmri ?? "Klienti i Urëzës")}</td></tr>
  </table>

  <div class="seksion">KUSHTET E ZGJEDHURA</div>
  <table>${kushtet.map(([e, v]) => `<tr><td class="e">${esc(e)}</td><td>${esc(v)}</td></tr>`).join("")}</table>

  <div class="seksion">NENET</div>
  ${nenet
    .map((nn) => `<div class="neni"><h3>${esc(nn.titulli)}</h3>${nn.pikat.map((p) => `<p>${esc(p)}</p>`).join("")}</div>`)
    .join("")}

  <div class="seksion" style="margin-top:16px">KONFIRMIMI ELEKTRONIK I PALËVE</div>
  <div class="nenshkrimet">
    ${pala("URËZA – PLATFORMA", "F&T Hyseni", null, `Konfirmuar nga platforma më ${gjeneruar}, me numrin Ref.: ${numri}`, false)}
    ${pala("MIKU – PUNËKRYESI", d.mikuEmri ?? "Miku", DEKLARATA_E_MIKUT, pranimi(mikuPranoi), n.roli === "miku")}
    ${pala("KLIENTI – PËRFITUESI", d.klientiEmri ?? "Klienti", DEKLARATA_E_KLIENTIT, pranimi(klientiPranoi), n.roli === "klient")}
  </div>

  <div class="evidenca">
    <div class="seksion" style="margin-top:0">EVIDENCA ELEKTRONIKE E KONTRATËS</div>
    <table>
      <tr><td class="e">Numri unik</td><td>Ref.: ${esc(numri)}</td></tr>
      <tr><td class="e">Versioni i dokumentit</td><td>${esc(KONTRATA_VERSIONI)}</td></tr>
      <tr><td class="e">Data e gjenerimit</td><td>${esc(gjeneruar)}, nga ${esc(n.roli === "klient" ? "Klienti" : "Miku")} (${esc(n.emriIPlote)})</td></tr>
      <tr><td class="e">Hash (SHA-256)</td><td class="hash">${hash}</td></tr>
    </table>
    <div class="imet">Kontrata ruhet në sistemin elektronik të Urëzës dhe vihet në dispozicion të të gjitha palëve.</div>
  </div>
  <div class="shenim">Draft i juristit (27.11.2026), i përshtatur për prototipin e Urëzës. Para përdorimit të vërtetë juristi duhet të konfirmojë të dhënat e subjektit, modelin e pagesave dhe përgjegjësinë.</div>
</body></html>`;

  return { html, hash, numri };
}
