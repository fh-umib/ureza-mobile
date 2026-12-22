import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, font } from "@/constants/ureza";
import { useTekstet } from "@/i18n";

import { UrezaIcon, type IconName } from "./UrezaIcon";

// The role cards of the design (Roli): Klient or Miku. The Admin role is not shown to users;
// the Urëza team gives it in the database. Used before signing in (kush-je.tsx) and from Profili (roli.tsx).
export type Zgjedhja = "klient" | "miku";

// The texts are in src/i18n (roli.rolet); `kerkon` is what a Miku needs before the first visit, so
// nobody signs up for a surprise.
const ROLET: { vlera: Zgjedhja; icon: IconName }[] = [
  { vlera: "klient", icon: "home" },
  { vlera: "miku", icon: "pin" },
];

export function ZgjedhesiIRolit({ roli, onZgjidh }: { roli: Zgjedhja; onZgjidh: (roli: Zgjedhja) => void }) {
  const tx = useTekstet().roli;
  return (
    <>
      {ROLET.map((rresht) => {
        const r = { ...rresht, ...tx.rolet[rresht.vlera] };
        const zgjedhur = r.vlera === roli;
        return (
          <Pressable
            key={r.vlera}
            style={[styles.opsion, zgjedhur && styles.opsionZgjedhur]}
            onPress={() => onZgjidh(r.vlera)}
            accessibilityRole="radio"
            accessibilityState={{ selected: zgjedhur }}
            accessibilityLabel={`${r.titulli}. ${r.nen}${r.kerkon.length > 0 ? `. ${tx.teDuhet} ${r.kerkon.join(", ")}.` : ""}`}
          >
            <View style={styles.ikona}>
              <UrezaIcon name={r.icon} size={26} color={colors.petrol} />
            </View>
            <View style={styles.opsionTekst}>
              <Text style={styles.opsionTitulli}>{r.titulli}</Text>
              <Text style={styles.opsionNen}>{r.nen}</Text>
              {r.kerkon.length > 0 ? (
                <View style={styles.kerkon}>
                  <Text style={styles.kerkonEtiketa}>{tx.teDuhet}</Text>
                  {r.kerkon.map((k) => (
                    <View key={k} style={styles.kerkonPika}>
                      <UrezaIcon name="check" size={12} color={colors.teal} strokeWidth={2.8} />
                      <Text style={styles.kerkonTeksti}>{k}</Text>
                    </View>
                  ))}
                </View>
              ) : null}
            </View>
            <View style={[styles.radio, zgjedhur && styles.radioZgjedhur]}>
              {zgjedhur ? <UrezaIcon name="check" size={14} color={colors.white} strokeWidth={3} /> : null}
            </View>
          </Pressable>
        );
      })}
    </>
  );
}

const styles = StyleSheet.create({
  kerkon: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 8, rowGap: 4, marginTop: 6 },
  kerkonEtiketa: { color: colors.textSecondary, fontSize: 12, fontFamily: font.w700 },
  kerkonPika: { flexDirection: "row", alignItems: "center", gap: 3 },
  kerkonTeksti: { color: colors.teal, fontSize: 12, fontFamily: font.w700 },
  opsion: {
    minHeight: 84,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 10,
    paddingLeft: 10,
    paddingRight: 14,
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: "#E3EAF0",
    borderRadius: 18,
  },
  opsionZgjedhur: { borderColor: colors.petrol },
  ikona: { width: 56, height: 56, borderRadius: 17, backgroundColor: colors.ikonaBg, alignItems: "center", justifyContent: "center" },
  opsionTekst: { flex: 1, gap: 2 },
  opsionTitulli: { color: colors.ink, fontSize: 16, lineHeight: 22, fontFamily: font.w800 },
  opsionNen: { color: colors.textSecondary, fontSize: 14, lineHeight: 20, fontFamily: font.w500 },
  radio: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: colors.inputBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  radioZgjedhur: { backgroundColor: colors.petrol, borderColor: colors.petrol },
});
