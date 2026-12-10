// The Urëza brand inside the PDFs (the report and the contract), from the professor's brand page of
// 9 Dec 2026: the C mark (an arch with the two dots of the ë), petrol #175568, paper #F5F1E8, one
// amber light #E0A84A only in the mark, and a serif for titles so a PDF reads like a document.
// The same drawing as src/components/UrezaLogo.tsx and the app icon. Only the look: the SHA-256
// codes are taken from the content, never from this HTML, so they do not change with it.

export const MARKA_PDF = {
  petrol: "#175568",
  boja: "#173C48",
  teksti2: "#4A626E",
  letra: "#F5F1E8",
  drita: "#E0A84A",
  vija: "#E3DCCB",
} as const;

// Source Serif 4 when the phone has it, otherwise the phone's own serif (Georgia on iPhone, Noto
// Serif on Android). Nothing is loaded from the internet.
export const SERIFI_PDF = `"Source Serif 4", Georgia, "Noto Serif", "Times New Roman", serif`;

// The C mark on its petrol tile, as inline SVG, `px` wide.
export function shenjaSvg(px: number): string {
  return `<svg width="${px}" height="${px}" viewBox="18 18 72 72" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Urëza"><rect x="18" y="18" width="72" height="72" rx="17.5" fill="${MARKA_PDF.petrol}"/><path d="M38.5 76.45V62.45A15.5 15.5 0 0 1 69.5 62.45V76.45" fill="none" stroke="${MARKA_PDF.letra}" stroke-width="9"/><circle cx="48" cy="35.75" r="4.2" fill="${MARKA_PDF.letra}"/><circle cx="60" cy="35.75" r="4.2" fill="${MARKA_PDF.drita}"/></svg>`;
}

// The styles both PDFs share for the head band: paper behind the mark and the name, a petrol line
// under it. The page itself stays white, so a family that prints the PDF does not waste ink.
export const KOKA_CSS = `
  .krye { display: flex; justify-content: space-between; align-items: center; gap: 12px; background: ${MARKA_PDF.letra}; border-bottom: 3px solid ${MARKA_PDF.petrol}; border-radius: 10px 10px 0 0; padding: 12px 14px; }
  .marka { display: flex; align-items: center; gap: 10px; }
  .emriMarkes { font-family: ${SERIFI_PDF}; font-size: 22px; font-weight: 700; color: ${MARKA_PDF.petrol}; line-height: 1.1; }
  .moto { font-size: 9px; letter-spacing: 1.6px; color: ${MARKA_PDF.teksti2}; font-weight: 700; }
  h1 { font-family: ${SERIFI_PDF}; color: ${MARKA_PDF.boja}; }
`;

// The mark with the name and a short line under it, for the left of the head band.
export function markaHtml(moto: string): string {
  return `<div class="marka">${shenjaSvg(40)}<div><div class="emriMarkes">Urëza</div><div class="moto">${moto}</div></div></div>`;
}
