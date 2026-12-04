import { StyleSheet, Text, View } from "react-native";

import { colors, font } from "@/constants/ureza";
import { LLOJET_E_PAGESES, MENYRAT, euroNeTekst, usePagesatEMia } from "@/lib/pagesat";
import { dataEPlote } from "@/lib/vizitat";

import { UrezaIcon } from "./UrezaIcon";

// The money of one visit as the admin recorded it (supabase/pagesat.sql): the client sees their
// payment and any refund, the Miku their pay. Nothing until something is recorded.
// A plain first look; the design is Tringa's issue.
export function PagesaEVizites({ vizitaId }: { vizitaId: string }) {
  const { pagesat } = usePagesatEMia();
  const teVizites = pagesat.filter((p) => p.vizitaId === vizitaId);
  if (teVizites.length === 0) return null;
  return (
    <View style={styles.karta}>
      <Text style={styles.titulli}>Pagesa</Text>
      {teVizites.map((p) => (
        <View key={p.id} style={styles.rresht}>
          <UrezaIcon name={LLOJET_E_PAGESES[p.lloji].ikona} size={18} color={colors.ok} />
          <Text style={styles.tekst}>
            {LLOJET_E_PAGESES[p.lloji].emri}: {euroNeTekst(p.shuma)} · {MENYRAT.find((m) => m.vlera === p.menyra)?.emri ?? p.menyra} ·{" "}
            {dataEPlote(p.paguarMe)}
          </Text>
        </View>
      ))}
      <Text style={styles.nen}>E shënuar nga Urëza. Në prototip pagesa bëhet jashtë aplikacionit.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  karta: { backgroundColor: colors.white, borderRadius: 20, padding: 16, gap: 8, borderWidth: 1, borderColor: colors.line },
  titulli: { color: colors.ink, fontSize: 17, fontFamily: font.w800 },
  rresht: { flexDirection: "row", alignItems: "center", gap: 8 },
  tekst: { flex: 1, color: colors.ink, fontSize: 15, lineHeight: 21, fontFamily: font.w600 },
  nen: { color: colors.textSecondary, fontSize: 13, lineHeight: 18, fontFamily: font.w500 },
});
