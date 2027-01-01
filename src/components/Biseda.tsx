import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, font, hija, rrezja } from "@/constants/ureza";
import { dataShkurt, useTekstet } from "@/i18n";
import { bisedaEHapur, useTePalexuara } from "@/lib/biseda";
import { useDhenat } from "@/lib/dhenat";
import { useProfili } from "@/lib/profili";
import type { Vizita } from "@/lib/vizitat";

import { UrezaIcon } from "./UrezaIcon";

// Two of the ways into the chat of a visit (/biseda/[id], supabase/biseda.sql); the third is the
// Biseda tab, src/app/(app)/bisedat.tsx: a card on the visit, and a line on the home screen of the client and the Miku when a new message waits. Both stay
// hidden until the SQL file is run.

export function NumriIMesazheve({ n }: { n: number }) {
  return (
    <View style={styles.numri}>
      <Text maxFontSizeMultiplier={1.1} style={styles.numriTeksti}>{n > 9 ? "9+" : n}</Text>
    </View>
  );
}

export function KartaEBisedes({ vizita }: { vizita: Vizita }) {
  const { id: vizitaId, mikuEmri } = vizita;
  const router = useRouter();
  const t = useTekstet().biseda;
  const { profili } = useProfili();
  const numrat = useTePalexuara();
  if (!numrat) return null;
  const n = numrat.get(vizitaId) ?? 0;
  const roli = profili?.roli ?? "klient";
  const titulli = roli === "admin" ? t.kartaAdmin : roli === "miku" ? t.kartaMiku : t.kartaKlient(mikuEmri);
  const nen = n > 0 ? t.teReja(n) : roli === "admin" ? t.kartaAdminNen : bisedaEHapur(vizita) ? t.kartaNen : t.mbyllur;
  return (
    <Pressable
      style={({ pressed }) => [styles.karta, n > 0 && styles.kartaERe, pressed && styles.shtypur]}
      onPress={() => router.push({ pathname: "/biseda/[id]", params: { id: vizitaId } })}
      accessibilityRole="button"
      accessibilityLabel={`${titulli}. ${nen}`}
    >
      <View style={styles.ikona}>
        <UrezaIcon name="chat" size={20} color={colors.petrol} strokeWidth={2.2} />
      </View>
      <View style={styles.tekst}>
        <Text style={styles.titulli}>{titulli}</Text>
        <Text style={styles.nen}>{nen}</Text>
      </View>
      {n > 0 ? <NumriIMesazheve n={n} /> : <UrezaIcon name="arrow" size={18} color={colors.petrol} strokeWidth={2.4} />}
    </Pressable>
  );
}

export function MesazheTeReja() {
  const router = useRouter();
  const tx = useTekstet();
  const { profili } = useProfili();
  const { vizitat, pronat } = useDhenat();
  const numrat = useTePalexuara();
  const meMesazhe = numrat ? vizitat.filter((v) => (numrat.get(v.id) ?? 0) > 0) : [];
  if (meMesazhe.length === 0) return null;
  const eMiku = profili?.roli === "miku";
  return (
    <>
      {meMesazhe.map((v) => {
        const titulli = eMiku ? tx.biseda.eReNgaKlienti : tx.biseda.eReNgaMiku(v.mikuEmri);
        const nen = `${pronat.find((p) => p.id === v.pronaId)?.emri ?? tx.vizita.prona} · ${dataShkurt(tx, v.data)}`;
        return (
          <Pressable
            key={v.id}
            style={({ pressed }) => [styles.karta, styles.kartaERe, pressed && styles.shtypur]}
            onPress={() => router.push({ pathname: "/biseda/[id]", params: { id: v.id } })}
            accessibilityRole="button"
            accessibilityLabel={`${titulli}. ${nen}`}
          >
            <View style={styles.ikona}>
              <UrezaIcon name="chat" size={20} color={colors.petrol} strokeWidth={2.2} />
            </View>
            <View style={styles.tekst}>
              <Text style={styles.titulli}>{titulli}</Text>
              <Text style={styles.nen}>{nen}</Text>
            </View>
            <NumriIMesazheve n={numrat?.get(v.id) ?? 0} />
          </Pressable>
        );
      })}
    </>
  );
}

const styles = StyleSheet.create({
  karta: {
    minHeight: 64,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: rrezja.kartaVogel,
    borderWidth: 1.5,
    borderColor: "transparent",
    backgroundColor: colors.white,
    ...hija.karta,
  },
  kartaERe: { borderColor: colors.petrol, backgroundColor: colors.zgjedhurBg },
  shtypur: { opacity: 0.85 },
  ikona: {
    width: 40,
    height: 40,
    borderRadius: rrezja.ikona,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.ikonaBg,
  },
  tekst: { flex: 1, gap: 2 },
  titulli: { color: colors.ink, fontSize: 16, lineHeight: 21, fontFamily: font.w700 },
  nen: { color: colors.textSecondary, fontSize: 14, lineHeight: 19, fontFamily: font.w500 },
  numri: {
    minWidth: 26,
    height: 26,
    paddingHorizontal: 7,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.petrol,
  },
  numriTeksti: { color: colors.white, fontSize: 14, fontFamily: font.w800 },
});
