// Builds the public pages of Urëza (GitHub Pages): a home page, the privacy notice and the terms,
// from the same text the app shows (src/lib/kushtet.ts), so the two never drift apart.
// Run with `npm run faqja`; the pages land in faqja/ (not in Git) and are published on the
// gh-pages branch. No fonts, scripts or trackers from other sites. Two more pages open from the
// emails of the sign-in server (src/lib/hyrja.ts): "the email is confirmed" and "set a new password".
// Only the second one sends anything: the new password, straight to Supabase.

import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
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
import { FJALEKALIMI_MAX, RREGULLAT } from "../src/lib/fjalekalimi.ts";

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

function faqe(titulli: string, pershkrimi: string, trupi: string, koka = ""): string {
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
${koka}</head>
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

// --- The two pages the emails open ---------------------------------------------------------------
// Supabase sends the person here with the result after "#": access_token (it worked) or error.
// The address is cleaned at once, so no token stays in the browser's history.

const ENV = join(dirname(fileURLToPath(import.meta.url)), "..", ".env");
if (existsSync(ENV)) process.loadEnvFile(ENV);
const SERVERI = process.env.EXPO_PUBLIC_SUPABASE_URL;
const CELESI = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY; // public by design: the app carries it too
if (!SERVERI || !CELESI) throw new Error("Mungon .env: EXPO_PUBLIC_SUPABASE_URL dhe EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY.");

const TEKSTET_E_EMAILIT = {
  sq: {
    hap: "Hape Urëzën",
    siHapet: "Nëse butoni nuk e hap aplikacionin, hape Urëzën vetë në telefon.",
    mbylle: "Tani mund ta mbyllësh këtë faqe dhe ta hapësh Urëzën në telefon.",
    poTitulli: "Email-i u konfirmua",
    poTekst: "Llogaria jote në Urëza është gati. Kthehu te aplikacioni dhe hyr me email-in dhe fjalëkalimin tënd.",
    joTitulli: "Kjo lidhje nuk vlen më",
    joTekst: "Ajo përdoret vetëm një herë dhe skadon pas pak kohe. Nëse e ke hapur më parë, email-i mund të jetë konfirmuar tashmë: provo të hysh në aplikacion.",
    joHapi: "Nëse aplikacioni thotë se email-i nuk është konfirmuar, shtyp atje “Dërgoje përsëri” dhe hape emailin e ri.",
    neTitulli: "Konfirmimi i email-it",
    neTekst: "Hape këtë faqe nga lidhja në emailin që ta dërgoi Urëza.",
    fTitulli: "Vendos fjalëkalimin e ri",
    fNen: "Shkruaje dy herë. Pastaj hyr me të në aplikacion.",
    fRi: "Fjalëkalimi i ri",
    fPerseri: "Shkruaje përsëri",
    fShfaq: "Shfaqe fjalëkalimin",
    fRuaj: "Ruaje fjalëkalimin",
    fDuke: "Po ruhet…",
    rregullat: ["Të paktën 8 shkronja ose shenja", "Një shkronjë e madhe dhe një e vogël", "Një numër (0–9)", "Një shenjë, p.sh. ! ? @ # _"],
    fJoNjejte: "Dy fjalëkalimet nuk janë të njëjta.",
    fPlotesoji: "Plotëso të gjitha pikat e fjalëkalimit.",
    fVjeter: "Ky është fjalëkalimi i vjetër. Zgjidh një tjetër.",
    fGabim: "Nuk u ruajt. Kontrollo internetin dhe provo përsëri.",
    fPoTitulli: "Fjalëkalimi u ndryshua",
    fPoTekst: "Kthehu te aplikacioni Urëza dhe hyr me fjalëkalimin e ri.",
    fJoTekst: "Ajo përdoret vetëm një herë dhe skadon pas pak kohe. Në aplikacion shtyp “Kam harruar fjalëkalimin” dhe kërko një lidhje të re.",
    fNeTekst: "Në aplikacion shtyp “Kam harruar fjalëkalimin”, pastaj hape lidhjen nga emaili.",
  },
  de: {
    hap: "Urëza öffnen",
    siHapet: "Öffnet der Knopf die App nicht, öffne Urëza selbst auf dem Handy.",
    mbylle: "Du kannst diese Seite jetzt schließen und Urëza auf dem Handy öffnen.",
    poTitulli: "E-Mail bestätigt",
    poTekst: "Dein Konto bei Urëza ist bereit. Geh zurück zur App und melde dich mit E-Mail und Passwort an.",
    joTitulli: "Dieser Link gilt nicht mehr",
    joTekst: "Er funktioniert nur einmal und läuft nach kurzer Zeit ab. Wenn du ihn schon geöffnet hast, ist die E-Mail vielleicht schon bestätigt: Versuche, dich in der App anzumelden.",
    joHapi: "Sagt die App, dass die E-Mail nicht bestätigt ist, tippe dort auf „Noch einmal senden“ und öffne die neue E-Mail.",
    neTitulli: "E-Mail bestätigen",
    neTekst: "Öffne diese Seite über den Link in der E-Mail von Urëza.",
    fTitulli: "Neues Passwort festlegen",
    fNen: "Gib es zweimal ein. Melde dich danach in der App damit an.",
    fRi: "Neues Passwort",
    fPerseri: "Noch einmal eingeben",
    fShfaq: "Passwort anzeigen",
    fRuaj: "Passwort speichern",
    fDuke: "Wird gespeichert…",
    rregullat: ["Mindestens 8 Zeichen", "Ein Groß- und ein Kleinbuchstabe", "Eine Zahl (0–9)", "Ein Sonderzeichen, z. B. ! ? @ # _"],
    fJoNjejte: "Die beiden Passwörter sind nicht gleich.",
    fPlotesoji: "Erfülle alle Punkte für das Passwort.",
    fVjeter: "Das ist das alte Passwort. Wähle ein anderes.",
    fGabim: "Nicht gespeichert. Prüfe das Internet und versuche es noch einmal.",
    fPoTitulli: "Passwort geändert",
    fPoTekst: "Geh zurück zur App Urëza und melde dich mit dem neuen Passwort an.",
    fJoTekst: "Er funktioniert nur einmal und läuft nach kurzer Zeit ab. Tippe in der App auf „Passwort vergessen“ und fordere einen neuen Link an.",
    fNeTekst: "Tippe in der App auf „Passwort vergessen“ und öffne dann den Link aus der E-Mail.",
  },
  en: {
    hap: "Open Urëza",
    siHapet: "If the button does not open the app, open Urëza on your phone yourself.",
    mbylle: "You can close this page now and open Urëza on your phone.",
    poTitulli: "Email confirmed",
    poTekst: "Your Urëza account is ready. Go back to the app and sign in with your email and password.",
    joTitulli: "This link is no longer valid",
    joTekst: "It works only once and expires after a short time. If you opened it before, your email may already be confirmed: try signing in to the app.",
    joHapi: "If the app says the email is not confirmed, tap “Send again” there and open the new email.",
    neTitulli: "Confirm your email",
    neTekst: "Open this page from the link in the email Urëza sent you.",
    fTitulli: "Set a new password",
    fNen: "Type it twice. Then sign in with it in the app.",
    fRi: "New password",
    fPerseri: "Type it again",
    fShfaq: "Show password",
    fRuaj: "Save password",
    fDuke: "Saving…",
    rregullat: ["At least 8 characters", "One capital and one small letter", "One number (0–9)", "One symbol, e.g. ! ? @ # _"],
    fJoNjejte: "The two passwords are not the same.",
    fPlotesoji: "Meet all the points for the password.",
    fVjeter: "This is your old password. Choose another one.",
    fGabim: "Not saved. Check your internet and try again.",
    fPoTitulli: "Password changed",
    fPoTekst: "Go back to the Urëza app and sign in with your new password.",
    fJoTekst: "It works only once and expires after a short time. In the app, tap “I forgot my password” and ask for a new link.",
    fNeTekst: "In the app, tap “I forgot my password”, then open the link from the email.",
  },
};

const STILI_I_EMAILIT = `<style>
.gjendja{background:#fff;border:1px solid #D3DEE4;border-radius:20px;padding:32px 24px;margin:36px auto;max-width:480px;text-align:center}
.gjendja h1{font-size:28px;margin:18px 0 8px}
.gjendja p{margin:0 0 14px}
.gjendja .vogel{color:#4A626E;font-size:15px}
.rreth{width:72px;height:72px;border-radius:50%;margin:0 auto;display:flex;align-items:center;justify-content:center;background:#175568}
.rreth.po{background:#1E6B3E}.rreth.jo{background:#8A5210}
.rreth svg{width:36px;height:36px;fill:none;stroke:#fff;stroke-width:2.8;stroke-linecap:round;stroke-linejoin:round}
.buton{display:block;width:100%;min-height:54px;line-height:54px;border:0;border-radius:16px;background:#175568;color:#fff;font-family:inherit;font-size:17px;font-weight:700;text-decoration:none;cursor:pointer;margin:20px 0 14px}
.buton[disabled]{opacity:.6}
form{text-align:left}
label{display:block;font-weight:700;margin:16px 0 6px}
input[type=password],input[type=text]{width:100%;height:54px;border:1.5px solid #7C949F;border-radius:14px;padding:0 16px;font:inherit;color:#173C48;background:#fff}
input:focus{outline:2px solid #175568;outline-offset:1px}
.shfaq{display:flex;align-items:center;gap:10px;font-weight:500;min-height:44px;margin:8px 0 0}
.shfaq input{width:20px;height:20px}
#rregullat{list-style:none;padding:0;margin:10px 0 0;font-size:15px;color:#4A626E}
#rregullat li::before{content:"○";display:inline-block;width:24px;font-weight:700}
#rregullat li.po{color:#1E6B3E;font-weight:600}#rregullat li.po::before{content:"✓"}
.gabim{color:#9B2C2C;font-weight:600;min-height:1.6em;margin:12px 0 0}
[hidden]{display:none!important}
</style>`;

const KOKA_E_EMAILIT = '<meta name="robots" content="noindex">\n<meta name="referrer" content="no-referrer">\n';

const IKONA_PO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const IKONA_JO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 7v6M12 16.8v.2"/></svg>';
const IKONA_EMAIL = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>';

// What both pages share: the language (?gj= from the app, else the browser's), the answer after "#"
// and one way to show a state.
const SKRIPTI = `
var T=${JSON.stringify(TEKSTET_E_EMAILIT).replace(/</g, "\\u003c")};
var pyetja=new URLSearchParams(location.search), pas=new URLSearchParams(location.hash.slice(1));
var gj=pyetja.get("gj")||(navigator.language||"sq").slice(0,2); if(!Object.prototype.hasOwnProperty.call(T,gj))gj="sq";
var t=T[gj]; document.documentElement.lang=gj;
var shenja=pas.get("access_token"), gabim=pas.get("error")||pas.get("error_code")||pyetja.get("error");
history.replaceState(null,"",location.pathname+"?gj="+gj);
function gjej(id){return document.getElementById(id)}
function shfaq(lloji,titulli,tekste,meButon){
  gjej("rrethi").className="rreth "+lloji;
  gjej("rrethi").innerHTML=lloji==="po"?${JSON.stringify(IKONA_PO)}:lloji==="jo"?${JSON.stringify(IKONA_JO)}:${JSON.stringify(IKONA_EMAIL)};
  gjej("titulli").textContent=titulli; document.title=titulli+" · Urëza";
  gjej("tekstet").replaceChildren.apply(gjej("tekstet"),tekste.map(function(x){var p=document.createElement("p");p.textContent=x;return p}));
  // the installed app answers the link only on Android; an iPhone would show an error instead
  var hapet=meButon&&/Android/i.test(navigator.userAgent);
  gjej("hap").hidden=!hapet; gjej("hap").textContent=t.hap;
  gjej("siHapet").hidden=!meButon; gjej("siHapet").textContent=hapet?t.siHapet:t.mbylle;
}`;

const gjendja = (forma = "") => `${STILI_I_EMAILIT}
<section class="gjendja" aria-live="polite">
<div id="rrethi" class="rreth">${IKONA_EMAIL}</div>
<h1 id="titulli">Urëza</h1>
<div id="tekstet"><noscript><p>Kthehu te aplikacioni Urëza dhe provo të hysh.</p></noscript></div>
${forma}
<a id="hap" class="buton" href="urezamobile://hyrja" hidden>Hape Urëzën</a>
<p id="siHapet" class="vogel" hidden></p>
</section>`;

const konfirmimi = faqe(
  "Konfirmimi i email-it · Urëza",
  "Faqja që hapet pasi ta konfirmosh email-in e llogarisë në Urëza.",
  `${gjendja()}
<script>${SKRIPTI}
if(gabim)shfaq("jo",t.joTitulli,[t.joTekst,t.joHapi],true);
else if(shenja||pyetja.get("code"))shfaq("po",t.poTitulli,[t.poTekst],true);
else shfaq("",t.neTitulli,[t.neTekst],false);
</script>`,
  KOKA_E_EMAILIT,
);

const fjalekalimi = faqe(
  "Fjalëkalimi i ri · Urëza",
  "Faqja ku vendos një fjalëkalim të ri për llogarinë në Urëza.",
  `${gjendja(`<form id="forma" hidden novalidate>
<label id="l1" for="f1"></label><input id="f1" type="password" autocomplete="new-password" maxlength="${FJALEKALIMI_MAX}" autocapitalize="none" spellcheck="false">
<ul id="rregullat"></ul>
<label id="l2" for="f2"></label><input id="f2" type="password" autocomplete="new-password" maxlength="${FJALEKALIMI_MAX}" autocapitalize="none" spellcheck="false">
<label class="shfaq"><input id="duket" type="checkbox"><span id="l3"></span></label>
<p id="gabimi" class="gabim" role="alert"></p>
<button id="ruaj" class="buton" type="submit"></button>
</form>`)}
<script>${SKRIPTI}
var R=[${RREGULLAT.map((r) => `[${r.modelet.map(String).join(",")}]`).join(",")}];
function plot(f){return R.map(function(m){return m.every(function(x){return x.test(f)})})}
function skadoi(){gjej("forma").hidden=true;shfaq("jo",t.joTitulli,[t.fJoTekst],true)}
if(gabim)skadoi();
else if(!shenja)shfaq("",t.fTitulli,[t.fNeTekst],false);
else{
  shfaq("",t.fTitulli,[t.fNen],false);
  gjej("l1").textContent=t.fRi;gjej("l2").textContent=t.fPerseri;gjej("l3").textContent=t.fShfaq;gjej("ruaj").textContent=t.fRuaj;
  t.rregullat.forEach(function(x){var li=document.createElement("li");li.textContent=x;gjej("rregullat").appendChild(li)});
  gjej("f1").oninput=function(){plot(this.value).forEach(function(po,i){gjej("rregullat").children[i].className=po?"po":""})};
  gjej("duket").onchange=function(){gjej("f1").type=gjej("f2").type=this.checked?"text":"password"};
  gjej("forma").hidden=false;
  gjej("forma").onsubmit=function(e){
    e.preventDefault();
    var f=gjej("f1").value,g=gjej("gabimi"),b=gjej("ruaj"),koka={apikey:${JSON.stringify(CELESI)},Authorization:"Bearer "+shenja,"Content-Type":"application/json"};
    g.textContent=!plot(f).every(Boolean)?t.fPlotesoji:f!==gjej("f2").value?t.fJoNjejte:"";
    if(g.textContent||b.disabled)return;
    b.disabled=true;b.textContent=t.fDuke;
    fetch(${JSON.stringify(`${SERVERI}/auth/v1/user`)},{method:"PUT",headers:koka,body:JSON.stringify({password:f})}).then(function(p){
      if(p.ok){
        fetch(${JSON.stringify(`${SERVERI}/auth/v1/logout?scope=local`)},{method:"POST",headers:koka}).catch(function(){});
        gjej("forma").hidden=true;shfaq("po",t.fPoTitulli,[t.fPoTekst],true);return;
      }
      if(p.status===401||p.status===403)return skadoi();
      return p.json().catch(function(){return{}}).then(function(x){
        var k=x.error_code||x.code;
        g.textContent=k==="same_password"?t.fVjeter:k==="weak_password"?t.fPlotesoji:t.fGabim;
      });
    }).catch(function(){g.textContent=t.fGabim}).then(function(){b.disabled=false;b.textContent=t.fRuaj});
  };
}
</script>`,
  KOKA_E_EMAILIT,
);

rmSync(DALJA, { recursive: true, force: true });
for (const [rruga, html] of [
  ["index.html", ballina],
  ["privatesia/index.html", privatesia],
  ["kushtet/index.html", kushtet],
  ["konfirmimi/index.html", konfirmimi],
  ["fjalekalimi/index.html", fjalekalimi],
] as const) {
  const skedari = join(DALJA, rruga);
  mkdirSync(dirname(skedari), { recursive: true });
  writeFileSync(skedari, html);
}
writeFileSync(join(DALJA, ".nojekyll"), "");
console.log(`Faqet u ndërtuan te ${DALJA}`);
