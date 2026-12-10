import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { useState } from "react";
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { colors, font, hija, rrezja } from "@/constants/ureza";
import { AI_ETIKETA, useRaportiAI } from "@/lib/ai";
import { lidhjetEFotove, useDeshmite } from "@/lib/deshmite";
import { useDhenat } from "@/lib/dhenat";
import { numriIKontrates } from "@/lib/kontrata";
import { GJUHET, useProfili, type Gjuha } from "@/lib/profili";
import {
  FJALET,
  MUNGON_RAPORTET,
  shkruajRaportin,
  useRaporti,
  type Gjendja,
  type Perfundimi,
  type RaportiIShkruar,
} from "@/lib/raporti";
import { fotoSiDataUri, htmlIRaportit } from "@/lib/raportiPdf";
import type { LlojiVizites, Vizita } from "@/lib/vizitat";

import { Kutia } from "./Kutia";
import { PerkthimiAI, PermbledhjaAI } from "./NdihmaAI";
import { UrezaIcon } from "./UrezaIcon";

// The Miku's report in the reader's language (Shqip, Deutsch, English). A client starts in the
// language chosen on Profili ("Gjuha e raporteve"); the Miku and the admin start in Albanian.
// Everyone can switch. Every state is shown with colour + icon + word.

const NGJYRAT_E_GJENDJES: Record<Gjendja, { bg: string; fg: string }> = {
  mire: { bg: colors.okBg, fg: colors.ok },
  problem: { bg: colors.kujdesBg, fg: colors.kujdes },
  pa_kontrolluar: { bg: colors.neutralBg, fg: colors.neutral },
};

const NGJYRAT_E_PERFUNDIMIT: Record<Perfundimi, { bg: string; fg: string }> = {
  mire: { bg: colors.okBg, fg: colors.ok },
  vemendje: { bg: colors.kujdesBg, fg: colors.kujdes },
  urgjent: { bg: colors.errorBg, fg: colors.error },
};

export function RaportiNeGjuhen({ vizita }: { vizita: Vizita }) {
  const { profili, cilesimet } = useProfili();
  const { pronat } = useDhenat();
  const r = useRaporti(vizita.id);
  const d = useDeshmite(vizita.id, false);
  const eKlient = (profili?.roli ?? "klient") === "klient";
  const [zgjedhur, setZgjedhur] = useState<Gjuha | null>(null);
  const gjuha: Gjuha = zgjedhur ?? (eKlient ? cilesimet.gjuha : "sq");
  const prona = pronat.find((p) => p.id === vizita.pronaId);
  const shkruar = r.raporti
    ? shkruajRaportin(
        r.raporti,
        {
          lloji: vizita.lloji,
          pronaEmri: prona?.emri ?? "Prona",
          mikuEmri: vizita.mikuEmri ?? "Miku",
          koha: vizita.derguarAt ?? r.shkruarAt ?? vizita.data,
          fotot: d.fotot.length,
          zeriSekonda: d.zeri?.kohezgjatja ?? null,
          kaGps: d.gps !== null,
        },
        gjuha,
      )
    : null;
  // the AI's summary and translations, read once here so each translation can sit under its comment
  const ai = useRaportiAI(vizita.id, gjuha, shkruar?.pikat ?? [], shkruar !== null);

  if (r.burimi === "duke_ngarkuar") {
    return (
      <View style={styles.karta}>
        <ActivityIndicator color={colors.petrol} />
      </View>
    );
  }
  if (r.burimi === "mungon") {
    return (
      <View style={styles.shenim}>
        <UrezaIcon name="warning" size={20} color={colors.petrol} />
        <Text style={styles.shenimText}>{MUNGON_RAPORTET}</Text>
      </View>
    );
  }
  if (r.burimi === "pa_lidhje") {
    return (
      <View style={styles.karta}>
        <Text style={styles.tekst}>Raporti nuk u ngarkua. Kontrollo internetin dhe provo përsëri.</Text>
        <Pressable style={styles.lidhje} onPress={() => void r.rifresko()} accessibilityRole="button">
          <Text style={styles.lidhjeText}>Provo përsëri</Text>
        </Pressable>
      </View>
    );
  }

  if (!shkruar) {
    return (
      <View style={styles.karta}>
        <ZgjedhesiIGjuhes gjuha={gjuha} onZgjidh={setZgjedhur} />
        <Text style={styles.tekst}>{FJALET[gjuha].paRaport}</Text>
      </View>
    );
  }

  return (
    <>
      <TrupiIRaportit
        shkruar={shkruar}
        gjuha={gjuha}
        onGjuha={setZgjedhur}
        lloji={vizita.lloji}
        pelqimiVizituarit={vizita.pelqimiVizituarit}
        ai={ai}
        pergjigja={{ mikuEmri: vizita.mikuEmri ?? "Miku", koha: vizita.derguarAt ?? r.shkruarAt ?? null }}
      />
      {eKlient ? (
        <NdajeRaportin
          vizita={vizita}
          shkruar={shkruar}
          gjuha={gjuha}
          pronaEmri={prona?.emri ?? "Prona"}
          gps={d.gps ? { saktesia: d.gps.saktesia, koha: d.gps.koha } : null}
          kaFoto={d.fotot.length > 0}
          shenimi={r.raporti?.shenimi.trim() || null}
        />
      ) : null}
    </>
  );
}

