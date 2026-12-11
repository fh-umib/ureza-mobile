// Builds the public pages of Urëza (GitHub Pages): a home page, the privacy notice and the terms,
// from the same text the app shows (src/lib/kushtet.ts), so the two never drift apart.
// Run with `npm run faqja`; the pages land in faqja/ (not in Git) and are published on the
// gh-pages branch. No fonts, scripts or trackers from other sites: the page sends nothing anywhere.

import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  CMIMI_I_PARE,
  CMIMI_TEKST,
  EMAIL_I_KONTAKTIT,
  KUSHTET,
  KUSHTET_VERSIONI,
  NDARJA_TEKST,
  PRIVATESIA,
  RUAJTJA_DITE,
  type SeksioniIKushteve,
} from "../src/lib/kushtet.ts";

const DALJA = join(dirname(fileURLToPath(import.meta.url)), "..", "faqja");

const MUAJT = ["janar", "shkurt", "mars", "prill", "maj", "qershor", "korrik", "gusht", "shtator", "tetor", "nëntor", "dhjetor"];
function data(iso: string): string {
  const [v, m, d] = iso.split("-").map(Number);
  return `${d} ${MUAJT[m - 1]} ${v}`;
}

function esc(t: string): string {
  return t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

// The mark of the brand kit (concept C): the arch with the two dots of the ë.
const SHENJA = `<svg viewBox="18 18 72 72" width="40" height="40" aria-hidden="true"><rect x="18" y="18" width="72" height="72" rx="16" fill="#175568"/><path d="M38.5 76.45V62.45A15.5 15.5 0 0 1 69.5 62.45V76.45" fill="none" stroke="#F5F1E8" stroke-width="9"/><circle cx="48" cy="35.75" r="4.2" fill="#F5F1E8"/><circle cx="60" cy="35.75" r="4.2" fill="#E0A84A"/></svg>`;

const STILI = `
*{box-sizing:border-box}
body{margin:0;background:#F5F1E8;color:#173C48;font:17px/1.6 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}
header{background:#175568;color:#F5F1E8}
.brenda{max-width:760px;margin:0 auto;padding:0 20px}
header .brenda{display:flex;align-items:center;gap:12px;padding-top:18px;padding-bottom:18px}
header a{color:#F5F1E8;text-decoration:none;font-weight:700;font-size:22px;display:flex;align-items:center;gap:12px}
nav{margin-left:auto;display:flex;gap:16px;font-size:15px}
nav a{font-size:15px;font-weight:600;opacity:.9}
h1,h2{font-family:Georgia,"Times New Roman",serif;line-height:1.25}
h1{font-size:34px;margin:36px 0 8px}
h2{font-size:22px;margin:32px 0 8px}
.nen{color:#4A626E;margin:0 0 24px}
ul{padding-left:22px;margin:0}
li{margin:6px 0}
a{color:#175568}
.karte{background:#fff;border:1px solid #D3DEE4;border-radius:14px;padding:6px 22px 18px;margin:16px 0}
.versioni{color:#4A626E;font-size:14px;margin:32px 0}
footer{border-top:1px solid #D3DEE4;color:#4A626E;font-size:14px;padding:20px 0 40px;margin-top:40px}
`;

function faqe(titulli: string, pershkrimi: string, trupi: string): string {
  const kontakti = EMAIL_I_KONTAKTIT
    ? ` · <a href="mailto:${esc(EMAIL_I_KONTAKTIT)}">${esc(EMAIL_I_KONTAKTIT)}</a>`
    : "";
  return `<!DOCTYPE html>
<html lang="sq">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titulli)}</title>
<meta name="description" content="${esc(pershkrimi)}">
<style>${STILI}</style>
</head>
<body>
<header><div class="brenda">
<a href="/ureza-mobile/" aria-label="Urëza">${SHENJA}<span>Urëza</span></a>
<nav><a href="/ureza-mobile/kushtet/">Kushtet</a><a href="/ureza-mobile/privatesia/">Privatësia</a></nav>
</div></header>
<main class="brenda">
${trupi}
</main>
<footer><div class="brenda">Urëza · F&amp;T Hyseni (Flutura Hyseni dhe Tringa Hyseni)${kontakti}</div></footer>
</body>
</html>
`;
}

// English summaries: the pages are in Albanian, but Google's review of the sign-in screen (the app
// name "Urëza" instead of the server address) reads English. Same facts as the Albanian text above.
const ANGLISHT_BALLINA = `<section class="karte" lang="en"><h2>Urëza in English</h2>
<p><strong>Urëza</strong> is a mobile app for families from Kosovo who live abroad. The client asks for a visit to their house, land or parents in Kosovo (non-medical). A local visitor verified by the Urëza team (the "Miku") goes there and sends a report in the app: live photos taken with the camera, the GPS position at the property and, when needed, a voice note. The client reads the report in Albanian, German or English, and approves it or objects within 48 hours.</p>
<p>A first visit costs ${CMIMI_I_PARE} €, each further visit ${esc(CMIMI_TEKST)}. Urëza is in a closed test with a small group of users.</p>
<p>Anyone can read this page, the <a href="/ureza-mobile/privatesia/#english">privacy notice</a> and the <a href="/ureza-mobile/kushtet/">terms</a> without signing in. Signing in (email and password, or "Continue with Google") is needed only inside the app.</p>
</section>`;

const ANGLISHT_PRIVATESIA = `<section class="karte" lang="en" id="english"><h2>Privacy notice (English)</h2>
<ul>
<li><strong>Who:</strong> Urëza, run by F&amp;T Hyseni (Flutura Hyseni and Tringa Hyseni), Kosovo. Data is stored with Supabase in a data centre in Ireland (European Union).</li>
<li><strong>Google sign-in:</strong> when you choose "Continue with Google", Google shares your name, email address and profile picture with Urëza (scopes openid, email, profile). The app uses only your name and email address, to create your account and show who you are to the other party of a visit. We never receive your Google password and we do not access any other Google data (no Gmail, Drive, contacts or calendar).</li>
<li><strong>Other data:</strong> your role and contact; your properties (name, town and, if you add them, the map position and a photo); during a visit the GPS position, photos, an optional voice note and the report; consents; payment records (amount, method, date).</li>
<li><strong>Why:</strong> only to provide and document the visits you ask for, to handle objections and to meet legal duties. We do not sell data, show ads, or share data with anyone except the other party of the visit.</li>
<li><strong>Google user data:</strong> Urëza's use and transfer of information received from Google APIs adheres to the <a href="https://developers.google.com/terms/api-services-user-data-policy">Google API Services User Data Policy</a>, including the Limited Use requirements. It is not used to train AI models.</li>
<li><strong>How long:</strong> visit data up to ${RUAJTJA_DITE} days after the visit ends, unless an objection, dispute or legal duty needs longer.</li>
<li><strong>Your rights:</strong> download your data or ask to delete your account in the app (Profile), correct your data, and withdraw consent. You can complain to Kosovo's Information and Privacy Agency or, in the EU, to your data protection authority (GDPR).${EMAIL_I_KONTAKTIT ? ` Contact: <a href="mailto:${esc(EMAIL_I_KONTAKTIT)}">${esc(EMAIL_I_KONTAKTIT)}</a>.` : ""}</li>
</ul>
</section>`;

function seksionet(lista: SeksioniIKushteve[]): string {
  return lista
    .map((s) => `<section class="karte"><h2>${esc(s.titulli)}</h2><ul>${s.pikat.map((p) => `<li>${esc(p)}</li>`).join("")}</ul></section>`)
    .join("\n");
}

const ballina = faqe(
  "Urëza: shtëpia jote, e vizituar dhe e dokumentuar",
  "Një Mik i verifikuar e viziton shtëpinë, tokën ose prindërit tuaj në Kosovë dhe ju sjell një raport me foto, GPS dhe zë.",
  `<h1>Shtëpia jote, e vizituar dhe e dokumentuar.</h1>
<p class="nen">Ti je larg. Miku është afër.</p>
<p>Urëza i lidh familjet që jetojnë jashtë Kosovës me një Mik të verifikuar në Kosovë. Miku e viziton shtëpinë, tokën ose prindërit (pa shërbim mjekësor) dhe ta dërgon raportin në aplikacion: foto të bëra aty nga kamera, vendndodhjen GPS te prona dhe, kur duhet, një shënim zanor. Raportin e lexon në shqip, gjermanisht ose anglisht.</p>
<p>Vizita e parë kushton ${CMIMI_I_PARE} €. Çdo vizitë tjetër kushton ${esc(CMIMI_TEKST)} (${esc(NDARJA_TEKST)}). Raportin e miraton ose e kundërshton brenda 48 orëve.</p>
<p>Urëza është ende në testim me një grup të vogël përdoruesish.</p>
<section class="karte"><h2>Dokumentet</h2><ul>
<li><a href="/ureza-mobile/privatesia/">Njoftimi për privatësi</a>: çka ruajmë, pse dhe për sa kohë.</li>
<li><a href="/ureza-mobile/kushtet/">Kushtet e vizitës</a>: çka përfshin, çmimi dhe kush përgjigjet.</li>
</ul></section>
${ANGLISHT_BALLINA}`,
);

const privatesia = faqe(
  "Njoftimi për privatësi · Urëza",
  "Çka ruan Urëza, pse, për sa kohë dhe cilat janë të drejtat e tua.",
  `<h1>Njoftimi për privatësi</h1>
<p class="nen">Çka ruajmë, pse dhe për sa kohë. I njëjti tekst është në aplikacion, te Profili → Privatësia.</p>
${seksionet(PRIVATESIA)}
${ANGLISHT_PRIVATESIA}
<p class="versioni">Sipas Ligjit Nr. 06/L-082 për Mbrojtjen e të Dhënave Personale dhe GDPR-së (BE 2016/679) · Versioni: ${data(KUSHTET_VERSIONI)}</p>`,
);

const kushtet = faqe(
  "Kushtet e vizitës · Urëza",
  "Çka përfshin një vizitë e Urëzës, çmimi, kush përgjigjet dhe si kundërshton raportin.",
  `<h1>Kushtet e vizitës</h1>
<p class="nen">I njëjti tekst që e pranon në aplikacion para çdo kërkese.</p>
${seksionet(KUSHTET)}
<p class="versioni">Versioni: ${data(KUSHTET_VERSIONI)}</p>`,
);

rmSync(DALJA, { recursive: true, force: true });
for (const [rruga, html] of [
  ["index.html", ballina],
  ["privatesia/index.html", privatesia],
  ["kushtet/index.html", kushtet],
] as const) {
  const skedari = join(DALJA, rruga);
  mkdirSync(dirname(skedari), { recursive: true });
  writeFileSync(skedari, html);
}
writeFileSync(join(DALJA, ".nojekyll"), "");
console.log(`Faqet u ndërtuan te ${DALJA}`);
