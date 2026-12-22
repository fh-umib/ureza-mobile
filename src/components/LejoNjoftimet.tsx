import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { AppState, StyleSheet, Text, View } from "react-native";

import { colors, font, hija, rrezja } from "@/constants/ureza";
import { useTekstet } from "@/i18n";
import { gjendjaELejes, hapCilesimetETelefonit, kerkoLejen, type GjendjaELejes } from "@/lib/pajisja";

import { UrezaIcon } from "./UrezaIcon";
import { Butoni } from "./ui/Butoni";

// One tap to allow notifications, shown only while this phone does not have them: it asks, or opens
// the phone's settings when they were refused. Hidden once allowed, and where the app cannot get them.
export function LejoNjoftimet() {
  const t = useTekstet().njoftimet;
  const [leja, setLeja] = useState<GjendjaELejes | null>(null);

  useFocusEffect(
    useCallback(() => {
      let aktiv = true;
      const lexo = () => void gjendjaELejes().then((g) => aktiv && setLeja(g));
      lexo();
      // back from the phone's settings
      const kthimi = AppState.addEventListener("change", (s) => {
        if (s === "active") lexo();
      });
      return () => {
        aktiv = false;
        kthimi.remove();
      };
    }, []),
  );

  if (leja !== "pa_pyetur" && leja !== "refuzuar") return null;
  const refuzuar = leja === "refuzuar";
  return (
    <View style={styles.karta}>
      <View style={styles.rreshti}>
        <UrezaIcon name="bell" size={22} color={colors.petrol} strokeWidth={2.2} />
        <Text style={styles.teksti}>{refuzuar ? t.teFikura : t.pse}</Text>
      </View>
      <Butoni
        etiketa={refuzuar ? t.hapCilesimet : t.lejo}
        onPress={() => (refuzuar ? hapCilesimetETelefonit() : void kerkoLejen(t.kanali).then(setLeja))}
        madhesia="e_vogel"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  karta: { gap: 12, padding: 16, borderRadius: rrezja.kartaVogel, backgroundColor: colors.white, ...hija.karta },
  rreshti: { flexDirection: "row", alignItems: "center", gap: 12 },
  teksti: { flex: 1, color: colors.ink, fontSize: 15, lineHeight: 21, fontFamily: font.w500 },
});
