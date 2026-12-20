import { CMIMI_EURO, CMIMI_I_PARE, PAKETAT } from "@/lib/kushtet";

import type { Tekstet } from "./sq";

// English. "Miku" stays as the name of the role (the trusted local visitor), as in the brand.

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export const en: Tekstet = {
  data: {
    shkurt: (d) => `${d.getDate()} ${MONTHS[d.getMonth()]}`,
    plote: (d) => `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`,
  },

  tabs: {
    ballina: "Home",
    kerkesat: "Requests",
    puna: "Work",
    paneli: "Panel",
    njerezit: "People",
    pronat: "Properties",
    harta: "Map",
    oda: "History",
    profili: "Profile",
    teReja: (n) => `${n} ${n === 1 ? "new request" : "new requests"}`,
  },

  statuset: {
    kerkuar: "Requested",
    pranuar: "Accepted",
    vizita: "On site",
    raporti_gati: "Report ready",
    miratuar: "Approved",
    kundershtuar: "Disputed",
  },

  hapat: ["Requested", "Accepted", "Visit", "Report"],
  hapiNga: (i, n, emri) => `Step ${i} of ${n}: ${emri}`,

  llojet: {
    inspektim: "Property check",
    kujdes: "Visit to the parents",
  },

  sherbimet: {
    shtepia: { titulli: "House check", nentitulli: "Roof, water, electricity, doors and security" },
    toka: { titulli: "Land check", nentitulli: "Boundaries, fence and whether anyone uses it" },
    prindert: { titulli: "Visit to the parents", nentitulli: "Company and how they are, not medical" },
    dimri: { titulli: "Before winter", nentitulli: "Pipes, water turned off, heating and windows" },
    stuhia: { titulli: "After a storm or heavy rain", nentitulli: "Roof, damp, trees and fence" },
    paketa: {
      titulli: "Monthly package",
      nentitulli: `${PAKETAT.dy.vizita} visits a month or every week, at a discount`,
    },
  },

  cmimi: {
    perVizite: `${CMIMI_EURO} € per visit`,
    vizitaEPare: `First visit ${CMIMI_I_PARE} €`,
    nga: "from",
    kurseni: "Save",
  },

  ballina: {
    kicker: "CLOSE, EVEN FROM FAR AWAY",
    pershendetja: (ora) => (ora < 12 ? "Good morning" : ora < 18 ? "Good afternoon" : "Good evening"),
    vizitaERadhes: (data) => `Next visit: ${data}.`,
    paVizite: "What is happening with your properties and your family.",
    shifraProna: "Properties",
    shifraNeProces: "In progress",
    shifraRaporte: "Reports",
    raportiGati: "The report is ready",
    raportePresin: (n) => `${n} reports wait for your decision`,
    raportiGatiTeksti: "Look at the evidence, then approve or dispute.",
    raportiGatiEtiketa: "The report is ready. Open the visit to approve or dispute it.",
    vizitaEFundit: "LAST VISIT",
    prona: "Property",
    hapDetajet: "Open the visit's details.",
    shikoDetajet: "See the visit's details",
    filloKetu: "START HERE",
    endeNukKeVizita: "No visits yet",
    zgjidhMePoshte: "Choose below what the Miku should look at: your property or your parents.",
    caTeKontrollojme: "What should we check?",
    pronatEMia: "My properties",
    teGjitha: "All",
    shtoProne: "Add property",
    shtoNjeProne: "Add a property",
    shtoNen: "House, land or parents",
    hapPronen: "Open property",
    hapPronenEtiketa: (emri, vendi) => `${emri}, ${vendi}. Open the property in Properties.`,
    mikuIVerifikuar: "Verified Miku",
    besimiTeksti: "GPS, live photos and a voice note. Read the terms and the consent.",
    besimiEtiketa: "Terms of the visit: price, liability and consent",
    sherbimiEtiketa: (titulli, nentitulli, cmimi, kursen) =>
      `${titulli}. ${nentitulli}. From ${cmimi} euro${kursen > 0 ? `, save up to ${kursen} euro per visit` : ""}. See the service.`,
    siFunksionon: "HOW URËZA WORKS",
    hapatEUres: [
      { titulli: "You request", teksti: "Choose the property and the day" },
      { titulli: "The Miku goes", teksti: "GPS, photos and voice" },
      { titulli: "You decide", teksti: "Approve the report" },
    ],
    caNdodh: {
      kerkuar: () => "The request was sent. It waits for a Miku to accept it.",
      pranuar: (miku) => (miku ? `${miku} accepted the request.` : "A Miku accepted the request."),
      vizita: () => "The Miku is at the property now.",
      raporti_gati: () => "The report is ready. Look at the evidence and decide.",
      miratuar: () => "You approved the report.",
      kundershtuar: () => "You disputed the report. The admin is reviewing it.",
    },
  },

  profili: {
    gjuha: "Language",
    gjuhaNdihme: "The app and the reports appear in this language. The Miku's comments stay in Albanian.",
    gjuhaUNdrua: "The language was changed.",
  },
};
