import { CMIMI_EURO, CMIMI_I_PARE, PAKETAT } from "@/lib/kushtet";

import type { Tekstet } from "./sq";

// German. "Miku" stays as the name of the role (the trusted local visitor), as in the brand.

const TAGE = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];
const MONATE = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];

export const de: Tekstet = {
  data: {
    shkurt: (d) => `${d.getDate()}. ${MONATE[d.getMonth()]}`,
    plote: (d) => `${TAGE[d.getDay()]}, ${d.getDate()}. ${MONATE[d.getMonth()]} ${d.getFullYear()}`,
  },

  tabs: {
    ballina: "Start",
    kerkesat: "Anfragen",
    puna: "Arbeit",
    paneli: "Panel",
    njerezit: "Personen",
    pronat: "Objekte",
    harta: "Karte",
    oda: "Verlauf",
    profili: "Profil",
    teReja: (n) => `${n} ${n === 1 ? "neue Anfrage" : "neue Anfragen"}`,
  },

  statuset: {
    kerkuar: "Angefragt",
    pranuar: "Angenommen",
    vizita: "Vor Ort",
    raporti_gati: "Bericht fertig",
    miratuar: "Bestätigt",
    kundershtuar: "Beanstandet",
  },

  hapat: ["Angefragt", "Angenommen", "Besuch", "Bericht"],
  hapiNga: (i, n, emri) => `Schritt ${i} von ${n}: ${emri}`,

  llojet: {
    inspektim: "Objektprüfung",
    kujdes: "Besuch bei den Eltern",
  },

  sherbimet: {
    shtepia: { titulli: "Hausprüfung", nentitulli: "Dach, Wasser, Strom, Türen und Sicherheit" },
    toka: { titulli: "Grundstücksprüfung", nentitulli: "Grenzen, Zaun und ob es jemand nutzt" },
    prindert: { titulli: "Besuch bei den Eltern", nentitulli: "Gesellschaft und wie es ihnen geht, nicht medizinisch" },
    dimri: { titulli: "Vor dem Winter", nentitulli: "Leitungen, Wasser abgestellt, Heizung und Fenster" },
    stuhia: { titulli: "Nach Sturm oder Regen", nentitulli: "Dach, Feuchtigkeit, Bäume und Zaun" },
    paketa: {
      titulli: "Monatspaket",
      nentitulli: `${PAKETAT.dy.vizita} Besuche im Monat oder jede Woche, mit Rabatt`,
    },
  },

  cmimi: {
    perVizite: `${CMIMI_EURO} € pro Besuch`,
    vizitaEPare: `Erster Besuch ${CMIMI_I_PARE} €`,
    nga: "ab",
    kurseni: "Sparen",
  },

  ballina: {
    kicker: "NAH, AUCH AUS DER FERNE",
    pershendetja: (ora) => (ora < 12 ? "Guten Morgen" : ora < 18 ? "Guten Tag" : "Guten Abend"),
    vizitaERadhes: (data) => `Nächster Besuch: ${data}.`,
    paVizite: "Was bei deinen Objekten und deiner Familie passiert.",
    shifraProna: "Objekte",
    shifraNeProces: "In Arbeit",
    shifraRaporte: "Berichte",
    raportiGati: "Der Bericht ist fertig",
    raportePresin: (n) => `${n} Berichte warten auf deine Entscheidung`,
    raportiGatiTeksti: "Sieh dir die Nachweise an, dann bestätige oder beanstande.",
    raportiGatiEtiketa: "Der Bericht ist fertig. Öffne den Besuch, um ihn zu bestätigen oder zu beanstanden.",
    vizitaEFundit: "LETZTER BESUCH",
    prona: "Objekt",
    hapDetajet: "Öffne die Details des Besuchs.",
    shikoDetajet: "Details des Besuchs ansehen",
    filloKetu: "HIER BEGINNEN",
    endeNukKeVizita: "Noch keine Besuche",
    zgjidhMePoshte: "Wähle unten, was der Miku ansehen soll: dein Objekt oder deine Eltern.",
    caTeKontrollojme: "Was sollen wir prüfen?",
    pronatEMia: "Meine Objekte",
    teGjitha: "Alle",
    shtoProne: "Objekt hinzufügen",
    shtoNjeProne: "Ein Objekt hinzufügen",
    shtoNen: "Haus, Grundstück oder Eltern",
    hapPronen: "Objekt öffnen",
    hapPronenEtiketa: (emri, vendi) => `${emri}, ${vendi}. Objekt unter Objekte öffnen.`,
    mikuIVerifikuar: "Geprüfter Miku",
    besimiTeksti: "GPS, Live-Fotos und Sprachnotiz. Lies die Bedingungen und die Einwilligung.",
    besimiEtiketa: "Bedingungen des Besuchs: Preis, Haftung und Einwilligung",
    sherbimiEtiketa: (titulli, nentitulli, cmimi, kursen) =>
      `${titulli}. ${nentitulli}. Ab ${cmimi} Euro${kursen > 0 ? `, spare bis zu ${kursen} Euro pro Besuch` : ""}. Leistung ansehen.`,
    siFunksionon: "SO FUNKTIONIERT URËZA",
    hapatEUres: [
      { titulli: "Du fragst an", teksti: "Objekt und Tag wählen" },
      { titulli: "Der Miku geht hin", teksti: "GPS, Fotos und Sprachnotiz" },
      { titulli: "Du entscheidest", teksti: "Bericht bestätigen" },
    ],
    caNdodh: {
      kerkuar: () => "Die Anfrage wurde gesendet. Sie wartet darauf, dass ein Miku sie annimmt.",
      pranuar: (miku) => (miku ? `${miku} hat die Anfrage angenommen.` : "Ein Miku hat die Anfrage angenommen."),
      vizita: () => "Der Miku ist gerade vor Ort.",
      raporti_gati: () => "Der Bericht ist fertig. Sieh dir die Nachweise an und entscheide.",
      miratuar: () => "Du hast den Bericht bestätigt.",
      kundershtuar: () => "Du hast den Bericht beanstandet. Der Admin prüft ihn.",
    },
  },

  profili: {
    gjuha: "Sprache",
    gjuhaNdihme: "Die App und die Berichte erscheinen in dieser Sprache. Die Kommentare des Miku bleiben auf Albanisch.",
    gjuhaUNdrua: "Die Sprache wurde geändert.",
  },
};