// "Ndaje raportin": the report as a PDF in the chosen language, for Viber, WhatsApp or email
// (src/lib/raportiPdf.ts). Photos only when the client keeps the box ticked; on a visit to the
// parents the box starts empty, since the photos are of a person. The card says up front what the
// PDF will hold (the language, the photos or not, never the exact place), then one strong button.
function NdajeRaportin({
  vizita,
  shkruar,
  gjuha,
  pronaEmri,
  gps,
  kaFoto,
  shenimi,
}: {
  vizita: Vizita;
  shkruar: RaportiIShkruar;
  gjuha: Gjuha;
  pronaEmri: string;
  gps: { saktesia: number | null; koha: string } | null;
  kaFoto: boolean;
  shenimi: string | null;
}) {
  const [meFoto, setMeFoto] = useState(vizita.lloji !== "kujdes");
  const [duke, setDuke] = useState(false);
  const [gabim, setGabim] = useState<string | null>(null);

  async function ndaje() {
    if (duke) return;
    setDuke(true);
    setGabim(null);
    try {
      const lidhjet = meFoto && kaFoto ? await lidhjetEFotove(vizita.id) : [];
      const fotot = (await Promise.all(lidhjet.map(fotoSiDataUri))).filter((x): x is string => x !== null);
      const { html } = await htmlIRaportit({
        shkruar,
        gjuha,
        pronaEmri,
        mikuEmri: vizita.mikuEmri ?? "Miku",
        derguarAt: vizita.derguarAt,
        kontrata: vizita.kontrataNr !== null ? `Ref.: ${numriIKontrates({ kontrataNr: vizita.kontrataNr, krijuarAt: vizita.krijuar, vizitaId: vizita.id })}` : null,
        pelqimi:
          vizita.lloji === "kujdes" && vizita.pelqimiVizituarit
            ? vizita.pelqimiVizituarit === "po"
              ? shkruar.fjalet.pelqimiPo
              : shkruar.fjalet.pelqimiJo
            : null,
        gps,
        fotot,
        joMjekesore: vizita.lloji === "kujdes",
        shenimiNeShqip: shenimi,
      });
      const rezultati = await Print.printToFileAsync({ html, width: 595, height: 842, margins: { top: 28, bottom: 28, left: 32, right: 32 } });
      const uri = rezultati?.uri ?? null; // on web this opens the print dialog instead
      if (uri && Platform.OS !== "web" && (await Sharing.isAvailableAsync())) {
        await Sharing.shareAsync(uri, { mimeType: "application/pdf", UTI: "com.adobe.pdf", dialogTitle: shkruar.titulli });
      }
    } catch {
      setGabim("Raporti nuk u bë PDF. Provo përsëri.");
    } finally {
      setDuke(false);
    }
  }

  const emriIGjuhes = GJUHET.find((g) => g.kodi === gjuha)?.emri ?? gjuha;
  const fotoNePdf = kaFoto && meFoto;
  return (
    <View style={[styles.karta, styles.ndaje]}>
      <View style={styles.ndajeKrye}>
        <View style={styles.ndajeIkona}>
          <UrezaIcon name="users" size={20} color={colors.white} strokeWidth={2.3} />
        </View>
        <View style={styles.kryeTekst}>
          <Text style={styles.ndajeTitulli} accessibilityRole="header">
            Ndaje me familjen
          </Text>
          <Text style={styles.ndajeNen}>Raporti si PDF, për Viber, WhatsApp ose email.</Text>
        </View>
      </View>

      {/* what the PDF holds, before it is made */}
      <View style={styles.ndajeChipat} accessible accessibilityLabel={`PDF në ${emriIGjuhes}, ${fotoNePdf ? "me fotot e vizitës" : "pa foto"}, pa vendndodhjen e saktë`}>
        <View style={styles.ndajeChip}>
          <UrezaIcon name="globe" size={13} color={colors.petrol} strokeWidth={2.4} />
          <Text style={styles.ndajeChipTeksti}>{emriIGjuhes}</Text>
        </View>
        <View style={[styles.ndajeChip, !fotoNePdf && styles.ndajeChipFikur]}>
          <UrezaIcon name="camera" size={13} color={fotoNePdf ? colors.petrol : colors.neutral} strokeWidth={2.4} />
          <Text style={[styles.ndajeChipTeksti, !fotoNePdf && { color: colors.neutral }]}>{fotoNePdf ? "Me foto" : "Pa foto"}</Text>
        </View>
        <View style={styles.ndajeChip}>
          <UrezaIcon name="shield" size={13} color={colors.petrol} strokeWidth={2.4} />
          <Text style={styles.ndajeChipTeksti}>Pa vendin e saktë</Text>
        </View>
      </View>

      {kaFoto ? <Kutia zgjedhur={meFoto} onPress={() => setMeFoto((x) => !x)} teksti="Përfshi fotot e vizitës" /> : null}
      {kaFoto && vizita.lloji === "kujdes" ? (
        <Text style={styles.ndajeShenim}>Te prindërit fotot nuk përfshihen vetë: shëno kutinë vetëm nëse familja duhet t&apos;i shohë.</Text>
      ) : null}
      {gabim ? (
        <View style={styles.ndajeGabim} accessibilityRole="alert">
          <UrezaIcon name="warning" size={16} color={colors.error} strokeWidth={2.4} />
          <Text style={styles.gabimPdf}>{gabim}</Text>
        </View>
      ) : null}
      <Pressable
        style={({ pressed }) => [styles.butoniPdf, duke && styles.joAktiv, pressed && !duke && styles.joAktiv]}
        onPress={() => void ndaje()}
        disabled={duke}
        accessibilityRole="button"
        accessibilityLabel={`Ndaje raportin si PDF në ${emriIGjuhes}`}
        accessibilityState={{ busy: duke, disabled: duke }}
      >
        {duke ? (
          <>
            <ActivityIndicator color={colors.white} />
            <Text style={styles.butoniPdfTeksti}>Po bëhet PDF…</Text>
          </>
        ) : (
          <>
            <UrezaIcon name="download" size={18} color={colors.white} strokeWidth={2.4} />
            <Text style={styles.butoniPdfTeksti}>Ndaje raportin (PDF)</Text>
          </>
        )}
      </Pressable>
    </View>
  );
}

