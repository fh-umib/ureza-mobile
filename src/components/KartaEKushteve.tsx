import { StyleSheet, Text, View } from "react-native";

import { colors, font } from "@/constants/ureza";
import type { SeksioniIKushteve } from "@/lib/kushtet";

import { UrezaIcon } from "./UrezaIcon";

// One section of the terms or of the privacy notice: an icon, a title and its points.
export function KartaEKushteve({ seksioni }: { seksioni: SeksioniIKushteve }) {
  return (
    <View style={styles.karta}>
      <View style={styles.krye}>
        <View style={styles.ikona}>
          <UrezaIcon name={seksioni.ikona} size={20} color={colors.teal} strokeWidth={2.2} />
        </View>
        <Text style={styles.titulli} accessibilityRole="header">
          {seksioni.titulli}
        </Text>
      </View>
      {seksioni.pikat.map((p) => (
        <View key={p} style={styles.pika}>
          <View style={styles.pikaShenja} />
          <Text style={styles.pikaTeksti}>{p}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  karta: {
    backgroundColor: colors.white,
    borderRadius: 20,
    padding: 16,
    gap: 10,
    shadowColor: "#0B2530",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 2,
  },
  krye: { flexDirection: "row", alignItems: "center", gap: 12 },
  ikona: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.ikonaBg,
    alignItems: "center",
    justifyContent: "center",
  },
  titulli: { flex: 1, color: colors.ink, fontSize: 16, lineHeight: 22, fontFamily: font.w800 },
  pika: { flexDirection: "row", gap: 10, paddingLeft: 4 },
  pikaShenja: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.teal, marginTop: 8 },
  pikaTeksti: { flex: 1, color: colors.textSecondary, fontSize: 16, lineHeight: 22, fontFamily: font.w500 },
});
