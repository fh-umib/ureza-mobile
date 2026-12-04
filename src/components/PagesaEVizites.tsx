import { StyleSheet, Text, View } from "react-native";

import { colors, font, hija, rrezja } from "@/constants/ureza";
import { LLOJET_E_PAGESES, MENYRAT, euroNeTekst, usePagesatEMia, type LlojiIPageses } from "@/lib/pagesat";
import { useProfili } from "@/lib/profili";
import { dataShkurt } from "@/lib/vizitat";

import { UrezaIcon, type IconName } from "./UrezaIcon";

// The money of one visit as the admin recorded it (supabase/pagesat.sql): the client sees their
// payment and any refund, the Miku their pay. Each record in the reader's own words ("Pagove",
// "Mora"), never the other party's name. Nothing until something is recorded.

const PAMJA: Record<LlojiIPageses, { ikona: IconName; bg: string; fg: string; klient: string; miku: string }> = {
  klienti_pagoi: { ikona: "check", bg: colors.okBg, fg: colors.ok, klient: "Pagove vizitën", miku: "Klienti pagoi" },
  miku_u_pagua: { ikona: "star", bg: colors.ikonaBg, fg: colors.petrol, klient: "Miku u pagua", miku: "Mora pagesën" },
  rimbursim: { ikona: "back", bg: colors.kujdesBg, fg: colors.kujdes, klient: "T'u kthyen paratë", miku: "Rimbursim" },
};

export function PagesaEVizites({ vizitaId }: { vizitaId: string }) {
  const { pagesat } = usePagesatEMia();
  const { profili } = useProfili();
  const eMiku = profili?.roli === "miku";
  const teVizites = pagesat.filter((p) => p.vizitaId === vizitaId);
  if (teVizites.length === 0) return null;
  return (
    <View style={styles.karta}>
      <View style={styles.krye}>
        <View style={styles.kryeIkona}>
          <UrezaIcon name="doc" size={18} color={colors.petrol} strokeWidth={2.3} />
        </View>
        <Text style={styles.titulli} accessibilityRole="header">
          {eMiku ? "Pagesa jote" : "Pagesa"}
        </Text>
      </View>
      {teVizites.map((p, i) => {
        const pamja = PAMJA[p.lloji];
        const menyra = MENYRAT.find((m) => m.vlera === p.menyra)?.emri ?? p.menyra;
        const emri = eMiku ? pamja.miku : pamja.klient;
        return (
          <View
            key={p.id}
            style={[styles.rresht, i > 0 && styles.ndarje]}
            accessible
            accessibilityLabel={`${emri}: ${euroNeTekst(p.shuma)}, ${menyra}, ${dataShkurt(p.paguarMe)}`}
          >
            <View style={[styles.ikona, { backgroundColor: pamja.bg }]}>
              <UrezaIcon name={pamja.ikona} size={16} color={pamja.fg} strokeWidth={2.5} />
            </View>
            <View style={styles.flex}>
              <Text style={styles.emri}>{emri}</Text>
              <Text style={styles.nen}>
                {menyra} · {dataShkurt(p.paguarMe)}
              </Text>
            </View>
            <Text style={[styles.shuma, { color: pamja.fg }]}>{euroNeTekst(p.shuma)}</Text>
          </View>
        );
      })}
      <View style={styles.shenim}>
        <UrezaIcon name="shield" size={14} color={colors.textSecondary} strokeWidth={2.3} />
        <Text style={styles.nen}>E shënuar nga Urëza ({LLOJET_E_PAGESES.klienti_pagoi.shumaZakonshme} € për vizitë). Në prototip pagesa bëhet jashtë aplikacionit.</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  karta: { backgroundColor: colors.white, borderRadius: rrezja.karta, padding: 16, gap: 10, ...hija.karta },
  krye: { flexDirection: "row", alignItems: "center", gap: 10 },
  kryeIkona: { width: 36, height: 36, borderRadius: 12, backgroundColor: colors.ikonaBg, alignItems: "center", justifyContent: "center" },
  titulli: { color: colors.ink, fontSize: 17, lineHeight: 22, fontFamily: font.w800 },
  rresht: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 52, paddingVertical: 4 },
  ndarje: { borderTopWidth: 1, borderTopColor: colors.background },
  ikona: { width: 32, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  flex: { flex: 1, minWidth: 0 },
  emri: { color: colors.ink, fontSize: 15, fontFamily: font.w800 },
  shuma: { fontSize: 16, fontFamily: font.w800 },
  shenim: { flexDirection: "row", alignItems: "flex-start", gap: 6 },
  nen: { flexShrink: 1, color: colors.textSecondary, fontSize: 13, lineHeight: 18, fontFamily: font.w500 },
});