// The written report itself (the language switch, the conclusion, the points, the note and the
// evidence line), without loading anything: the visit screen passes the Miku's report, and the
// sample report (/raporti-shembull) a fictional one. The AI parts show only when `ai` is given.
// The answer first (the professor's brand proposal): "report ready", who went and when, in the
// reader's language; the evidence and the points follow. Dates as numbers, so no language is wrong.
const RAPORTI_GATI: Record<Gjuha, { gati: string; shkoi: string }> = {
  sq: { gati: "Raporti gati", shkoi: "Shkoi" },
  de: { gati: "Bericht fertig", shkoi: "Vor Ort" },
  en: { gati: "Report ready", shkoi: "Visited by" },
};

function dataDheOra(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const dy = (n: number) => String(n).padStart(2, "0");
  return `${dy(d.getDate())}.${dy(d.getMonth() + 1)}.${d.getFullYear()} · ${dy(d.getHours())}:${dy(d.getMinutes())}`;
}

export function TrupiIRaportit({
  shkruar,
  gjuha,
  onGjuha,
  lloji,
  pelqimiVizituarit,
  ai,
  pergjigja,
}: {
  shkruar: RaportiIShkruar;
  gjuha: Gjuha;
  onGjuha: (g: Gjuha) => void;
  lloji: LlojiVizites;
  pelqimiVizituarit: "po" | "jo" | null;
  ai?: ReturnType<typeof useRaportiAI>;
  pergjigja?: { mikuEmri: string; koha: string | null }; // who went and when, shown first
}) {
  const zgjedhesi = <ZgjedhesiIGjuhes gjuha={gjuha} onZgjidh={onGjuha} />;
  const perkthimi = (id: string) => (ai && gjuha !== "sq" ? ai.vlera?.komentet.find((k) => k.id === id)?.teksti : undefined);
  const ngjyra = NGJYRAT_E_PERFUNDIMIT[shkruar.perfundimi.vlera];

  return (
    <View style={styles.dokument} accessibilityLanguage={gjuha}>
      {pergjigja ? (
        <View
          style={styles.pergjigja}
          accessible
          accessibilityLabel={`${RAPORTI_GATI[gjuha].gati}. ${RAPORTI_GATI[gjuha].shkoi}: ${pergjigja.mikuEmri}${pergjigja.koha ? `, ${dataDheOra(pergjigja.koha)}` : ""}`}
        >
          <View style={styles.gatiChip}>
            <UrezaIcon name="check" size={14} color={colors.ok} strokeWidth={2.8} />
            <Text style={styles.gatiChipTeksti}>{RAPORTI_GATI[gjuha].gati}</Text>
          </View>
          <View style={styles.pergjigjaRresht}>
            <UrezaIcon name="user" size={14} color={colors.textSecondary} strokeWidth={2.4} />
            <Text style={styles.pergjigjaTeksti}>
              {RAPORTI_GATI[gjuha].shkoi}: <Text style={styles.pergjigjaEmri}>{pergjigja.mikuEmri}</Text>
            </Text>
          </View>
          {pergjigja.koha ? (
            <View style={styles.pergjigjaRresht}>
              <UrezaIcon name="clock" size={14} color={colors.textSecondary} strokeWidth={2.4} />
              <Text style={styles.pergjigjaTeksti}>{dataDheOra(pergjigja.koha)}</Text>
            </View>
          ) : null}
        </View>
      ) : null}

      <View style={styles.krye}>
        <View style={styles.kryeIkona}>
          <UrezaIcon name="doc" size={20} color={colors.petrol} strokeWidth={2.2} />
        </View>
        <View style={styles.kryeTekst}>
          <Text style={styles.titulli} accessibilityRole="header">
            {shkruar.titulli}
          </Text>
          <Text style={styles.lloji}>{shkruar.lloji}</Text>
        </View>
      </View>

      {zgjedhesi}

      {ai ? <PermbledhjaAI ai={ai} gjuha={gjuha} /> : null}

      <Text style={styles.hyrja}>{shkruar.hyrja}</Text>

      {lloji === "kujdes" && pelqimiVizituarit ? (
        <View style={[styles.perfundimi, { backgroundColor: pelqimiVizituarit === "po" ? colors.okBg : colors.kujdesBg }]}>
          <UrezaIcon
            name={pelqimiVizituarit === "po" ? "check" : "user"}
            size={22}
            color={pelqimiVizituarit === "po" ? colors.ok : colors.kujdes}
            strokeWidth={2.4}
          />
          <Text
            style={[
              styles.perfundimiTekst,
              styles.kryeTekst,
              { color: pelqimiVizituarit === "po" ? colors.ok : colors.kujdes },
            ]}
          >
            {pelqimiVizituarit === "po" ? shkruar.fjalet.pelqimiPo : shkruar.fjalet.pelqimiJo}
          </Text>
        </View>
      ) : null}

      <View style={[styles.perfundimi, { backgroundColor: ngjyra.bg }]}>
        <UrezaIcon name={shkruar.perfundimi.ikona} size={24} color={ngjyra.fg} strokeWidth={2.4} />
        <View style={styles.kryeTekst}>
          <Text style={[styles.perfundimiEmri, { color: ngjyra.fg }]}>{shkruar.perfundimi.emri}</Text>
          <Text style={[styles.perfundimiTekst, { color: ngjyra.fg }]}>{shkruar.perfundimi.teksti}</Text>
        </View>
      </View>

      <View style={styles.pikat}>
        {shkruar.pikat.map((p, i) => {
          const ng = NGJYRAT_E_GJENDJES[p.gjendja];
          return (
            <View key={p.id} style={[styles.pika, i > 0 && styles.ndarje]}>
              <View style={styles.pikaRresht}>
                <View style={styles.pikaIkona}>
                  <UrezaIcon name={p.ikona} size={18} color={colors.petrol} strokeWidth={2.2} />
                </View>
                <Text style={styles.pikaEmri}>{p.emri}</Text>
                <View style={[styles.chip, { backgroundColor: ng.bg }]}>
                  <UrezaIcon
                    name={p.gjendja === "mire" ? "check" : p.gjendja === "problem" ? "warning" : "close"}
                    size={14}
                    color={ng.fg}
                    strokeWidth={2.6}
                  />
                  <Text style={[styles.chipText, { color: ng.fg }]}>{p.gjendjaEmri}</Text>
                </View>
              </View>
              {p.koment ? (
                <View style={styles.koment}>
                  <Text style={styles.komentEtiketa}>
                    {perkthimi(p.id) ? AI_ETIKETA[gjuha].origjinali : shkruar.fjalet.komenti}
                  </Text>
                  <Text style={styles.komentTekst} accessibilityLanguage="sq">
                    “{p.koment}”
                  </Text>
                  {perkthimi(p.id) ? <PerkthimiAI teksti={perkthimi(p.id)!} gjuha={gjuha} shembull={ai?.shembull ?? false} /> : null}
                </View>
              ) : null}
            </View>
          );
        })}
      </View>

      {shkruar.shenimi ? (
        <View style={styles.koment}>
          <Text style={styles.komentEtiketa}>{shkruar.fjalet.shenimi}</Text>
          <Text style={styles.komentTekst} accessibilityLanguage="sq">
            “{shkruar.shenimi}”
          </Text>
          {ai && gjuha !== "sq" && ai.vlera?.shenimi ? (
            <PerkthimiAI teksti={ai.vlera.shenimi} gjuha={gjuha} shembull={ai.shembull} />
          ) : null}
        </View>
      ) : null}

      {shkruar.deshmite ? (
        <View style={styles.deshmite}>
          <UrezaIcon name="camera" size={18} color={colors.textSecondary} strokeWidth={2.2} />
          <Text style={styles.deshmiteTekst}>
            <Text style={styles.deshmiteEtiketa}>{shkruar.fjalet.deshmite}: </Text>
            {shkruar.deshmite}
          </Text>
        </View>
      ) : null}

      {lloji === "kujdes" ? <Text style={styles.fundi}>{shkruar.fjalet.jo_mjekesore}</Text> : null}
      <Text style={styles.fundi}>{shkruar.fjalet.fundi}</Text>
    </View>
  );
}

