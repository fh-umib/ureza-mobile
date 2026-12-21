import { StyleSheet, Text, View } from "react-native";

import { colors, font } from "@/constants/ureza";
import { dataMeOre, useTekstet, type Tekstet } from "@/i18n";
import { hapiIVizites, type Vizita } from "@/lib/vizitat";

import { UrezaIcon } from "./UrezaIcon";

// "Ti e miratove raportin · 13 nëntor, 22:30" (for the Miku: "Klienti e miratoi ...")
function tekstiIVendimit(t: Tekstet, vizita: Vizita, miku: boolean): string {
  const koha = vizita.vendosurAt ? ` · ${dataMeOre(t, vizita.vendosurAt)}` : "";
  return `${t.ecuria.vendimi(miku, vizita.statusi === "miratuar")}${koha}`;
}

// "Ecuria e vizitës" (design: Historiku): the steps of a visit; the reached ones are
// filled. `miku` words the last step for the Miku instead of the client.
export function Ecuria({ vizita, miku = false }: { vizita: Vizita; miku?: boolean }) {
  const t = useTekstet();
  const e = t.ecuria;
  const ora = (iso: string) => dataMeOre(t, iso);
  const hapi = hapiIVizites(vizita.statusi);
  const vendim = vizita.statusi === "miratuar" || vizita.statusi === "kundershtuar";

  const hapat: { titulli: string; nen: string; arritur: boolean }[] = [
    { titulli: e.uDergua, nen: ora(vizita.krijuar), arritur: true },
    {
      titulli: e.mikuEPranoi,
      nen:
        hapi >= 1
          ? vizita.mikuEmri
            ? `${vizita.mikuEmri}${vizita.pranuarAt ? ` · ${ora(vizita.pranuarAt)}` : ""}`
            : e.pranuar
          : e.nePritje,
      arritur: hapi >= 1,
    },
    {
      titulli: e.filloi,
      nen: hapi >= 2 ? (vizita.filluarAt ? `${e.neTerren} · ${ora(vizita.filluarAt)}` : e.neTerren) : e.nePritje,
      arritur: hapi >= 2,
    },
    {
      titulli: e.deshmiteUDerguan,
      nen: hapi >= 3 ? (vizita.derguarAt ? `${e.raportiGati} · ${ora(vizita.derguarAt)}` : e.raportiGati) : e.nePritje,
      arritur: hapi >= 3,
    },
    {
      titulli:
        vizita.statusi === "miratuar"
          ? e.uMiratua
          : vizita.statusi === "kundershtuar"
            ? e.uKundershtua
            : e.miratimi,
      nen: vendim ? tekstiIVendimit(t, vizita, miku) : hapi >= 3 ? (miku ? e.pretKlientin : e.pretTy) : e.nePritje,
      arritur: vendim,
    },
  ];

  // a disputed report gets one more step: the admin's review (supabase/admini.sql)
  if (vizita.statusi === "kundershtuar") {
    hapat.push({
      titulli: vizita.shqyrtuarAt ? e.adminiShqyrtoi : e.shqyrtimi,
      nen:
        vizita.shqyrtuarAt && vizita.vendimiAdminit
          ? `${t.vendimet[vizita.vendimiAdminit]} · ${ora(vizita.shqyrtuarAt)}`
          : e.nePritje,
      arritur: vizita.shqyrtuarAt !== null,
    });
  }

  return (
    <View style={styles.karta}>
      <Text style={styles.titulli}>{e.titulli}</Text>
      <View style={styles.lista}>
        {hapat.map((h, i) => (
          <View key={h.titulli} style={styles.rreshti}>
            <View style={styles.shtylla}>
              <View style={[styles.rrethi, h.arritur && styles.rrethiArritur]}>
                {h.arritur ? <UrezaIcon name="check" size={14} color={colors.white} strokeWidth={3} /> : null}
              </View>
              {i < hapat.length - 1 ? <View style={[styles.vija, h.arritur && styles.vijaArritur]} /> : null}
            </View>
            <View style={styles.tekst}>
              <Text style={[styles.hapiTitulli, !h.arritur && styles.pritje]}>{h.titulli}</Text>
              <Text style={styles.hapiNen}>{h.nen}</Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  karta: { backgroundColor: colors.white, borderRadius: 20, padding: 20 },
  titulli: { color: colors.ink, fontSize: 20, lineHeight: 26, fontFamily: font.w800 },
  lista: { marginTop: 14 },
  rreshti: { flexDirection: "row", gap: 14 },
  shtylla: { alignItems: "center", width: 26 },
  rrethi: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: colors.inputBorder,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  rrethiArritur: { backgroundColor: colors.petrol, borderColor: colors.petrol },
  vija: { flex: 1, width: 2, minHeight: 22, backgroundColor: colors.line },
  vijaArritur: { backgroundColor: colors.petrol },
  tekst: { flex: 1, paddingBottom: 18, gap: 2 },
  hapiTitulli: { color: colors.ink, fontSize: 16, lineHeight: 22, fontFamily: font.w800 },
  pritje: { color: colors.textSecondary, fontFamily: font.w700 },
  hapiNen: { color: colors.textSecondary, fontSize: 14, lineHeight: 20, fontFamily: font.w500 },
});
