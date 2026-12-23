import * as Haptics from "expo-haptics";
import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { UrezaIcon } from "@/components/UrezaIcon";
import { Yjet } from "@/components/Yjet";
import { colors, font } from "@/constants/ureza";
import { dataMeOre, gabimi, useTekstet } from "@/i18n";
import { KOMENTI_MAKS, useVleresimiIVizites } from "@/lib/vleresimi";
import type { Vizita } from "@/lib/vizitat";

// After approving the report, the client rates the Miku once: 1 to 5 stars and an optional
// short comment (supabase/vleresimi.sql). The Miku sees the stars and the comment, not who wrote
// them. Hidden while the SQL file is not run, so the visit screen stays as it was.
export function VleresoMikun({ vizita }: { vizita: Vizita }) {
  const aktiv = vizita.statusi === "miratuar" && vizita.mikuId !== null;
  const { vleresimi, burimi, vlereso } = useVleresimiIVizites(vizita.id, aktiv);
  const [yjet, setYjet] = useState(0);
  const [komenti, setKomenti] = useState("");
  const [duke, setDuke] = useState(false);
  const [gabim, setGabim] = useState<string | null>(null);
  const t = useTekstet();
  const FJALET_E_YJEVE = t.yjetFjalet;

  if (!aktiv || burimi !== "supabase") return null;

  if (vleresimi) {
    return (
      <View style={styles.karta}>
        <Text style={styles.titulli}>{t.vleresimi.yti}</Text>
        <View style={styles.rresht}>
          <Yjet vlera={vleresimi.yjet} madhesia={20} />
          <Text style={styles.fjala}>{FJALET_E_YJEVE[vleresimi.yjet]}</Text>
        </View>
        {vleresimi.komenti ? <Text style={styles.komenti}>“{vleresimi.komenti}”</Text> : null}
        <Text style={styles.ndihme}>{t.vleresimi.derguar(dataMeOre(t, vleresimi.krijuarAt))}</Text>
      </View>
    );
  }

  async function dergo() {
    if (yjet < 1 || duke) return;
    setDuke(true);
    setGabim(null);
    const g = await vlereso(yjet, komenti);
    setDuke(false);
    if (g) {
      setGabim(gabimi(t, g));
      return;
    }
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }

  const komentiShkurt = komenti.trim().length > 0 && komenti.trim().length < 3;

  return (
    <View style={styles.karta}>
      <Text style={styles.titulli} accessibilityRole="header">
        {t.vleresimi.siIshte(vizita.mikuEmri ?? "Miku")}
      </Text>
      <Text style={styles.ndihme}>{t.vleresimi.ndihme}</Text>
      <View style={styles.rresht}>
        <Yjet vlera={yjet} madhesia={30} onZgjidh={setYjet} />
      </View>
      <Text style={styles.fjala}>{yjet > 0 ? FJALET_E_YJEVE[yjet] : t.vleresimi.prekYjet}</Text>
      <TextInput
        style={styles.input}
        value={komenti}
        onChangeText={setKomenti}
        placeholder={t.vleresimi.komenti}
        placeholderTextColor={colors.textSecondary}
        multiline
        maxLength={KOMENTI_MAKS}
        accessibilityLabel={t.vleresimi.komentiEtiketa}
      />
      <Text style={styles.ndihme}>{t.vleresimi.paEmer(komenti.length, KOMENTI_MAKS)}</Text>
      {gabim ? (
        <View style={styles.gabim}>
          <UrezaIcon name="warning" size={18} color={colors.error} />
          <Text style={styles.gabimText}>{gabim}</Text>
        </View>
      ) : null}
      <Pressable
        style={[styles.butoni, (yjet < 1 || duke || komentiShkurt) && styles.joAktiv]}
        onPress={dergo}
        disabled={yjet < 1 || duke || komentiShkurt}
        accessibilityRole="button"
        accessibilityState={{ disabled: yjet < 1 || duke || komentiShkurt }}
      >
        {duke ? <ActivityIndicator color={colors.white} /> : <Text style={styles.butoniText}>{t.vleresimi.dergo}</Text>}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  karta: { backgroundColor: colors.white, borderRadius: 20, padding: 18, gap: 10, borderWidth: 1, borderColor: "#E3EAF0" },
  titulli: { color: colors.ink, fontSize: 20, lineHeight: 24, fontFamily: font.w800 },
  rresht: { flexDirection: "row", alignItems: "center", gap: 10 },
  fjala: { color: colors.ink, fontSize: 16, fontFamily: font.w700 },
  komenti: { color: colors.ink, fontSize: 16, lineHeight: 22, fontFamily: font.w500i },
  ndihme: { color: colors.textSecondary, fontSize: 14, lineHeight: 18, fontFamily: font.w500 },
  input: {
    minHeight: 88,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 14,
    padding: 12,
    color: colors.ink,
    fontSize: 16,
    fontFamily: font.w500,
    textAlignVertical: "top",
  },
  gabim: { flexDirection: "row", gap: 8, alignItems: "flex-start", padding: 10, borderRadius: 12, backgroundColor: colors.errorBg },
  gabimText: { flex: 1, color: colors.error, fontSize: 14, lineHeight: 20, fontFamily: font.w600 },
  butoni: { minHeight: 52, borderRadius: 16, backgroundColor: colors.petrol, alignItems: "center", justifyContent: "center" },
  joAktiv: { opacity: 0.5 },
  butoniText: { color: colors.white, fontSize: 16, fontFamily: font.w800 },
});