function ZgjedhesiIGjuhes({ gjuha, onZgjidh }: { gjuha: Gjuha; onZgjidh: (g: Gjuha) => void }) {
  return (
    <View style={styles.gjuhet} accessibilityRole="radiogroup" accessibilityLabel="Gjuha e raportit">
      <UrezaIcon name="globe" size={18} color={colors.textSecondary} strokeWidth={2.2} />
      {GJUHET.map((g) => {
        const aktive = g.kodi === gjuha;
        return (
          <Pressable
            key={g.kodi}
            style={[styles.gjuha, aktive && styles.gjuhaAktive]}
            onPress={() => onZgjidh(g.kodi)}
            accessibilityRole="radio"
            accessibilityState={{ checked: aktive }}
            aria-checked={aktive}
            accessibilityLabel={g.emri}
          >
            <Text style={[styles.gjuhaText, aktive && styles.gjuhaTextAktive]}>{g.emri}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  karta: { backgroundColor: colors.white, borderRadius: 20, padding: 20, gap: 12 },
  // the report itself reads like a document: on paper
  dokument: { backgroundColor: colors.letra, borderRadius: 20, padding: 20, gap: 12, borderWidth: 1, borderColor: "#E6DFCF" },
  pergjigja: { gap: 6, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: "#E6DFCF" },
  gatiChip: { flexDirection: "row", alignItems: "center", alignSelf: "flex-start", gap: 5, height: 28, paddingHorizontal: 10, borderRadius: 14, backgroundColor: colors.okBg },
  gatiChipTeksti: { color: colors.ok, fontSize: 14, fontFamily: font.w800 },
  pergjigjaRresht: { flexDirection: "row", alignItems: "center", gap: 6 },
  pergjigjaTeksti: { color: colors.textSecondary, fontSize: 14, fontFamily: font.w600 },
  pergjigjaEmri: { color: colors.ink, fontFamily: font.w800 },
  ndaje: { borderRadius: rrezja.karta, gap: 12, ...hija.karta },
  ndajeKrye: { flexDirection: "row", alignItems: "center", gap: 12 },
  ndajeIkona: { width: 42, height: 42, borderRadius: 14, backgroundColor: colors.teal, alignItems: "center", justifyContent: "center" },
  ndajeTitulli: { color: colors.ink, fontSize: 16, fontFamily: font.w800 },
  ndajeNen: { color: colors.textSecondary, fontSize: 14, lineHeight: 18, fontFamily: font.w500 },
  ndajeChipat: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  ndajeChip: { flexDirection: "row", alignItems: "center", gap: 5, height: 28, paddingHorizontal: 10, borderRadius: 14, backgroundColor: colors.ikonaBg },
  ndajeChipFikur: { backgroundColor: colors.neutralBg },
  ndajeChipTeksti: { color: colors.petrol, fontSize: 12, fontFamily: font.w800 },
  ndajeShenim: { color: colors.textSecondary, fontSize: 12, lineHeight: 17, fontFamily: font.w500 },
  ndajeGabim: { flexDirection: "row", alignItems: "center", gap: 8, padding: 10, borderRadius: 12, backgroundColor: colors.errorBg },
  gabimPdf: { flex: 1, color: colors.error, fontSize: 14, lineHeight: 20, fontFamily: font.w600 },
  butoniPdf: {
    minHeight: 52,
    borderRadius: 26,
    backgroundColor: colors.petrol,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  butoniPdfTeksti: { color: colors.white, fontSize: 16, fontFamily: font.w800 },
  joAktiv: { opacity: 0.6 },
  krye: { flexDirection: "row", alignItems: "center", gap: 10 },
  kryeIkona: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: colors.ikonaBg,
    alignItems: "center",
    justifyContent: "center",
  },
  kryeTekst: { flex: 1, minWidth: 0 },
  titulli: { color: colors.ink, fontSize: 20, lineHeight: 26, fontFamily: font.serif700 },
  lloji: { color: colors.textSecondary, fontSize: 14, fontFamily: font.w600 },
  tekst: { color: colors.textSecondary, fontSize: 16, lineHeight: 22, fontFamily: font.w500 },
  hyrja: { color: colors.ink, fontSize: 16, lineHeight: 24, fontFamily: font.serif400 },
  gjuhet: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    padding: 4,
    paddingLeft: 10,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.line,
  },
  gjuha: { flex: 1, minHeight: 40, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  gjuhaAktive: { backgroundColor: colors.ikonaBg },
  gjuhaText: { color: colors.textSecondary, fontSize: 14, fontFamily: font.w700 },
  gjuhaTextAktive: { color: colors.petrol, fontFamily: font.w800 },
  perfundimi: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 16 },
  perfundimiEmri: { fontSize: 16, lineHeight: 22, fontFamily: font.serif700 },
  perfundimiTekst: { fontSize: 14, lineHeight: 20, fontFamily: font.w600 },
  pikat: { borderRadius: 16, borderWidth: 1, borderColor: "#EDF1F4", paddingHorizontal: 12 },
  pika: { paddingVertical: 10, gap: 6 },
  ndarje: { borderTopWidth: 1, borderTopColor: "#EDF1F4" },
  pikaRresht: { flexDirection: "row", alignItems: "center", gap: 10 },
  pikaIkona: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: colors.ikonaBg,
    alignItems: "center",
    justifyContent: "center",
  },
  pikaEmri: { flex: 1, color: colors.ink, fontSize: 16, lineHeight: 21, fontFamily: font.w700 },
  chip: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, height: 28, borderRadius: 14 },
  chipText: { fontSize: 14, fontFamily: font.w800 },
  koment: { backgroundColor: "#F4F7F9", borderRadius: 12, padding: 10, gap: 2 },
  komentEtiketa: { color: colors.textSecondary, fontSize: 12, fontFamily: font.w800, letterSpacing: 0.3 },
  komentTekst: { color: colors.ink, fontSize: 16, lineHeight: 22, fontFamily: font.serif400i },
  deshmite: { flexDirection: "row", gap: 8, alignItems: "flex-start" },
  deshmiteTekst: { flex: 1, color: colors.textSecondary, fontSize: 14, lineHeight: 20, fontFamily: font.w500 },
  deshmiteEtiketa: { fontFamily: font.w800 },
  fundi: { color: colors.textSecondary, fontSize: 14, lineHeight: 18, fontFamily: font.w500 },
  lidhje: { minHeight: 44, justifyContent: "center" },
  lidhjeText: { color: colors.petrol, fontSize: 16, fontFamily: font.w800 },
  shenim: {
    flexDirection: "row",
    gap: 10,
    alignItems: "center",
    padding: 14,
    borderRadius: 16,
    backgroundColor: colors.ikonaBg,
  },
  shenimText: { flex: 1, color: colors.petrol, fontSize: 16, lineHeight: 22, fontFamily: font.w600 },
});
